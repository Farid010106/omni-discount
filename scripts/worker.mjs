import process from "node:process";
import os from "node:os";
import db from "../app/db.server.js";
import { unauthenticated } from "../app/shopify.server.js";
import { syncAllDiscountsToStorefront } from "../app/utils/promoStorefrontSync.server.js";
import { claimNextSyncJob, processSingleSyncJob } from "../app/utils/syncJobQueue.server.js";

const WORKER_ID = `${os.hostname()}-${process.pid}`;
const POLL_MS = Math.max(250, Number(process.env.SYNC_WORKER_POLL_MS) || 1000);
const CONCURRENCY = Math.max(1, Math.min(10, Number(process.env.SYNC_WORKER_CONCURRENCY) || 3));

let shuttingDown = false;

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    console.log(`[worker] Received ${sig}, finishing active jobs...`);
    shuttingDown = true;
  });
}

async function runShopSync(shop, payload) {
  const { admin } = await unauthenticated.admin(shop);
  await syncAllDiscountsToStorefront(
    admin,
    payload?.optimisticDiscount || null,
    payload?.modeOverride || null,
    payload?.statusOverride || null,
  );
}

async function workerLoop(slotId) {
  const slotWorkerId = `${WORKER_ID}-slot${slotId}`;
  while (!shuttingDown) {
    try {
      const job = await claimNextSyncJob(db, slotWorkerId);
      if (job) {
        console.log(`[worker:${slotWorkerId}] Running SyncJob ${job.id} for ${job.shop}`);
        const res = await processSingleSyncJob(db, job, runShopSync);
        console.log(`[worker:${slotWorkerId}] Finished SyncJob ${job.id}: ${res.status}`);
        continue;
      }
    } catch (err) {
      console.error(`[worker:${slotWorkerId}] Loop error:`, err?.message || err);
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
}

console.log(`[worker] Starting OmniPromo SyncWorker (${WORKER_ID}) with concurrency=${CONCURRENCY}`);
await Promise.all(Array.from({ length: CONCURRENCY }, (_, idx) => workerLoop(idx + 1)));
await db.$disconnect();
console.log("[worker] Shutdown complete.");
