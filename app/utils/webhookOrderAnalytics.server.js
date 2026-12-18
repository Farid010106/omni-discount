import crypto from "node:crypto";
import { stripPromoChannelPrefix } from "./promoHelpers.js";

/**
 * Extracts unique non-PII discount keys (`CODE`, `AUTO_RAW`, `AUTO_CLEAN`) from a Shopify
 * `orders/create` or `orders/cancelled` webhook payload.
 * @param {Record<string, any>} orderPayload
 * @returns {Array<{ statKey: string, kind: "CODE" | "AUTO_RAW" | "AUTO_CLEAN" }>}
 */
export function extractOrderDiscountKeys(orderPayload) {
  if (!orderPayload || typeof orderPayload !== "object") return [];
  const apps =
    (Array.isArray(orderPayload.discount_applications) && orderPayload.discount_applications) ||
    (Array.isArray(orderPayload.discountApplications?.nodes) && orderPayload.discountApplications.nodes) ||
    [];

  const seen = new Set();
  const keys = [];

  for (const app of apps) {
    if (!app || typeof app !== "object") continue;
    const type = String(app.type || app.__typename || "").toLowerCase();
    const isCode = type === "discount_code" || type === "discountcodeapplication" || Boolean(app.code);
    const isAuto = type === "automatic" || type === "automaticdiscountapplication";

    if (isCode && app.code) {
      const normalizedCode = String(app.code).trim().toUpperCase();
      const uid = `CODE:${normalizedCode}`;
      if (normalizedCode && !seen.has(uid)) {
        seen.add(uid);
        keys.push({ statKey: normalizedCode, kind: "CODE" });
      }
    } else if (isAuto && app.title) {
      const rawTitle = String(app.title).trim().toLowerCase();
      const cleanTitle = stripPromoChannelPrefix(app.title).trim().toLowerCase();
      if (rawTitle && !seen.has(`AUTO_RAW:${rawTitle}`)) {
        seen.add(`AUTO_RAW:${rawTitle}`);
        keys.push({ statKey: rawTitle, kind: "AUTO_RAW" });
      }
      if (cleanTitle && !seen.has(`AUTO_CLEAN:${cleanTitle}`)) {
        seen.add(`AUTO_CLEAN:${cleanTitle}`);
        keys.push({ statKey: cleanTitle, kind: "AUTO_CLEAN" });
      }
    }
  }

  return keys;
}

function getWebhookOrderId(orderPayload) {
  const rawId = orderPayload?.admin_graphql_api_id || orderPayload?.id || "";
  return String(rawId).trim();
}

/**
 * Idempotently records an `orders/create` discount application into `DiscountDailyStat`.
 */
export async function recordOrderCreatedAnalytics(db, shop, orderPayload) {
  const shopKey = String(shop || "").trim();
  const orderId = getWebhookOrderId(orderPayload);
  if (!db || !shopKey || !orderId) return { skipped: true, reason: "invalid_input" };
  if (orderPayload?.cancelled_at || orderPayload?.cancelledAt) {
    return { skipped: true, reason: "already_cancelled" };
  }

  const keys = extractOrderDiscountKeys(orderPayload);
  if (keys.length === 0) return { skipped: true, reason: "no_discounts" };

  return db.$transaction(async (tx) => {
    const existing = await tx.processedOrderWebhook.findUnique({
      where: {
        shop_orderId_topic: { shop: shopKey, orderId, topic: "orders/create" },
      },
    });
    if (existing) {
      return { skipped: true, reason: "duplicate_webhook" };
    }

    await tx.processedOrderWebhook.create({
      data: {
        id: crypto.randomUUID(),
        shop: shopKey,
        orderId,
        topic: "orders/create",
        discountKeysJson: JSON.stringify(keys),
      },
    });

    for (const entry of keys) {
      await tx.discountDailyStat.upsert({
        where: {
          shop_statKey_kind: {
            shop: shopKey,
            statKey: entry.statKey,
            kind: entry.kind,
          },
        },
        update: { count: { increment: 1 } },
        create: {
          shop: shopKey,
          statKey: entry.statKey,
          kind: entry.kind,
          count: 1,
        },
      });
    }

    return { skipped: false, recordedKeys: keys.length };
  });
}

