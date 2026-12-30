import { activeSubscriptionCache } from "./promoCache.server.js";
import { resolvePlanEntitlements } from "./planEntitlements.js";

export const PARTNER_API_VERSION = "2026-10";
export const DEFAULT_APP_HANDLE = "omnipromo-discounts-1";

export const ACTIVE_SUBSCRIPTION_QUERY = `
query ActiveSubscription($appId: ID!, $shopId: ID!) {
  activeSubscription(appId: $appId, shopId: $shopId) {
    billingPeriod
    cancelAtEndOfCycle
    trialEndsAt
    currentBillingCycle {
      startTime
      endTime
    }
    items {
      handle
      description
      price {
        __typename
        active
        currency
        ... on FlatRatePrice {
          amount
        }
        ... on TieredPrice {
          tiersMode
          tiers {
            upTo
            amountPerUnit
            amount
          }
        }
      }
      discount {
        amount
        percentage
        remainingDiscountCycles
      }
    }
    pendingUpdate {
      billingPeriod
      items {
        handle
      }
    }
  }
}
`;

/**
 * Enables Shopify App Pricing enforcement only when explicitly opted in via
 * `SHOPIFY_BILLING_ENABLED=true` and all required Partner API credentials exist.
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {boolean}
 */
export function isBillingEnforcementEnabled(env = process.env) {
  return (
    String(env.SHOPIFY_BILLING_ENABLED || "").trim().toLowerCase() === "true" &&
    Boolean(String(env.SHOPIFY_PARTNER_ORG_ID || "").trim()) &&
    Boolean(String(env.SHOPIFY_PARTNER_API_ACCESS_TOKEN || "").trim()) &&
    Boolean(String(env.SHOPIFY_APP_GID || "").trim())
  );
}

/**
 * Builds Shopify's hosted plan selection page URL for a store.
 * @param {string} shopDomain
 * @param {string} [appHandle]
 * @returns {string}
 */
export function buildPlanSelectionUrl(
  shopDomain,
  appHandle = process.env.SHOPIFY_APP_HANDLE || DEFAULT_APP_HANDLE,
) {
  const storeHandle = String(shopDomain || "")
    .trim()
    .replace(/\.myshopify\.com$/i, "");
  const cleanAppHandle = String(appHandle || DEFAULT_APP_HANDLE).trim();
  return `https://admin.shopify.com/store/${encodeURIComponent(storeHandle)}/charges/${encodeURIComponent(cleanAppHandle)}/pricing_plans`;
}

/**
 * Checks whether a shop has an active Shopify App Pricing subscription via the Partner API.
 * Caches confirmed active subscriptions only (never `null`) so newly approved merchants
 * are checked immediately while keeping Partner API usage under the 4 req/s limit.
 * Throws on HTTP/GraphQL errors so transient failures are never treated as missing subscriptions.
 *
 * @param {{
 *   shopDomain: string,
 *   admin: { graphql: (query: string) => Promise<{ json: () => Promise<any> }> },
 *   forceRefresh?: boolean,
 *   fetchImpl?: typeof fetch,
 *   env?: NodeJS.ProcessEnv,
 *   cache?: { get: (k: string) => Promise<any>, set: (k: string, v: any) => Promise<void> } | null,
 * }} params
 * @returns {Promise<any | null>}
 */
