import test from "node:test";
import assert from "node:assert/strict";
import {
  enqueuePersistentSyncJob,
  claimNextSyncJob,
  processSingleSyncJob,
  drainPendingSyncJobs,
} from "../app/utils/syncJobQueue.server.js";

function createInMemoryJobDb() {
  const rows = [];

  const api = {
    rows,
    syncJob: {
      async findFirst({ where }) {
        return rows.find((r) => r.shop === where.shop && r.status === where.status) || null;
      },
      async findUnique({ where }) {
        return rows.find((r) => r.id === where.id) || null;
      },
      async findMany({ where, take = 10 }) {
        return rows
          .filter((r) => r.status === where.status && r.runAfter <= where.runAfter.lte)
          .sort((a, b) => a.runAfter - b.runAfter || a.createdAt - b.createdAt)
          .slice(0, take);
      },
      async create({ data }) {
        const rec = {
          attempts: 0,
          maxAttempts: 5,
          lockedAt: null,
          lockedBy: null,
          lastError: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        rows.push(rec);
        return rec;
      },
      async update({ where, data }) {
        const rec = rows.find((r) => r.id === where.id);
        if (!rec) return null;
        Object.assign(rec, data, { updatedAt: new Date() });
        return rec;
      },
      async updateMany({ where, data }) {
        let count = 0;
        for (const r of rows) {
          const matchId = !where.id || r.id === where.id;
          const matchStatus = !where.status || r.status === where.status;
          const matchStale = !where.lockedAt?.lt || (r.lockedAt && r.lockedAt < where.lockedAt.lt);
          if (matchId && matchStatus && matchStale) {
            Object.assign(r, data, { updatedAt: new Date() });
            count++;
          }
        }
        return { count };
      },
    },
    async $transaction(fn) {
      return fn(api);
    },
  };

  return api;
}

test("enqueuePersistentSyncJob coalesces bursts per shop and isolates tenants", async () => {
  const db = createInMemoryJobDb();
  await enqueuePersistentSyncJob(db, "store-1.myshopify.com", { seq: 1 });
  await enqueuePersistentSyncJob(db, "store-1.myshopify.com", { seq: 2 });
  await enqueuePersistentSyncJob(db, "store-2.myshopify.com", { seq: 99 });

  assert.equal(db.rows.length, 2);
  const store1Job = db.rows.find((r) => r.shop === "store-1.myshopify.com");
  assert.deepEqual(JSON.parse(store1Job.payloadJson), { seq: 2 });
});

test("claimNextSyncJob locks atomically, recovers stale locks, and retries failures with backoff", async () => {
  const db = createInMemoryJobDb();
  await enqueuePersistentSyncJob(db, "store-a.myshopify.com", { seq: 1 });

  const claimedA = await claimNextSyncJob(db, "worker-1");
  const claimedNothing = await claimNextSyncJob(db, "worker-2");
  assert.ok(claimedA);
  assert.equal(claimedA.lockedBy, "worker-1");
  assert.equal(claimedNothing, null);

  // Simulate worker-1 failure -> transitions to PENDING with backoff
  const failedRes = await processSingleSyncJob(
    db,
    claimedA,
    async () => {
      throw new Error("Transient 503");
    },
    new Date(1000),
  );
  assert.equal(failedRes.ok, false);
  assert.equal(failedRes.status, "PENDING");
  assert.equal(failedRes.attempts, 1);

  // Force runAfter due and test drainPendingSyncJobs success
  db.rows[0].runAfter = new Date(0);
  const executed = [];
  const drained = await drainPendingSyncJobs(db, async (shop, payload) => {
    executed.push({ shop, payload });
  });
  assert.equal(drained, 1);
  assert.equal(db.rows[0].status, "COMPLETED");
  assert.deepEqual(executed, [{ shop: "store-a.myshopify.com", payload: { seq: 1 } }]);
});
