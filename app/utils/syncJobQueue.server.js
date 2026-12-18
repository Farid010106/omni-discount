import crypto from "node:crypto";

/**
 * Persistent DB-backed coalescing job queue (`SyncJob`) for horizontal multi-replica
 * deployments (`web` + `worker` services sharing PostgreSQL or local SQLite).
 */

/**
 * Enqueues or coalesces a storefront sync job for `shop`.
 * If a `PENDING` job already exists for this shop, merges the latest payload in place.
 */
export async function enqueuePersistentSyncJob(db, shop, payload = {}) {
  const shopKey = String(shop || "").trim();
  if (!db || !shopKey) return null;

  const serializedPayload = JSON.stringify(payload || {});

  return db.$transaction(async (tx) => {
    const existingPending = await tx.syncJob.findFirst({
      where: { shop: shopKey, status: "PENDING" },
      orderBy: { createdAt: "asc" },
    });

    if (existingPending) {
      return tx.syncJob.update({
        where: { id: existingPending.id },
        data: {
          payloadJson: serializedPayload,
          runAfter: new Date(),
          lastError: null,
        },
      });
    }

    return tx.syncJob.create({
      data: {
        id: crypto.randomUUID(),
        shop: shopKey,
        status: "PENDING",
        payloadJson: serializedPayload,
        runAfter: new Date(),
      },
    });
  });
}

/**
 * Atomically claims the next due `PENDING` job using compare-and-set optimistic locking,
 * and recovers stale `RUNNING` locks from crashed workers.
 */
export async function claimNextSyncJob(
  db,
  workerId = `worker-${process.pid}`,
  staleLockMs = 5 * 60 * 1000,
  now = new Date(),
) {
  if (!db) return null;

  const staleCutoff = new Date(now.getTime() - staleLockMs);
  await db.syncJob.updateMany({
    where: {
      status: "RUNNING",
      lockedAt: { lt: staleCutoff },
    },
    data: {
      status: "PENDING",
      lockedAt: null,
      lockedBy: null,
      runAfter: now,
    },
  });

  const candidates = await db.syncJob.findMany({
    where: {
      status: "PENDING",
      runAfter: { lte: now },
    },
    orderBy: [{ runAfter: "asc" }, { createdAt: "asc" }],
    take: 5,
  });

  for (const candidate of candidates) {
    const claimed = await db.syncJob.updateMany({
      where: { id: candidate.id, status: "PENDING" },
      data: {
        status: "RUNNING",
        lockedAt: now,
        lockedBy: workerId,
      },
    });
    if (claimed.count === 1) {
      return db.syncJob.findUnique({ where: { id: candidate.id } });
    }
  }

  return null;
}

/**
 * Executes a claimed `SyncJob` and transitions it to `COMPLETED`, `PENDING` (backoff), or `FAILED`.
 */
export async function processSingleSyncJob(db, job, executeSyncFn, now = new Date()) {
  if (!db || !job) return { ok: false, status: "SKIPPED" };

  let payload = {};
  if (job.payloadJson) {
    try {
      payload = JSON.parse(job.payloadJson) || {};
    } catch {
      payload = {};
    }
  }

  try {
    await executeSyncFn(job.shop, payload);
    await db.syncJob.update({
      where: { id: job.id },
      data: {
        status: "COMPLETED",
        lockedAt: null,
        lockedBy: null,
        lastError: null,
      },
    });
    return { ok: true, status: "COMPLETED", jobId: job.id };
  } catch (err) {
    const nextAttempts = (job.attempts || 0) + 1;
    const maxAttempts = job.maxAttempts || 5;
    const isTerminal = nextAttempts >= maxAttempts;
    const backoffMs = Math.min(60000, 1000 * 2 ** nextAttempts);
    const nextStatus = isTerminal ? "FAILED" : "PENDING";

    await db.syncJob.update({
      where: { id: job.id },
      data: {
        status: nextStatus,
        attempts: nextAttempts,
        lockedAt: null,
        lockedBy: null,
        runAfter: isTerminal ? now : new Date(now.getTime() + backoffMs),
        lastError: String(err?.message || err || "Unknown sync error").slice(0, 500),
      },
    });

    return { ok: false, status: nextStatus, attempts: nextAttempts, jobId: job.id };
  }
}

/**
 * Drains a single tick of available `PENDING` jobs (useful for tests & cron workers).
 */
export async function drainPendingSyncJobs(db, executeSyncFn, workerId = `worker-${process.pid}`, maxJobs = 10) {
  let processed = 0;
  while (processed < maxJobs) {
    const job = await claimNextSyncJob(db, workerId);
    if (!job) break;
    await processSingleSyncJob(db, job, executeSyncFn);
    processed++;
  }
  return processed;
}
