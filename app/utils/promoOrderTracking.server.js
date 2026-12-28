import { stripPromoChannelPrefix } from "./promoHelpers.js";
import { executeShopifyGraphql } from "./shopifyResilience.server.js";
import { loadWebhookDiscountCounts } from "./webhookOrderAnalytics.server.js";

export const ORDERS_DISCOUNT_QUERY = `#graphql
  query GetRecentOrderDiscounts($cursor: String) {
    orders(first: 250, after: $cursor, reverse: true, query: "status:any") {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        cancelledAt
        discountApplications(first: 20) {
          nodes {
            __typename
            ... on DiscountCodeApplication {
              code
            }
            ... on AutomaticDiscountApplication {
              title
            }
          }
        }
      }
    }
  }
`;

/**
 * Classifies Shopify GraphQL errors from querying `orders`.
 * Distinguishes Protected Customer Data blocking from missing `read_orders` scope.
 * @param {Array<{message?: string, extensions?: {code?: string}}>} errors
 */
export function classifyOrdersQueryErrors(errors = []) {
  let ordersScopeMissing = false;
  let orderProtectedDataMissing = false;

  for (const err of errors) {
    const msg = String(err?.message || "").toLowerCase();
    const isDenied =
      err?.extensions?.code === "ACCESS_DENIED" ||
      msg.includes("access denied") ||
      msg.includes("not approved to access the order object") ||
      msg.includes("protected-customer-data");

    if (!isDenied) continue;

    ordersScopeMissing = true;
    if (
      msg.includes("not approved to access the order object") ||
      msg.includes("protected-customer-data") ||
      msg.includes("protected customer data")
    ) {
      orderProtectedDataMissing = true;
    }
  }

  return { ordersScopeMissing, orderProtectedDataMissing };
}

/**
 * Aggregates unique discount redemptions per non-cancelled order.
 * @param {Array<object>} orderNodes
 * @param {{ orderCodeCounts?: Record<string, number>, orderAutoTitleCounts?: Record<string, number>, orderAutoCleanTitleCounts?: Record<string, number> }} [acc]
 */
export function aggregateOrderDiscountCounts(orderNodes = [], acc = {}) {
  const orderCodeCounts = acc.orderCodeCounts || {};
  const orderAutoTitleCounts = acc.orderAutoTitleCounts || {};
  const orderAutoCleanTitleCounts = acc.orderAutoCleanTitleCounts || {};

  for (const ord of orderNodes) {
    if (!ord || ord.cancelledAt) continue;
    const apps = ord.discountApplications?.nodes || [];
    const seenCodes = new Set();
    const seenRawTitles = new Set();
    const seenCleanTitles = new Set();

    for (const app of apps) {
      if (app?.__typename === "DiscountCodeApplication" && app.code) {
        const c = String(app.code).trim().toUpperCase();
        if (c && !seenCodes.has(c)) {
          seenCodes.add(c);
          orderCodeCounts[c] = (orderCodeCounts[c] || 0) + 1;
        }
      } else if (app?.__typename === "AutomaticDiscountApplication" && app.title) {
        const rawT = String(app.title).trim().toLowerCase();
        const cleanT = stripPromoChannelPrefix(app.title).trim().toLowerCase();
        if (rawT && !seenRawTitles.has(rawT)) {
          seenRawTitles.add(rawT);
          orderAutoTitleCounts[rawT] = (orderAutoTitleCounts[rawT] || 0) + 1;
        }
        if (cleanT && !seenCleanTitles.has(cleanT)) {
          seenCleanTitles.add(cleanT);
          orderAutoCleanTitleCounts[cleanT] = (orderAutoCleanTitleCounts[cleanT] || 0) + 1;
        }
      }
    }
  }

  return { orderCodeCounts, orderAutoTitleCounts, orderAutoCleanTitleCounts };
}

/**
 * Fetches recent orders (paginated up to `maxPages`) and tallies applied codes and automatic discount titles.
 * @param {{ graphql: Function }} admin
 * @param {number} [maxPages=4]
 */
export async function fetchOrderDiscountCounts(admin, maxPages = 4) {
  const counts = {
    orderCodeCounts: {},
    orderAutoTitleCounts: {},
    orderAutoCleanTitleCounts: {},
  };
  let ordersScopeMissing = false;
  let orderProtectedDataMissing = false;
  let cursor = null;

  try {
    for (let page = 0; page < maxPages; page++) {
      const json = await executeShopifyGraphql(admin, ORDERS_DISCOUNT_QUERY, {
        variables: { cursor },
      });

      if (Array.isArray(json?.errors) && json.errors.length > 0) {
        const classified = classifyOrdersQueryErrors(json.errors);
        if (classified.ordersScopeMissing) {
          ordersScopeMissing = true;
          orderProtectedDataMissing = classified.orderProtectedDataMissing;
          break;
        }
      }

      const ordersConn = json?.data?.orders;
      const nodes = ordersConn?.nodes || [];
      aggregateOrderDiscountCounts(nodes, counts);

      if (!ordersConn?.pageInfo?.hasNextPage || !ordersConn?.pageInfo?.endCursor) {
        break;
      }
      cursor = ordersConn.pageInfo.endCursor;
    }
  } catch (err) {
    const classified = classifyOrdersQueryErrors([{ message: err?.message }]);
    if (classified.ordersScopeMissing) {
      ordersScopeMissing = true;
      orderProtectedDataMissing = classified.orderProtectedDataMissing;
    } else {
      console.warn("Orders analytics query warning:", err?.message);
    }
  }

  return {
    ...counts,
    ordersScopeMissing,
    orderProtectedDataMissing,
  };
}

/**
 * Resolves discount redemption counts from webhook-backed DB counters first (< 10ms SQL,
 * unbounded order volume during Flash Sales), falling back to GraphQL polling when no
 * webhook records exist yet for the shop.
 */
export async function resolveOrderDiscountCounts(admin, db, shop, maxPages = 4) {
  try {
    const dbStats = await loadWebhookDiscountCounts(db, shop);
    if (dbStats?.hasWebhookData) {
      return {
        orderCodeCounts: dbStats.orderCodeCounts,
        orderAutoTitleCounts: dbStats.orderAutoTitleCounts,
        orderAutoCleanTitleCounts: dbStats.orderAutoCleanTitleCounts,
        ordersScopeMissing: false,
        orderProtectedDataMissing: false,
        source: "webhook_db",
      };
    }
  } catch (err) {
    console.warn("loadWebhookDiscountCounts fallback:", err?.message || err);
  }

  const gqlStats = await fetchOrderDiscountCounts(admin, maxPages);
  return { ...gqlStats, source: "graphql_poll" };
}