export async function fetchActiveSubscription({
  shopDomain,
  admin,
  forceRefresh = false,
  fetchImpl = fetch,
  env = process.env,
  cache = activeSubscriptionCache,
}) {
  const normalizedShop = String(shopDomain || "").trim().toLowerCase();
  if (!normalizedShop) {
    throw new Error("Missing shop domain for activeSubscription check");
  }

  if (!forceRefresh && cache) {
    const cached = await cache.get(normalizedShop);
    if (cached) return cached;
  }

  const partnerOrgId = String(env.SHOPIFY_PARTNER_ORG_ID || "").trim();
  const partnerToken = String(env.SHOPIFY_PARTNER_API_ACCESS_TOKEN || "").trim();
  const appId = String(env.SHOPIFY_APP_GID || "").trim();
  const apiVersion = String(env.SHOPIFY_PARTNER_API_VERSION || PARTNER_API_VERSION).trim();

  if (!partnerOrgId || !partnerToken || !appId) {
    throw new Error(
      "Missing Partner API credentials (SHOPIFY_PARTNER_ORG_ID, SHOPIFY_PARTNER_API_ACCESS_TOKEN, SHOPIFY_APP_GID)",
    );
  }

  const shopResponse = await admin.graphql(`{ shop { id } }`);
  const shopJson = await shopResponse.json();
  const shopId = shopJson?.data?.shop?.id;
  if (!shopId) {
    throw new Error(`Unable to resolve shop GID for ${normalizedShop}`);
  }

  const endpoint = `https://partners.shopify.com/${encodeURIComponent(partnerOrgId)}/api/${encodeURIComponent(apiVersion)}/graphql.json`;
  const partnerResponse = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": partnerToken,
    },
    body: JSON.stringify({
      query: ACTIVE_SUBSCRIPTION_QUERY,
      variables: { appId, shopId },
    }),
  });

  if (!partnerResponse.ok) {
    throw new Error(
      `Partner API activeSubscription request failed with status ${partnerResponse.status}`,
    );
  }

  const payload = await partnerResponse.json();
  if (Array.isArray(payload?.errors) && payload.errors.length > 0) {
    const firstMsg = payload.errors[0]?.message || "Unknown Partner API error";
    throw new Error(`Partner API activeSubscription GraphQL error: ${firstMsg}`);
  }

  const subscription = payload?.data?.activeSubscription ?? null;
  if (subscription && cache) {
    await cache.set(normalizedShop, subscription);
  }
  return subscription;
}

/**
 * Resolves the shop's active plan entitlements and hosted pricing URL.
 * When billing enforcement is disabled, grants full Pro entitlements without calling Partner API.
 *
 * @param {{
 *   shopDomain: string,
 *   admin: { graphql: (query: string) => Promise<{ json: () => Promise<any> }> },
 *   forceRefresh?: boolean,
 *   fetchImpl?: typeof fetch,
 *   env?: NodeJS.ProcessEnv,
 *   cache?: { get: (k: string) => Promise<any>, set: (k: string, v: any) => Promise<void> } | null,
 * }} params
 */
export async function resolveShopPlan({
  shopDomain,
  admin,
  forceRefresh = false,
  fetchImpl = fetch,
  env = process.env,
  cache,
}) {
  const billingEnabled = isBillingEnforcementEnabled(env);
  const planSelectionUrl = buildPlanSelectionUrl(
    shopDomain,
    env.SHOPIFY_APP_HANDLE || undefined,
  );
  if (!billingEnabled) {
    return {
      billingEnabled: false,
      subscription: null,
      planHandle: "pro-plan",
      plan: resolvePlanEntitlements("pro-plan", false),
      planSelectionUrl,
    };
  }
  const subscription = await fetchActiveSubscription({
    shopDomain,
    admin,
    forceRefresh,
    fetchImpl,
    env,
    cache,
  });
  const planHandle = subscription?.items?.[0]?.handle || (subscription ? "pro-plan" : "free-plan");
  const plan = resolvePlanEntitlements(planHandle, true);
  return { billingEnabled: true, subscription, planHandle: plan.handle, plan, planSelectionUrl };
}

/**
 * Counts active Shopify discount nodes for tier quota enforcement (only called on capped tiers).
 * @param {{ graphql: (query: string) => Promise<{ json: () => Promise<any> }> }} admin
 * @returns {Promise<number>}
 */
export async function countActiveShopifyDiscounts(admin) {
  const res = await admin.graphql(`#graphql
    query CountActiveDiscounts {
      discountNodes(first: 100, query: "status:active") {
        nodes {
          id
        }
      }
    }
  `);
  const json = await res.json();
  const nodes = json?.data?.discountNodes?.nodes;
  return Array.isArray(nodes) ? nodes.length : 0;
}
