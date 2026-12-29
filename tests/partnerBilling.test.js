import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPlanSelectionUrl,
  fetchActiveSubscription,
  isBillingEnforcementEnabled,
} from "../app/utils/partnerBilling.server.js";

function createMemoryCache() {
  const map = new Map();
  return {
    async get(key) {
      return map.get(key);
    },
    async set(key, value) {
      map.set(key, value);
    },
    size() {
      return map.size;
    },
  };
}

function createFakeAdmin(shopId = "gid://shopify/Shop/12345") {
  let calls = 0;
  return {
    get calls() {
      return calls;
    },
    async graphql() {
      calls++;
      return {
        async json() {
          return { data: { shop: { id: shopId } } };
        },
      };
    },
  };
}

test("isBillingEnforcementEnabled requires explicit opt-in and all Partner API credentials", () => {
  const base = {
    SHOPIFY_BILLING_ENABLED: "true",
    SHOPIFY_PARTNER_ORG_ID: "123456",
    SHOPIFY_PARTNER_API_ACCESS_TOKEN: "prtapi_test",
    SHOPIFY_APP_GID: "gid://shopify/App/999",
  };
  assert.equal(isBillingEnforcementEnabled(base), true);
  assert.equal(isBillingEnforcementEnabled({ ...base, SHOPIFY_BILLING_ENABLED: "false" }), false);
  assert.equal(isBillingEnforcementEnabled({ ...base, SHOPIFY_PARTNER_ORG_ID: "" }), false);
  assert.equal(isBillingEnforcementEnabled({}), false);
});

test("buildPlanSelectionUrl strips .myshopify.com and builds hosted Shopify plan URL", () => {
  assert.equal(
    buildPlanSelectionUrl("americantouristerdemo.myshopify.com", "omnipromo-discounts"),
    "https://admin.shopify.com/store/americantouristerdemo/charges/omnipromo-discounts/pricing_plans",
  );
  assert.equal(
    buildPlanSelectionUrl("cool-shop.myshopify.com"),
    "https://admin.shopify.com/store/cool-shop/charges/omnipromo-discounts-1/pricing_plans",
  );
});

test("fetchActiveSubscription caches confirmed subscriptions and skips caching null", async () => {
  const env = {
    SHOPIFY_PARTNER_ORG_ID: "123456",
    SHOPIFY_PARTNER_API_ACCESS_TOKEN: "prtapi_test",
    SHOPIFY_APP_GID: "gid://shopify/App/999",
  };
  const cache = createMemoryCache();
  const admin = createFakeAdmin();
  let fetchCalls = 0;

  const mockNullFetch = async () => {
    fetchCalls++;
    return {
      ok: true,
      async json() {
        return { data: { activeSubscription: null } };
      },
    };
  };

  const first = await fetchActiveSubscription({
    shopDomain: "trial-shop.myshopify.com",
    admin,
    fetchImpl: mockNullFetch,
    env,
    cache,
  });
  assert.equal(first, null);
  assert.equal(cache.size(), 0);
  assert.equal(fetchCalls, 1);

  const mockActiveFetch = async () => {
    fetchCalls++;
    return {
      ok: true,
      async json() {
        return {
          data: {
            activeSubscription: {
              billingPeriod: "MONTHLY",
              trialEndsAt: null,
              items: [{ handle: "pro-monthly" }],
            },
          },
        };
      },
    };
  };

  const second = await fetchActiveSubscription({
    shopDomain: "trial-shop.myshopify.com",
    admin,
    fetchImpl: mockActiveFetch,
    env,
    cache,
  });
  assert.equal(second?.items?.[0]?.handle, "pro-monthly");
  assert.equal(cache.size(), 1);
  assert.equal(fetchCalls, 2);

  // Cached hit avoids both Partner API and Admin GraphQL calls
  const third = await fetchActiveSubscription({
    shopDomain: "trial-shop.myshopify.com",
    admin,
    fetchImpl: mockNullFetch,
    env,
    cache,
  });
  assert.equal(third?.items?.[0]?.handle, "pro-monthly");
  assert.equal(fetchCalls, 2);
  assert.equal(admin.calls, 2);

  // forceRefresh bypasses cache
  const fourth = await fetchActiveSubscription({
    shopDomain: "trial-shop.myshopify.com",
    admin,
    forceRefresh: true,
    fetchImpl: mockActiveFetch,
    env,
    cache,
  });
  assert.equal(fourth?.billingPeriod, "MONTHLY");
  assert.equal(fetchCalls, 3);
});

test("fetchActiveSubscription throws on HTTP 429 and GraphQL errors instead of returning null", async () => {
  const env = {
    SHOPIFY_PARTNER_ORG_ID: "123456",
    SHOPIFY_PARTNER_API_ACCESS_TOKEN: "prtapi_test",
    SHOPIFY_APP_GID: "gid://shopify/App/999",
  };
  const admin = createFakeAdmin();

  await assert.rejects(
    () =>
      fetchActiveSubscription({
        shopDomain: "busy-shop.myshopify.com",
        admin,
        fetchImpl: async () => ({ ok: false, status: 429 }),
        env,
        cache: createMemoryCache(),
      }),
    /status 429/,
  );

  await assert.rejects(
    () =>
      fetchActiveSubscription({
        shopDomain: "err-shop.myshopify.com",
        admin,
        fetchImpl: async () => ({
          ok: true,
          async json() {
            return { errors: [{ message: "Internal error" }] };
          },
        }),
        env,
        cache: createMemoryCache(),
      }),
    /Internal error/,
  );
});
