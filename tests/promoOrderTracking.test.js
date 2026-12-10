import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyOrdersQueryErrors,
  aggregateOrderDiscountCounts,
  fetchOrderDiscountCounts,
} from "../app/utils/promoOrderTracking.server.js";

test("classifyOrdersQueryErrors detects Protected Customer Data vs missing read_orders scope", () => {
  const pcd = classifyOrdersQueryErrors([
    {
      message:
        "This app is not approved to access the Order object. See https://shopify.dev/docs/apps/launch/protected-customer-data for more details.",
      extensions: { code: "ACCESS_DENIED" },
    },
  ]);
  assert.deepEqual(pcd, {
    ordersScopeMissing: true,
    orderProtectedDataMissing: true,
  });

  const scopeOnly = classifyOrdersQueryErrors([
    {
      message: "Access denied for orders field.",
      extensions: { code: "ACCESS_DENIED" },
    },
  ]);
  assert.deepEqual(scopeOnly, {
    ordersScopeMissing: true,
    orderProtectedDataMissing: false,
  });
});

test("aggregateOrderDiscountCounts ignores cancelled orders and tallies unique codes/titles per order", () => {
  const counts = aggregateOrderDiscountCounts([
    {
      id: "gid://shopify/Order/1",
      cancelledAt: null,
      discountApplications: {
        nodes: [
          { __typename: "DiscountCodeApplication", code: " save20 " },
          { __typename: "DiscountCodeApplication", code: "SAVE20" },
          { __typename: "AutomaticDiscountApplication", title: "[🌐 All Channels] Tiered Multi-Buy Savings 30% OFF" },
        ],
      },
    },
    {
      id: "gid://shopify/Order/2",
      cancelledAt: "2026-12-10T01:00:00Z",
      discountApplications: {
        nodes: [
          { __typename: "AutomaticDiscountApplication", title: "[🌐 All Channels] Tiered Multi-Buy Savings 30% OFF" },
        ],
      },
    },
  ]);

  assert.equal(counts.orderCodeCounts.SAVE20, 1);
  assert.equal(counts.orderAutoTitleCounts["[🌐 all channels] tiered multi-buy savings 30% off"], 1);
  assert.equal(counts.orderAutoCleanTitleCounts["tiered multi-buy savings 30% off"], 1);
});

test("fetchOrderDiscountCounts paginates across multiple pages", async () => {
  let calls = 0;
  const mockAdmin = {
    async graphql(_query, { variables }) {
      calls++;
      if (!variables.cursor) {
        return {
          async json() {
            return {
              data: {
                orders: {
                  pageInfo: { hasNextPage: true, endCursor: "cursor-2" },
                  nodes: [
                    {
                      id: "gid://shopify/Order/10",
                      cancelledAt: null,
                      discountApplications: {
                        nodes: [
                          { __typename: "AutomaticDiscountApplication", title: "[🌐 All Channels] Tiered Multi-Buy Savings 30% OFF" },
                        ],
                      },
                    },
                  ],
                },
              },
            };
          },
        };
      }
      return {
        async json() {
          return {
            data: {
              orders: {
                pageInfo: { hasNextPage: false, endCursor: null },
                nodes: [
                  {
                    id: "gid://shopify/Order/11",
                    cancelledAt: null,
                    discountApplications: {
                      nodes: [
                        { __typename: "AutomaticDiscountApplication", title: "[🌐 All Channels] Tiered Multi-Buy Savings 30% OFF" },
                        { __typename: "DiscountCodeApplication", code: "ATWEB10" },
                      ],
                    },
                  },
                ],
              },
            },
          };
        },
      };
    },
  };

  const result = await fetchOrderDiscountCounts(mockAdmin, 4);
  assert.equal(calls, 2);
  assert.equal(result.ordersScopeMissing, false);
  assert.equal(result.orderProtectedDataMissing, false);
  assert.equal(result.orderAutoCleanTitleCounts["tiered multi-buy savings 30% off"], 2);
  assert.equal(result.orderCodeCounts.ATWEB10, 1);
});
