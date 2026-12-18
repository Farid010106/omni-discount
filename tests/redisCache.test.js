import test from "node:test";
import assert from "node:assert/strict";
import { SharedTtlCache, pingRedis } from "../app/utils/redis.server.js";

function createFakeRedis({ ready = true, failOps = false } = {}) {
  const store = new Map();
  return {
    store,
    status: ready ? "ready" : "connecting",
    async ping() {
      if (failOps) throw new Error("ECONNREFUSED");
      return "PONG";
    },
    async get(key) {
      if (failOps) throw new Error("Redis read failed");
      return store.has(key) ? store.get(key) : null;
    },
    async set(key, value, mode, ttlMs) {
      if (failOps) throw new Error("Redis write failed");
      assert.equal(mode, "PX");
      assert.ok(ttlMs > 0);
      store.set(key, value);
      return "OK";
    },
    async del(key) {
      if (failOps) throw new Error("Redis del failed");
      return store.delete(key) ? 1 : 0;
    },
  };
}

test("SharedTtlCache works in local RAM fallback mode when REDIS_URL is absent", async () => {
  const cache = new SharedTtlCache({
    prefix: "test:local:",
    ttlMs: 60_000,
    maxEntries: 5,
    getClient: () => null,
  });

  assert.equal(await cache.has("shop-a.myshopify.com"), false);
  await cache.set("shop-a.myshopify.com", { count: 42 });
  assert.equal(await cache.has("shop-a.myshopify.com"), true);
  assert.deepEqual(await cache.get("shop-a.myshopify.com"), { count: 42 });

  await cache.delete("shop-a.myshopify.com");
  assert.equal(await cache.get("shop-a.myshopify.com"), undefined);
});

test("SharedTtlCache shares reads and invalidations across multiple web replicas via Redis", async () => {
  const sharedRedis = createFakeRedis({ ready: true });

  const replicaA = new SharedTtlCache({
    prefix: "omnipromo:orders:",
    ttlMs: 60_000,
    maxEntries: 200,
    getClient: () => sharedRedis,
  });
  const replicaB = new SharedTtlCache({
    prefix: "omnipromo:orders:",
    ttlMs: 60_000,
    maxEntries: 200,
    getClient: () => sharedRedis,
  });

  await replicaA.set("store-1.myshopify.com", { source: "webhook_db", orderCodeCounts: { VIP10: 5 } });
  assert.deepEqual(await replicaB.get("store-1.myshopify.com"), {
    source: "webhook_db",
    orderCodeCounts: { VIP10: 5 },
  });

  // Invalidate on Replica A -> Replica B must immediately observe cache miss
  await replicaA.delete("store-1.myshopify.com");
  assert.equal(await replicaB.get("store-1.myshopify.com"), undefined);
});

test("SharedTtlCache degrades gracefully to local RAM fallback when Redis throws", async () => {
  const brokenRedis = createFakeRedis({ ready: true, failOps: true });
  const cache = new SharedTtlCache({
    prefix: "omnipromo:catalog:",
    ttlMs: 60_000,
    maxEntries: 50,
    getClient: () => brokenRedis,
  });

  await cache.set("shop-x.myshopify.com", { products: [1, 2, 3] });
  assert.deepEqual(await cache.get("shop-x.myshopify.com"), { products: [1, 2, 3] });
});

test("pingRedis reports disabled, connected, and degraded accurately", async () => {
  assert.equal(await pingRedis(null), "disabled");
  assert.equal(await pingRedis(createFakeRedis({ ready: false })), "degraded");
  assert.equal(await pingRedis(createFakeRedis({ ready: true, failOps: true })), "degraded");
  assert.equal(await pingRedis(createFakeRedis({ ready: true, failOps: false })), "connected");
});
