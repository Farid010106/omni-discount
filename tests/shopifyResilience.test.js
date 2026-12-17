import test from "node:test";
import assert from "node:assert/strict";
import {
  BoundedTtlCache,
  runWithConcurrency,
  executeShopifyGraphql,
  CoalescedShopTaskQueue,
} from "../app/utils/shopifyResilience.server.js";

test("BoundedTtlCache enforces TTL expiration and maxEntries LRU eviction", () => {
  const cache = new BoundedTtlCache({ ttlMs: 5000, maxEntries: 2 });
  cache.set("shop1.myshopify.com", { v: 1 }, 1000);
  cache.set("shop2.myshopify.com", { v: 2 }, 1500);
  // Touch shop1 so shop2 becomes LRU
  assert.deepEqual(cache.get("shop1.myshopify.com", 2000), { v: 1 });
  // Adding shop3 should evict shop2
  cache.set("shop3.myshopify.com", { v: 3 }, 2500);

  assert.equal(cache.size, 2);
  assert.equal(cache.get("shop2.myshopify.com", 2600), undefined);
  assert.deepEqual(cache.get("shop1.myshopify.com", 2600), { v: 1 });
  assert.deepEqual(cache.get("shop3.myshopify.com", 2600), { v: 3 });
  // Expired after ttlMs
  assert.equal(cache.get("shop1.myshopify.com", 7000), undefined);
});

test("runWithConcurrency strictly caps concurrent workers", async () => {
  let inFlight = 0;
  let peakInFlight = 0;
  const items = [1, 2, 3, 4, 5, 6, 7];

  const out = await runWithConcurrency(items, 3, async (item) => {
    inFlight++;
    peakInFlight = Math.max(peakInFlight, inFlight);
    await new Promise((r) => setTimeout(r, 15));
    inFlight--;
    return item * 10;
  });

  assert.equal(peakInFlight <= 3, true);
  assert.equal(peakInFlight, 3);
  assert.deepEqual(out, [10, 20, 30, 40, 50, 60, 70]);
});

test("executeShopifyGraphql retries THROTTLED responses with backoff", async () => {
  let attempts = 0;
  const sleeps = [];
  const mockAdmin = {
    async graphql() {
      attempts++;
      if (attempts < 3) {
        return {
          async json() {
            return {
              errors: [{ message: "Throttled", extensions: { code: "THROTTLED" } }],
              extensions: {
                cost: { throttleStatus: { currentlyAvailable: 10, restoreRate: 50 } },
              },
            };
          },
        };
      }
      return {
        async json() {
          return {
            data: { shop: { id: "gid://shopify/Shop/1" } },
            extensions: {
              cost: { throttleStatus: { currentlyAvailable: 950, restoreRate: 50 } },
            },
          };
        },
      };
    },
  };

  const json = await executeShopifyGraphql(mockAdmin, "{ shop { id } }", {
    maxAttempts: 4,
    baseDelayMs: 10,
    jitterMs: 0,
    maxThrottleWaitMs: 50,
    sleepFn: async (ms) => {
      sleeps.push(ms);
    },
  });

  assert.equal(attempts, 3);
  assert.equal(sleeps.length, 2);
  assert.equal(json.data.shop.id, "gid://shopify/Shop/1");
});

test("CoalescedShopTaskQueue serializes same-shop bursts while isolating different shops", async () => {
  const queue = new CoalescedShopTaskQueue();
  const executed = [];

  const runA1 = queue.enqueue("shop-a.myshopify.com", async () => {
    await new Promise((r) => setTimeout(r, 30));
    executed.push("A1");
    return "A1";
  });
  const runA2 = queue.enqueue("shop-a.myshopify.com", async () => {
    executed.push("A2");
    return "A2";
  });
  const runA3 = queue.enqueue("shop-a.myshopify.com", async () => {
    executed.push("A3");
    return "A3";
  });
  const runB1 = queue.enqueue("shop-b.myshopify.com", async () => {
    executed.push("B1");
    return "B1";
  });

  const [r1, r2, r3, rb] = await Promise.all([runA1, runA2, runA3, runB1]);

  assert.equal(r1, "A1");
  assert.equal(r2, "A3");
  assert.equal(r3, "A3");
  assert.equal(rb, "B1");
  // A2 was coalesced into A3 while A1 ran; B1 ran without waiting for A1
  assert.equal(executed.includes("A2"), false);
  assert.equal(executed.indexOf("B1") < executed.indexOf("A3"), true);
});