/**
 * Idempotently decrements `DiscountDailyStat` when a previously recorded order is cancelled.
 */
export async function recordOrderCancelledAnalytics(db, shop, orderPayload) {
  const shopKey = String(shop || "").trim();
  const orderId = getWebhookOrderId(orderPayload);
  if (!db || !shopKey || !orderId) return { skipped: true, reason: "invalid_input" };

  return db.$transaction(async (tx) => {
    const alreadyCancelled = await tx.processedOrderWebhook.findUnique({
      where: {
        shop_orderId_topic: { shop: shopKey, orderId, topic: "orders/cancelled" },
      },
    });
    if (alreadyCancelled) {
      return { skipped: true, reason: "duplicate_webhook" };
    }

    const createdRecord = await tx.processedOrderWebhook.findUnique({
      where: {
        shop_orderId_topic: { shop: shopKey, orderId, topic: "orders/create" },
      },
    });

    let keys = [];
    if (createdRecord?.discountKeysJson) {
      try {
        keys = JSON.parse(createdRecord.discountKeysJson);
      } catch {
        keys = [];
      }
    } else {
      keys = extractOrderDiscountKeys(orderPayload);
    }

    await tx.processedOrderWebhook.create({
      data: {
        id: crypto.randomUUID(),
        shop: shopKey,
        orderId,
        topic: "orders/cancelled",
        discountKeysJson: JSON.stringify(keys),
      },
    });

    if (!createdRecord) {
      return { skipped: true, reason: "not_previously_counted" };
    }

    for (const entry of keys) {
      const current = await tx.discountDailyStat.findUnique({
        where: {
          shop_statKey_kind: {
            shop: shopKey,
            statKey: entry.statKey,
            kind: entry.kind,
          },
        },
      });
      if (current && current.count > 0) {
        await tx.discountDailyStat.update({
          where: { id: current.id },
          data: { count: Math.max(0, current.count - 1) },
        });
      }
    }

    return { skipped: false, decrementedKeys: keys.length };
  });
}

/**
 * Loads non-PII discount redemption counters stored from order webhooks.
 */
export async function loadWebhookDiscountCounts(db, shop) {
  const shopKey = String(shop || "").trim();
  const empty = {
    hasWebhookData: false,
    orderCodeCounts: {},
    orderAutoTitleCounts: {},
    orderAutoCleanTitleCounts: {},
  };
  if (!db || !shopKey) return empty;

  const [statRows, processedCount] = await Promise.all([
    db.discountDailyStat.findMany({ where: { shop: shopKey } }),
    db.processedOrderWebhook.count({ where: { shop: shopKey } }),
  ]);

  if (processedCount === 0 && statRows.length === 0) {
    return empty;
  }

  const orderCodeCounts = {};
  const orderAutoTitleCounts = {};
  const orderAutoCleanTitleCounts = {};

  for (const row of statRows) {
    if (row.kind === "CODE") {
      orderCodeCounts[row.statKey] = row.count;
    } else if (row.kind === "AUTO_RAW") {
      orderAutoTitleCounts[row.statKey] = row.count;
    } else if (row.kind === "AUTO_CLEAN") {
      orderAutoCleanTitleCounts[row.statKey] = row.count;
    }
  }

  return {
    hasWebhookData: true,
    orderCodeCounts,
    orderAutoTitleCounts,
    orderAutoCleanTitleCounts,
  };
}

/**
 * Deletes all tenant-scoped analytics and sync queue records for a shop (uninstall / GDPR redact).
 */
export async function purgeShopTenantData(db, shop) {
  const shopKey = String(shop || "").trim();
  if (!db || !shopKey) return;
  await Promise.all([
    db.discountDailyStat.deleteMany({ where: { shop: shopKey } }).catch(() => {}),
    db.processedOrderWebhook.deleteMany({ where: { shop: shopKey } }).catch(() => {}),
    db.syncJob.deleteMany({ where: { shop: shopKey } }).catch(() => {}),
  ]);
}
