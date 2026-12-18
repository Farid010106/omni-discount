import test from "node:test";
import assert from "node:assert/strict";
import {
  extractOrderDiscountKeys,
  recordOrderCreatedAnalytics,
  recordOrderCancelledAnalytics,
  loadWebhookDiscountCounts,
  purgeShopTenantData,
} from "../app/utils/webhookOrderAnalytics.server.js";

function createInMemoryAnalyticsDb() {
  const stats = [];
  const processed = [];
  const syncJobs = [];
  let nextStatId = 1;

  const tx = {
    processedOrderWebhook: {
      async findUnique({ where: { shop_orderId_topic } }) {
        return (
          processed.find(
            (r) =>
              r.shop === shop_orderId_topic.shop &&
              r.orderId === shop_orderId_topic.orderId &&
              r.topic === shop_orderId_topic.topic,
          ) || null
        );
      },
      async create({ data }) {
        const rec = { ...data, processedAt: new Date() };
        processed.push(rec);
        return rec;
      },
      async count({ where }) {
        return processed.filter((r) => r.shop === where.shop).length;
      },
      async deleteMany({ where }) {
        for (let i = processed.length - 1; i >= 0; i--) {
          if (processed[i].shop === where.shop) processed.splice(i, 1);
        }
      },
    },
    discountDailyStat: {
      async findUnique({ where: { shop_statKey_kind } }) {
        return (
          stats.find(
            (s) =>
              s.shop === shop_statKey_kind.shop &&
              s.statKey === shop_statKey_kind.statKey &&
              s.kind === shop_statKey_kind.kind,
          ) || null
        );
      },
      async findMany({ where }) {
        return stats.filter((s) => s.shop === where.shop);
      },
      async upsert({ where: { shop_statKey_kind }, update, create }) {
        const existing = await this.findUnique({ where: { shop_statKey_kind } });
        if (existing) {
          existing.count += update.count.increment;
          return existing;
        }
        const row = { id: nextStatId++, ...create };
        stats.push(row);
        return row;
      },
      async update({ where: { id }, data }) {
        const row = stats.find((s) => s.id === id);
        if (row) row.count = data.count;
        return row;
      },
      async deleteMany({ where }) {
        for (let i = stats.length - 1; i >= 0; i--) {
          if (stats[i].shop === where.shop) stats.splice(i, 1);
        }
      },
    },
    syncJob: {
      async deleteMany({ where }) {
        for (let i = syncJobs.length - 1; i >= 0; i--) {
          if (syncJobs[i].shop === where.shop) syncJobs.splice(i, 1);
        }
      },
    },
    async $transaction(fn) {
      return fn(tx);
    },
  };

  return tx;
}

test("extractOrderDiscountKeys normalizes and deduplicates codes and automatic titles", () => {
  const keys = extractOrderDiscountKeys({
    id: 1001,
    discount_applications: [
      { type: "discount_code", code: " promo423 " },
      { type: "discount_code", code: "PROMO423" },
      { type: "automatic", title: "[📱 Mobile App] Flash 15% OFF" },
    ],
  });

  assert.deepEqual(keys, [
    { statKey: "PROMO423", kind: "CODE" },
    { statKey: "[📱 mobile app] flash 15% off", kind: "AUTO_RAW" },
    { statKey: "flash 15% off", kind: "AUTO_CLEAN" },
  ]);
});

test("recordOrderCreatedAnalytics & recordOrderCancelledAnalytics are idempotent and non-negative", async () => {
  const db = createInMemoryAnalyticsDb();
  const shop = "gtech-indonesia.myshopify.com";
  const order = {
    admin_graphql_api_id: "gid://shopify/Order/5001",
    discount_applications: [
      { type: "discount_code", code: "PROMO423" },
      { type: "automatic", title: "[🌐 All Channels] Flash Deal" },
    ],
  };

  const first = await recordOrderCreatedAnalytics(db, shop, order);
  const dup = await recordOrderCreatedAnalytics(db, shop, order);
  assert.equal(first.skipped, false);
  assert.equal(dup.skipped, true);

  let loaded = await loadWebhookDiscountCounts(db, shop);
  assert.equal(loaded.hasWebhookData, true);
  assert.equal(loaded.orderCodeCounts.PROMO423, 1);
  assert.equal(loaded.orderAutoCleanTitleCounts["flash deal"], 1);

  const cancelled = await recordOrderCancelledAnalytics(db, shop, order);
  const cancelledDup = await recordOrderCancelledAnalytics(db, shop, order);
  assert.equal(cancelled.skipped, false);
  assert.equal(cancelledDup.skipped, true);

  loaded = await loadWebhookDiscountCounts(db, shop);
  assert.equal(loaded.orderCodeCounts.PROMO423, 0);
  assert.equal(loaded.orderAutoCleanTitleCounts["flash deal"], 0);

  await purgeShopTenantData(db, shop);
  loaded = await loadWebhookDiscountCounts(db, shop);
  assert.equal(loaded.hasWebhookData, false);
});
