import { SharedTtlCache } from "./redis.server.js";

const localFallbackLimit = Math.max(50, Number(process.env.LOCAL_CACHE_MAX_ENTRIES) || 200);

export const shopCatalogCache = new SharedTtlCache({
  prefix: "omnipromo:catalog:",
  ttlMs: 3 * 60 * 1000,
  maxEntries: localFallbackLimit,
});

export const ordersAnalyticsCache = new SharedTtlCache({
  prefix: "omnipromo:orders:",
  ttlMs: 60 * 1000,
  maxEntries: localFallbackLimit,
});

export const checkoutProfilesCache = new SharedTtlCache({
  prefix: "omnipromo:profiles:",
  ttlMs: 5 * 60 * 1000,
  maxEntries: localFallbackLimit,
});

export const activatedValidationShops = new SharedTtlCache({
  prefix: "omnipromo:validator:",
  ttlMs: 6 * 60 * 60 * 1000,
  maxEntries: Math.max(500, localFallbackLimit),
});

export const activeSubscriptionCache = new SharedTtlCache({
  prefix: "omnipromo:billing:",
  ttlMs: 5 * 60 * 1000,
  maxEntries: Math.max(500, localFallbackLimit),
});

/**
 * Invalidates cached order analytics for a shop (e.g. after order webhooks or promo changes).
 * @param {string} shopKey
 */
export async function invalidateOrdersAnalyticsCache(shopKey) {
  if (!shopKey) return;
  await ordersAnalyticsCache.delete(shopKey);
}

/**
 * Purges all cached storefront/dashboard entries for a shop (e.g. uninstall or GDPR redact).
 * @param {string} shopKey
 */
export async function purgeShopCaches(shopKey) {
  if (!shopKey) return;
  await Promise.allSettled([
    shopCatalogCache.delete(shopKey),
    ordersAnalyticsCache.delete(shopKey),
    checkoutProfilesCache.delete(shopKey),
    activatedValidationShops.delete(shopKey),
    activeSubscriptionCache.delete(shopKey),
  ]);
}
