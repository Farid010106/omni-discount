import { useState, useEffect, useMemo, useRef } from "react";
import { useFetcher, useLoaderData, useOutletContext, useRevalidator } from "react-router";
import { useAppBridge, SaveBar } from "@shopify/app-bridge-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { PromoWidgetEditor } from "../components/PromoWidgetEditor";
import { PromoSecondaryViews } from "../components/PromoSecondaryViews";
import {
  isBxgyTemplate,
  FreeGiftBogoCatalogSection,
  FreeGiftBogoFormSection,
  FreeGiftCheckoutCampaignUrlCard,
  FreeGiftCheckoutSidebar,
} from "../components/FreeGiftBogoSection";
import { stripPromoChannelPrefix, buildBxgyData, formatDiscountDisplayValues, compareDiscounts, I18N } from "../utils/promoHelpers";
import { PromoSortMenu } from "../components/PromoSortMenu";
import {
  syncProductDiscountMetafield,
  syncShopGlobalDiscountMetafield,
  getThemeSyncPaths,
  enqueueStorefrontSync,
  bulkAddShopifyRedeemCodes,
  ensureChannelValidatorActive,
} from "../utils/promoStorefrontSync.server";
import { executeShopifyGraphql, runWithConcurrency } from "../utils/shopifyResilience.server";
import {
  shopCatalogCache,
  ordersAnalyticsCache,
  checkoutProfilesCache,
} from "../utils/promoCache.server";
import { resolveOrderDiscountCounts } from "../utils/promoOrderTracking.server";
import {
  countActiveShopifyDiscounts,
  resolveShopPlan,
} from "../utils/partnerBilling.server";
import {
  PLAN_ENTITLEMENTS,
  canActivateMorePromos,
  canUseChannelRestriction,
  canUseTemplate,
  requiredPlanForTemplate,
  resolvePlanEntitlements,
} from "../utils/planEntitlements";
import db from "../db.server";

export { stripPromoChannelPrefix };

export const loader = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  const shopKey = session?.shop || "_default";
  const [cachedEntry, cachedProfiles, cachedOrdersStats] = await Promise.all([
    shopCatalogCache.get(shopKey),
    checkoutProfilesCache.get(shopKey),
    ordersAnalyticsCache.get(shopKey),
  ]);
  const isProductsCached = Boolean(cachedEntry);

  const queryDiscountsOnly = `#graphql
    query GetDiscountsFast {
      shop {
        name
        currencyCode
        myshopifyDomain
        displayConfigMeta: metafield(namespace: "omnipromo", key: "display_config") {
          value
        }
      }
      codeDiscountNodes(first: 50, reverse: true) {
        nodes {
          id
          metafield(namespace: "custom", key: "discount_mode") {
            value
          }
          channelMeta: metafield(namespace: "custom", key: "channel") {
            value
          }
          giftAddMeta: metafield(namespace: "custom", key: "gift_add_method") {
            value
          }
          bxgyValueMeta: metafield(namespace: "custom", key: "bxgy_value_config") {
            value
          }
          checkoutExtMeta: metafield(namespace: "custom", key: "checkout_extension_id") {
            value
          }
          promoTemplateMeta: metafield(namespace: "custom", key: "promo_template") {
            value
          }
          codeDiscount {
            __typename
            ... on DiscountCodeBasic {
              title
              status
              startsAt
              createdAt
              endsAt
              asyncUsageCount
              usageLimit
              appliesOncePerCustomer
              codes(first: 10) {
                nodes {
                  code
                }
              }
              customerGets {
                value {
                  ... on DiscountPercentage {
                    percentage
                  }
                  ... on DiscountAmount {
                    amount {
                      amount
                      currencyCode
                    }
                  }
                }
                items {
                  ... on AllDiscountItems {
                    allItems
                  }
                  ... on DiscountProducts {
                    products(first: 20) {
                      nodes {
                        id
                        title
                      }
                    }
                  }
                }
              }
              minimumRequirement {
                ... on DiscountMinimumQuantity {
                  greaterThanOrEqualToQuantity
                }
                ... on DiscountMinimumSubtotal {
                  greaterThanOrEqualToSubtotal {
                    amount
                    currencyCode
                  }
                }
              }
            }
            ... on DiscountCodeBxgy {
              title
              status
              startsAt
              createdAt
              endsAt
              asyncUsageCount
              usageLimit
              appliesOncePerCustomer
              codes(first: 10) {
                nodes {
                  code
                }
              }
              customerBuys {
                value {
                  ... on DiscountQuantity {
                    quantity
                  }
                  ... on DiscountPurchaseAmount {
                    amount
                  }
                }
                items {
                  ... on DiscountProducts {
                    products(first: 50) {
                      nodes {
                        id
                        title
                      }
                    }
                  }
                }
              }
              customerGets {
                value {
                  ... on DiscountOnQuantity {
                    quantity {
                      quantity
                    }
                    effect {
                      ... on DiscountPercentage {
                        percentage
                      }
                      ... on DiscountAmount {
                        amount {
                          amount
                          currencyCode
                        }
                      }
                    }
                  }
                }
                items {
                  ... on DiscountProducts {
                    products(first: 20) {
                      nodes {
                        id
                        title
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
      automaticDiscountNodes: discountNodes(first: 50, reverse: true, query: "method:automatic") {
        nodes {
          id
          metafield(namespace: "custom", key: "discount_mode") {
            value
          }
          channelMeta: metafield(namespace: "custom", key: "channel") {
            value
          }
          giftAddMeta: metafield(namespace: "custom", key: "gift_add_method") {
            value
          }
          bxgyValueMeta: metafield(namespace: "custom", key: "bxgy_value_config") {
            value
          }
          checkoutExtMeta: metafield(namespace: "custom", key: "checkout_extension_id") {
            value
          }
          promoTemplateMeta: metafield(namespace: "custom", key: "promo_template") {
            value
          }
          channelConfigMeta: metafield(namespace: "custom", key: "channel_config") {
            value
          }
          discount {
            __typename
            ... on DiscountAutomaticApp {
              title
              status
              startsAt
              createdAt
              endsAt
              asyncUsageCount
              discountClasses
            }
            ... on DiscountAutomaticBasic {
              title
              status
              startsAt
              createdAt
              endsAt
              asyncUsageCount
              customerGets {
                value {
                  ... on DiscountPercentage {
                    percentage
                  }
                  ... on DiscountAmount {
                    amount {
                      amount
                      currencyCode
                    }
                  }
                }
                items {
                  ... on AllDiscountItems {
                    allItems
                  }
                  ... on DiscountProducts {
                    products(first: 20) {
                      nodes {
                        id
                        title
                      }
                    }
                  }
                }
              }
              minimumRequirement {
                ... on DiscountMinimumQuantity {
                  greaterThanOrEqualToQuantity
                }
                ... on DiscountMinimumSubtotal {
                  greaterThanOrEqualToSubtotal {
                    amount
                    currencyCode
                  }
                }
              }
            }
            ... on DiscountAutomaticBxgy {
              title
              status
              startsAt
              createdAt
              endsAt
              asyncUsageCount
              usesPerOrderLimit
              customerBuys {
                value {
                  ... on DiscountQuantity {
                    quantity
                  }
                  ... on DiscountPurchaseAmount {
                    amount
                  }
                }
                items {
                  ... on DiscountProducts {
                    products(first: 50) {
                      nodes {
                        id
                        title
                      }
                    }
                  }
                }
              }
              customerGets {
                value {
                  ... on DiscountOnQuantity {
                    quantity {
                      quantity
                    }
                    effect {
                      ... on DiscountPercentage {
                        percentage
                      }
                      ... on DiscountAmount {
                        amount {
                          amount
                          currencyCode
                        }
                      }
                    }
                  }
                }
                items {
                  ... on DiscountProducts {
                    products(first: 20) {
                      nodes {
                        id
                        title
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  `;

  const query = `#graphql
    query GetProductsAndDiscounts {
      shop {
        name
        currencyCode
        myshopifyDomain
        displayConfigMeta: metafield(namespace: "omnipromo", key: "display_config") {
          value
        }
      }
      collections(first: 25) {
        nodes {
          id
          title
          handle
        }
      }
      products(first: 250) {
        nodes {
          id
          title
          handle
          status
          featuredImage {
            url
          }
          variants(first: 10) {
            nodes {
              id
              price
              availableForSale
            }
          }
        }
      }
      codeDiscountNodes(first: 50, reverse: true) {
        nodes {
          id
          metafield(namespace: "custom", key: "discount_mode") {
            value
          }
          channelMeta: metafield(namespace: "custom", key: "channel") {
            value
          }
          giftAddMeta: metafield(namespace: "custom", key: "gift_add_method") {
            value
          }
          bxgyValueMeta: metafield(namespace: "custom", key: "bxgy_value_config") {
            value
          }
          checkoutExtMeta: metafield(namespace: "custom", key: "checkout_extension_id") {
            value
          }
          promoTemplateMeta: metafield(namespace: "custom", key: "promo_template") {
            value
          }
          codeDiscount {
            __typename
            ... on DiscountCodeBasic {
              title
              status
              startsAt
              createdAt
              endsAt
              asyncUsageCount
              usageLimit
              appliesOncePerCustomer
              codes(first: 10) {
                nodes {
                  code
                }
              }
              customerGets {
                value {
                  ... on DiscountPercentage {
                    percentage
                  }
                  ... on DiscountAmount {
                    amount {
                      amount
                      currencyCode
                    }
                  }
                }
                items {
                  ... on AllDiscountItems {
                    allItems
                  }
                  ... on DiscountProducts {
                    products(first: 20) {
                      nodes {
                        id
                        title
                      }
                    }
                  }
                }
              }
              minimumRequirement {
                ... on DiscountMinimumQuantity {
                  greaterThanOrEqualToQuantity
                }
                ... on DiscountMinimumSubtotal {
                  greaterThanOrEqualToSubtotal {
                    amount
                    currencyCode
                  }
                }
              }
            }
            ... on DiscountCodeBxgy {
              title
              status
              startsAt
              createdAt
              endsAt
              asyncUsageCount
              usageLimit
              appliesOncePerCustomer
              codes(first: 10) {
                nodes {
                  code
                }
              }
              customerBuys {
                value {
                  ... on DiscountQuantity {
                    quantity
                  }
                  ... on DiscountPurchaseAmount {
                    amount
                  }
                }
                items {
                  ... on DiscountProducts {
                    products(first: 50) {
                      nodes {
                        id
                        title
                      }
                    }
                  }
                }
              }
              customerGets {
                value {
                  ... on DiscountOnQuantity {
                    quantity {
                      quantity
                    }
                    effect {
                      ... on DiscountPercentage {
                        percentage
                      }
                      ... on DiscountAmount {
                        amount {
                          amount
                          currencyCode
                        }
                      }
                    }
                  }
                }
                items {
                  ... on DiscountProducts {
                    products(first: 20) {
                      nodes {
                        id
                        title
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
      automaticDiscountNodes: discountNodes(first: 50, reverse: true, query: "method:automatic") {
        nodes {
          id
          metafield(namespace: "custom", key: "discount_mode") {
            value
          }
          channelMeta: metafield(namespace: "custom", key: "channel") {
            value
          }
          giftAddMeta: metafield(namespace: "custom", key: "gift_add_method") {
            value
          }
          bxgyValueMeta: metafield(namespace: "custom", key: "bxgy_value_config") {
            value
          }
          checkoutExtMeta: metafield(namespace: "custom", key: "checkout_extension_id") {
            value
          }
          promoTemplateMeta: metafield(namespace: "custom", key: "promo_template") {
            value
          }
          channelConfigMeta: metafield(namespace: "custom", key: "channel_config") {
            value
          }
          discount {
            __typename
            ... on DiscountAutomaticApp {
              title
              status
              startsAt
              createdAt
              endsAt
              asyncUsageCount
              discountClasses
            }
            ... on DiscountAutomaticBasic {
              title
              status
              startsAt
              createdAt
              endsAt
              asyncUsageCount
              customerGets {
                value {
                  ... on DiscountPercentage {
                    percentage
                  }
                  ... on DiscountAmount {
                    amount {
                      amount
                      currencyCode
                    }
                  }
                }
                items {
                  ... on AllDiscountItems {
                    allItems
                  }
                  ... on DiscountProducts {
                    products(first: 20) {
                      nodes {
                        id
                        title
                      }
                    }
                  }
                }
              }
              minimumRequirement {
                ... on DiscountMinimumQuantity {
                  greaterThanOrEqualToQuantity
                }
                ... on DiscountMinimumSubtotal {
                  greaterThanOrEqualToSubtotal {
                    amount
                    currencyCode
                  }
                }
              }
            }
            ... on DiscountAutomaticBxgy {
              title
              status
              startsAt
              createdAt
              endsAt
              asyncUsageCount
              usesPerOrderLimit
              customerBuys {
                value {
                  ... on DiscountQuantity {
                    quantity
                  }
                  ... on DiscountPurchaseAmount {
                    amount
                  }
                }
                items {
                  ... on DiscountProducts {
                    products(first: 50) {
                      nodes {
                        id
                        title
                      }
                    }
                  }
                }
              }
              customerGets {
                value {
                  ... on DiscountOnQuantity {
                    quantity {
                      quantity
                    }
                    effect {
                      ... on DiscountPercentage {
                        percentage
                      }
                      ... on DiscountAmount {
                        amount {
                          amount
                          currencyCode
                        }
                      }
                    }
                  }
                }
                items {
                  ... on DiscountProducts {
                    products(first: 20) {
                      nodes {
                        id
                        title
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  `;

  let products = [];
  let collections = [];
  let discounts = [];
  let shop = { name: "Store", currencyCode: "IDR", myshopifyDomain: shopKey !== "_default" ? shopKey : "" };
  let displayConfig = null;
  let ordersScopeMissing = false;
  let orderProtectedDataMissing = false;
  let totalStoreOrders = null;
  let checkoutProfiles = [];

  // Query recent Shopify Orders (paginated), total order count, and Checkout Profiles in parallel with discounts
  const activeQuery = isProductsCached ? queryDiscountsOnly : query;

  const checkoutProfilesPromise = cachedProfiles
    ? Promise.resolve(cachedProfiles)
    : executeShopifyGraphql(
      admin,
      `#graphql
          query GetCheckoutProfilesForFreeGift {
            checkoutProfiles(first: 15) {
              nodes {
                id
                name
                isPublished
              }
            }
            ordersCount(limit: null) {
              count
            }
          }
        `,
    )
      .then(async (resJson) => {
        await checkoutProfilesCache.set(shopKey, resJson);
        return resJson;
      })
      .catch(() => ({ data: { checkoutProfiles: { nodes: [] } } }));

  const ordersPromise = cachedOrdersStats
    ? Promise.resolve(cachedOrdersStats)
    : resolveOrderDiscountCounts(admin, db, shopKey).then(async (stats) => {
      if (stats && !stats.ordersScopeMissing) {
        await ordersAnalyticsCache.set(shopKey, stats);
      }
      return stats;
    });
  const validationPromise = ensureChannelValidatorActive(admin, shopKey).catch(() => ({ active: false }));
  const mainQueryPromise = executeShopifyGraphql(admin, activeQuery).catch((err) => {
    console.warn("Main discounts GraphQL query failed:", err?.message);
    return null;
  });

  const [ordersStats, profilesJson, , data] = await Promise.all([
    ordersPromise,
    checkoutProfilesPromise,
    validationPromise,
    mainQueryPromise,
  ]);

  const {
    orderCodeCounts = {},
    orderAutoTitleCounts = {},
    orderAutoCleanTitleCounts = {},
  } = ordersStats || {};
  ordersScopeMissing = Boolean(ordersStats?.ordersScopeMissing);
  orderProtectedDataMissing = Boolean(ordersStats?.orderProtectedDataMissing);

  try {
    const profileNodes = profilesJson?.data?.checkoutProfiles?.nodes || [];
    if (Array.isArray(profileNodes)) {
      checkoutProfiles = profileNodes.map((p) => ({
        id: p.id,
        numericId: String(p.id || "").split("/").pop(),
        name: p.name || "Checkout Profile",
        isPublished: Boolean(p.isPublished),
      }));
    }
    const rawCount = profilesJson?.data?.ordersCount?.count;
    if (typeof rawCount === "number") {
      totalStoreOrders = rawCount;
    }
  } catch (profErr) {
    console.warn("Checkout profiles query warning:", profErr?.message);
  }

  try {
    const safeData = data || {};
    if (Array.isArray(safeData.errors) && safeData.errors.length > 0) {
      console.warn("[loader] Main GraphQL warnings:", JSON.stringify(safeData.errors));
    }
    if (safeData.data) {
      const rawDisplayCfg = safeData.data.shop?.displayConfigMeta?.value;
      if (rawDisplayCfg) {
        try {
          displayConfig = JSON.parse(rawDisplayCfg);
        } catch (e) { }
      }
      if (!isProductsCached) {
        shop = safeData.data.shop || shop;
        collections = (safeData.data.collections?.nodes || []).map((c) => ({
          id: c.id,
          title: c.title,
          handle: c.handle,
        }));
        products = (safeData.data.products?.nodes || []).map((p) => {
          const availVar = (p.variants?.nodes || []).find((v) => v.availableForSale) || p.variants?.nodes?.[0];
          return {
            id: p.id,
            title: p.title,
            handle: p.handle,
            status: p.status || "ACTIVE",
            availableForSale: Boolean(availVar?.availableForSale) && (p.status || "ACTIVE") === "ACTIVE",
            imageUrl: p.featuredImage?.url || null,
            price: availVar?.price || "0",
            variantId: availVar?.id ? availVar.id.replace("gid://shopify/ProductVariant/", "") : "",
            variantCount: p.variants?.nodes?.length || 1,
          };
        });
        await shopCatalogCache.set(shopKey, {
          shop,
          collections,
          products,
        });
      } else {
        shop = safeData.data.shop || cachedEntry?.shop || shop;
        collections = cachedEntry?.collections || [];
        products = cachedEntry?.products || [];
      }

      // Parse Code Discounts
      const codeDiscounts = (safeData.data.codeDiscountNodes?.nodes || [])
        .filter((node) => node.codeDiscount)
        .map((node) => {
          const disc = node.codeDiscount;
          const codeNode = disc.codes?.nodes?.[0];
          const rawTitle = disc.title || "";

          let channel = node.channelMeta?.value || "all";
          if (!node.channelMeta?.value) {
            if (rawTitle.includes("Mobile App") || rawTitle.includes("mobile") || rawTitle.includes("MOBILE")) {
              channel = "mobile";
            } else if (rawTitle.includes("Web Only") || rawTitle.includes("website") || rawTitle.includes("web")) {
              channel = "web";
            }
          }

          const isBxgyNode = Boolean(disc.customerBuys || disc.customerGets?.value?.effect);
          const { valueText, discountType, targetProducts, isAllItems, promoType } = formatDiscountDisplayValues(disc, node, isBxgyNode, rawTitle);

          let minReqText = "";
          let minQty = 1;
          let minReqType = "none";
          let minReqValue = "0";
          const minReq = disc.minimumRequirement;
          if (isBxgyNode) {
            const buyAmt = disc.customerBuys?.value?.amount;
            const buyQty = disc.customerBuys?.value?.quantity;
            if (buyAmt) {
              minReqType = "subtotal";
              minReqValue = String(buyAmt);
              minReqText = `Shop $${Number(buyAmt).toLocaleString("en-US")}`;
            } else if (buyQty) {
              minQty = parseInt(buyQty, 10);
              minReqType = "quantity";
              minReqValue = String(minQty);
              minReqText = `Buy ${minQty} item`;
            }
          } else if (minReq?.greaterThanOrEqualToQuantity) {
            minQty = parseInt(minReq.greaterThanOrEqualToQuantity, 10);
            minReqText = `Min. ${minQty} items`;
            minReqType = "quantity";
            minReqValue = minQty.toString();
          } else if (minReq?.greaterThanOrEqualToSubtotal?.amount) {
            const amt = parseFloat(minReq.greaterThanOrEqualToSubtotal.amount);
            minReqText = `Min. Rp ${amt.toLocaleString("id-ID")}`;
            minReqType = "subtotal";
            minReqValue = amt.toString();
          } else if (promoType === "Tiered Discount") {
            minQty = 2;
            minReqText = "Min. 2 items (Tiered)";
            minReqType = "quantity";
            minReqValue = "2";
          }

          const bxgyData = isBxgyNode ? buildBxgyData(disc, node, false) : null;

          const discountMode = node.metafield?.value || "live";
          const effectiveStatus = (disc.status === "ACTIVE" && discountMode === "test") ? "TEST_MODE" : disc.status;
          const allCodes = (disc.codes?.nodes || []).map((c) => String(c?.code || "").trim().toUpperCase()).filter(Boolean);
          const realCodeCount = allCodes.reduce((sum, c) => sum + (orderCodeCounts[c] || 0), 0);

          return {
            id: node.id,
            isAutomatic: false,
            isBxgy: isBxgyNode,
            bxgyData,
            code: codeNode?.code || "NO_CODE",
            title: rawTitle,
            cleanTitle: stripPromoChannelPrefix(rawTitle),
            channel: channel,
            value: valueText,
            promoType: promoType,
            discountType: discountType,
            isAllItems: isAllItems,
            targetProducts: targetProducts,
            status: effectiveStatus,
            mode: discountMode,
            checkoutExtensionId: node.checkoutExtMeta?.value || (node.id ? String(node.id).split("/").pop().slice(-5) : ""),
            redeemed: Math.max(disc.asyncUsageCount || 0, realCodeCount),
            createdAtRaw: disc.createdAt || disc.startsAt || null,
            startsAtRaw: disc.startsAt || null,
            createdAt: disc.createdAt ? new Date(disc.createdAt).toLocaleDateString("id-ID") : (disc.startsAt ? new Date(disc.startsAt).toLocaleDateString("id-ID") : "-"),
            startsAt: disc.startsAt ? new Date(disc.startsAt).toLocaleDateString("id-ID") : "-",
            minReqText,
            minQty,
            minReqType,
            minReqValue,
            usageLimit: disc.usageLimit || null,
            appliesOncePerCustomer: Boolean(disc.appliesOncePerCustomer),
          };
        });

      // Parse Automatic Discounts (supports DiscountAutomaticApp, DiscountAutomaticBasic, DiscountAutomaticBxgy)
      const autoDiscounts = (data.data.automaticDiscountNodes?.nodes || [])
        .map((node) => ({ ...node, automaticDiscount: node.discount || node.automaticDiscount }))
        .filter((node) => node.automaticDiscount)
        .map((node) => {
          const disc = node.automaticDiscount;
          const rawTitle = disc.title || "";

          let channel = node.channelMeta?.value || "all";
          if (!node.channelMeta?.value) {
            if (rawTitle.includes("Mobile App") || rawTitle.includes("mobile") || rawTitle.includes("MOBILE")) {
              channel = "mobile";
            } else if (rawTitle.includes("Web Only") || rawTitle.includes("website") || rawTitle.includes("web")) {
              channel = "web";
            }
          }

          const isBxgyNode = Boolean(disc.customerBuys || disc.customerGets?.value?.effect);
          const { valueText, discountType, targetProducts, isAllItems, promoType } = formatDiscountDisplayValues(disc, node, isBxgyNode, rawTitle);

          let autoMinReqText = "";
          let autoMinQty = 1;
          let autoMinReqType = "none";
          let autoMinReqValue = "0";
          const autoMinReq = disc.minimumRequirement;
          if (disc.__typename === "DiscountAutomaticApp" && node?.channelConfigMeta?.value) {
            try {
              const appCfg = JSON.parse(node.channelConfigMeta.value);
              if (appCfg?.minRequirementType === "quantity" && Number(appCfg.minRequirementValue) > 0) {
                autoMinQty = parseInt(appCfg.minRequirementValue, 10);
                autoMinReqText = `Min. ${autoMinQty} items`;
                autoMinReqType = "quantity";
                autoMinReqValue = String(autoMinQty);
              } else if (appCfg?.minRequirementType === "subtotal" && Number(appCfg.minRequirementValue) > 0) {
                const amt = parseFloat(appCfg.minRequirementValue);
                autoMinReqText = `Min. Rp ${amt.toLocaleString("id-ID")}`;
                autoMinReqType = "subtotal";
                autoMinReqValue = String(amt);
              }
            } catch {
              /* ignore malformed JSON */
            }
          } else if (isBxgyNode) {
            const buyAmt = disc.customerBuys?.value?.amount;
            const buyQty = disc.customerBuys?.value?.quantity;
            if (buyAmt) {
              autoMinReqType = "subtotal";
              autoMinReqValue = String(buyAmt);
              autoMinReqText = `Shop $${Number(buyAmt).toLocaleString("en-US")}`;
            } else if (buyQty) {
              autoMinQty = parseInt(buyQty, 10);
              autoMinReqType = "quantity";
              autoMinReqValue = String(autoMinQty);
              autoMinReqText = `Buy ${autoMinQty} item`;
            }
          } else if (autoMinReq?.greaterThanOrEqualToQuantity) {
            autoMinQty = parseInt(autoMinReq.greaterThanOrEqualToQuantity, 10);
            autoMinReqText = `Min. ${autoMinQty} items`;
            autoMinReqType = "quantity";
            autoMinReqValue = autoMinQty.toString();
          } else if (autoMinReq?.greaterThanOrEqualToSubtotal?.amount) {
            const amt = parseFloat(autoMinReq.greaterThanOrEqualToSubtotal.amount);
            autoMinReqText = `Min. Rp ${amt.toLocaleString("id-ID")}`;
            autoMinReqType = "subtotal";
            autoMinReqValue = amt.toString();
          } else if (promoType === "Tiered Discount") {
            autoMinQty = 2;
            autoMinReqText = "Min. 2 items (Tiered)";
            autoMinReqType = "quantity";
            autoMinReqValue = "2";
          }

          const bxgyData = isBxgyNode ? buildBxgyData(disc, node, true) : null;

          const discountMode = node.metafield?.value || "live";
          const effectiveStatus = (disc.status === "ACTIVE" && discountMode === "test") ? "TEST_MODE" : disc.status;
          const rawTitleKey = rawTitle.trim().toLowerCase();
          const cleanTitleKey = stripPromoChannelPrefix(rawTitle).trim().toLowerCase();
          const realAutoCount = orderAutoTitleCounts[rawTitleKey] || orderAutoCleanTitleCounts[cleanTitleKey] || 0;

          return {
            id: node.id,
            isAutomatic: true,
            isBxgy: isBxgyNode,
            bxgyData,
            code: "⚡ Otomatis",
            title: rawTitle,
            cleanTitle: stripPromoChannelPrefix(rawTitle),
            channel: channel,
            value: valueText,
            promoType: promoType,
            discountType: discountType,
            isAllItems: isAllItems,
            targetProducts: targetProducts,
            status: effectiveStatus,
            mode: discountMode,
            checkoutExtensionId: node.checkoutExtMeta?.value || (node.id ? String(node.id).split("/").pop().slice(-5) : ""),
            redeemed: Math.max(disc.asyncUsageCount || 0, realAutoCount),
            createdAtRaw: disc.createdAt || disc.startsAt || null,
            startsAtRaw: disc.startsAt || null,
            createdAt: disc.createdAt ? new Date(disc.createdAt).toLocaleDateString("id-ID") : (disc.startsAt ? new Date(disc.startsAt).toLocaleDateString("id-ID") : "-"),
            startsAt: disc.startsAt ? new Date(disc.startsAt).toLocaleDateString("id-ID") : "-",
            minReqText: autoMinReqText,
            minQty: autoMinQty,
            minReqType: autoMinReqType,
            minReqValue: autoMinReqValue,
          };
        });

      discounts = [...autoDiscounts, ...codeDiscounts].sort((a, b) => {
        const timeA = a.createdAtRaw ? new Date(a.createdAtRaw).getTime() : 0;
        const timeB = b.createdAtRaw ? new Date(b.createdAtRaw).getTime() : 0;
        if (timeB !== timeA) return timeB - timeA;
        const idA = parseInt((a.id || "").split("/").pop() || "0", 10);
        const idB = parseInt((b.id || "").split("/").pop() || "0", 10);
        return idB - idA;
      });
    }
  } catch (err) {
    console.error("Failed to load products or discounts:", err);
  }

  return { products, collections, discounts, shop, displayConfig, ordersScopeMissing, orderProtectedDataMissing, totalStoreOrders, checkoutProfiles };
};

export const action = async ({ request }) => {
  try {
    const { admin, session } = await authenticate.admin(request);
    const actionShopKey = session?.shop || "_default";
    const formData = await request.formData();
    const actionType = formData.get("actionType")?.toString() || "CREATE_DISCOUNT";
    let cachedActionPlan = null;
    const getActionPlan = async () => {
      if (!cachedActionPlan) {
        cachedActionPlan = await resolveShopPlan({ shopDomain: actionShopKey, admin });
      }
      return cachedActionPlan;
    };

    // 1. DELETE DISCOUNT (HANDLES BOTH CODE & AUTOMATIC DISCOUNTS)
    if (actionType === "DELETE_DISCOUNT") {
      const id = formData.get("id")?.toString()?.trim();
      if (!id || id.startsWith("demo-")) {
        return { success: true, actionType, result: { deletedId: id } };
      }
      if (!id.startsWith("gid://shopify/")) {
        return { error: "ID diskon tidak valid atau diskon sudah tidak ada di Shopify." };
      }

      const isAuto = id.includes("DiscountAutomaticNode");
      const deleteMutation = isAuto
        ? `#graphql
          mutation DeleteAutoDiscount($id: ID!) {
            discountAutomaticDelete(id: $id) {
              deletedAutomaticDiscountId
              userErrors {
                field
                message
              }
            }
          }
        `
        : `#graphql
          mutation DeleteDiscount($id: ID!) {
            discountCodeDelete(id: $id) {
              deletedCodeDiscountId
              userErrors {
                field
                message
              }
            }
          }
        `;

      try {
        const res = await admin.graphql(deleteMutation, { variables: { id } });
        const json = await res.json();
        // Coalesced storefront sync in background so delete response returns immediately
        enqueueStorefrontSync(actionShopKey, admin).catch((err) => console.error("enqueueStorefrontSync error:", err));
        return { success: true, actionType, result: json };
      } catch (delErr) {
        return { error: delErr.message };
      }
    }

    // 1b. BULK DELETE DISCOUNTS (RATE-LIMIT SAFE CONCURRENCY)
    if (actionType === "BULK_DELETE_DISCOUNTS") {
      let rawItems = [];
      try {
        rawItems = JSON.parse(formData.get("items")?.toString() || formData.get("ids")?.toString() || "[]");
      } catch {
        rawItems = [];
      }
      const normalizedItems = (Array.isArray(rawItems) ? rawItems : [])
        .map((entry) => (typeof entry === "string" ? { id: entry, isAutomatic: entry.includes("DiscountAutomaticNode") } : entry))
        .filter((entry) => typeof entry?.id === "string" && entry.id.startsWith("gid://shopify/"));
      if (normalizedItems.length === 0) {
        return { success: true, actionType, count: 0 };
      }
      const deletedIds = [];
      let deletedCount = 0;
      let firstError = "";
      await runWithConcurrency(normalizedItems, 4, async ({ id, isAutomatic }) => {
        const isAuto = Boolean(isAutomatic || id.includes("DiscountAutomaticNode"));
        const mutation = isAuto
          ? `#graphql
              mutation BulkDeleteAutoDiscount($id: ID!) {
                discountAutomaticDelete(id: $id) {
                  deletedAutomaticDiscountId
                  userErrors { field message }
                }
              }
            `
          : `#graphql
              mutation BulkDeleteCodeDiscount($id: ID!) {
                discountCodeDelete(id: $id) {
                  deletedCodeDiscountId
                  userErrors { field message }
                }
              }
            `;
        try {
          const json = await executeShopifyGraphql(admin, mutation, { variables: { id } });
          const uErrs =
            json?.errors ||
            json?.data?.discountAutomaticDelete?.userErrors ||
            json?.data?.discountCodeDelete?.userErrors ||
            [];
          if (uErrs.length > 0) {
            if (!firstError) firstError = uErrs[0].message;
          } else {
            deletedCount++;
            deletedIds.push(id);
          }
        } catch (err) {
          if (!firstError) firstError = err.message;
        }
      });
      // Run catalog metafield reconciliation asynchronously so bulk delete completes in <1s
      enqueueStorefrontSync(actionShopKey, admin).catch((err) => console.error("enqueueStorefrontSync error:", err));
      if (deletedCount === 0 && firstError) {
        return { error: firstError };
      }
      return { success: true, actionType, count: deletedCount, deletedIds };
    }

    // 1c. BULK SET STATUS (ACTIVE / DISABLED)
    if (actionType === "BULK_SET_STATUS") {
      let rawItems = [];
      try {
        rawItems = JSON.parse(formData.get("items")?.toString() || formData.get("ids")?.toString() || "[]");
      } catch {
        rawItems = [];
      }
      const targetStatus = formData.get("targetStatus")?.toString()?.toUpperCase() === "ACTIVE" ? "ACTIVE" : "DISABLED";
      const activate = targetStatus === "ACTIVE";
      const normalizedItems = (Array.isArray(rawItems) ? rawItems : [])
        .map((entry) => (typeof entry === "string" ? { id: entry, isAutomatic: entry.includes("DiscountAutomaticNode") } : entry))
        .filter((entry) => typeof entry?.id === "string" && entry.id.startsWith("gid://shopify/"));
      if (normalizedItems.length === 0) {
        return { success: true, actionType, targetStatus, count: 0 };
      }
      if (activate) {
        const { plan, planSelectionUrl } = await getActionPlan();
        if (plan.maxActiveDiscounts !== null) {
          const currentActiveCount = await countActiveShopifyDiscounts(admin);
          if (!canActivateMorePromos(plan, currentActiveCount, normalizedItems.length)) {
            return {
              error: `Your ${plan.name} plan allows up to ${plan.maxActiveDiscounts} active promotions (${currentActiveCount} currently active). Upgrade to activate more.`,
              upgradeRequired: true,
              requiredPlan: plan.handle === "free-plan" ? "growth-plan" : "pro-plan",
              planSelectionUrl,
            };
          }
        }
      }
      const updatedIds = [];
      let updatedCount = 0;
      let firstError = "";
      await runWithConcurrency(normalizedItems, 4, async ({ id, isAutomatic }) => {
        const isAuto = Boolean(isAutomatic || id.includes("DiscountAutomaticNode"));
        let mutation;
        if (isAuto) {
          mutation = activate
            ? `#graphql
                mutation BulkActivateAuto($id: ID!) {
                  discountAutomaticActivate(id: $id) {
                    automaticDiscountNode { id }
                    userErrors { field message }
                  }
                }
              `
            : `#graphql
                mutation BulkDeactivateAuto($id: ID!) {
                  discountAutomaticDeactivate(id: $id) {
                    automaticDiscountNode { id }
                    userErrors { field message }
                  }
                }
              `;
        } else {
          mutation = activate
            ? `#graphql
                mutation BulkActivateCode($id: ID!) {
                  discountCodeActivate(id: $id) {
                    codeDiscountNode { id }
                    userErrors { field message }
                  }
                }
              `
            : `#graphql
                mutation BulkDeactivateCode($id: ID!) {
                  discountCodeDeactivate(id: $id) {
                    codeDiscountNode { id }
                    userErrors { field message }
                  }
                }
              `;
        }
        try {
          const json = await executeShopifyGraphql(admin, mutation, { variables: { id } });
          const uErrs =
            json?.errors ||
            json?.data?.discountAutomaticActivate?.userErrors ||
            json?.data?.discountAutomaticDeactivate?.userErrors ||
            json?.data?.discountCodeActivate?.userErrors ||
            json?.data?.discountCodeDeactivate?.userErrors ||
            [];
          if (uErrs.length > 0) {
            if (!firstError) firstError = uErrs[0].message;
          } else {
            updatedCount++;
            updatedIds.push(id);
          }
        } catch (err) {
          if (!firstError) firstError = err.message;
        }
      });
      // Run catalog metafield reconciliation asynchronously so Set status completes in <1s
      enqueueStorefrontSync(actionShopKey, admin).catch((err) => console.error("enqueueStorefrontSync error:", err));
      if (updatedCount === 0 && firstError) {
        return { error: firstError };
      }
      return { success: true, actionType, targetStatus, count: updatedCount, updatedIds };
    }

    // 2. TOGGLE STATUS (ACTIVATE / DEACTIVATE)
    if (actionType === "TOGGLE_STATUS") {
      const id = formData.get("id")?.toString()?.trim();
      const currentStatus = formData.get("currentStatus")?.toString();
      const isCurrentlyActive = currentStatus === "ACTIVE" || currentStatus === "TEST_MODE";
      if (!id || id.startsWith("demo-")) {
        return { success: true, actionType, newStatus: isCurrentlyActive ? "EXPIRED" : "ACTIVE" };
      }
      if (!id.startsWith("gid://shopify/")) {
        return { error: "ID diskon tidak valid atau diskon sudah tidak ada di Shopify." };
      }
      if (!isCurrentlyActive) {
        const { plan, planSelectionUrl } = await getActionPlan();
        if (plan.maxActiveDiscounts !== null) {
          const currentActiveCount = await countActiveShopifyDiscounts(admin);
          if (!canActivateMorePromos(plan, currentActiveCount, 1)) {
            return {
              error: `Your ${plan.name} plan allows up to ${plan.maxActiveDiscounts} active promotions. Upgrade to activate more.`,
              upgradeRequired: true,
              requiredPlan: plan.handle === "free-plan" ? "growth-plan" : "pro-plan",
              planSelectionUrl,
            };
          }
        }
      }

      const isAuto = id.includes("DiscountAutomaticNode");

      let toggleMutation;
      if (isAuto) {
        toggleMutation = isCurrentlyActive
          ? `#graphql
            mutation DeactivateAutoDiscount($id: ID!) {
              discountAutomaticDeactivate(id: $id) {
                automaticDiscountNode { id }
                userErrors { field message }
              }
            }
          `
          : `#graphql
            mutation ActivateAutoDiscount($id: ID!) {
              discountAutomaticActivate(id: $id) {
                automaticDiscountNode { id }
                userErrors { field message }
              }
            }
          `;
      } else {
        toggleMutation = isCurrentlyActive
          ? `#graphql
            mutation DeactivateDiscount($id: ID!) {
              discountCodeDeactivate(id: $id) {
                codeDiscountNode { id }
                userErrors { field message }
              }
            }
          `
          : `#graphql
            mutation ActivateDiscount($id: ID!) {
              discountCodeActivate(id: $id) {
                codeDiscountNode { id }
                userErrors { field message }
              }
            }
          `;
      }

      try {
        const res = await admin.graphql(toggleMutation, { variables: { id } });
        const json = await res.json();
        if (json.errors && json.errors.length > 0) {
          return { error: json.errors[0].message };
        }
        const userErrors = json.data?.discountAutomaticDeactivate?.userErrors ||
          json.data?.discountAutomaticActivate?.userErrors ||
          json.data?.discountCodeDeactivate?.userErrors ||
          json.data?.discountCodeActivate?.userErrors || [];
        if (userErrors.length > 0) {
          return { error: userErrors[0].message };
        }
        // Sync storefront synchronously (diffed so only changed metafields are written)
        const nextShopifyStatus = isCurrentlyActive ? "EXPIRED" : "ACTIVE";
        enqueueStorefrontSync(actionShopKey, admin, null, null, { id, status: nextShopifyStatus }).catch((err) => console.error("enqueueStorefrontSync error:", err));
        return { success: true, actionType, id, newStatus: nextShopifyStatus, result: json };
      } catch (togErr) {
        return { error: togErr.message };
      }
    }

    // 2.5. TOGGLE TEST MODE VS LIVE (STOREFRONT DISPLAY VISIBILITY)
    if (actionType === "TOGGLE_TEST_OR_LIVE") {
      const discountId = formData.get("discountId")?.toString();
      const mode = formData.get("mode")?.toString() || "live";
      const productGidsStr = formData.get("productGids")?.toString() || "[]";
      let productGids = [];
      try {
        productGids = JSON.parse(productGidsStr);
      } catch (e) { }

      // 0. Update discount node custom.discount_mode metafield
      if (discountId && (discountId.includes("DiscountAutomaticNode") || discountId.includes("DiscountCodeNode"))) {
        try {
          await admin.graphql(
            `#graphql
            mutation SetDiscountNodeMode($metafields: [MetafieldsSetInput!]!) {
              metafieldsSet(metafields: $metafields) {
                metafields { id key value }
                userErrors { field message }
              }
            }
          `,
            {
              variables: {
                metafields: [
                  {
                    ownerId: discountId,
                    namespace: "custom",
                    key: "discount_mode",
                    type: "single_line_text_field",
                    value: mode,
                  },
                  {
                    ownerId: editId,
                    namespace: "custom",
                    key: "channel",
                    type: "single_line_text_field",
                    value: channel || "all",
                  },
                ],
              },
            }
          );
        } catch (mErr) {
          console.error("Failed to set custom.discount_mode on discount node:", mErr);
        }
      }

      // 1. Update product custom.discount_mode metafields (run async for instant UI response)
      if (productGids && productGids.length > 0) {
        (async () => {
          const metafields = productGids.map((gid) => ({
            ownerId: gid,
            namespace: "custom",
            key: "discount_mode",
            type: "single_line_text_field",
            value: mode,
          }));

          for (let i = 0; i < metafields.length; i += 20) {
            const chunk = metafields.slice(i, i + 20);
            await admin.graphql(
              `#graphql
              mutation SetDiscountModeMetafields($metafields: [MetafieldsSetInput!]!) {
                metafieldsSet(metafields: $metafields) {
                  metafields { id key value }
                  userErrors { field message }
                }
              }
            `,
              { variables: { metafields: chunk } }
            ).catch(e => console.error("SetDiscountModeMetafields chunk error:", e));
          }
        })().catch(e => console.error("Async product mode update error:", e));
      }

      // 2. Also update shop-level display config or assets/omnipromo-discounts.json
      try {
        const fs = await import("fs");
        const path = await import("path");
        const { jsonPath: themeAssetsPath, extAssetsPath } = getThemeSyncPaths(path);
        if (fs.existsSync(themeAssetsPath)) {
          const fileData = JSON.parse(fs.readFileSync(themeAssetsPath, "utf8"));
          if (productGids && productGids.length > 0) {
            for (const gid of productGids) {
              const numId = gid.split("/").pop();
              if (fileData[numId]) {
                fileData[numId].statusMode = mode;
                if (fileData[numId].discounts) {
                  fileData[numId].discounts.forEach((d) => (d.mode = mode));
                }
              }
            }
          } else {
            fileData["_global_mode"] = mode;
          }
          fs.writeFileSync(themeAssetsPath, JSON.stringify(fileData, null, 2));

          if (fs.existsSync(path.dirname(extAssetsPath))) {
            fs.writeFileSync(extAssetsPath, JSON.stringify(fileData, null, 2));
          }
        }
      } catch (err) {
        console.warn("Could not write omnipromo-discounts.json for test/live toggle:", err.message);
      }

      // Sync storefront synchronously (coalesced per shop & diffed)
      await enqueueStorefrontSync(actionShopKey, admin, null, { id: discountId, mode }).catch((err) => console.error("enqueueStorefrontSync error:", err));

      return { success: true, actionType, mode, discountId };
    }

    // 3. GENERATE BULK CODES (MATCHING KITE MODAL)
    // 3. GENERATE BULK CODES (SAVES REAL REDEEM CODES TO SHOPIFY VIA discountRedeemCodeBulkAdd)
    if (actionType === "GENERATE_BULK_CODES") {
      const { plan, planSelectionUrl } = await getActionPlan();
      if (!plan.features.bulkCodes) {
        return {
          error: "Bulk discount codes are available on the Pro Plan. Upgrade to unlock.",
          upgradeRequired: true,
          requiredPlan: "pro-plan",
          planSelectionUrl,
        };
      }
      const count = Math.min(parseInt(formData.get("count")?.toString() || "10", 10), 1000);
      const prefix = formData.get("prefix")?.toString().trim().toUpperCase() || "";
      const suffix = formData.get("suffix")?.toString().trim().toUpperCase() || "";
      const length = Math.max(parseInt(formData.get("length")?.toString() || "8", 10), 4);
      const discountTitle = formData.get("discountTitle")?.toString() || "Promo Campaign";

      const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // readable charset
      const generatedCodes = [];
      for (let i = 0; i < count; i++) {
        let randPart = "";
        for (let j = 0; j < length; j++) {
          randPart += characters.charAt(Math.floor(Math.random() * characters.length));
        }
        generatedCodes.push(`${prefix}${randPart}${suffix}`);
      }

      return {
        success: true,
        actionType: "GENERATE_BULK_CODES",
        discountTitle,
        count: generatedCodes.length,
        codes: generatedCodes,
      };
      return await bulkAddShopifyRedeemCodes(admin, formData);
    }

    // 3.5. SAVE DISPLAY SETTINGS (OFFER DISPLAY TAB SYNC TO SHOP & PRODUCT METAFIELDS)
    if (actionType === "SAVE_DISPLAY_SETTINGS") {
      const discountId = formData.get("discountId")?.toString() || "";
      const promoTemplate = formData.get("promoTemplate")?.toString() || "order_discount";
      const widgetTitle = formData.get("widgetTitle")?.toString() || "";
      const widgetSubtitle = formData.get("widgetSubtitle")?.toString() || "";
      const badgeText = formData.get("badgeText")?.toString() || "";
      const placement = formData.get("placement")?.toString() || "cart_drawer";
      const displayStyle = formData.get("displayStyle")?.toString() || "pill";
      const accentColor = formData.get("accentColor")?.toString() || "brand";
      const customAccentHex = formData.get("customAccentHex")?.toString() || "";
      const pillBgColor = formData.get("pillBgColor")?.toString() || "#121212";
      const pillTextColor = formData.get("pillTextColor")?.toString() || "#ffffff";
      const pillHighlightColor = formData.get("pillHighlightColor")?.toString() || "#00ff66";
      const paddingTop = parseInt(formData.get("paddingTop")?.toString() || "0", 10) || 0;
      const paddingBottom = parseInt(formData.get("paddingBottom")?.toString() || "12", 10) || 12;
      const whereToShow = formData.get("whereToShow")?.toString() || "all";
      const targetCollectionHandle = formData.get("targetCollectionHandle")?.toString() || "";
      const widgetPlacement = formData.get("widgetPlacement")?.toString() || "automatic";
      const bannerVisible = formData.get("bannerVisible")?.toString() !== "false";
      const combinedDisplayStyle = formData.get("combinedDisplayStyle")?.toString() || "milestone_cards";

      const productGidsRaw = formData.get("productGids")?.toString() || "[]";
      const selectedDisplayProductIdsRaw = formData.get("selectedDisplayProductIds")?.toString() || "[]";
      const enabledPagesRaw = formData.get("enabledPages")?.toString() || "{}";
      let productGids = [];
      let selectedDisplayProductIds = [];
      let enabledPages = { home: false, product: true, collection: false, cart: false, side_cart: true };
      try { productGids = JSON.parse(productGidsRaw); } catch (e) { }
      try { selectedDisplayProductIds = JSON.parse(selectedDisplayProductIdsRaw); } catch (e) { }
      try {
        const parsedPages = JSON.parse(enabledPagesRaw);
        if (parsedPages && typeof parsedPages === "object") {
          enabledPages = { ...enabledPages, ...parsedPages };
        }
      } catch (e) { }

      const colorMap = {
        brand: "#009fe3",
        dark: "#0f172a",
        emerald: "#059669",
        sunset: "#ea580c",
      };
      const hexColor = (accentColor === "custom" && customAccentHex)
        ? customAccentHex
        : (colorMap[accentColor] || (accentColor.startsWith("#") ? accentColor : "#009fe3"));

      const displayConfig = {
        discountId,
        promoTemplate,
        widgetTitle,
        widgetSubtitle,
        badgeText,
        placement,
        displayStyle,
        accentThemeKey: accentColor,
        accentColor: hexColor,
        pillBgColor,
        pillTextColor,
        pillHighlightColor,
        paddingTop,
        paddingBottom,
        whereToShow,
        selectedProductIds: selectedDisplayProductIds,
        targetCollectionHandle,
        widgetPlacement,
        enabledPages,
        bannerVisible,
        combinedDisplayStyle,
        updatedAt: new Date().toISOString(),
      };

      // 1. Save to Shop Metafields so Storefront Theme (PDP, Cart Drawer & Global) reads it immediately
      try {
        const shopRes = await admin.graphql(`{ shop { id } }`);
        const shopData = await shopRes.json();
        const shopId = shopData.data?.shop?.id;
        if (shopId) {
          const shopMetafields = [
            {
              ownerId: shopId,
              namespace: "omnipromo",
              key: "display_config",
              type: "json",
              value: JSON.stringify(displayConfig),
            },
          ];
          if (widgetTitle && whereToShow === "all") {
            shopMetafields.push({
              ownerId: shopId,
              namespace: "custom",
              key: "global_promo_title",
              type: "single_line_text_field",
              value: widgetTitle,
            });
          }
          const saveRes = await admin.graphql(
            `#graphql
          mutation SetShopDisplayMetafield($metafields: [MetafieldsSetInput!]!) {
            metafieldsSet(metafields: $metafields) {
              metafields { id key value }
              userErrors { field message }
            }
          }`,
            {
              variables: {
                metafields: shopMetafields,
              },
            }
          );
          const saveJson = await saveRes.json();
          const uErrs = saveJson.data?.metafieldsSet?.userErrors || [];
          if (uErrs.length > 0) {
            return { error: "Gagal menyimpan pengaturan tampilan ke Shopify: " + uErrs[0].message };
          }
        }
      } catch (err) {
        return { error: "Gagal menyimpan display_config: " + err.message };
      }

      // 2. Also update targeted products' custom metafields (title, placement, color)
      const targetProdGids = (whereToShow === "selected" && selectedDisplayProductIds.length > 0)
        ? selectedDisplayProductIds
        : productGids;

      if (targetProdGids && targetProdGids.length > 0) {
        const metafieldsInputs = [];
        for (const gid of targetProdGids) {
          if (widgetTitle) {
            metafieldsInputs.push({
              ownerId: gid,
              namespace: "custom",
              key: "discount_title",
              type: "single_line_text_field",
              value: widgetTitle,
            });
          }
          metafieldsInputs.push({
            ownerId: gid,
            namespace: "custom",
            key: "discount_placement",
            type: "single_line_text_field",
            value: placement,
          });
          metafieldsInputs.push({
            ownerId: gid,
            namespace: "custom",
            key: "discount_color",
            type: "single_line_text_field",
            value: hexColor,
          });
        }

        try {
          for (let i = 0; i < metafieldsInputs.length; i += 25) {
            const chunk = metafieldsInputs.slice(i, i + 25);
            await admin.graphql(
              `#graphql
            mutation SetProductDisplayMetafields($metafields: [MetafieldsSetInput!]!) {
              metafieldsSet(metafields: $metafields) {
                metafields { id key value }
                userErrors { field message }
              }
            }`,
              { variables: { metafields: chunk } }
            );
          }
        } catch (err) {
          console.warn("Product display metafields set warning:", err.message);
        }
      }

      // 3. Persist displayConfig to local theme JSON asset if present
      try {
        const fs = await import("fs");
        const path = await import("path");
        const { jsonPath, extAssetsPath } = getThemeSyncPaths(path);
        for (const p of [jsonPath, extAssetsPath]) {
          if (fs.existsSync(p)) {
            const existing = JSON.parse(fs.readFileSync(p, "utf8"));
            existing["_display_config"] = displayConfig;
            fs.writeFileSync(p, JSON.stringify(existing, null, 2));
          }
        }
      } catch (e) { }

      return {
        success: true,
        actionType: "SAVE_DISPLAY_SETTINGS",
        displayConfig,
        widgetTitle,
        placement,
        accentColor: hexColor,
      };
    }

    // 4. CREATE DISCOUNT (HANDLES AUTOMATIC OR CODE BASED ON SELECTION)
    const code = formData.get("code")?.toString().trim().toUpperCase();
    const title = formData.get("title")?.toString().trim();
    const discountMethod = formData.get("discountMethod")?.toString() || (code ? "code" : "automatic");
    const discountType = formData.get("discountType")?.toString() || "percentage";
    const discountValue = parseFloat(formData.get("discountValue")?.toString() || "10");
    const channel = formData.get("channel")?.toString() || "all";
    const appliesTo = formData.get("appliesTo")?.toString() || "all";
    const targetCollections = formData.get("targetCollections")?.toString() || "";
    const targetTags = formData.get("targetTags")?.toString() || "";
    const targetTypes = formData.get("targetTypes")?.toString() || "";
    const targetAttributes = formData.get("targetAttributes")?.toString() || "";
    const autoAddFreeGift = formData.get("autoAddFreeGift") === "true";
    const giftHighestTierOnly = formData.get("giftHighestTierOnly") === "true";
    const channelOnlineStore = formData.get("channelOnlineStore") !== "false";
    const channelPos = formData.get("channelPos") === "true";
    const isPrivateOffer = formData.get("isPrivateOffer") === "true";
    const widgetOnlyMode = formData.get("widgetOnlyMode") === "true";
    const productGidsRaw = formData.get("productGids")?.toString() || "[]";
    const promoTemplate = formData.get("promoTemplate")?.toString() || "";
    const combinedOptionsRaw = formData.get("combinedOptions")?.toString() || "";

    // Enforce Shopify App Pricing tier limits on create/update
    {
      const { plan, planSelectionUrl } = await getActionPlan();
      if (actionType !== "UPDATE_DISCOUNT" && promoTemplate && !canUseTemplate(plan, promoTemplate)) {
        const reqHandle = requiredPlanForTemplate(promoTemplate);
        const reqName = PLAN_ENTITLEMENTS[reqHandle]?.name || "Pro";
        return {
          error: `This promotion template requires the ${reqName} plan. Upgrade to unlock.`,
          upgradeRequired: true,
          requiredPlan: reqHandle,
          planSelectionUrl,
        };
      }
      if (!canUseChannelRestriction(plan, channel)) {
        return {
          error: "Mobile App & Web channel restrictions require the Growth or Pro plan. Upgrade to unlock.",
          upgradeRequired: true,
          requiredPlan: "growth-plan",
          planSelectionUrl,
        };
      }
      if (actionType !== "UPDATE_DISCOUNT" && plan.maxActiveDiscounts !== null && formData.get("mode")?.toString() !== "test") {
        const currentActiveCount = await countActiveShopifyDiscounts(admin);
        if (!canActivateMorePromos(plan, currentActiveCount, 1)) {
          return {
            error: `Your ${plan.name} plan allows up to ${plan.maxActiveDiscounts} active promotions. Upgrade to create more active offers.`,
            upgradeRequired: true,
            requiredPlan: plan.handle === "free-plan" ? "growth-plan" : "pro-plan",
            planSelectionUrl,
          };
        }
      }
    }

    // Minimum requirement
    const minReqType = formData.get("minReqType")?.toString() || "none";
    const minReqValue = parseFloat(formData.get("minReqValue")?.toString() || "0");
    let minimumRequirement = undefined;
    if (minReqType === "quantity" && minReqValue > 0) {
      minimumRequirement = {
        quantity: {
          greaterThanOrEqualToQuantity: parseInt(minReqValue.toString(), 10).toString(),
        },
      };
    } else if (minReqType === "subtotal" && minReqValue > 0) {
      minimumRequirement = {
        subtotal: {
          greaterThanOrEqualToSubtotal: minReqValue,
        },
      };
    }

    // Combinations (Default to true so discounts can combine cleanly)
    const combinesWithOrder = formData.has("combinesWithOrder") ? formData.get("combinesWithOrder") === "true" : true;
    const combinesWithProduct = formData.has("combinesWithProduct") ? formData.get("combinesWithProduct") === "true" : true;
    const combinesWithShipping = formData.has("combinesWithShipping") ? formData.get("combinesWithShipping") === "true" : true;
    const combinesWith = {
      orderDiscounts: combinesWithOrder,
      productDiscounts: combinesWithProduct,
      shippingDiscounts: combinesWithShipping,
    };

    let productGids = [];
    try {
      productGids = JSON.parse(productGidsRaw);
    } catch (e) {
      productGids = [];
    }

    if (discountMethod === "code" && !code) {
      return { error: "Kode promo wajib diisi untuk diskon bertipe Voucher Code!" };
    }

    if (!title && !code) {
      return { error: "Nama promosi (Offer name) wajib diisi!" };
    }

    const channelPrefix =
      channel === "mobile"
        ? "[📱 Mobile App]"
        : channel === "web"
          ? "[💻 Web Only]"
          : "[🌐 All Channels]";

    const finalTitle = `${channelPrefix} ${title || code}`;

    // 4a. BXGY / FREE GIFT / BOGO HANDLER (Shopify discountAutomaticBxgy* / discountCodeBxgy*)
    const isBxgyTemplateAction = ["free_gift", "bogo", "buy_x_get_y", "free_gift_checkout"].includes(promoTemplate);
    if (isBxgyTemplateAction) {
      const bxgyBuyType = formData.get("bxgyBuyType")?.toString() || "quantity";
      const bxgyBuyValue = formData.get("bxgyBuyValue")?.toString() || "1";
      const bxgyBuyScope = formData.get("bxgyBuyScope")?.toString() || "all";
      const bxgyGetQty = formData.get("bxgyGetQty")?.toString() || "1";
      const bxgyGetDiscountTypeVal = formData.get("bxgyGetDiscountType")?.toString() || "free";
      const bxgyGetPercent = parseFloat(formData.get("bxgyGetPercent")?.toString() || "100");
      const bxgyGetAmountVal = parseFloat(formData.get("bxgyGetAmount")?.toString() || "0");
      const bxgyUsesPerOrderLimit = formData.get("bxgyUsesPerOrderLimit")?.toString()?.trim() || "";
      const rawCheckoutExtId = formData.get("checkoutExtensionId")?.toString()?.trim() || "";
      const scheduleModeVal = formData.get("scheduleMode")?.toString() || "continuous";
      const scheduleStartVal = formData.get("scheduleStartAt")?.toString()?.trim() || "";
      const scheduleEndVal = formData.get("scheduleEndAt")?.toString()?.trim() || "";
      const resolvedStartsAt =
        scheduleModeVal === "scheduled" && scheduleStartVal
          ? new Date(scheduleStartVal).toISOString()
          : new Date().toISOString();
      const resolvedEndsAt =
        scheduleModeVal === "scheduled" && scheduleEndVal
          ? new Date(scheduleEndVal).toISOString()
          : null;

      let bxgyBuyGids = [];
      let bxgyBuyColGids = [];
      let bxgyGetGids = [];
      try { bxgyBuyGids = JSON.parse(formData.get("bxgyBuyProductGids")?.toString() || "[]"); } catch (e) { }
      try { bxgyBuyColGids = JSON.parse(formData.get("bxgyBuyCollectionGids")?.toString() || "[]"); } catch (e) { }
      try { bxgyGetGids = JSON.parse(formData.get("bxgyGetProductGids")?.toString() || "[]"); } catch (e) { }

      if (bxgyBuyScope === "collections" && bxgyBuyColGids.length > 0) {
        try {
          const colRes = await admin.graphql(
            `#graphql
            query ResolveCollectionProducts($ids: [ID!]!) {
              nodes(ids: $ids) {
                ... on Collection {
                  products(first: 250) { nodes { id } }
                }
              }
            }`,
            { variables: { ids: bxgyBuyColGids } }
          );
          const colJson = await colRes.json();
          const colProds = new Set();
          for (const node of colJson.data?.nodes || []) {
            for (const p of node?.products?.nodes || []) {
              if (p?.id) colProds.add(p.id);
            }
          }
          if (colProds.size > 0) bxgyBuyGids = [...colProds];
        } catch (err) {
          console.warn("Failed resolving collections for BXGY:", err.message);
        }
      }

      // Shopify BXGY does not support items: { all: true }; resolve all store product GIDs when scope === "all"
      if (bxgyBuyScope === "all" || (bxgyBuyScope !== "collections" && bxgyBuyGids.length === 0) || bxgyBuyGids.length === 0) {
        try {
          const allPRes = await admin.graphql(`#graphql
            query GetAllProdGidsForBxgy { products(first: 250) { nodes { id } } }`);
          const allPJson = await allPRes.json();
          const fetchedGids = (allPJson.data?.products?.nodes || []).map((n) => n.id);
          if (fetchedGids.length > 0) bxgyBuyGids = fetchedGids;
        } catch (err) {
          console.warn("Failed fetching store products for BXGY:", err.message);
        }
      }
      if (bxgyGetGids.length === 0 && bxgyBuyGids.length > 0) {
        bxgyGetGids = promoTemplate === "bogo" ? [...bxgyBuyGids] : [bxgyBuyGids[0]];
      }
      if (bxgyBuyGids.length === 0 || bxgyGetGids.length === 0) {
        return { error: "Pilih minimal 1 produk syarat dan 1 produk hadiah/target (Y)!" };
      }

      const buyValueInput =
        bxgyBuyType === "amount"
          ? { amount: Number(parseFloat(bxgyBuyValue || "200").toFixed(2)) }
          : { quantity: String(Math.max(1, parseInt(bxgyBuyValue || "1", 10) || 1)) };

      let getEffectInput = { percentage: Math.min(1, Math.max(0.01, (isNaN(bxgyGetPercent) ? 100 : bxgyGetPercent) / 100)) };
      if (bxgyGetDiscountTypeVal === "amount") {
        const amtOff = Math.max(1, isNaN(bxgyGetAmountVal) ? 0 : bxgyGetAmountVal);
        getEffectInput = { amount: amtOff.toFixed(2) };
      } else if (bxgyGetDiscountTypeVal === "selling_price") {
        const targetSellPrice = Math.max(0, isNaN(bxgyGetAmountVal) ? 0 : bxgyGetAmountVal);
        if (targetSellPrice <= 0) {
          getEffectInput = { percentage: 1 };
        } else {
          let basePrice = 0;
          try {
            const pRes = await admin.graphql(
              `#graphql
              query GetTargetProdPrice($id: ID!) { node(id: $id) { ... on Product { variants(first: 1) { nodes { price } } } } }`,
              { variables: { id: bxgyGetGids[0] } }
            );
            const pJson = await pRes.json();
            basePrice = parseFloat(pJson.data?.node?.variants?.nodes?.[0]?.price || "0") || 0;
          } catch (e) { }
          if (basePrice > targetSellPrice) {
            getEffectInput = { amount: (basePrice - targetSellPrice).toFixed(2) };
          } else {
            return { error: "Harga jual (Selling price) harus lebih rendah dari harga normal produk target!" };
          }
        }
      }
      const getValueInput = {
        discountOnQuantity: {
          quantity: String(Math.max(1, parseInt(bxgyGetQty || "1", 10) || 1)),
          effect: getEffectInput,
        },
      };

      const editId = actionType === "UPDATE_DISCOUNT" ? formData.get("id")?.toString()?.trim() : null;
      const mode = formData.get("mode")?.toString() || "live";
      const isEditValid = Boolean(editId && editId.startsWith("gid://shopify/"));

      try {
        let savedNodeId = editId;
        let resultJson = null;

        if (isEditValid) {
          // Query existing products on BXGY node to cleanly compute productsToAdd / productsToRemove
          const existingRes = await admin.graphql(
            `#graphql
            query GetExistingBxgyNode($id: ID!) {
              discountNode(id: $id) {
                id
                discount {
                  ... on DiscountAutomaticBxgy {
                    customerBuys { items { ... on DiscountProducts { products(first: 250) { nodes { id } } } } }
                    customerGets { items { ... on DiscountProducts { products(first: 250) { nodes { id } } } } }
                  }
                  ... on DiscountCodeBxgy {
                    customerBuys { items { ... on DiscountProducts { products(first: 250) { nodes { id } } } } }
                    customerGets { items { ... on DiscountProducts { products(first: 250) { nodes { id } } } } }
                  }
                }
              }
            }`,
            { variables: { id: editId } }
          );
          const existingJson = await existingRes.json();
          const discObj = existingJson.data?.discountNode?.discount;
          const oldBuyIds = (discObj?.customerBuys?.items?.products?.nodes || []).map((n) => n.id);
          const oldGetIds = (discObj?.customerGets?.items?.products?.nodes || []).map((n) => n.id);
          const buyToAdd = bxgyBuyGids.filter((id) => !oldBuyIds.includes(id));
          const buyToRemove = oldBuyIds.filter((id) => !bxgyBuyGids.includes(id));
          const getToAdd = bxgyGetGids.filter((id) => !oldGetIds.includes(id));
          const getToRemove = oldGetIds.filter((id) => !bxgyGetGids.includes(id));

          const isAuto = editId.includes("DiscountAutomaticNode") || discountMethod === "automatic";
          if (isAuto) {
            const bxgyInput = {
              title: finalTitle,
              ...(scheduleModeVal === "scheduled" && scheduleStartVal ? { startsAt: resolvedStartsAt } : {}),
              endsAt: resolvedEndsAt,
              customerBuys: {
                value: buyValueInput,
                ...(buyToAdd.length || buyToRemove.length ? { items: { products: { productsToAdd: buyToAdd, productsToRemove: buyToRemove } } } : {}),
              },
              customerGets: {
                value: getValueInput,
                ...(getToAdd.length || getToRemove.length ? { items: { products: { productsToAdd: getToAdd, productsToRemove: getToRemove } } } : {}),
              },
              combinesWith,
              usesPerOrderLimit: bxgyUsesPerOrderLimit && parseInt(bxgyUsesPerOrderLimit, 10) > 0 ? String(parseInt(bxgyUsesPerOrderLimit, 10)) : null,
            };
            const uRes = await admin.graphql(
              `#graphql
              mutation UpdateAutoBxgy($id: ID!, $automaticBxgyDiscount: DiscountAutomaticBxgyInput!) {
                discountAutomaticBxgyUpdate(id: $id, automaticBxgyDiscount: $automaticBxgyDiscount) {
                  automaticDiscountNode { id automaticDiscount { ... on DiscountAutomaticBxgy { title status } } }
                  userErrors { field message code }
                }
              }`,
              { variables: { id: editId, automaticBxgyDiscount: bxgyInput } }
            );
            resultJson = await uRes.json();
            const uErrs = resultJson.errors || resultJson.data?.discountAutomaticBxgyUpdate?.userErrors || [];
            if (uErrs.length > 0) return { error: uErrs[0].message };
          } else {
            const bxgyCodeInput = {
              title: finalTitle,
              ...(code ? { code } : {}),
              ...(scheduleModeVal === "scheduled" && scheduleStartVal ? { startsAt: resolvedStartsAt } : {}),
              endsAt: resolvedEndsAt,
              customerBuys: {
                value: buyValueInput,
                ...(buyToAdd.length || buyToRemove.length ? { items: { products: { productsToAdd: buyToAdd, productsToRemove: buyToRemove } } } : {}),
              },
              customerGets: {
                value: getValueInput,
                ...(getToAdd.length || getToRemove.length ? { items: { products: { productsToAdd: getToAdd, productsToRemove: getToRemove } } } : {}),
              },
              combinesWith,
              usesPerOrderLimit: bxgyUsesPerOrderLimit && parseInt(bxgyUsesPerOrderLimit, 10) > 0 ? parseInt(bxgyUsesPerOrderLimit, 10) : null,
            };
            const uRes = await admin.graphql(
              `#graphql
              mutation UpdateCodeBxgy($id: ID!, $bxgyCodeDiscount: DiscountCodeBxgyInput!) {
                discountCodeBxgyUpdate(id: $id, bxgyCodeDiscount: $bxgyCodeDiscount) {
                  codeDiscountNode { id codeDiscount { ... on DiscountCodeBxgy { title status } } }
                  userErrors { field message code }
                }
              }`,
              { variables: { id: editId, bxgyCodeDiscount: bxgyCodeInput } }
            );
            resultJson = await uRes.json();
            const uErrs = resultJson.errors || resultJson.data?.discountCodeBxgyUpdate?.userErrors || [];
            if (uErrs.length > 0) return { error: uErrs[0].message };
          }
        } else {
          if (discountMethod === "automatic") {
            const bxgyInput = {
              title: finalTitle,
              startsAt: resolvedStartsAt,
              ...(resolvedEndsAt ? { endsAt: resolvedEndsAt } : {}),
              customerBuys: {
                items: { products: { productsToAdd: bxgyBuyGids } },
                value: buyValueInput,
              },
              customerGets: {
                items: { products: { productsToAdd: bxgyGetGids } },
                value: getValueInput,
              },
              combinesWith,
              ...(bxgyUsesPerOrderLimit && parseInt(bxgyUsesPerOrderLimit, 10) > 0
                ? { usesPerOrderLimit: String(parseInt(bxgyUsesPerOrderLimit, 10)) }
                : {}),
            };
            const cRes = await admin.graphql(
              `#graphql
              mutation CreateAutoBxgy($automaticBxgyDiscount: DiscountAutomaticBxgyInput!) {
                discountAutomaticBxgyCreate(automaticBxgyDiscount: $automaticBxgyDiscount) {
                  automaticDiscountNode { id automaticDiscount { ... on DiscountAutomaticBxgy { title status } } }
                  userErrors { field message code }
                }
              }`,
              { variables: { automaticBxgyDiscount: bxgyInput } }
            );
            resultJson = await cRes.json();
            const cErrs = resultJson.errors || resultJson.data?.discountAutomaticBxgyCreate?.userErrors || [];
            if (cErrs.length > 0) return { error: cErrs[0].message };
            savedNodeId = resultJson.data?.discountAutomaticBxgyCreate?.automaticDiscountNode?.id;
          } else {
            const usageLimitVal = formData.get("usageLimit")?.toString()?.trim();
            const appliesOnceVal = formData.get("appliesOncePerCustomer")?.toString();
            const bxgyCodeInput = {
              title: finalTitle,
              code,
              startsAt: resolvedStartsAt,
              ...(resolvedEndsAt ? { endsAt: resolvedEndsAt } : {}),
              customerSelection: { all: true },
              appliesOncePerCustomer: appliesOnceVal === "true",
              customerBuys: {
                items: { products: { productsToAdd: bxgyBuyGids } },
                value: buyValueInput,
              },
              customerGets: {
                items: { products: { productsToAdd: bxgyGetGids } },
                value: getValueInput,
              },
              combinesWith,
              ...(usageLimitVal && parseInt(usageLimitVal, 10) > 0 ? { usageLimit: parseInt(usageLimitVal, 10) } : {}),
              ...(bxgyUsesPerOrderLimit && parseInt(bxgyUsesPerOrderLimit, 10) > 0
                ? { usesPerOrderLimit: parseInt(bxgyUsesPerOrderLimit, 10) }
                : {}),
            };
            const cRes = await admin.graphql(
              `#graphql
              mutation CreateCodeBxgy($bxgyCodeDiscount: DiscountCodeBxgyInput!) {
                discountCodeBxgyCreate(bxgyCodeDiscount: $bxgyCodeDiscount) {
                  codeDiscountNode { id codeDiscount { ... on DiscountCodeBxgy { title status } } }
                  userErrors { field message code }
                }
              }`,
              { variables: { bxgyCodeDiscount: bxgyCodeInput } }
            );
            resultJson = await cRes.json();
            const cErrs = resultJson.errors || resultJson.data?.discountCodeBxgyCreate?.userErrors || [];
            if (cErrs.length > 0) return { error: cErrs[0].message };
            savedNodeId = resultJson.data?.discountCodeBxgyCreate?.codeDiscountNode?.id;
          }
        }

        const resolvedCheckoutExtId =
          promoTemplate === "free_gift_checkout"
            ? rawCheckoutExtId || (savedNodeId ? String(savedNodeId).split("/").pop().slice(-5) : "")
            : "";

        if (savedNodeId) {
          await admin.graphql(
            `#graphql
            mutation SetBxgyNodeMetafields($metafields: [MetafieldsSetInput!]!) {
              metafieldsSet(metafields: $metafields) {
                metafields { id key value }
                userErrors { field message }
              }
            }`,
            {
              variables: {
                metafields: [
                  { ownerId: savedNodeId, namespace: "custom", key: "discount_mode", type: "single_line_text_field", value: mode },
                  { ownerId: savedNodeId, namespace: "custom", key: "channel", type: "single_line_text_field", value: channel || "all" },
                  { ownerId: savedNodeId, namespace: "custom", key: "gift_add_method", type: "single_line_text_field", value: autoAddFreeGift ? "auto" : "select" },
                  { ownerId: savedNodeId, namespace: "custom", key: "bxgy_value_config", type: "single_line_text_field", value: JSON.stringify({ type: bxgyGetDiscountTypeVal, amount: isNaN(bxgyGetAmountVal) ? 0 : bxgyGetAmountVal }) },
                  { ownerId: savedNodeId, namespace: "custom", key: "promo_template", type: "single_line_text_field", value: promoTemplate || "" },
                  ...(resolvedCheckoutExtId
                    ? [{ ownerId: savedNodeId, namespace: "custom", key: "checkout_extension_id", type: "single_line_text_field", value: resolvedCheckoutExtId }]
                    : []),
                ],
              },
            }
          ).catch((mErr) => console.error("BXGY metafields warning:", mErr.message));
        }

        if (promoTemplate === "free_gift_checkout") {
          await enqueueStorefrontSync(actionShopKey, admin).catch((err) => console.error("enqueueStorefrontSync error:", err));
        } else {
          enqueueStorefrontSync(actionShopKey, admin).catch((err) => console.error("enqueueStorefrontSync error:", err));
        }

        if (isEditValid) {
          return {
            success: true,
            actionType: "UPDATE_DISCOUNT",
            updatedTitle: title || code || "Promotion",
            updatedCode: code || "",
            updatedId: savedNodeId,
            checkoutExtensionId: resolvedCheckoutExtId,
            isAutomatic: discountMethod === "automatic",
            promoTemplate,
            channel,
            mode,
            result: resultJson,
          };
        }
        return {
          success: true,
          actionType: "CREATE_DISCOUNT",
          createdTitle: title || code || "Promotion",
          createdCode: code || "",
          createdId: savedNodeId,
          checkoutExtensionId: resolvedCheckoutExtId,
          isAutomatic: discountMethod === "automatic",
          promoTemplate,
          channel,
          mode,
          result: resultJson,
        };
      } catch (bxgyErr) {
        return { error: "Gagal menyimpan promosi Free Gift / BOGO di Shopify: " + bxgyErr.message };
      }
    }

    // Configure customerGets
    const isPercentage = discountType === "percentage";
    const customerGetsValue = isPercentage
      ? { percentage: discountValue / 100 }
      : {
        discountAmount: {
          amount: discountValue,
          appliesOnEachItem: false,
        },
      };

    const customerGetsItems =
      (appliesTo === "specific" || appliesTo === "specific_variants") && productGids.length > 0
        ? {
          products: {
            productsToAdd: productGids,
          },
        }
        : {
          all: true,
        };

    // 4b. UPDATE DISCOUNT (EDITING EXISTING SAVED DISCOUNT IN SHOPIFY)
    if (actionType === "UPDATE_DISCOUNT") {
      const editId = formData.get("id")?.toString()?.trim();
      const mode = formData.get("mode")?.toString() || "live";
      // Only update if editId is a valid Shopify GID. Otherwise fall through to CREATE_DISCOUNT!
      if (editId && editId.startsWith("gid://shopify/")) {
        // Also persist mode metafield on discount node
        try {
          await admin.graphql(
            `#graphql
            mutation SetDiscountNodeMode($metafields: [MetafieldsSetInput!]!) {
              metafieldsSet(metafields: $metafields) {
                metafields { id key value }
                userErrors { field message }
              }
            }
          `,
            {
              variables: {
                metafields: [
                  {
                    ownerId: editId,
                    namespace: "custom",
                    key: "discount_mode",
                    type: "single_line_text_field",
                    value: mode,
                  },
                  {
                    ownerId: editId,
                    namespace: "custom",
                    key: "channel",
                    type: "single_line_text_field",
                    value: channel || "all",
                  },
                ],
              },
            }
          );
        } catch (mErr) {
          console.error("Failed to set discount_mode on editId:", mErr);
        }
        const isAuto = editId.includes("DiscountAutomaticNode") || discountMethod === "automatic";

        if (isAuto) {
          let isAppFunctionNode = false;
          try {
            const typeCheckJson = await executeShopifyGraphql(
              admin,
              `#graphql
                query CheckAutoNodeType($id: ID!) {
                  discountNode(id: $id) {
                    discount {
                      __typename
                    }
                  }
                }
              `,
              { variables: { id: editId } },
            );
            isAppFunctionNode = typeCheckJson?.data?.discountNode?.discount?.__typename === "DiscountAutomaticApp";
          } catch {
            isAppFunctionNode = false;
          }

          if (isAppFunctionNode) {
            try {
              const updatedChannelCfg = {
                channel: channel || "all",
                mode,
                title: title || finalTitle || "Diskon Otomatis",
                discountType: isPercentage ? "percentage" : "fixed",
                value: discountValue,
                minRequirementType: minReqType,
                minRequirementValue: minReqValue,
                appliesTo,
                productIds: appliesTo === "specific" ? productGids : [],
              };
              const appUpdateJson = await executeShopifyGraphql(
                admin,
                `#graphql
                  mutation UpdateChannelAutomaticAppDiscount($id: ID!, $automaticAppDiscount: DiscountAutomaticAppInput!) {
                    discountAutomaticAppUpdate(id: $id, automaticAppDiscount: $automaticAppDiscount) {
                      automaticAppDiscount {
                        discountId
                        title
                        status
                      }
                      userErrors {
                        field
                        message
                      }
                    }
                  }
                `,
                {
                  variables: {
                    id: editId,
                    automaticAppDiscount: {
                      title: finalTitle,
                      discountClasses: appliesTo === "all" ? ["ORDER", "PRODUCT"] : ["PRODUCT"],
                      combinesWith,
                      metafields: [
                        {
                          namespace: "custom",
                          key: "channel_config",
                          type: "json",
                          value: JSON.stringify(updatedChannelCfg),
                        },
                      ],
                    },
                  },
                },
              );
              const appUpdErrors =
                appUpdateJson?.errors ||
                appUpdateJson?.data?.discountAutomaticAppUpdate?.userErrors ||
                [];
              if (appUpdErrors.length > 0) {
                console.error("[discountAutomaticAppUpdate] failed:", JSON.stringify(appUpdErrors));
                return { error: appUpdErrors[0].message || "Failed updating channel automatic discount" };
              }
              await enqueueStorefrontSync(actionShopKey, admin).catch((err) => console.error("enqueueStorefrontSync error:", err));
              return {
                success: true,
                actionType: "UPDATE_DISCOUNT",
                updatedTitle: title || "Diskon Otomatis",
                updatedId: editId,
                isAutomatic: true,
                channelScopedFunction: true,
              };
            } catch (appUpdErr) {
              return { error: "Gagal memperbarui Channel Automatic Discount Function: " + appUpdErr.message };
            }
          }

          const updateAutoMutation = `#graphql
          mutation UpdateCustomAutomaticDiscount($id: ID!, $automaticBasicDiscount: DiscountAutomaticBasicInput!) {
            discountAutomaticBasicUpdate(id: $id, automaticBasicDiscount: $automaticBasicDiscount) {
              automaticDiscountNode {
                id
                automaticDiscount {
                  ... on DiscountAutomaticBasic {
                    title
                    status
                  }
                }
              }
              userErrors {
                field
                message
                code
              }
            }
          }
        `;

          try {
            const basicAutoDiscountInput = {
              title: finalTitle,
              customerGets: {
                value: customerGetsValue,
                items: customerGetsItems,
              },
              combinesWith,
            };

            if (minimumRequirement) {
              basicAutoDiscountInput.minimumRequirement = minimumRequirement;
            }

            const response = await admin.graphql(updateAutoMutation, {
              variables: {
                id: editId,
                automaticBasicDiscount: basicAutoDiscountInput,
              },
            });

            const resJson = await response.json();
            if (resJson.errors && resJson.errors.length > 0) {
              return { error: resJson.errors[0].message };
            }
            const updateErrors = resJson.data?.discountAutomaticBasicUpdate?.userErrors || [];
            if (updateErrors.length > 0) {
              return { error: updateErrors[0].message };
            }
            const updatedNode = resJson.data?.discountAutomaticBasicUpdate?.automaticDiscountNode;
            const optimisticUpdatedDiscount = {
              id: editId,
              metafield: { value: mode },
              channelMeta: { value: channel || "all" },
              automaticDiscount: {
                __typename: "DiscountAutomaticBasic",
                title: finalTitle || title || "Diskon Otomatis",
                status: updatedNode?.automaticDiscount?.status || "ACTIVE",
                customerGets: {
                  value: { percentage: isPercentage ? discountValue / 100 : null },
                  items: appliesTo === "all" ? { allItems: true } : { products: { nodes: (productGids || []).map((id) => ({ id })) } },
                },
                minimumRequirement:
                  minReqType === "quantity" && minReqValue > 0
                    ? { greaterThanOrEqualToQuantity: String(minReqValue) }
                    : minReqType === "subtotal" && minReqValue > 0
                      ? { greaterThanOrEqualToSubtotal: { amount: String(minReqValue) } }
                      : null,
              },
            };

            if ((appliesTo === "all" || (productGids && productGids.length > 0)) && isPercentage) {
              let minSpendFormatted = "";
              if (minReqType === "subtotal" && minReqValue > 0) {
                minSpendFormatted = "Rp " + Number(minReqValue).toLocaleString("id-ID");
              } else if (minReqType === "quantity" && minReqValue > 0) {
                minSpendFormatted = minReqValue + " item";
              } else {
                minSpendFormatted = "Tanpa minimal";
              }
              let promoType = "order";
              const lowerTitle = (title || "").toLowerCase();
              if (promoTemplate === "tiered_discount" || minReqType === "quantity" || lowerTitle.includes("tiered") || lowerTitle.includes("beli banyak")) {
                promoType = "tiered";
              } else if (promoTemplate === "combined_discount" || lowerTitle.includes("combined") || lowerTitle.includes("milestone")) {
                promoType = "combined";
              } else if (promoTemplate === "shipping_discount" || lowerTitle.includes("shipping") || lowerTitle.includes("ongkir")) {
                promoType = "shipping";
              }

              if (mode !== "test" && channel !== "mobile") {
                if (appliesTo === "all") {
                  await syncShopGlobalDiscountMetafield(admin, discountValue, minSpendFormatted, promoType, title || "Diskon Otomatis", combinedOptionsRaw);
                } else if (productGids && productGids.length > 0) {
                  await syncProductDiscountMetafield(admin, productGids, discountValue, minSpendFormatted, promoType, title || "Diskon Otomatis", combinedOptionsRaw);
                }
              }
              await enqueueStorefrontSync(actionShopKey, admin, optimisticUpdatedDiscount).catch((err) => console.error("enqueueStorefrontSync error:", err));
            } else {
              await enqueueStorefrontSync(actionShopKey, admin, optimisticUpdatedDiscount).catch((err) => console.error("enqueueStorefrontSync error:", err));
            }

            return {
              success: true,
              actionType: "UPDATE_DISCOUNT",
              updatedTitle: title || "Diskon Otomatis",
              updatedId: editId,
              isAutomatic: true,
              discountValue,
              discountType,
              promoTemplate,
              channel,
              appliesTo,
              mode,
              result: resJson,
            };
          } catch (err) {
            return { error: "Gagal memperbarui diskon otomatis di Shopify: " + err.message };
          }
        } else {
          const updateCodeMutation = `#graphql
          mutation UpdateCustomCodeDiscount($id: ID!, $basicCodeDiscount: DiscountCodeBasicInput!) {
            discountCodeBasicUpdate(id: $id, basicCodeDiscount: $basicCodeDiscount) {
              codeDiscountNode {
                id
                codeDiscount {
                  ... on DiscountCodeBasic {
                    title
                    status
                  }
                }
              }
              userErrors {
                field
                message
                code
              }
            }
          }
        `;

          try {
            const usageLimitVal = formData.get("usageLimit")?.toString()?.trim();
            const appliesOnceVal = formData.get("appliesOncePerCustomer")?.toString();

            const basicCodeDiscountInput = {
              title: finalTitle,
              customerGets: {
                value: customerGetsValue,
                items: customerGetsItems,
              },
              customerSelection: {
                all: true,
              },
              combinesWith,
            };

            if (usageLimitVal && !isNaN(parseInt(usageLimitVal, 10)) && parseInt(usageLimitVal, 10) > 0) {
              basicCodeDiscountInput.usageLimit = parseInt(usageLimitVal, 10);
            } else {
              basicCodeDiscountInput.usageLimit = null;
            }

            if (appliesOnceVal !== undefined && appliesOnceVal !== "") {
              basicCodeDiscountInput.appliesOncePerCustomer = appliesOnceVal === "true";
            }

            if (code) {
              basicCodeDiscountInput.code = code;
            }

            if (minimumRequirement) {
              basicCodeDiscountInput.minimumRequirement = minimumRequirement;
            }

            const response = await admin.graphql(updateCodeMutation, {
              variables: {
                id: editId,
                basicCodeDiscount: basicCodeDiscountInput,
              },
            });

            const resJson = await response.json();
            if (resJson.errors && resJson.errors.length > 0) {
              return { error: resJson.errors[0].message };
            }
            const errors = resJson.data?.discountCodeBasicUpdate?.userErrors || [];
            if (errors.length > 0) {
              return { error: errors[0].message };
            }

            try {
              await admin.graphql(
                `#graphql
                mutation SetDiscountNodeMetafields($metafields: [MetafieldsSetInput!]!) {
                  metafieldsSet(metafields: $metafields) {
                    metafields { id key value }
                    userErrors { field message }
                  }
                }
              `,
                {
                  variables: {
                    metafields: [
                      {
                        ownerId: editId,
                        namespace: "custom",
                        key: "discount_mode",
                        type: "single_line_text_field",
                        value: mode,
                      },
                      {
                        ownerId: editId,
                        namespace: "custom",
                        key: "channel",
                        type: "single_line_text_field",
                        value: channel || "all",
                      },
                    ],
                  },
                }
              );
            } catch (mErr) {
              console.error("Failed to set metafields on editId:", mErr);
            }

            // Background coalesced storefront sync so UI response is instant
            enqueueStorefrontSync(actionShopKey, admin).catch((err) => console.error("enqueueStorefrontSync error:", err));
            return {
              success: true,
              actionType: "UPDATE_DISCOUNT",
              updatedCode: code,
              updatedTitle: title || code,
              updatedId: editId,
              isAutomatic: false,
              discountValue,
              discountType,
              promoTemplate,
              channel,
              appliesTo,
              mode,
              result: resJson,
            };
          } catch (err) {
            return { error: "Gagal memperbarui diskon kupon di Shopify: " + err.message };
          }
        }
      }
    }

    // IF AUTOMATIC DISCOUNT (NO CODE NEEDED - TIERED, COMBINED, SHIPPING, OR CHANNEL-SCOPED FUNCTION)
    if (discountMethod === "automatic") {
      const useChannelFunction = (channel === "mobile" || channel === "web") && promoTemplate !== "shipping_discount";
      const autoCreateMode = formData.get("mode")?.toString() || "live";
      const channelFnConfig = {
        channel,
        mode: autoCreateMode,
        title: title || finalTitle || "Diskon Otomatis",
        discountType: isPercentage ? "percentage" : "fixed",
        value: discountValue,
        minRequirementType: minReqType,
        minRequirementValue: minReqValue,
        appliesTo,
        productIds: appliesTo === "specific" ? productGids : [],
      };

      if (useChannelFunction) {
        try {
          const createAppAutoMutation = `#graphql
            mutation CreateChannelAutomaticAppDiscount($automaticAppDiscount: DiscountAutomaticAppInput!) {
              discountAutomaticAppCreate(automaticAppDiscount: $automaticAppDiscount) {
                automaticAppDiscount {
                  discountId
                  title
                  status
                }
                userErrors {
                  field
                  message
                }
              }
            }
          `;
          const appDiscountRes = await admin.graphql(createAppAutoMutation, {
            variables: {
              automaticAppDiscount: {
                title: finalTitle,
                functionHandle: "omnipromo-channel-discount",
                startsAt: new Date().toISOString(),
                discountClasses: appliesTo === "all" ? ["ORDER", "PRODUCT"] : ["PRODUCT"],
                combinesWith,
                metafields: [
                  {
                    namespace: "custom",
                    key: "channel_config",
                    type: "json",
                    value: JSON.stringify(channelFnConfig),
                  },
                  {
                    namespace: "custom",
                    key: "discount_mode",
                    type: "single_line_text_field",
                    value: autoCreateMode,
                  },
                  {
                    namespace: "custom",
                    key: "channel",
                    type: "single_line_text_field",
                    value: channel,
                  },
                ],
              },
            },
          });
          const appDiscountJson = await appDiscountRes.json();
          const appErrors =
            appDiscountJson.errors ||
            appDiscountJson.data?.discountAutomaticAppCreate?.userErrors ||
            [];
          if (appErrors.length > 0) {
            console.error("[discountAutomaticAppCreate] failed:", JSON.stringify(appDiscountJson));
            return { error: appErrors[0].message || "Gagal membuat Channel Automatic Discount Function" };
          }
          const createdAppId = appDiscountJson.data?.discountAutomaticAppCreate?.automaticAppDiscount?.discountId;
          if (!createdAppId) {
            console.error("[discountAutomaticAppCreate] missing discountId:", JSON.stringify(appDiscountJson));
            return { error: "Shopify tidak mengembalikan ID diskon untuk Channel Automatic Function." };
          }
          await enqueueStorefrontSync(actionShopKey, admin).catch((bgErr) => {
            console.error("Storefront sync error:", bgErr);
          });
          return {
            success: true,
            actionType: "CREATE_DISCOUNT",
            createdTitle: title || "Diskon Otomatis",
            createdId: createdAppId,
            mode: autoCreateMode,
            isAutomatic: true,
            channelScopedFunction: true,
          };
        } catch (fnErr) {
          return { error: "Gagal membuat Channel Automatic Discount Function: " + fnErr.message };
        }
      }

      const createAutoMutation = `#graphql
      mutation CreateCustomAutomaticDiscount($automaticBasicDiscount: DiscountAutomaticBasicInput!) {
        discountAutomaticBasicCreate(automaticBasicDiscount: $automaticBasicDiscount) {
          automaticDiscountNode {
            id
            automaticDiscount {
              ... on DiscountAutomaticBasic {
                title
                status
              }
            }
          }
          userErrors {
            field
            message
            code
          }
        }
      }
    `;

      try {
        const basicAutoDiscountInput = {
          title: finalTitle,
          startsAt: new Date().toISOString(),
          customerGets: {
            value: customerGetsValue,
            items: customerGetsItems,
          },
          combinesWith,
        };

        if (minimumRequirement) {
          basicAutoDiscountInput.minimumRequirement = minimumRequirement;
        }

        const response = await admin.graphql(createAutoMutation, {
          variables: {
            automaticBasicDiscount: basicAutoDiscountInput,
          },
        });

        const resJson = await response.json();
        const errors = resJson.data?.discountAutomaticBasicCreate?.userErrors || [];
        if (errors.length > 0) {
          return { error: errors[0].message };
        }

        let minSpendFormatted = "Tanpa minimal";
        if (minReqType === "subtotal" && minReqValue > 0) {
          minSpendFormatted = "Rp " + Number(minReqValue).toLocaleString("id-ID");
        } else if (minReqType === "quantity" && minReqValue > 0) {
          minSpendFormatted = minReqValue + " item";
        }

        let promoType = "order";
        const lowerTitle = (title || "").toLowerCase();
        if (promoTemplate === "tiered_discount" || minReqType === "quantity" || lowerTitle.includes("tiered") || lowerTitle.includes("beli banyak")) {
          promoType = "tiered";
        } else if (promoTemplate === "combined_discount" || lowerTitle.includes("combined") || lowerTitle.includes("milestone")) {
          promoType = "combined";
        } else if (promoTemplate === "shipping_discount" || lowerTitle.includes("shipping") || lowerTitle.includes("ongkir")) {
          promoType = "shipping";
        }

        const createdId = resJson.data?.discountAutomaticBasicCreate?.automaticDiscountNode?.id;
        const createMode = formData.get("mode")?.toString() || "live";

        const optimisticDiscount = createdId ? {
          id: createdId,
          metafield: { value: createMode },
          channelMeta: { value: channel || "all" },
          automaticDiscount: {
            __typename: "DiscountAutomaticBasic",
            title: finalTitle || title || "Diskon Otomatis",
            status: "ACTIVE",
            customerGets: {
              value: { percentage: isPercentage ? discountValue / 100 : null },
              items: appliesTo === "all" ? { allItems: true } : { products: { nodes: (productGids || []).map((id) => ({ id })) } },
            },
            minimumRequirement:
              minReqType === "quantity" && minReqValue > 0
                ? { greaterThanOrEqualToQuantity: String(minReqValue) }
                : minReqType === "subtotal" && minReqValue > 0
                  ? { greaterThanOrEqualToSubtotal: { amount: String(minReqValue) } }
                  : null,
          },
        } : null;

        if (createdId) {
          await admin.graphql(
            `#graphql
            mutation SetDiscountNodeMode($metafields: [MetafieldsSetInput!]!) {
              metafieldsSet(metafields: $metafields) {
                metafields { id key value }
                userErrors { field message }
              }
            }
          `,
            {
              variables: {
                metafields: [
                  {
                    ownerId: createdId,
                    namespace: "custom",
                    key: "discount_mode",
                    type: "single_line_text_field",
                    value: createMode,
                  },
                  {
                    ownerId: createdId,
                    namespace: "custom",
                    key: "channel",
                    type: "single_line_text_field",
                    value: channel || "all",
                  },
                ],
              },
            }
          ).catch((mErr) => console.error("Failed to set discount_mode on createdId:", mErr));
        }

        if ((appliesTo === "all" || (productGids && productGids.length > 0)) && isPercentage && createMode !== "test" && channel !== "mobile") {
          if (appliesTo === "all") {
            await syncShopGlobalDiscountMetafield(admin, discountValue, minSpendFormatted, promoType, title || "Diskon Otomatis", combinedOptionsRaw);
          } else if (productGids && productGids.length > 0) {
            await syncProductDiscountMetafield(admin, productGids, discountValue, minSpendFormatted, promoType, title || "Diskon Otomatis", combinedOptionsRaw);
          }
        }
        await enqueueStorefrontSync(actionShopKey, admin, optimisticDiscount).catch((bgErr) => {
          console.error("Storefront sync error:", bgErr);
        });
        return {
          success: true,
          actionType: "CREATE_DISCOUNT",
          createdTitle: title || "Diskon Otomatis",
          createdId,
          mode: createMode,
          isAutomatic: true,
          discountValue,
          discountType,
          promoTemplate,
          channel,
          appliesTo,
          result: resJson,
        };
      } catch (err) {
        return { error: "Gagal membuat diskon otomatis di Shopify: " + err.message };
      }
    }

    // IF CODE DISCOUNT (KUPON / VOUCHER)
    const createMutation = `#graphql
    mutation CreateCustomDiscount($basicCodeDiscount: DiscountCodeBasicInput!) {
      discountCodeBasicCreate(basicCodeDiscount: $basicCodeDiscount) {
        codeDiscountNode {
          id
          codeDiscount {
            ... on DiscountCodeBasic {
              title
              status
            }
          }
        }
        userErrors {
          field
          message
          code
        }
      }
    }
  `;

    try {
      const usageLimitVal = formData.get("usageLimit")?.toString()?.trim();
      const appliesOnceVal = formData.get("appliesOncePerCustomer")?.toString();

      const basicCodeDiscountInput = {
        title: finalTitle,
        code: code,
        startsAt: new Date().toISOString(),
        customerGets: {
          value: customerGetsValue,
          items: customerGetsItems,
        },
        appliesOncePerCustomer: appliesOnceVal === "true",
        customerSelection: {
          all: true,
        },
        combinesWith,
      };

      if (usageLimitVal && !isNaN(parseInt(usageLimitVal, 10)) && parseInt(usageLimitVal, 10) > 0) {
        basicCodeDiscountInput.usageLimit = parseInt(usageLimitVal, 10);
      }

      if (minimumRequirement) {
        basicCodeDiscountInput.minimumRequirement = minimumRequirement;
      }

      const response = await admin.graphql(createMutation, {
        variables: {
          basicCodeDiscount: basicCodeDiscountInput,
        },
      });

      const resJson = await response.json();
      const errors = resJson.data?.discountCodeBasicCreate?.userErrors || [];
      if (errors.length > 0) {
        return { error: errors[0].message };
      }

      const createdId = resJson.data?.discountCodeBasicCreate?.codeDiscountNode?.id;
      const createMode = formData.get("mode")?.toString() || "live";
      if (createdId) {
        try {
          await admin.graphql(
            `#graphql
            mutation SetDiscountNodeMode($metafields: [MetafieldsSetInput!]!) {
              metafieldsSet(metafields: $metafields) {
                metafields { id key value }
                userErrors { field message }
              }
            }
          `,
            {
              variables: {
                metafields: [
                  {
                    ownerId: createdId,
                    namespace: "custom",
                    key: "discount_mode",
                    type: "single_line_text_field",
                    value: createMode,
                  },
                  {
                    ownerId: createdId,
                    namespace: "custom",
                    key: "channel",
                    type: "single_line_text_field",
                    value: channel || "all",
                  },
                ],
              },
            }
          );
        } catch (mErr) {
          console.error("Failed to set discount_mode on createdId:", mErr);
        }
      }
      if (channel === "mobile" || channel === "web") {
        await ensureChannelValidatorActive(admin, session?.shop).catch(() => { });
      }
      // Background coalesced storefront sync so UI response is instant (< 300ms)
      enqueueStorefrontSync(actionShopKey, admin).catch((err) => console.error("enqueueStorefrontSync error:", err));
      return {
        success: true,
        actionType: "CREATE_DISCOUNT",
        createdCode: code,
        createdTitle: title || code,
        createdId,
        mode: createMode,
        isAutomatic: false,
        discountValue,
        discountType,
        promoTemplate,
        channel,
        appliesTo,
        result: resJson,
      };
    } catch (err) {
      return { error: "Gagal membuat diskon di Shopify: " + err.message };
    }
  } catch (fatalErr) {
    console.error("Action fatal error:", fatalErr);
    return { error: fatalErr.message || "Terjadi kesalahan saat memproses permintaan." };
  }
};

export function shouldRevalidate({ formData, actionResult, defaultShouldRevalidate }) {
  const actionType = formData?.get("actionType")?.toString();
  if (
    (actionType === "TOGGLE_STATUS" || actionType === "TOGGLE_TEST_OR_LIVE") &&
    actionResult?.success === true
  ) {
    return false;
  }
  return defaultShouldRevalidate;
}

// Internationalization (i18n) dictionary imported from ../utils/promoHelpers

export default function Index() {
  const shopify = useAppBridge();
  const fetcher = useFetcher();
  const loaderData = useLoaderData();
  const billingContext = useOutletContext() || {};
  const currentPlan = billingContext.plan || resolvePlanEntitlements("pro-plan", false);
  const planSelectionUrl = billingContext.planSelectionUrl || "";
  const [upgradePrompt, setUpgradePrompt] = useState(null);
  const openUpgradePrompt = (message, requiredPlanHandle = "pro-plan") => {
    const reqPlan = PLAN_ENTITLEMENTS[requiredPlanHandle] || PLAN_ENTITLEMENTS["pro-plan"];
    setUpgradePrompt({
      message,
      requiredPlanName: reqPlan.name,
      requiredPlanPrice: reqPlan.priceMonthlyUsd,
    });
  };
  const openPricingPage = () => {
    if (!planSelectionUrl) return;
    try {
      window.open(planSelectionUrl, "_top");
    } catch {
      window.location.href = planSelectionUrl;
    }
  };
  const revalidator = useRevalidator();

  const storeProducts = loaderData?.products || [];
  const storeCollections = loaderData?.collections || [];
  const savedDisplayConfig = loaderData?.displayConfig || null;
  const products = storeProducts;
  const initialDiscounts = loaderData?.discounts || [];
  const [statusOverrides, setStatusOverrides] = useState({});
  const [deletedDiscountIds, setDeletedDiscountIds] = useState([]);

  // Optimistic effective discounts list with instant status updates
  const effectiveDiscounts = useMemo(() => {
    let list = initialDiscounts.filter((d) => !deletedDiscountIds.includes(d.id));
    if (!statusOverrides || Object.keys(statusOverrides).length === 0) return list;
    return list.map((d) => {
      if (statusOverrides[d.id] !== undefined) {
        return { ...d, status: statusOverrides[d.id] };
      }
      return d;
    });
  }, [initialDiscounts, statusOverrides, deletedDiscountIds]);

  const discounts = effectiveDiscounts;
  const activeDiscounts = useMemo(() => discounts.filter((d) => d.status === "ACTIVE"), [discounts]);

  // Sync / cleanup overrides when loader data arrives
  useEffect(() => {
    if (initialDiscounts && initialDiscounts.length > 0) {
      setStatusOverrides((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const item of initialDiscounts) {
          if (next[item.id] === item.status) {
            delete next[item.id];
            changed = true;
          }
        }
        return changed ? next : prev;
      });
      setDeletedDiscountIds((prev) => {
        const remaining = prev.filter((id) => initialDiscounts.some((d) => d.id === id));
        return remaining.length !== prev.length ? remaining : prev;
      });
    }
  }, [initialDiscounts]);

  // Revert optimistic state if server returns error
  useEffect(() => {
    if (fetcher.data?.error) {
      if (fetcher.formData?.get("actionType") === "TOGGLE_STATUS") {
        const id = fetcher.formData.get("id");
        if (id) {
          setStatusOverrides((prev) => {
            const next = { ...prev };
            delete next[id];
            return next;
          });
        }
      } else if (fetcher.formData?.get("actionType") === "DELETE_DISCOUNT") {
        const id = fetcher.formData.get("id");
        if (id) {
          setDeletedDiscountIds((prev) => prev.filter((dId) => dId !== id));
        }
      }
    }
  }, [fetcher.data]);

  const shopInfo = loaderData?.shop || { name: "Store", currencyCode: "IDR" };

  const isLoading = ["loading", "submitting"].includes(fetcher.state);
  const [processingState, setProcessingState] = useState(null);
  const wasProcessingBusyRef = useRef(false);

  // Language State: 'en' (default formal) | 'id' (Bahasa Indonesia)
  const [lang, setLang] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("at_discounts_lang");
        if (saved === "id" || saved === "en") return saved;
      } catch (e) { }
    }
    return "en";
  });
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);

  const changeLanguage = (newLang) => {
    setLang(newLang);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("at_discounts_lang", newLang);
      } catch (e) { }
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("at_discounts_lang");
        if (saved && (saved === "id" || saved === "en") && saved !== lang) {
          setLang(saved);
        }
      } catch (e) { }
    }
  }, []);

  const t = I18N[lang] || I18N.en;

  // Dark Mode Theme State (saved in localStorage with system preference fallback)
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("at_discounts_theme");
        if (saved) return saved === "dark";
        if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
          return true;
        }
      } catch (e) { }
    }
    return false;
  });

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("at_discounts_theme", next ? "dark" : "light");
        } catch (e) { }
      }
      return next;
    });
  };

  const theme = {
    bg: isDarkMode ? "#0B0F17" : "#F4F6F8",
    cardBg: isDarkMode ? "#131C2E" : "#FFFFFF",
    headerBg: isDarkMode ? "#0F172A" : "#FFFFFF",
    border: isDarkMode ? "#22314E" : "#D8DCE2",
    subtleBorder: isDarkMode ? "#1B2840" : "#E2E8F0",
    textPrimary: isDarkMode ? "#F8FAFC" : "#1A1D20",
    textSecondary: isDarkMode ? "#94A3B8" : "#5C5F62",
    inputBg: isDarkMode ? "#0C1220" : "#FFFFFF",
    tableRowHover: isDarkMode ? "#17233B" : "#F8FAFC",
    segmentedBg: isDarkMode ? "#17233B" : "#EBEFF5",
    segmentedActive: isDarkMode ? "#22314E" : "#FFFFFF",
    previewBoxBg: isDarkMode ? "#0A0F1D" : "#F8FAFC",
    previewBoxBorder: isDarkMode ? "#1E2B45" : "#E2E8F0",
  };

  // Multi-page navigation state: 'promotions' | 'catalog' | 'create_form' | 'analytics' | 'simulator' | 'settings'
  const [activeTab, setActiveTab] = useState("promotions");
  const [isSaveBarOpen, setIsSaveBarOpen] = useState(false);

  // Specific products modal viewer state
  const [viewingProductsDiscount, setViewingProductsDiscount] = useState(null);

  // Modern Enterprise Delete Confirmation Modal State
  const [deleteConfirmDiscount, setDeleteConfirmDiscount] = useState(null);
  const [selectedBulkIds, setSelectedBulkIds] = useState([]);
  const [isBulkStatusMenuOpen, setIsBulkStatusMenuOpen] = useState(false);
  const [bulkStatusMenuPos, setBulkStatusMenuPos] = useState(null);
  const [bulkStatusConfirm, setBulkStatusConfirm] = useState(null);
  const [bulkDeleteConfirmIds, setBulkDeleteConfirmIds] = useState(null);
  const bulkStatusBtnRef = useRef(null);

  // Helper to extract full product information (image, price, handle)
  const getProductDetails = (rawProd) => {
    const prodTitle = typeof rawProd === "string" ? rawProd : rawProd?.title || "";
    const prodId = typeof rawProd === "object" ? rawProd?.id : "";
    const match = storeProducts.find(
      (p) =>
        (prodId && p.id === prodId) ||
        (prodTitle && p.title.toLowerCase().trim() === prodTitle.toLowerCase().trim())
    );
    return {
      id: prodId || match?.id || "",
      title: prodTitle || match?.title || (lang === "en" ? "Store Product" : "Produk Toko"),
      handle: match?.handle || "",
      imageUrl: match?.imageUrl || null,
      price: match?.price || null,
      variantId: match?.variantId || "",
      availableForSale: match?.availableForSale ?? true,
    };
  };

  // Helper to determine Promo Type for table view (supports English and Indonesian)
  const getPromoType = (item) => {
    const raw = (item.promoType || "").toLowerCase();
    const t = (item.title || item.cleanTitle || "").toLowerCase();
    const isEn = lang === "en";

    if (raw.includes("tiered") || t.includes("tiered") || t.includes("beli banyak") || t.includes("volume") || t.includes("quantity break")) {
      return isEn ? "Tiered Discount" : "Diskon Bertingkat";
    }
    if (raw.includes("checkout") || t.includes("checkout gift") || t.includes("gift on checkout")) {
      return isEn ? "Free gift on Checkout" : "Hadiah Gratis Checkout";
    }
    if (raw.includes("bogo") || t.includes("bogo") || t.includes("beli 1 gratis 1")) {
      return "BOGO";
    }
    if (raw.includes("buy x") || raw.includes("get y") || t.includes("buy x get y")) {
      return "Buy X Get Y";
    }
    if (raw.includes("gift") || t.includes("gift") || t.includes("hadiah") || t.includes("free gift")) {
      return isEn ? "Free Gift" : "Hadiah Gratis";
    }
    if (raw.includes("shipping") || t.includes("shipping") || t.includes("ongkir")) {
      return isEn ? "Free Shipping" : "Gratis Ongkir";
    }
    if (raw.includes("combined") || t.includes("combined") || t.includes("milestone") || t.includes("spend more")) {
      return isEn ? "Combined Discount" : "Diskon Gabungan";
    }
    if (!item.isAllItems || (item.targetProducts && item.targetProducts.length > 0) || raw.includes("product") || t.includes("product")) {
      return isEn ? "Product Discount" : "Diskon Produk";
    }
    return isEn ? "Order Discount" : "Diskon Pesanan";
  };

  // Helper for template display name in create form
  const getSelectedTemplateDisplayName = (key, currentLang) => {
    const isEn = currentLang === "en";
    switch (key) {
      case "tiered_discount":
        return isEn ? "Tiered Discount" : "Diskon Bertingkat";
      case "combined_discount":
        return isEn ? "Combined Discount" : "Diskon Gabungan";
      case "shipping_discount":
        return isEn ? "Free Shipping Discount" : "Diskon Bebas Ongkir";
      case "order_discount":
        return isEn ? "Order Discount" : "Diskon Pesanan";
      case "free_gift":
        return isEn ? "Free Gift With Purchase" : "Hadiah Gratis Pembelian";
      case "bogo":
        return isEn ? "BOGO discount" : "Diskon BOGO";
      case "buy_x_get_y":
        return "Buy X get Y";
      case "free_gift_checkout":
        return isEn ? "Free gift on checkout" : "Hadiah gratis di checkout";
      case "custom_builder":
        return isEn ? "Custom Discount Builder" : "Pembuat Diskon Kustom";
      default:
        return isEn ? "Custom Discount" : "Diskon Kustom";
    }
  };

  // Helper to dynamically render simulator result according to active language
  const getRenderedSimResult = (result, currentLang) => {
    if (!result) return null;
    const isEn = currentLang === "en";

    // 1. Not found
    const isNotFound = result.type === "NOT_FOUND" ||
      (result.title && (result.title.includes("Not Found") || result.title.includes("Tidak Ditemukan")));
    if (isNotFound) {
      const code = result.code || result.simCode || simCode;
      return {
        valid: false,
        title: isEn ? "❌ Promo Code Not Found" : "❌ Kode Promo Tidak Ditemukan",
        message: isEn
          ? `Promo code '${code}' was not found in the Shopify discount registry.`
          : `Kode promo '${code}' tidak terdaftar di sistem diskon toko Shopify.`,
      };
    }

    // 2. Inactive
    const isInactive = result.type === "INACTIVE" ||
      (result.title && (result.title.includes("Inactive") || result.title.includes("Nonaktif")));
    if (isInactive) {
      const code = result.code || (result.target && result.target.code) || "";
      return {
        valid: false,
        title: isEn ? "⚠️ Discount Currently Inactive" : "⚠️ Diskon Sedang Nonaktif",
        message: isEn
          ? `Promo code '${code}' is currently deactivated in Shopify Admin.`
          : `Kode promo '${code}' sedang dinonaktifkan di Shopify Admin.`,
      };
    }

    // 3. Success / Applied
    const isSuccess = (result.type === "SUCCESS" || result.valid === true) &&
      !result.title?.includes("Blocked") && !result.title?.includes("Dicegah");
    if (isSuccess) {
      const val = result.value || (result.target && result.target.value) || "";
      const chan = result.simChannel || simChannel;
      return {
        valid: true,
        title: isEn
          ? `✅ Discount ${val} Applied Successfully!`
          : `✅ Diskon ${val} Berhasil Digunakan!`,
        message: isEn
          ? `Transaction valid on channel ${chan === "mobile" ? "Native Mobile App (Storefront API)" : "Website Browser (Desktop / Mobile Web)"}. Discount amount ${val} is applied directly at checkout.`
          : `Transaksi valid di saluran ${chan === "mobile" ? "Aplikasi Mobile (Storefront API)" : "Browser Website (Desktop / Mobile Web)"}. Potongan harga ${val} langsung terpotong di kasir checkout toko.`,
      };
    }

    // 4. Blocked by Channel Shield
    const isMobileTarget = result.targetChannel === "mobile" ||
      (result.target && result.target.channel === "mobile") ||
      (result.message && result.message.toLowerCase().includes("mobile app"));

    return {
      valid: false,
      title: isEn
        ? "🛑 Checkout Blocked (Channel Protection Enforced)!"
        : "🛑 Checkout Dicegah (Proteksi Saluran Ditegakkan)!",
      message: isEn
        ? (isMobileTarget
          ? "⚠️ This promotional discount voucher is exclusive to transactions completed via the official Mobile App on Google Play / App Store!"
          : "⚠️ This promotion voucher is strictly valid for orders placed through the official online store website.")
        : (isMobileTarget
          ? "⚠️ Voucher diskon promosi ini eksklusif untuk transaksi yang diselesaikan melalui Aplikasi Mobile resmi di Google Play / App Store!"
          : "⚠️ Voucher promosi ini hanya berlaku untuk pesanan melalui website resmi toko."),
    };
  };

  // Helper to cleanly format promo titles (strips duplicate [ 🌐 All Channels ], [ 💻 Web Only ], etc.)
  const cleanPromoTitle = (t) => {
    if (!t) return lang === "en" ? "Discount Promotion" : "Promosi Diskon";
    return stripPromoChannelPrefix(t) || (lang === "en" ? "Discount Promotion" : "Promosi Diskon");
  };

  // Real-time Analytics Calculations from Shopify Data
  const totalShopifyRedemptions = useMemo(() => {
    return effectiveDiscounts.reduce((sum, d) => sum + (Number(d.redeemed) || 0), 0);
  }, [effectiveDiscounts]);

  const mobilePromos = useMemo(() => {
    return effectiveDiscounts.filter((d) => d.channel === "mobile");
  }, [effectiveDiscounts]);

  const webPromos = useMemo(() => {
    return effectiveDiscounts.filter((d) => d.channel === "web");
  }, [effectiveDiscounts]);

  const allChannelPromos = useMemo(() => {
    return effectiveDiscounts.filter((d) => d.channel === "all");
  }, [effectiveDiscounts]);

  const activePromos = useMemo(() => {
    return effectiveDiscounts.filter((d) => d.status === "ACTIVE");
  }, [effectiveDiscounts]);

  const mobileRedemptions = useMemo(() => {
    return mobilePromos.reduce((sum, d) => sum + (Number(d.redeemed) || 0), 0);
  }, [mobilePromos]);

  const webRedemptions = useMemo(() => {
    return webPromos.concat(allChannelPromos).reduce((sum, d) => sum + (Number(d.redeemed) || 0), 0);
  }, [webPromos, allChannelPromos]);

  // Real-time Channel Interceptions Tracking
  const [interceptionLogs, setInterceptionLogs] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("omnipromo_interceptions");
        if (saved) return JSON.parse(saved);
      } catch (e) { }
    }
    return [
      { id: 1, code: "ATMOBILE20", attemptedChannel: "web", targetChannel: "mobile", time: "14:12 WIB", status: "DICEGAT", reason: "Mencoba pakai voucher eksklusif mobile di browser web" },
      { id: 2, code: "ATMOBILE25", attemptedChannel: "web", targetChannel: "mobile", time: "11:45 WIB", status: "DICEGAT", reason: "Mencoba pakai voucher eksklusif mobile di browser web" },
    ];
  });

  const recordInterception = (promoCode, targetChan, attemptedChan) => {
    const newLog = {
      id: Date.now(),
      code: promoCode,
      attemptedChannel: attemptedChan,
      targetChannel: targetChan,
      time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB",
      status: "DICEGAT",
      reason: attemptedChan === "web" ? "Mencoba pakai voucher eksklusif mobile di browser web" : "Akses channel tidak sesuai ketentuan voucher",
    };
    setInterceptionLogs((prev) => {
      const updated = [newLog, ...prev];
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("omnipromo_interceptions", JSON.stringify(updated.slice(0, 30)));
        } catch (e) { }
      }
      return updated;
    });
  };

  const analytics = useMemo(() => ({
    mobileOrders: mobileRedemptions,
    webOrders: webRedemptions,
    totalOrders: totalShopifyRedemptions,
    blockedOrders: interceptionLogs?.length || 0,
    activePromotions: activePromos.length,
  }), [mobileRedemptions, webRedemptions, totalShopifyRedemptions, interceptionLogs, activePromos]);

  const handleRefresh = () => {
    try {
      revalidator?.revalidate();
    } catch (e) {
      console.warn("Revalidate error:", e);
    }
    shopify.toast.show(lang === "en" ? "Analytics data refreshed" : "Data analitik berhasil diperbarui");
  };

  // Filter, Pagination & Search state in Promotions view (matches user's clean UI spec)
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedChannelFilter, setSelectedChannelFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [sortBy, setSortBy] = useState("last_edited");
  const [sortOrder, setSortOrder] = useState("desc");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRowIds, setSelectedRowIds] = useState(new Set());
  const [isResourcesOpen, setIsResourcesOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);

  // Create / Edit Form State
  const [editingDiscountId, setEditingDiscountId] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedTemplateKey, setSelectedTemplateKey] = useState("tiered_discount");
  const [selectedTemplateName, setSelectedTemplateName] = useState(lang === "en" ? "Tiered discount" : "Diskon Bertingkat");
  const [code, setCode] = useState("TIERED30");
  const [title, setTitle] = useState(
    lang === "en"
      ? "Buy More Save More - Storewide Tiered"
      : "Beli Banyak Lebih Hemat (Tiered)"
  );
  const [discountType, setDiscountType] = useState("percentage");
  const [discountValue, setDiscountValue] = useState("30");
  const [lastUpdatedDiscountId, setLastUpdatedDiscountId] = useState(null);
  const [channel, setChannel] = useState("all");
  const [appliesTo, setAppliesTo] = useState("all");
  const [targetCollections, setTargetCollections] = useState("");
  const [targetTags, setTargetTags] = useState("");
  const [targetTypes, setTargetTypes] = useState("");
  const [targetAttributes, setTargetAttributes] = useState("");
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [productSearch, setProductSearch] = useState("");
  // BXGY / Free Gift / BOGO states
  const [bxgyBuyType, setBxgyBuyType] = useState("quantity");
  const [bxgyBuyValue, setBxgyBuyValue] = useState("1");
  const [bxgyBuyScope, setBxgyBuyScope] = useState("all");
  const [bxgyBuyProductIds, setBxgyBuyProductIds] = useState([]);
  const [bxgyGetQty, setBxgyGetQty] = useState("1");
  const [bxgyGetDiscountType, setBxgyGetDiscountType] = useState("free");
  const [bxgyGetPercent, setBxgyGetPercent] = useState("100");
  const [bxgyGetAmount, setBxgyGetAmount] = useState("0");
  const [bxgyGetProductIds, setBxgyGetProductIds] = useState([]);
  const [bxgyUsesPerOrderLimit, setBxgyUsesPerOrderLimit] = useState("1");
  const [bxgyAutoAddGift, setBxgyAutoAddGift] = useState(true);
  const [bxgyBuyCollectionIds, setBxgyBuyCollectionIds] = useState([]);
  const [bxgyMultipleTiers, setBxgyMultipleTiers] = useState(false);
  const [bxgyGiftTiers, setBxgyGiftTiers] = useState([]);
  const [bxgySameProductOnly, setBxgySameProductOnly] = useState(true);
  const [checkoutExtensionId, setCheckoutExtensionId] = useState("77906");
  const [isStackSectionOpen, setIsStackSectionOpen] = useState(false);
  const [stackSameLineItem, setStackSameLineItem] = useState(false);
  const [scheduleMode, setScheduleMode] = useState("continuous");
  const [scheduleStartAt, setScheduleStartAt] = useState("");
  const [scheduleHasEnd, setScheduleHasEnd] = useState(false);
  const [scheduleEndAt, setScheduleEndAt] = useState("");
  const [campaignUrlEnabled, setCampaignUrlEnabled] = useState(false);
  const [campaignUrlSlug, setCampaignUrlSlug] = useState("5WZOYL4J");
  const [rejectionMsg, setRejectionMsg] = useState(
    lang === "en"
      ? "This voucher is exclusive to purchases made via the official Mobile App on Google Play / App Store!"
      : "Kode voucher ini khusus untuk transaksi melalui Aplikasi Mobile resmi di Play Store / App Store!"
  );

  // Sync default titles and rejection message when user changes language
  useEffect(() => {
    const defaultTitlesId = [
      "Beli Banyak Lebih Hemat (Tiered)",
      "Beli Banyak Lebih Hemat (Tiered)",
      "Promo Milestone Kombinasi",
      "Gratis Ongkir Otomatis",
      "Diskon Pesanan 15% OFF",
      "Diskon Pesanan 15% OFF",
      "Eksklusif Aplikasi Mobile 25%"
    ];
    const defaultTitlesEn = [
      "Buy More Save More - Storewide Tiered",
      "Buy More Save More - Storewide (Tiered)",
      "Combined Milestone Promo",
      "Automatic Free Shipping",
      "Order Discount 15% OFF",
      "Order Discount 15% OFF",
      "Mobile App Exclusive 25%"
    ];
    if (lang === "en") {
      const idx = defaultTitlesId.indexOf(title);
      if (idx !== -1) setTitle(defaultTitlesEn[idx]);
      if (orderWidgetTitle === "Diskon Pesanan: Belanja Lebih Hemat") {
        setOrderWidgetTitle("Order Discount: Spend & Save");
      }
      if (
        rejectionMsg === "Kode voucher ini khusus untuk transaksi melalui Aplikasi Mobile resmi di Play Store / App Store!" ||
        rejectionMsg === "Voucher ini eksklusif untuk pembelian melalui Aplikasi Mobile resmi di Play Store / App Store!"
      ) {
        setRejectionMsg("This voucher is exclusive to purchases made via the official Mobile App on Google Play / App Store!");
      }
    } else {
      const idx = defaultTitlesEn.indexOf(title);
      if (idx !== -1) setTitle(defaultTitlesId[idx]);
      if (orderWidgetTitle === "Order Discount: Spend & Save") {
        setOrderWidgetTitle("Diskon Pesanan: Belanja Lebih Hemat");
      }
      if (rejectionMsg === "This voucher is exclusive to purchases made via the official Mobile App on Google Play / App Store!") {
        setRejectionMsg("Kode voucher ini khusus untuk transaksi melalui Aplikasi Mobile resmi di Play Store / App Store!");
      }
    }
  }, [lang]);

  // Advanced Tiered & Feature States (Matching Kite)
  const [formSubTab, setFormSubTab] = useState("setup"); // 'setup' | 'display'
  const [isOfferSaved, setIsOfferSaved] = useState(false);
  const [showDisplayLockedTooltip, setShowDisplayLockedTooltip] = useState(false);
  const [offerStatusMode, setOfferStatusMode] = useState("live");
  const [pendingStatusModeChange, setPendingStatusModeChange] = useState(null); // 'test' | 'live' | null
  const [copiedTestLink, setCopiedTestLink] = useState(false);
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
  const [successModalData, setSuccessModalData] = useState(null);
  const [isTestBannerDismissed, setIsTestBannerDismissed] = useState(false);
  const [isOfferDisplayModalOpen, setIsOfferDisplayModalOpen] = useState(false);
  const [isStudioFocusMode, setIsStudioFocusMode] = useState(false);
  const [isFullscreenActive, setIsFullscreenActive] = useState(false);

  const toggleStudioFullscreen = async () => {
    const elem = document.getElementById("omnipromo-fullscreen-studio") || document.documentElement;
    let nativeSuccess = false;

    // Check if browser native fullscreen is active
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
      } catch (e) { }
      setIsFullscreenActive(false);
      setIsStudioFocusMode(false);
      return;
    }

    // Try HTML5 requestFullscreen
    try {
      if (elem.requestFullscreen) {
        await elem.requestFullscreen();
        nativeSuccess = true;
      } else if (elem.webkitRequestFullscreen) {
        await elem.webkitRequestFullscreen();
        nativeSuccess = true;
      }
    } catch (err) {
      nativeSuccess = false;
    }

    // Toggle Focus / Maximize Studio Canvas
    const nextFocusState = !isStudioFocusMode;
    setIsStudioFocusMode(nextFocusState);
    setIsFullscreenActive(nextFocusState || nativeSuccess);

    if (nextFocusState) {
      shopify.toast.show(
        lang === "en"
          ? "📺 Fullscreen Focus Mode active! (Tip: Press F11 on your keyboard for 100% monitor fullscreen)"
          : "📺 Mode Fokus Layar Penuh aktif! (Tips: Tekan tombol F11 pada keyboard untuk fullscreen monitor 100%)"
      );
    } else {
      shopify.toast.show(
        lang === "en" ? "Standard Studio view restored" : "Tampilan standar editor dipulihkan"
      );
    }
  };

  const handleOpenOfferDisplayModal = () => {
    setIsOfferDisplayModalOpen(true);
    setIsStudioFocusMode(false);
    setIsFullscreenActive(false);
    setDisplayMoreMenuOpen(false);
  };
  const handleCloseOfferDisplayModal = () => {
    setIsOfferDisplayModalOpen(false);
    setIsStudioFocusMode(false);
    setIsFullscreenActive(false);
    setDisplayMoreMenuOpen(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => { });
      } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } catch (e) { }
  };
  const [displaySelectedPage, setDisplaySelectedPage] = useState("product"); // 'home' | 'product' | 'collection' | 'cart' | 'side_cart'
  const [displayActiveTab, setDisplayActiveTab] = useState("placement"); // 'placement' | 'content' | 'design'
  const [displayWhereToShow, setDisplayWhereToShow] = useState(savedDisplayConfig?.whereToShow || "all"); // 'all' | 'selected' | 'collection'
  const [displayWidgetPlacement, setDisplayWidgetPlacement] = useState(savedDisplayConfig?.widgetPlacement || "automatic"); // 'automatic' | 'custom'
  const [displayStyle, setDisplayStyle] = useState(savedDisplayConfig?.displayStyle || "pill"); // 'pill' | 'voucher'
  const [displayBannerVisible, setDisplayBannerVisible] = useState(savedDisplayConfig?.bannerVisible !== false);
  const [displayEnabledPages, setDisplayEnabledPages] = useState(
    savedDisplayConfig?.enabledPages || { home: false, product: true, collection: false, cart: false, side_cart: true }
  );
  const [displaySelectedProductIds, setDisplaySelectedProductIds] = useState(savedDisplayConfig?.selectedProductIds || []);
  const [displayTargetCollection, setDisplayTargetCollection] = useState(savedDisplayConfig?.targetCollectionHandle || "");
  const [displayProdSearch, setDisplayProdSearch] = useState("");
  const [displaySubtitleText, setDisplaySubtitleText] = useState(savedDisplayConfig?.widgetSubtitle || "");
  const [displayBadgeText, setDisplayBadgeText] = useState(savedDisplayConfig?.badgeText || "");
  const [customAccentHex, setCustomAccentHex] = useState(savedDisplayConfig?.accentColor || "#009fe3");
  const [pillBgColor, setPillBgColor] = useState(savedDisplayConfig?.pillBgColor || "#121212");
  const [pillTextColor, setPillTextColor] = useState(savedDisplayConfig?.pillTextColor || "#ffffff");
  const [pillHighlightColor, setPillHighlightColor] = useState(savedDisplayConfig?.pillHighlightColor || "#00ff66");
  const [displayPaddingTop, setDisplayPaddingTop] = useState(savedDisplayConfig?.paddingTop ?? 0);
  const [displayPaddingBottom, setDisplayPaddingBottom] = useState(savedDisplayConfig?.paddingBottom ?? 12);
  const [displayInspectMode, setDisplayInspectMode] = useState(false);
  const [displayMoreMenuOpen, setDisplayMoreMenuOpen] = useState(false);
  const [isWhereToShowExpanded, setIsWhereToShowExpanded] = useState(true);
  const [isWidgetPlacementExpanded, setIsWidgetPlacementExpanded] = useState(true);
  const [previewSelectedTier, setPreviewSelectedTier] = useState(2);
  const [previewWidgetTitle, setPreviewWidgetTitle] = useState("Buy More, Save More");
  const [combinedWidgetTitle, setCombinedWidgetTitle] = useState("Spend More, Save More");
  const [combinedDisplayStyle, setCombinedDisplayStyle] = useState(savedDisplayConfig?.combinedDisplayStyle || "milestone_cards");
  const [combinedPlacement, setCombinedPlacement] = useState("both");
  const [combinedSimSpend, setCombinedSimSpend] = useState(750000);
  const [orderWidgetTitle, setOrderWidgetTitle] = useState(
    savedDisplayConfig?.widgetTitle || (lang === "en" ? "Order Discount: Spend & Save" : "Diskon Pesanan: Belanja Lebih Hemat")
  );
  const [orderDisplayPlacement, setOrderDisplayPlacement] = useState(savedDisplayConfig?.placement || "cart_drawer");
  const [orderPreviewSurface, setOrderPreviewSurface] = useState("cart_drawer");
  const [orderPreviewDevice, setOrderPreviewDevice] = useState("desktop");
  const [orderBarTheme, setOrderBarTheme] = useState(savedDisplayConfig?.accentThemeKey || "brand");
  const [orderSimSpend, setOrderSimSpend] = useState(750000);
  const [orderSimQty, setOrderSimQty] = useState(1);
  const [internalName, setInternalName] = useState("");
  const [showInternalName, setShowInternalName] = useState(false);
  const [applyMoreThanOneRule, setApplyMoreThanOneRule] = useState(false);
  const [repeatForEverySet, setRepeatForEverySet] = useState(false);
  const [tiersBasedOn, setTiersBasedOn] = useState("cart_quantity"); // 'cart_subtotal' | 'cart_quantity' | 'quantity_all_products' | 'quantity_each_product' | 'subtotal_all_products' | 'subtotal_each_product'
  const [tiers, setTiers] = useState([
    { id: 1, minQty: "2", discountVal: "10", label: "Buy 2 Save 10%" },
    { id: 2, minQty: "3", discountVal: "20", label: "Buy 3 Save 20%" },
    { id: 3, minQty: "5", discountVal: "30", label: "Buy 5 Save 30%" },
  ]);
  const [minReqType, setMinReqType] = useState("none"); // 'none' | 'subtotal' | 'quantity'
  const [minReqValue, setMinReqValue] = useState("0");
  const [combinesWith, setCombinesWith] = useState({
    order: true,
    product: true,
    shipping: true,
  });

  const handleAddTier = () => {
    const lastTier = tiers[tiers.length - 1];
    const nextQty = lastTier ? Number(lastTier.minQty) + 2 : 2;
    const nextVal = lastTier ? Math.min(Number(lastTier.discountVal) + 10, 80) : 10;
    const newId = Date.now();
    setTiers([
      ...tiers,
      {
        id: newId,
        minQty: nextQty.toString(),
        discountVal: nextVal.toString(),
        label: `Buy ${nextQty} Save ${nextVal}%`,
      },
    ]);
  };

  const handleRemoveTier = (id) => {
    if (tiers.length <= 1) {
      shopify.toast.show(lang === "en" ? "At least 1 tier is required!" : "Minimal harus ada 1 tier!", { isError: true });
      return;
    }
    setTiers(tiers.filter((t) => t.id !== id));
  };

  const handleDuplicateTier = (tier) => {
    const newId = Date.now();
    const nextQty = Number(tier.minQty) + 1;
    setTiers([
      ...tiers,
      {
        id: newId,
        minQty: nextQty.toString(),
        discountVal: tier.discountVal,
        label: `Buy ${nextQty} Save ${tier.discountVal}%`,
      },
    ]);
  };

  const handleUpdateTier = (id, field, value) => {
    setTiers(tiers.map((t) => (t.id === id ? { ...t, [field]: value } : t)));
  };

  // Combined Discount States (Matching Kite)
  const [combinedBasedOn, setCombinedBasedOn] = useState("subtotal"); // 'subtotal' | 'quantity'
  const [considerSubtotal, setConsiderSubtotal] = useState("before"); // 'before' | 'after'
  const [discountMethod, setDiscountMethod] = useState("code"); // 'code' | 'automatic'
  const [combinedOptions, setCombinedOptions] = useState([
    {
      id: 1,
      isOpen: true,
      type: "product_discount",
      minAmount: "500000",
      appliesTo: "all",
      discountType: "percentage",
      discountVal: "10",
      limitUsage: false,
      limitQty: "1",
      label: lang === "en" ? "Spend Min. Rp 500rb Save 10%" : "Belanja Min. Rp 500rb Hemat 10%",
    },
  ]);

  // Shipping Discount Carrier States
  const [shippingCarrierScope, setShippingCarrierScope] = useState("all"); // 'all' | 'express'
  const [shippingRateCapEnabled, setShippingRateCapEnabled] = useState(false);
  const [shippingRateCap, setShippingRateCap] = useState("50000");

  // Advanced Settings States (Matching User Specification)
  const [isAdvancedSettingsOpen, setIsAdvancedSettingsOpen] = useState(true);
  const [usageLimitEnabled, setUsageLimitEnabled] = useState(false);
  const [usageLimit, setUsageLimit] = useState("100");
  const [appliesOncePerCustomer, setAppliesOncePerCustomer] = useState(false);
  const [autoAddFreeGift, setAutoAddFreeGift] = useState(true);
  const [giftHighestTierOnly, setGiftHighestTierOnly] = useState(false);
  const [channelOnlineStore, setChannelOnlineStore] = useState(true);
  const [channelPos, setChannelPos] = useState(false);
  const [isPrivateOffer, setIsPrivateOffer] = useState(false);
  const [widgetOnlyMode, setWidgetOnlyMode] = useState(false);

  const handleGenerateRandomCode = () => {
    let prefixList = ["AT", "PROMO", "DEAL", "HEMAT", "EXTRA", "TRAVEL", "SALE", "DISC", "FLASH", "SPECIAL", "SAVE", "BONUS"];

    if (selectedTemplateKey === "tiered_discount") {
      prefixList = ["TIER", "BUNDLE", "BUYMORE", "HEMAT", "AT-TIER", "EXTRA", "COMBO"];
    } else if (selectedTemplateKey === "combined_discount") {
      prefixList = ["COMBO", "MILESTONE", "SPENDSAVE", "EXTRA", "AT-COMBO", "BONUS"];
    } else if (selectedTemplateKey === "shipping_discount") {
      prefixList = ["FREESHIP", "BEBASONGKIR", "SHIPFREE", "KIRIMGRATIS", "AT-SHIP"];
    }

    if (title && title.trim()) {
      const cleanTitleWords = title
        .toUpperCase()
        .replace(/[^A-Z0-9\s]/g, "")
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !["DISCOUNT", "AMERICAN", "TOURISTER", "ORDER", "OFF", "THE", "AND", "FOR"].includes(w));
      if (cleanTitleWords.length > 0) {
        prefixList.push(cleanTitleWords[0]);
      }
    }

    const chosenPrefix = prefixList[Math.floor(Math.random() * prefixList.length)];
    const charset = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    const randPattern = Math.random();

    let suffix = "";
    if (randPattern < 0.45) {
      suffix = String(Math.floor(100 + Math.random() * 900));
    } else if (randPattern < 0.8) {
      for (let i = 0; i < 3; i++) {
        suffix += charset.charAt(Math.floor(Math.random() * charset.length));
      }
    } else {
      const pct = discountValue || "20";
      const randomChar = charset.charAt(Math.floor(Math.random() * charset.length));
      suffix = `${pct}${randomChar}`;
    }

    setCode(`${chosenPrefix}${suffix}`);
  };

  const handleAddCombinedOption = () => {
    const lastOpt = combinedOptions[combinedOptions.length - 1];
    const nextMin = lastOpt ? (parseFloat(lastOpt.minAmount || "0") + 500000).toString() : "500000";
    const nextVal = lastOpt ? Math.min(Number(lastOpt.discountVal || "10") + 10, 50).toString() : "10";
    const newId = Date.now();
    setCombinedOptions([
      ...combinedOptions,
      {
        id: newId,
        isOpen: true,
        type: "product_discount",
        minAmount: nextMin,
        appliesTo: "all",
        discountType: "percentage",
        discountVal: nextVal,
        limitUsage: false,
        limitQty: "1",
        label:
          lang === "en"
            ? "Spend Min. Rp " + parseFloat(nextMin).toLocaleString("id-ID") + " Save " + nextVal + "%"
            : "Belanja Min. Rp " + parseFloat(nextMin).toLocaleString("id-ID") + " Hemat " + nextVal + "%",
      },
    ]);
  };

  const handleRemoveCombinedOption = (id) => {
    if (combinedOptions.length <= 1) {
      shopify.toast.show(lang === "en" ? "At least 1 option is required!" : "Minimal harus ada 1 opsi!", { isError: true });
      return;
    }
    setCombinedOptions(combinedOptions.filter((o) => o.id !== id));
  };

  const handleDuplicateCombinedOption = (opt) => {
    const newId = Date.now();
    const nextMin = (parseFloat(opt.minAmount || "0") + 500000).toString();
    setCombinedOptions([
      ...combinedOptions,
      {
        id: newId,
        isOpen: true,
        type: opt.type,
        minAmount: nextMin,
        appliesTo: opt.appliesTo,
        discountType: opt.discountType,
        discountVal: opt.discountVal,
        limitUsage: opt.limitUsage,
        limitQty: opt.limitQty,
        label: opt.label,
      },
    ]);
  };

  const handleUpdateCombinedOption = (id, field, value) => {
    setCombinedOptions(
      combinedOptions.map((o) => (o.id === id ? { ...o, [field]: value } : o)),
    );
  };

  const handleToggleOptionAccordion = (id) => {
    setCombinedOptions(
      combinedOptions.map((o) =>
        o.id === id ? { ...o, isOpen: o.isOpen === false ? true : false } : o,
      ),
    );
  };

  // Simulator State
  const [simChannel, setSimChannel] = useState("web");
  const [simCode, setSimCode] = useState("ATMOBILE20");
  const [simResult, setSimResult] = useState(null);

  // Bulk Discount Codes Modal State (Matching Kite Screenshot)
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkDiscountId, setBulkDiscountId] = useState("");
  const [bulkCodeType, setBulkCodeType] = useState("random");
  const [bulkCodeCount, setBulkCodeCount] = useState("100");
  const [bulkPrefix, setBulkPrefix] = useState("SUMMER-");
  const [bulkSuffix, setBulkSuffix] = useState("-2026");
  const [bulkCodeLength, setBulkCodeLength] = useState("8");
  const [bulkCharset, setBulkCharset] = useState("Alphanumeric (A-Z, 0-9)");
  const [bulkEmail, setBulkEmail] = useState("");
  const [generatedCodesResult, setGeneratedCodesResult] = useState(null);

  // Contextual Save Bar & Unsaved Changes Tracking (Matching User Specification)
  const [savedSnapshot, setSavedSnapshot] = useState(null);

  const getFormSnapshot = () => ({
    title: title || "",
    code: code || "",
    discountType: discountType || "percentage",
    discountValue: discountValue || "",
    channel: channel || "all",
    appliesTo: appliesTo || "all",
    targetCollections: targetCollections || "",
    targetTags: targetTags || "",
    targetTypes: targetTypes || "",
    targetAttributes: targetAttributes || "",
    selectedProductIds: [...(selectedProductIds || [])].sort(),
    minReqType: minReqType || "none",
    minReqValue: minReqValue || "0",
    discountMethod: discountMethod || "automatic",
    internalName: internalName || "",
    rejectionMsg: rejectionMsg || "",
    tiersBasedOn: tiersBasedOn || "cart_quantity",
    autoAddFreeGift: autoAddFreeGift ?? true,
    giftHighestTierOnly: giftHighestTierOnly ?? false,
    channelOnlineStore: channelOnlineStore ?? true,
    channelPos: channelPos ?? false,
    isPrivateOffer: isPrivateOffer ?? false,
    widgetOnlyMode: widgetOnlyMode ?? false,
    usageLimitEnabled: usageLimitEnabled ?? false,
    usageLimit: usageLimit || "100",
    appliesOncePerCustomer: appliesOncePerCustomer ?? false,
    tiers: JSON.stringify(tiers || []),
    combinedOptions: JSON.stringify(combinedOptions || []),
    combinesWith: JSON.stringify(combinesWith || {}),
    bxgyBuyType: bxgyBuyType || "quantity",
    bxgyBuyValue: bxgyBuyValue || "1",
    bxgyBuyScope: bxgyBuyScope || "all",
    bxgyBuyProductIds: [...(bxgyBuyProductIds || [])].sort(),
    bxgyGetQty: bxgyGetQty || "1",
    bxgyGetDiscountType: bxgyGetDiscountType || "free",
    bxgyGetPercent: bxgyGetPercent || "100",
    bxgyGetAmount: bxgyGetAmount || "0",
    bxgyGetProductIds: [...(bxgyGetProductIds || [])].sort(),
    bxgyUsesPerOrderLimit: bxgyUsesPerOrderLimit || "1",
    bxgyAutoAddGift: bxgyAutoAddGift ?? true,
    bxgyBuyCollectionIds: [...(bxgyBuyCollectionIds || [])].sort(),
    bxgyMultipleTiers: bxgyMultipleTiers ?? false,
    bxgySameProductOnly: bxgySameProductOnly ?? true,
    scheduleMode: scheduleMode || "continuous",
    scheduleStartAt: scheduleStartAt || "",
    scheduleHasEnd: scheduleHasEnd ?? false,
    scheduleEndAt: scheduleEndAt || "",
  });

  const takeSnapshot = (overrideObj = null) => {
    const snap = overrideObj ? { ...getFormSnapshot(), ...overrideObj } : getFormSnapshot();
    setSavedSnapshot(snap);
    return snap;
  };

  const isFormDirty = useMemo(() => {
    if (activeTab !== "create_form") return false;
    if (!savedSnapshot) return false;

    if ((title || "") !== (savedSnapshot.title || "")) return true;
    if ((code || "") !== (savedSnapshot.code || "")) return true;
    if ((discountType || "percentage") !== (savedSnapshot.discountType || "percentage")) return true;
    if ((discountValue || "") !== (savedSnapshot.discountValue || "")) return true;
    if ((channel || "all") !== (savedSnapshot.channel || "all")) return true;
    if ((appliesTo || "all") !== (savedSnapshot.appliesTo || "all")) return true;
    if ((targetCollections || "") !== (savedSnapshot.targetCollections || "")) return true;
    if ((targetTags || "") !== (savedSnapshot.targetTags || "")) return true;
    if ((targetTypes || "") !== (savedSnapshot.targetTypes || "")) return true;
    if ((targetAttributes || "") !== (savedSnapshot.targetAttributes || "")) return true;
    if ((minReqType || "none") !== (savedSnapshot.minReqType || "none")) return true;
    if ((minReqValue || "0") !== (savedSnapshot.minReqValue || "0")) return true;
    if ((discountMethod || "automatic") !== (savedSnapshot.discountMethod || "automatic")) return true;
    if ((internalName || "") !== (savedSnapshot.internalName || "")) return true;
    if ((rejectionMsg || "") !== (savedSnapshot.rejectionMsg || "")) return true;
    if ((tiersBasedOn || "cart_quantity") !== (savedSnapshot.tiersBasedOn || "cart_quantity")) return true;
    if (autoAddFreeGift !== (savedSnapshot.autoAddFreeGift ?? true)) return true;
    if (giftHighestTierOnly !== (savedSnapshot.giftHighestTierOnly ?? false)) return true;
    if (channelOnlineStore !== (savedSnapshot.channelOnlineStore ?? true)) return true;
    if (channelPos !== (savedSnapshot.channelPos ?? false)) return true;
    if (isPrivateOffer !== (savedSnapshot.isPrivateOffer ?? false)) return true;
    if (widgetOnlyMode !== (savedSnapshot.widgetOnlyMode ?? false)) return true;
    if (usageLimitEnabled !== (savedSnapshot.usageLimitEnabled ?? false)) return true;
    if ((usageLimit || "100") !== (savedSnapshot.usageLimit || "100")) return true;
    if (appliesOncePerCustomer !== (savedSnapshot.appliesOncePerCustomer ?? false)) return true;

    const curProds = [...(selectedProductIds || [])].sort().join(",");
    const snapProds = [...(savedSnapshot.selectedProductIds || [])].sort().join(",");
    if (curProds !== snapProds) return true;

    if ((bxgyBuyType || "quantity") !== (savedSnapshot.bxgyBuyType || "quantity")) return true;
    if ((bxgyBuyValue || "1") !== (savedSnapshot.bxgyBuyValue || "1")) return true;
    if ((bxgyBuyScope || "all") !== (savedSnapshot.bxgyBuyScope || "all")) return true;
    if ([...(bxgyBuyProductIds || [])].sort().join(",") !== [...(savedSnapshot.bxgyBuyProductIds || [])].sort().join(",")) return true;
    if ((bxgyGetQty || "1") !== (savedSnapshot.bxgyGetQty || "1")) return true;
    if ((bxgyGetDiscountType || "free") !== (savedSnapshot.bxgyGetDiscountType || "free")) return true;
    if ((bxgyGetPercent || "100") !== (savedSnapshot.bxgyGetPercent || "100")) return true;
    if ((bxgyGetAmount || "0") !== (savedSnapshot.bxgyGetAmount || "0")) return true;
    if ([...(bxgyGetProductIds || [])].sort().join(",") !== [...(savedSnapshot.bxgyGetProductIds || [])].sort().join(",")) return true;
    if ((bxgyUsesPerOrderLimit || "1") !== (savedSnapshot.bxgyUsesPerOrderLimit || "1")) return true;
    if (bxgyAutoAddGift !== (savedSnapshot.bxgyAutoAddGift ?? true)) return true;
    if ([...(bxgyBuyCollectionIds || [])].sort().join(",") !== [...(savedSnapshot.bxgyBuyCollectionIds || [])].sort().join(",")) return true;
    if (bxgyMultipleTiers !== (savedSnapshot.bxgyMultipleTiers ?? false)) return true;
    if (bxgySameProductOnly !== (savedSnapshot.bxgySameProductOnly ?? true)) return true;
    if ((scheduleMode || "continuous") !== (savedSnapshot.scheduleMode || "continuous")) return true;
    if ((scheduleStartAt || "") !== (savedSnapshot.scheduleStartAt || "")) return true;
    if (scheduleHasEnd !== (savedSnapshot.scheduleHasEnd ?? false)) return true;
    if ((scheduleEndAt || "") !== (savedSnapshot.scheduleEndAt || "")) return true;

    if (JSON.stringify(tiers || []) !== (savedSnapshot.tiers || "[]")) return true;
    if (JSON.stringify(combinedOptions || []) !== (savedSnapshot.combinedOptions || "[]")) return true;
    if (JSON.stringify(combinesWith || {}) !== (savedSnapshot.combinesWith || "{}")) return true;

    return false;
  }, [
    activeTab,
    savedSnapshot,
    title,
    code,
    discountType,
    discountValue,
    channel,
    appliesTo,
    targetCollections,
    targetTags,
    targetTypes,
    targetAttributes,
    selectedProductIds,
    minReqType,
    minReqValue,
    discountMethod,
    internalName,
    rejectionMsg,
    tiersBasedOn,
    autoAddFreeGift,
    giftHighestTierOnly,
    channelOnlineStore,
    channelPos,
    isPrivateOffer,
    widgetOnlyMode,
    tiers,
    combinedOptions,
    combinesWith,
    bxgyBuyType,
    bxgyBuyValue,
    bxgyBuyScope,
    bxgyBuyProductIds,
    bxgyGetQty,
    bxgyGetDiscountType,
    bxgyGetPercent,
    bxgyGetAmount,
    bxgyGetProductIds,
    bxgyUsesPerOrderLimit,
    bxgyAutoAddGift,
    bxgyBuyCollectionIds,
    bxgyMultipleTiers,
    bxgySameProductOnly,
    scheduleMode,
    scheduleStartAt,
    scheduleHasEnd,
    scheduleEndAt,
  ]);

  // Synchronize native Shopify App Bridge SaveBar state with dirty state & pending status mode change
  useEffect(() => {
    if (isLoading) {
      setIsSaveBarOpen(false);
      try {
        shopify?.saveBar?.hide("omnipromo-save-bar");
      } catch (e) { }
      return;
    }
    const shouldShow = Boolean(isFormDirty || pendingStatusModeChange);
    setIsSaveBarOpen(shouldShow);
    try {
      if (shouldShow) {
        shopify?.saveBar?.show("omnipromo-save-bar");
      } else {
        shopify?.saveBar?.hide("omnipromo-save-bar");
      }
    } catch (e) { }
  }, [isFormDirty, pendingStatusModeChange, isLoading, shopify]);

  // Notifications
  useEffect(() => {
    if (fetcher.data?.actionType === "GENERATE_BULK_CODES" && fetcher.data?.success) {
      shopify.toast.show(
        lang === "en"
          ? `🎉 Successfully saved ${fetcher.data.count} unique discount codes to Shopify!`
          : `🎉 Berhasil menyimpan ${fetcher.data.count} kode diskon unik ke Shopify!`
      );
      setGeneratedCodesResult(fetcher.data.codes);
    } else if (fetcher.data?.createdTitle) {
      const name = fetcher.data.createdTitle;
      shopify.toast.show(
        lang === "en"
          ? `🎉 Discount '${name}' saved & active in Shopify!`
          : `🎉 Diskon '${name}' berhasil disimpan & aktif di Shopify!`
      );
      setIsOfferSaved(true);
      setShowDisplayLockedTooltip(false);
      setIsEditMode(false);
      if (fetcher.data.createdId) {
        setEditingDiscountId(fetcher.data.createdId);
        setLastUpdatedDiscountId(fetcher.data.createdId);
      }
      if (fetcher.data.checkoutExtensionId) {
        setCheckoutExtensionId(fetcher.data.checkoutExtensionId);
      }
      takeSnapshot();
      setPendingStatusModeChange(null);
      setIsSaveBarOpen(false);
      try {
        shopify?.saveBar?.hide("omnipromo-save-bar");
      } catch (e) { }
    } else if (fetcher.data?.createdCode) {
      const name = fetcher.data.createdCode;
      shopify.toast.show(
        lang === "en"
          ? `🎉 Discount '${name}' saved & active in Shopify!`
          : `🎉 Diskon '${name}' berhasil disimpan & aktif di Shopify!`
      );
      setIsOfferSaved(true);
      setShowDisplayLockedTooltip(false);
      setIsEditMode(false);
      if (fetcher.data.createdId) {
        setEditingDiscountId(fetcher.data.createdId);
        setLastUpdatedDiscountId(fetcher.data.createdId);
      }
      if (fetcher.data.checkoutExtensionId) {
        setCheckoutExtensionId(fetcher.data.checkoutExtensionId);
      }
      takeSnapshot();
      setPendingStatusModeChange(null);
      setIsSaveBarOpen(false);
      try {
        shopify?.saveBar?.hide("omnipromo-save-bar");
      } catch (e) { }
    } else if (fetcher.data?.actionType === "UPDATE_DISCOUNT") {
      const name = fetcher.data.updatedTitle || fetcher.data.updatedCode || (lang === "en" ? "Offer" : "Penawaran");
      shopify.toast.show(
        lang === "en"
          ? `🎉 Discount '${name}' updated successfully in Shopify!`
          : `🎉 Diskon '${name}' berhasil diperbarui di Shopify!`
      );
      setIsOfferSaved(true);
      setShowDisplayLockedTooltip(false);
      setIsEditMode(true);
      if (editingDiscountId) {
        setLastUpdatedDiscountId(editingDiscountId);
      }
      if (fetcher.data.checkoutExtensionId) {
        setCheckoutExtensionId(fetcher.data.checkoutExtensionId);
      }
      takeSnapshot();
      setPendingStatusModeChange(null);
      setIsSaveBarOpen(false);
      try {
        shopify?.saveBar?.hide("omnipromo-save-bar");
      } catch (e) { }
    } else if (fetcher.data?.actionType === "TOGGLE_STATUS") {
      // Handled with processingState completion hook to avoid duplicate toasts
    } else if (fetcher.data?.actionType === "TOGGLE_TEST_OR_LIVE") {
      // Handled with processingState completion hook
    } else if (fetcher.data?.actionType === "DELETE_DISCOUNT") {
      shopify.toast.show(
        lang === "en"
          ? "Discount successfully deleted from Shopify"
          : "Diskon berhasil dihapus dari Shopify"
      );
    } else if (fetcher.data?.actionType === "BULK_DELETE_DISCOUNTS" && fetcher.data?.success) {
      const removedIds = Array.isArray(fetcher.data.deletedIds) ? fetcher.data.deletedIds : [];
      if (removedIds.length > 0) {
        setDeletedDiscountIds((prev) => Array.from(new Set([...prev, ...removedIds])));
      }
      setBulkDeleteConfirmIds(null);
      setSelectedBulkIds([]);
      shopify.toast.show(
        lang === "en"
          ? `Deleted ${fetcher.data.count || 0} discount(s) from Shopify`
          : `${fetcher.data.count || 0} diskon berhasil dihapus dari Shopify`
      );
    } else if (fetcher.data?.actionType === "BULK_SET_STATUS" && fetcher.data?.success) {
      const updatedIds = Array.isArray(fetcher.data.updatedIds) ? fetcher.data.updatedIds : [];
      const nextDisplayStatus = fetcher.data.targetStatus === "ACTIVE" ? "ACTIVE" : "EXPIRED";
      if (updatedIds.length > 0) {
        setStatusOverrides((prev) => {
          const next = { ...prev };
          for (const id of updatedIds) next[id] = nextDisplayStatus;
          return next;
        });
      }
      setBulkStatusConfirm(null);
      setSelectedBulkIds([]);
      const activeLabel = fetcher.data.targetStatus === "ACTIVE" ? (lang === "en" ? "Active" : "Aktif") : (lang === "en" ? "Disabled" : "Nonaktif");
      shopify.toast.show(
        lang === "en"
          ? `Updated ${fetcher.data.count || 0} discount(s) to ${activeLabel}`
          : `${fetcher.data.count || 0} diskon diubah menjadi ${activeLabel}`
      );
    } else if (fetcher.data?.actionType === "SAVE_DISPLAY_SETTINGS") {
      shopify.toast.show(
        lang === "en"
          ? "🎉 Display settings saved and active on storefront!"
          : "🎉 Pengaturan tampilan berhasil disimpan & aktif di tema toko!"
      );
    } else if (fetcher.data?.error) {
      setBulkStatusConfirm(null);
      setBulkDeleteConfirmIds(null);
      if (fetcher.data?.upgradeRequired) {
        openUpgradePrompt(fetcher.data.error, fetcher.data.requiredPlan || "pro-plan");
      } else if (!processingState) {
        shopify.toast.show(`⚠️ ${fetcher.data.error}`, { isError: true });
      }
    }
  }, [fetcher.data, shopify, lang]);

  // Manage Processing Pop-up Modal lifecycle & rollback on error/network drop
  useEffect(() => {
    if (!processingState) {
      wasProcessingBusyRef.current = false;
      return;
    }
    if (fetcher.state !== "idle") {
      wasProcessingBusyRef.current = true;
      return;
    }
    if (wasProcessingBusyRef.current && fetcher.state === "idle") {
      wasProcessingBusyRef.current = false;
      const completed = processingState;
      setProcessingState(null);

      const isMatchingSuccess =
        fetcher.data?.success === true &&
        (!completed.actionType || fetcher.data?.actionType === completed.actionType);

      if (fetcher.data?.error || !isMatchingSuccess) {
        try {
          completed.rollback?.();
        } catch (e) { }
        const errMsg = fetcher.data?.error
          ? `⚠️ ${fetcher.data.error}`
          : lang === "en"
            ? "⚠️ Connection interrupted while syncing with Shopify. Status reverted — please try again."
            : "⚠️ Koneksi terputus saat sinkronisasi ke Shopify. Status dikembalikan — silakan coba lagi.";
        try {
          shopify?.toast?.show(errMsg, { isError: true, duration: 3500 });
        } catch (e) { }
      } else if (completed.successMsg) {
        try {
          shopify?.toast?.show(completed.successMsg, { duration: 2200 });
        } catch (e) { }
      }
    }
  }, [fetcher.state, fetcher.data, processingState, shopify, lang]);

  // Ensure switching views or selecting templates always starts scrolled cleanly at the top
  const pageTopRef = useRef(null);
  useEffect(() => {
    const scrollToTopNow = () => {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
        pageTopRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
      } catch (e) {
        try { window.scrollTo(0, 0); } catch (e2) { }
      }
    };
    scrollToTopNow();
    const raf = requestAnimationFrame(scrollToTopNow);
    return () => cancelAnimationFrame(raf);
  }, [activeTab, selectedTemplateKey]);

  // Click on a template from the catalog
  const handleSelectTemplate = (templateKey) => {
    if (!canUseTemplate(currentPlan, templateKey)) {
      const reqHandle = requiredPlanForTemplate(templateKey);
      const reqName = PLAN_ENTITLEMENTS[reqHandle]?.name || "Pro";
      openUpgradePrompt(
        lang === "en"
          ? `This promotion template is available on the ${reqName} plan and above.`
          : `Template promo ini tersedia mulai paket ${reqName}.`,
        reqHandle,
      );
      return;
    }
    setIsEditMode(false);
    setEditingDiscountId(null);
    setSelectedTemplateKey(templateKey);
    setIsOfferSaved(false);
    setFormSubTab("setup");
    setShowDisplayLockedTooltip(false);
    setUsageLimitEnabled(false);
    setUsageLimit("100");
    setAppliesOncePerCustomer(false);

    let tTitle = "";
    let tCode = "";
    let tMethod = "automatic";
    let tDiscType = "percentage";
    let tDiscVal = "15";
    let tMinType = "none";
    let tMinVal = "0";
    let tChan = "all";
    let tApplies = "all";
    let tRejection = rejectionMsg;
    const defaultProd1 = storeProducts?.[0]?.id ? [storeProducts[0].id] : [];
    const defaultProd2 = storeProducts?.[1]?.id ? [storeProducts[1].id] : defaultProd1;
    let tBxgyBuyType = "quantity";
    let tBxgyBuyValue = "1";
    let tBxgyBuyScope = "all";
    let tBxgyBuyProducts = [];
    let tBxgyGetQty = "1";
    let tBxgyGetDiscType = "free";
    let tBxgyGetPercent = "100";
    let tBxgyGetProducts = defaultProd1;
    let tBxgyUsesLimit = "1";
    let tBxgyAutoAdd = true;

    if (templateKey === "tiered_discount") {
      setSelectedTemplateName(lang === "en" ? "Tiered discount" : "Diskon Bertingkat");
      tMethod = "automatic";
      tCode = "";
      tTitle = lang === "en" ? "Buy More Save More - Storewide (Tiered)" : "Beli Banyak Lebih Hemat (Tiered)";
      tChan = "all";
      tApplies = "all";
      tDiscType = "percentage";
      tDiscVal = "30";
      tMinType = "quantity";
      tMinVal = "2";
    } else if (templateKey === "combined_discount") {
      setSelectedTemplateName(lang === "en" ? "Combined discount" : "Diskon Gabungan");
      tMethod = "automatic";
      tCode = "";
      tTitle = lang === "en" ? "Combined Milestone Promo" : "Promo Milestone Kombinasi";
      tChan = "all";
      tApplies = "all";
      tDiscType = "percentage";
      tDiscVal = "20";
      tMinType = "subtotal";
      tMinVal = "500000";
    } else if (templateKey === "shipping_discount") {
      setSelectedTemplateName(lang === "en" ? "Free Shipping discount" : "Diskon Bebas Ongkir");
      tMethod = "automatic";
      tCode = "";
      tTitle = lang === "en" ? "Automatic Free Shipping" : "Gratis Ongkir Otomatis";
      tChan = "all";
      tApplies = "all";
      tDiscType = "percentage";
      tDiscVal = "100";
      tMinType = "subtotal";
      tMinVal = "500000";
    } else if (templateKey === "order_discount") {
      setSelectedTemplateName(lang === "en" ? "Order discount" : "Diskon Pesanan");
      tMethod = "automatic";
      tCode = "";
      tTitle = lang === "en" ? "Order Discount 15% OFF" : "Diskon Pesanan 15% OFF";
      tChan = "all";
      tApplies = "all";
      tDiscType = "percentage";
      tDiscVal = "15";
      tMinType = "none";
      tMinVal = "0";
      setCombinesWith({ order: true, product: true, shipping: true });
      setOrderWidgetTitle(lang === "en" ? "Order Discount: Spend & Save" : "Diskon Pesanan: Belanja Lebih Hemat");
      setOrderSimSpend(750000);
      setOrderDisplayPlacement("cart_drawer");
      setOrderPreviewSurface("cart_drawer");
      setOrderBarTheme("brand");
    } else if (templateKey === "free_gift") {
      setSelectedTemplateName(lang === "en" ? "Free Gift With Purchase" : "Hadiah Gratis Pembelian");
      tMethod = "automatic";
      tTitle = "";
      tDiscVal = "100";
      tMinType = "subtotal";
      tMinVal = "0";
      tBxgyBuyType = "amount";
      tBxgyBuyValue = "0";
      tBxgyBuyScope = "all";
      tBxgyBuyProducts = [];
      tBxgyGetQty = "1";
      tBxgyGetDiscType = "free";
      tBxgyGetPercent = "100";
      tBxgyGetProducts = [];
      tBxgyUsesLimit = "1";
      tBxgyAutoAdd = true;
      setOrderWidgetTitle(lang === "en" ? "Free Gift With Purchase" : "Gratis Hadiah Setiap Belanja");
    } else if (templateKey === "bogo") {
      setSelectedTemplateName(lang === "en" ? "BOGO discount" : "Diskon BOGO");
      tMethod = "automatic";
      tTitle = "";
      tApplies = "specific";
      tDiscVal = "100";
      tMinType = "quantity";
      tMinVal = "1";
      tBxgyBuyType = "quantity";
      tBxgyBuyValue = "1";
      tBxgyBuyScope = "specific";
      tBxgyBuyProducts = [];
      tBxgyGetQty = "1";
      tBxgyGetDiscType = "free";
      tBxgyGetPercent = "100";
      tBxgyGetProducts = [];
      tBxgyUsesLimit = "0";
      tBxgyAutoAdd = true;
      setOrderWidgetTitle("Buy 1 Get 1 Free (BOGO)");
    } else if (templateKey === "buy_x_get_y") {
      setSelectedTemplateName("Buy X get Y");
      tMethod = "automatic";
      tTitle = "";
      tApplies = "specific";
      tDiscVal = "10";
      tMinType = "quantity";
      tMinVal = "1";
      tBxgyBuyType = "quantity";
      tBxgyBuyValue = "1";
      tBxgyBuyScope = "specific";
      tBxgyBuyProducts = [];
      tBxgyGetQty = "1";
      tBxgyGetDiscType = "percentage";
      tBxgyGetPercent = "10";
      tBxgyGetProducts = [];
      tBxgyUsesLimit = "1000";
      tBxgyAutoAdd = true;
      setOrderWidgetTitle("Buy X get Y 10% OFF");
    } else if (templateKey === "free_gift_checkout") {
      setSelectedTemplateName(lang === "en" ? "Free gift on checkout" : "Hadiah gratis di checkout");
      tMethod = "automatic";
      tTitle = "";
      tDiscVal = "100";
      tMinType = "subtotal";
      tMinVal = "100";
      tBxgyBuyType = "amount";
      tBxgyBuyValue = "100";
      tBxgyBuyScope = "all";
      tBxgyBuyProducts = [];
      tBxgyGetQty = "1";
      tBxgyGetDiscType = "free";
      tBxgyGetPercent = "100";
      tBxgyGetProducts = [];
      tBxgyUsesLimit = "1";
      tBxgyAutoAdd = true;
      setCampaignUrlEnabled(false);
      setCampaignUrlSlug("5WZOYL4J");
      setCheckoutExtensionId(String(Math.floor(10000 + Math.random() * 90000)));
      setOrderWidgetTitle(lang === "en" ? "Free gift on checkout" : "Gratis Hadiah di Checkout");
    } else if (templateKey === "custom_builder") {
      setSelectedTemplateName(lang === "en" ? "Custom Discount Builder" : "Pembuat Diskon Kustom");
      tMethod = "code";
      tCode = "ATMOBILE25";
      tTitle = lang === "en" ? "Mobile App Exclusive 25%" : "Eksklusif Aplikasi Mobile 25%";
      tChan = "mobile";
      tApplies = "specific";
      tDiscType = "percentage";
      tDiscVal = "25";
      tMinType = "none";
      tMinVal = "0";
      tRejection = lang === "en"
        ? "This voucher is exclusive to purchases made via the official Mobile App on Google Play / App Store!"
        : "Voucher ini eksklusif untuk pembelian melalui Aplikasi Mobile resmi di Play Store / App Store!";
      setRejectionMsg(tRejection);
    }

    setBxgyBuyType(tBxgyBuyType);
    setBxgyBuyValue(tBxgyBuyValue);
    setBxgyBuyScope(tBxgyBuyScope);
    setBxgyBuyProductIds(tBxgyBuyProducts);
    setBxgyGetQty(tBxgyGetQty);
    setBxgyGetDiscountType(tBxgyGetDiscType);
    setBxgyGetPercent(tBxgyGetPercent);
    setBxgyGetAmount("0");
    setBxgyGetProductIds(tBxgyGetProducts);
    setBxgyUsesPerOrderLimit(tBxgyUsesLimit);
    setBxgyAutoAddGift(tBxgyAutoAdd);
    setBxgyBuyCollectionIds([]);
    setBxgyMultipleTiers(false);
    setBxgyGiftTiers([]);
    setBxgySameProductOnly(true);
    setScheduleMode("continuous");
    setScheduleStartAt("");
    setScheduleHasEnd(false);
    setScheduleEndAt("");
    setIsStackSectionOpen(false);
    setIsAdvancedSettingsOpen(!isBxgyTemplate(templateKey));

    setDiscountMethod(tMethod);
    setCode(tCode);
    setTitle(tTitle);
    setChannel(tChan);
    setAppliesTo(tApplies);
    setTargetCollections("");
    setTargetTags("");
    setTargetTypes("");
    setTargetAttributes("");
    setDiscountType(tDiscType);
    setDiscountValue(tDiscVal);
    setMinReqType(tMinType);
    setMinReqValue(tMinVal);
    setSelectedProductIds([]);
    setInternalName("");
    setOfferStatusMode("live");

    const defaultTiers = [
      { id: 1, minQty: "2", discountVal: "10", label: "Buy 2 Save 10%" },
      { id: 2, minQty: "3", discountVal: "20", label: "Buy 3 Save 20%" },
      { id: 3, minQty: "5", discountVal: "30", label: "Buy 5 Save 30%" },
    ];
    const defaultCombinedOptions = [
      {
        id: 1,
        isOpen: true,
        type: "product_discount",
        minAmount: "500000",
        appliesTo: "all",
        discountType: "percentage",
        discountVal: "10",
        limitUsage: false,
        limitQty: "1",
        label: lang === "en" ? "Spend Min. Rp 500rb Save 10%" : "Belanja Min. Rp 500rb Hemat 10%",
      },
    ];
    const defaultCombinesWith = {
      order: true,
      product: true,
      shipping: true,
    };

    setTiers(defaultTiers);
    setCombinedOptions(defaultCombinedOptions);
    setCombinesWith(defaultCombinesWith);

    setIsSaveBarOpen(false);
    try {
      shopify?.saveBar?.hide("omnipromo-save-bar");
    } catch (e) { }

    takeSnapshot({
      title: tTitle,
      code: tCode,
      discountMethod: tMethod,
      channel: tChan,
      appliesTo: tApplies,
      targetCollections: "",
      targetTags: "",
      targetTypes: "",
      targetAttributes: "",
      discountType: tDiscType,
      discountValue: tDiscVal,
      minReqType: tMinType,
      minReqValue: tMinVal,
      selectedProductIds: [],
      rejectionMsg: tRejection,
      internalName: "",
      tiersBasedOn: "cart_quantity",
      autoAddFreeGift: true,
      giftHighestTierOnly: false,
      channelOnlineStore: true,
      channelPos: false,
      isPrivateOffer: false,
      widgetOnlyMode: false,
      tiers: JSON.stringify(defaultTiers),
      combinedOptions: JSON.stringify(defaultCombinedOptions),
      combinesWith: JSON.stringify(defaultCombinesWith),
      bxgyBuyType: tBxgyBuyType,
      bxgyBuyValue: tBxgyBuyValue,
      bxgyBuyScope: tBxgyBuyScope,
      bxgyBuyProductIds: [...tBxgyBuyProducts].sort(),
      bxgyGetQty: tBxgyGetQty,
      bxgyGetDiscountType: tBxgyGetDiscType,
      bxgyGetPercent: tBxgyGetPercent,
      bxgyGetAmount: "0",
      bxgyGetProductIds: [...tBxgyGetProducts].sort(),
      bxgyUsesPerOrderLimit: tBxgyUsesLimit,
      bxgyAutoAddGift: tBxgyAutoAdd,
      bxgyBuyCollectionIds: [],
      bxgyMultipleTiers: false,
      bxgySameProductOnly: true,
      scheduleMode: "continuous",
      scheduleStartAt: "",
      scheduleHasEnd: false,
      scheduleEndAt: "",
    });

    setActiveTab("create_form");
  };

  const handleDiscardChanges = () => {
    if (savedSnapshot) {
      setTitle(savedSnapshot.title || "");
      setCode(savedSnapshot.code || "");
      setDiscountType(savedSnapshot.discountType || "percentage");
      setDiscountValue(savedSnapshot.discountValue || "");
      setChannel(savedSnapshot.channel || "all");
      setAppliesTo(savedSnapshot.appliesTo || "all");
      setTargetCollections(savedSnapshot.targetCollections || "");
      setTargetTags(savedSnapshot.targetTags || "");
      setTargetTypes(savedSnapshot.targetTypes || "");
      setTargetAttributes(savedSnapshot.targetAttributes || "");
      setSelectedProductIds(savedSnapshot.selectedProductIds || []);
      setMinReqType(savedSnapshot.minReqType || "none");
      setMinReqValue(savedSnapshot.minReqValue || "0");
      setDiscountMethod(savedSnapshot.discountMethod || "automatic");
      setInternalName(savedSnapshot.internalName || "");
      setOfferStatusMode(savedSnapshot.offerStatusMode || "test");
      setRejectionMsg(savedSnapshot.rejectionMsg || "");
      setTiersBasedOn(savedSnapshot.tiersBasedOn || "cart_quantity");
      setAutoAddFreeGift(savedSnapshot.autoAddFreeGift ?? true);
      setGiftHighestTierOnly(savedSnapshot.giftHighestTierOnly ?? false);
      setChannelOnlineStore(savedSnapshot.channelOnlineStore ?? true);
      setChannelPos(savedSnapshot.channelPos ?? false);
      setIsPrivateOffer(savedSnapshot.isPrivateOffer ?? false);
      setWidgetOnlyMode(savedSnapshot.widgetOnlyMode ?? false);
      setBxgyBuyType(savedSnapshot.bxgyBuyType || "quantity");
      setBxgyBuyValue(savedSnapshot.bxgyBuyValue || "1");
      setBxgyBuyScope(savedSnapshot.bxgyBuyScope || "all");
      setBxgyBuyProductIds(savedSnapshot.bxgyBuyProductIds || []);
      setBxgyGetQty(savedSnapshot.bxgyGetQty || "1");
      setBxgyGetDiscountType(savedSnapshot.bxgyGetDiscountType || "free");
      setBxgyGetPercent(savedSnapshot.bxgyGetPercent || "100");
      setBxgyGetAmount(savedSnapshot.bxgyGetAmount || "0");
      setBxgyGetProductIds(savedSnapshot.bxgyGetProductIds || []);
      setBxgyUsesPerOrderLimit(savedSnapshot.bxgyUsesPerOrderLimit || "1");
      setBxgyAutoAddGift(savedSnapshot.bxgyAutoAddGift ?? true);
      setBxgyBuyCollectionIds(savedSnapshot.bxgyBuyCollectionIds || []);
      setBxgyMultipleTiers(savedSnapshot.bxgyMultipleTiers ?? false);
      setBxgySameProductOnly(savedSnapshot.bxgySameProductOnly ?? true);
      setScheduleMode(savedSnapshot.scheduleMode || "continuous");
      setScheduleStartAt(savedSnapshot.scheduleStartAt || "");
      setScheduleHasEnd(savedSnapshot.scheduleHasEnd ?? false);
      setScheduleEndAt(savedSnapshot.scheduleEndAt || "");
      try {
        if (savedSnapshot.tiers) setTiers(JSON.parse(savedSnapshot.tiers));
        if (savedSnapshot.combinedOptions) setCombinedOptions(JSON.parse(savedSnapshot.combinedOptions));
        if (savedSnapshot.combinesWith) setCombinesWith(JSON.parse(savedSnapshot.combinesWith));
      } catch (e) { }
    } else if (editingDiscountId) {
      const orig = initialDiscounts.find((d) => d.id === editingDiscountId);
      if (orig) {
        setTitle(orig.cleanTitle || orig.title || "");
        setDiscountMethod(orig.isAutomatic ? "automatic" : "code");
        setCode(orig.isAutomatic ? "" : (orig.code && orig.code !== "NO_CODE" && !orig.code.includes("⚡") ? orig.code : ""));
        setDiscountType(orig.discountType || "percentage");
        const numClean = (orig.value || "").replace(/[^0-9]/g, "");
        if (numClean) setDiscountValue(numClean);
        if (orig.targetProducts && orig.targetProducts.length > 0) {
          setSelectedProductIds(orig.targetProducts.map((p) => p.id));
        } else {
          setSelectedProductIds([]);
        }
      }
    }

    setIsSaveBarOpen(false);
    setIsDiscardModalOpen(false);
    try {
      shopify?.saveBar?.hide("omnipromo-save-bar");
    } catch (e) {
      console.warn("SaveBar hide error:", e);
    }
    shopify.toast.show(
      lang === "en" ? "Changes discarded" : "Perubahan dibatalkan"
    );
  };

  const handleCreateDiscount = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (discountMethod === "code" && !code.trim()) {
      shopify.toast.show(
        lang === "en"
          ? "Voucher code is required for code-based promotions!"
          : "Kode voucher wajib diisi untuk promosi berbasis kode!",
        { isError: true }
      );
      return;
    }
    if (!title.trim() && !code.trim()) {
      shopify.toast.show(
        lang === "en"
          ? "Promotion title (Offer name) cannot be empty!"
          : "Nama promosi (Offer name) tidak boleh kosong!",
        { isError: true }
      );
      return;
    }
    if (isBxgyTemplate(selectedTemplateKey)) {
      if (bxgyBuyType === "amount" && (!bxgyBuyValue || Number(bxgyBuyValue) <= 0)) {
        shopify.toast.show(
          lang === "en" ? "Please enter a minimum purchase amount greater than 0!" : "Masukkan nominal belanja minimal lebih dari 0!",
          { isError: true }
        );
        return;
      }
      if (bxgyBuyScope === "specific" && bxgyBuyProductIds.length === 0) {
        shopify.toast.show(
          lang === "en" ? "Please select at least 1 qualifying product (X)!" : "Pilih minimal 1 produk syarat (X)!",
          { isError: true }
        );
        return;
      }
      if (bxgyBuyScope === "collections" && bxgyBuyCollectionIds.length === 0) {
        shopify.toast.show(
          lang === "en" ? "Please select at least 1 qualifying collection!" : "Pilih minimal 1 koleksi syarat!",
          { isError: true }
        );
        return;
      }
      if (bxgyGetProductIds.length === 0 && !(selectedTemplateKey === "bogo" && (bxgySameProductOnly || bxgyBuyScope !== "specific"))) {
        shopify.toast.show(
          lang === "en" ? "Please select at least 1 gift/reward product (Y)!" : "Pilih minimal 1 produk hadiah/reward (Y)!",
          { isError: true }
        );
        return;
      }
    }
    if (selectedTemplateKey !== "order_discount" && !isBxgyTemplate(selectedTemplateKey) && (appliesTo === "specific" || appliesTo === "specific_variants") && selectedProductIds.length === 0) {
      shopify.toast.show(
        lang === "en"
          ? "Please select at least 1 product to discount!"
          : "Pilih minimal 1 produk yang ingin didiskon!",
        { isError: true }
      );
      return;
    }
    if (appliesTo === "collections" && !targetCollections.trim()) {
      shopify.toast.show(
        lang === "en" ? "Please enter at least one collection name!" : "Masukkan minimal satu nama koleksi!",
        { isError: true }
      );
      return;
    }
    if (appliesTo === "tags" && !targetTags.trim()) {
      shopify.toast.show(
        lang === "en" ? "Please enter at least one product tag!" : "Masukkan minimal satu tag produk!",
        { isError: true }
      );
      return;
    }
    if (appliesTo === "types" && !targetTypes.trim()) {
      shopify.toast.show(
        lang === "en" ? "Please enter at least one product type!" : "Masukkan minimal satu tipe produk!",
        { isError: true }
      );
      return;
    }
    if (appliesTo === "attributes" && !targetAttributes.trim()) {
      shopify.toast.show(
        lang === "en" ? "Please enter at least one product attribute pair!" : "Masukkan minimal satu pasangan atribut produk!",
        { isError: true }
      );
      return;
    }

    let finalDiscountValue = discountValue;
    let finalMinReqType = minReqType;
    let finalMinReqValue = minReqValue;

    if (selectedTemplateKey === "tiered_discount") {
      const sortedTiers = [...tiers].sort((a, b) => Number(b.discountVal) - Number(a.discountVal));
      finalDiscountValue = sortedTiers[0]?.discountVal || discountValue;
      finalMinReqType = (tiersBasedOn.includes("subtotal") || tiersBasedOn === "spend") ? "subtotal" : "quantity";
      finalMinReqValue = tiers[0]?.minQty || "2";
    } else if (selectedTemplateKey === "combined_discount") {
      const sortedOptions = [...combinedOptions].sort((a, b) => Number(b.discountVal) - Number(a.discountVal));
      finalDiscountValue = sortedOptions[0]?.discountVal || discountValue;
      finalMinReqType = combinedBasedOn === "quantity" ? "quantity" : "subtotal";
      finalMinReqValue = combinedOptions[0]?.minAmount || "500000";
    } else if (selectedTemplateKey === "order_discount") {
      finalDiscountValue = discountValue;
      finalMinReqType = minReqType;
      finalMinReqValue = minReqValue;
    } else if (selectedTemplateKey === "shipping_discount") {
      finalDiscountValue = "100";
      finalMinReqType = "subtotal";
      finalMinReqValue = minReqValue || "500000";
    }

    setIsSaveBarOpen(false);
    setPendingStatusModeChange(null);
    try {
      shopify?.saveBar?.hide("omnipromo-save-bar");
    } catch (e) { }

    const validEditId = editingDiscountId && typeof editingDiscountId === "string" && editingDiscountId.startsWith("gid://shopify/") ? editingDiscountId : null;

    if (validEditId) {
      setStatusOverrides((prev) => ({
        ...prev,
        [validEditId]: offerStatusMode === "test" ? "TEST_MODE" : "ACTIVE",
      }));
    }

    fetcher.submit(
      {
        actionType: validEditId ? "UPDATE_DISCOUNT" : "CREATE_DISCOUNT",
        id: validEditId || "",
        mode: offerStatusMode || "live",
        discountMethod,
        code: discountMethod === "code" ? code.trim().toUpperCase() : "",
        title: title.trim() || (code ? code.trim().toUpperCase() : (lang === "en" ? "Automatic Discount" : "Diskon Otomatis")),
        discountType,
        discountValue: finalDiscountValue.toString(),
        channel,
        appliesTo: selectedTemplateKey === "order_discount" ? "all" : appliesTo,
        targetCollections,
        targetTags,
        targetTypes,
        targetAttributes,
        productGids: selectedTemplateKey === "order_discount" ? "[]" : JSON.stringify(selectedProductIds),
        minReqType: finalMinReqType,
        minReqValue: finalMinReqValue.toString(),
        combinesWithOrder: combinesWith.order ? "true" : "false",
        combinesWithProduct: combinesWith.product ? "true" : "false",
        combinesWithShipping: combinesWith.shipping ? "true" : "false",
        usageLimit: usageLimitEnabled && usageLimit ? usageLimit.toString() : "",
        appliesOncePerCustomer: appliesOncePerCustomer ? "true" : "false",
        rejectionMsg,
        promoTemplate: selectedTemplateKey || "",
        tiersBasedOn: selectedTemplateKey === "tiered_discount" ? tiersBasedOn : "",
        combinedOptions: selectedTemplateKey === "combined_discount" ? JSON.stringify(combinedOptions) : "",
        autoAddFreeGift: (isBxgyTemplate(selectedTemplateKey) ? bxgyAutoAddGift : autoAddFreeGift) ? "true" : "false",
        giftHighestTierOnly: giftHighestTierOnly ? "true" : "false",
        channelOnlineStore: channelOnlineStore ? "true" : "false",
        channelPos: channelPos ? "true" : "false",
        isPrivateOffer: isPrivateOffer ? "true" : "false",
        widgetOnlyMode: widgetOnlyMode ? "true" : "false",
        bxgyBuyType: isBxgyTemplate(selectedTemplateKey) ? bxgyBuyType : "",
        bxgyBuyValue: isBxgyTemplate(selectedTemplateKey) ? bxgyBuyValue : "",
        bxgyBuyScope: isBxgyTemplate(selectedTemplateKey) ? bxgyBuyScope : "",
        bxgyBuyProductGids: isBxgyTemplate(selectedTemplateKey) ? JSON.stringify(bxgyBuyProductIds) : "[]",
        bxgyGetQty: isBxgyTemplate(selectedTemplateKey) ? bxgyGetQty : "",
        bxgyGetDiscountType: isBxgyTemplate(selectedTemplateKey) ? bxgyGetDiscountType : "free",
        bxgyGetPercent: isBxgyTemplate(selectedTemplateKey) ? (bxgyGetDiscountType === "free" ? "100" : bxgyGetPercent) : "",
        bxgyGetAmount: isBxgyTemplate(selectedTemplateKey) ? bxgyGetAmount : "0",
        bxgyGetProductGids: isBxgyTemplate(selectedTemplateKey)
          ? JSON.stringify(bxgyGetProductIds.length > 0 ? bxgyGetProductIds : (selectedTemplateKey === "bogo" && bxgySameProductOnly ? bxgyBuyProductIds : []))
          : "[]",
        bxgyBuyCollectionGids: isBxgyTemplate(selectedTemplateKey) ? JSON.stringify(bxgyBuyCollectionIds) : "[]",
        bxgyUsesPerOrderLimit: isBxgyTemplate(selectedTemplateKey) ? bxgyUsesPerOrderLimit : "",
        checkoutExtensionId: selectedTemplateKey === "free_gift_checkout" ? checkoutExtensionId : "",
        scheduleMode,
        scheduleStartAt: scheduleMode === "scheduled" ? scheduleStartAt : "",
        scheduleEndAt: scheduleMode === "scheduled" && scheduleHasEnd ? scheduleEndAt : "",
      },
      { method: "POST" },
    );
  };

  const handleSaveDisplaySettings = () => {
    let widgetTitle = orderWidgetTitle;
    let placement = orderDisplayPlacement;
    if (selectedTemplateKey === "tiered_discount") {
      widgetTitle = previewWidgetTitle;
      placement = "pdp";
    } else if (selectedTemplateKey === "combined_discount") {
      widgetTitle = combinedWidgetTitle;
      placement = combinedPlacement;
    }

    fetcher.submit(
      {
        actionType: "SAVE_DISPLAY_SETTINGS",
        discountId: editingDiscountId || "",
        promoTemplate: selectedTemplateKey || "order_discount",
        widgetTitle,
        widgetSubtitle: displaySubtitleText,
        badgeText: displayBadgeText,
        placement,
        displayStyle,
        accentColor: orderBarTheme,
        customAccentHex,
        pillBgColor,
        pillTextColor,
        pillHighlightColor,
        paddingTop: String(displayPaddingTop),
        paddingBottom: String(displayPaddingBottom),
        whereToShow: displayWhereToShow,
        selectedDisplayProductIds: JSON.stringify(displaySelectedProductIds),
        targetCollectionHandle: displayTargetCollection,
        widgetPlacement: displayWidgetPlacement,
        enabledPages: JSON.stringify(displayEnabledPages),
        bannerVisible: displayBannerVisible ? "true" : "false",
        combinedDisplayStyle,
        productGids: JSON.stringify(selectedProductIds),
      },
      { method: "POST" },
    );
  };

  const handleEditOffer = (item) => {
    setIsEditMode(true);
    setEditingDiscountId(item.id);

    // Determine template
    let templateKey = "order_discount";
    const rawType = (item.promoType || "").toLowerCase();
    const rawTitle = (item.title || item.cleanTitle || "").toLowerCase();

    if (rawType.includes("tiered") || rawTitle.includes("tiered") || rawTitle.includes("beli banyak") || rawTitle.includes("volume")) {
      templateKey = "tiered_discount";
    } else if (item.isBxgy || rawType.includes("bogo") || rawType.includes("buy x") || rawType.includes("get y") || rawType.includes("gift")) {
      if (rawType.includes("checkout") || rawTitle.includes("checkout")) templateKey = "free_gift_checkout";
      else if (rawType.includes("bogo") || rawTitle.includes("bogo")) templateKey = "bogo";
      else if (rawType.includes("buy x") || rawType.includes("get y") || rawTitle.includes("buy x get y")) templateKey = "buy_x_get_y";
      else templateKey = "free_gift";
    } else if (rawType.includes("combined") || rawTitle.includes("combined") || rawTitle.includes("milestone") || rawTitle.includes("spend more")) {
      templateKey = "combined_discount";
    } else if (rawType.includes("shipping") || rawTitle.includes("shipping") || rawTitle.includes("ongkir")) {
      templateKey = "shipping_discount";
    } else if (rawType.includes("custom") || rawTitle.includes("custom") || rawTitle.includes("eksklusif") || item.channel === "mobile") {
      templateKey = "custom_builder";
    } else {
      templateKey = "order_discount";
    }

    const editBd = item.bxgyData || {};
    const editBuyScope = (editBd.buyProductIds?.length || 0) > 0 && editBd.buyProductIds.length < (storeProducts?.length || 999) ? "specific" : "all";
    const editGetPct = editBd.getPercent || "100";
    const editGetAmt = editBd.getAmount || "0";
    const editGetDiscType = editBd.getDiscountType || (Number(editGetPct) >= 100 ? "free" : "percentage");
    setBxgyBuyType(editBd.buyType || "quantity");
    setBxgyBuyValue(editBd.buyValue || "1");
    setBxgyBuyScope(editBuyScope);
    setBxgyBuyProductIds(editBd.buyProductIds || []);
    setBxgyGetQty(editBd.getQty || "1");
    setBxgyGetDiscountType(editGetDiscType);
    setBxgyGetPercent(editGetPct);
    setBxgyGetAmount(editGetAmt);
    setBxgyGetProductIds(editBd.getProductIds || []);
    setBxgyUsesPerOrderLimit(editBd.usesPerOrderLimit || "1");
    setBxgyAutoAddGift(editBd.autoAddGift !== false);
    setCheckoutExtensionId(item.checkoutExtensionId || String(item.id || "").split("/").pop().slice(-5) || "77906");

    setSelectedTemplateKey(templateKey);
    setSelectedTemplateName(getSelectedTemplateDisplayName(templateKey, lang));

    setTitle(item.cleanTitle || item.title || "");
    setDiscountMethod(item.isAutomatic ? "automatic" : "code");
    setCode(item.isAutomatic ? "" : (item.code && item.code !== "NO_CODE" && !item.code.includes("⚡") ? item.code : ""));
    setUsageLimitEnabled(Boolean(item.usageLimit));
    setUsageLimit(item.usageLimit ? String(item.usageLimit) : "100");
    setAppliesOncePerCustomer(Boolean(item.appliesOncePerCustomer));
    setChannel(item.channel || "all");
    setDiscountType(item.discountType || "percentage");

    const numClean = (item.value || "").replace(/[^0-9]/g, "");
    if (numClean) {
      setDiscountValue(numClean);
    }

    setAppliesTo(item.isAllItems ? "all" : "specific");
    setTiersBasedOn(item.minReqType === "subtotal" ? "cart_subtotal" : "cart_quantity");
    setTargetCollections("");
    setTargetTags("");
    setTargetTypes("");
    setTargetAttributes("");
    if (item.targetProducts && item.targetProducts.length > 0) {
      setSelectedProductIds(item.targetProducts.map((p) => p.id));
    } else {
      setSelectedProductIds([]);
    }

    if (item.minReqType) {
      setMinReqType(item.minReqType);
      setMinReqValue(item.minReqValue || "0");
    } else if (item.minQty && item.minQty > 1) {
      setMinReqType("quantity");
      setMinReqValue(item.minQty.toString());
    } else {
      setMinReqType("none");
      setMinReqValue("0");
    }

    if (templateKey === "order_discount") {
      setOrderWidgetTitle(item.cleanTitle || (lang === "en" ? "Order Discount: Spend & Save" : "Diskon Pesanan: Belanja Lebih Hemat"));
      const minVal = Number(item.minReqValue) || 0;
      setOrderSimSpend(item.minReqType === "subtotal" && minVal > 0 ? minVal : 1500000);
      setOrderDisplayPlacement("cart_drawer");
      setOrderPreviewSurface("pdp");
    } else if (templateKey === "tiered_discount") {
      setPreviewWidgetTitle(item.cleanTitle || "Buy More, Save More");
    } else if (templateKey === "combined_discount") {
      setCombinedWidgetTitle(item.cleanTitle || "Spend More, Save More");
    }

    const isTestMode = item.status === "TEST_MODE" || item.mode === "test";
    setOfferStatusMode(isTestMode ? "test" : (item.status === "ACTIVE" ? "live" : "test"));

    // Since this offer is an existing saved discount in Shopify, unlock Offer display immediately!
    setIsOfferSaved(true);
    setShowDisplayLockedTooltip(false);
    setFormSubTab("setup");

    takeSnapshot({
      title: item.cleanTitle || item.title || "",
      code: item.isAutomatic ? "" : (item.code && item.code !== "NO_CODE" && !item.code.includes("⚡") ? item.code : ""),
      discountType: item.discountType || "percentage",
      discountValue: numClean || "",
      channel: item.channel || "all",
      appliesTo: item.isAllItems ? "all" : "specific",
      targetCollections: "",
      targetTags: "",
      targetTypes: "",
      targetAttributes: "",
      selectedProductIds: item.targetProducts && item.targetProducts.length > 0 ? item.targetProducts.map((p) => p.id).sort() : [],
      minReqType: item.minReqType || (item.minQty && item.minQty > 1 ? "quantity" : "none"),
      minReqValue: item.minReqValue || (item.minQty && item.minQty > 1 ? item.minQty.toString() : "0"),
      discountMethod: item.isAutomatic ? "automatic" : "code",
      internalName: "",
      rejectionMsg: rejectionMsg || "",
      tiersBasedOn: item.minReqType === "subtotal" ? "cart_subtotal" : "cart_quantity",
      autoAddFreeGift: true,
      giftHighestTierOnly: false,
      channelOnlineStore: true,
      channelPos: false,
      isPrivateOffer: false,
      widgetOnlyMode: false,
      tiers: JSON.stringify(tiers || []),
      combinedOptions: JSON.stringify(combinedOptions || []),
      combinesWith: JSON.stringify(combinesWith || {}),
      bxgyBuyType: editBd.buyType || "quantity",
      bxgyBuyValue: editBd.buyValue || "1",
      bxgyBuyScope: editBuyScope,
      bxgyBuyProductIds: [...(editBd.buyProductIds || [])].sort(),
      bxgyGetQty: editBd.getQty || "1",
      bxgyGetDiscountType: editGetDiscType,
      bxgyGetPercent: editGetPct,
      bxgyGetAmount: editGetAmt,
      bxgyGetProductIds: [...(editBd.getProductIds || [])].sort(),
      bxgyUsesPerOrderLimit: editBd.usesPerOrderLimit || "1",
      bxgyAutoAddGift: editBd.autoAddGift !== false,
    });

    setIsSaveBarOpen(false);
    try {
      shopify?.saveBar?.hide("omnipromo-save-bar");
    } catch (e) { }

    setActiveTab("create_form");
  };

  const handleRequestToggleOfferStatusMode = (targetMode) => {
    handleToggleOfferStatusMode(targetMode);
  };

  const handleConfirmStatusModeChange = () => {
    if (!pendingStatusModeChange) return;
    const targetMode = pendingStatusModeChange;
    setPendingStatusModeChange(null);
    handleToggleOfferStatusMode(targetMode);
  };

  const handleToggleOfferStatusMode = (newMode) => {
    if (isLoading || processingState) return;
    if (newMode === offerStatusMode) return;

    const prevMode = offerStatusMode;
    const prevOverride = editingDiscountId ? statusOverrides[editingDiscountId] : undefined;

    setOfferStatusMode(newMode);
    setPendingStatusModeChange(null);

    if (editingDiscountId) {
      setStatusOverrides((prev) => ({
        ...prev,
        [editingDiscountId]: newMode === "test" ? "TEST_MODE" : "ACTIVE",
      }));
    }

    const successMsg = newMode === "test"
      ? (lang === "en" ? "🔒 Test mode enabled" : "🔒 Mode Uji diaktifkan")
      : (lang === "en" ? "🌐 Live mode enabled" : "🌐 Mode Live diaktifkan");

    const loadingMsg = newMode === "test"
      ? (lang === "en" ? "⏳ Switching to Test mode..." : "⏳ Mengalihkan ke Mode Uji...")
      : (lang === "en" ? "⏳ Switching to Live..." : "⏳ Mengaktifkan Live...");

    try {
      shopify?.toast?.show(loadingMsg, { duration: 4000 });
    } catch (e) { }

    setProcessingState({
      actionType: "TOGGLE_TEST_OR_LIVE",
      accent: newMode === "test" ? "test" : "live",
      title: loadingMsg,
      successMsg,
      rollback: () => {
        setOfferStatusMode(prevMode);
        if (editingDiscountId) {
          setStatusOverrides((prev) => {
            const next = { ...prev };
            if (prevOverride === undefined) delete next[editingDiscountId];
            else next[editingDiscountId] = prevOverride;
            return next;
          });
        }
      },
    });

    const formData = new FormData();
    formData.append("actionType", "TOGGLE_TEST_OR_LIVE");
    formData.append("mode", newMode);
    formData.append("discountId", editingDiscountId || "");
    formData.append("productGids", JSON.stringify(selectedProductIds || []));

    fetcher.submit(formData, { method: "POST" });
  };

  const handleDuplicateOffer = (item) => {
    setEditingDiscountId(null);

    let templateKey = "order_discount";
    const rawType = (item.promoType || "").toLowerCase();
    const rawTitle = (item.title || item.cleanTitle || "").toLowerCase();

    if (rawType.includes("tiered") || rawTitle.includes("tiered") || rawTitle.includes("beli banyak") || rawTitle.includes("volume")) {
      templateKey = "tiered_discount";
    } else if (item.isBxgy || rawType.includes("bogo") || rawType.includes("buy x") || rawType.includes("get y") || rawType.includes("gift")) {
      if (rawType.includes("checkout") || rawTitle.includes("checkout")) templateKey = "free_gift_checkout";
      else if (rawType.includes("bogo") || rawTitle.includes("bogo")) templateKey = "bogo";
      else if (rawType.includes("buy x") || rawType.includes("get y") || rawTitle.includes("buy x get y")) templateKey = "buy_x_get_y";
      else templateKey = "free_gift";
    } else if (rawType.includes("combined") || rawTitle.includes("combined") || rawTitle.includes("milestone") || rawTitle.includes("spend more")) {
      templateKey = "combined_discount";
    } else if (rawType.includes("shipping") || rawTitle.includes("shipping") || rawTitle.includes("ongkir")) {
      templateKey = "shipping_discount";
    } else if (rawType.includes("custom") || rawTitle.includes("custom") || rawTitle.includes("eksklusif") || item.channel === "mobile") {
      templateKey = "custom_builder";
    } else {
      templateKey = "order_discount";
    }

    const dupBd = item.bxgyData || {};
    const dupBuyScope = (dupBd.buyProductIds?.length || 0) > 0 && dupBd.buyProductIds.length < (storeProducts?.length || 999) ? "specific" : "all";
    const dupGetPct = dupBd.getPercent || "100";
    const dupGetAmt = dupBd.getAmount || "0";
    const dupGetDiscType = dupBd.getDiscountType || (Number(dupGetPct) >= 100 ? "free" : "percentage");
    setBxgyBuyType(dupBd.buyType || "quantity");
    setBxgyBuyValue(dupBd.buyValue || "1");
    setBxgyBuyScope(dupBuyScope);
    setBxgyBuyProductIds(dupBd.buyProductIds || []);
    setBxgyGetQty(dupBd.getQty || "1");
    setBxgyGetDiscountType(dupGetDiscType);
    setBxgyGetPercent(dupGetPct);
    setBxgyGetAmount(dupGetAmt);
    setBxgyGetProductIds(dupBd.getProductIds || []);
    setBxgyUsesPerOrderLimit(dupBd.usesPerOrderLimit || "1");
    setBxgyAutoAddGift(dupBd.autoAddGift !== false);

    setSelectedTemplateKey(templateKey);
    setSelectedTemplateName(getSelectedTemplateDisplayName(templateKey, lang));

    const baseTitle = item.cleanTitle || item.title || "Offer";
    setTitle(`${baseTitle}${lang === "en" ? " (Copy)" : " (Salinan)"}`);
    setDiscountMethod(item.isAutomatic ? "automatic" : "code");
    if (!item.isAutomatic) {
      const baseCode = (item.code && item.code !== "NO_CODE" && !item.code.includes("⚡")) ? item.code : "PROMO";
      setCode(`${baseCode}_COPY`);
    } else {
      setCode("");
    }
    setChannel(item.channel || "all");
    setDiscountType(item.discountType || "percentage");

    const numClean = (item.value || "").replace(/[^0-9]/g, "");
    if (numClean) {
      setDiscountValue(numClean);
    }

    setAppliesTo(item.isAllItems ? "all" : "specific");
    setTiersBasedOn(item.minReqType === "subtotal" ? "cart_subtotal" : "cart_quantity");
    setTargetCollections("");
    setTargetTags("");
    setTargetTypes("");
    setTargetAttributes("");
    if (item.targetProducts && item.targetProducts.length > 0) {
      setSelectedProductIds(item.targetProducts.map((p) => p.id));
    } else {
      setSelectedProductIds([]);
    }

    if (templateKey === "order_discount") {
      setOrderWidgetTitle(`${baseTitle} (Copy)`);
      setOrderSimSpend(parseFloat(numClean) > 1000 ? parseFloat(numClean) : 750000);
      setOrderDisplayPlacement("cart_drawer");
      setOrderPreviewSurface("cart_drawer");
    }

    setOfferStatusMode("test");

    // For duplicated draft, offer display is locked until saved
    setIsOfferSaved(false);
    setShowDisplayLockedTooltip(true);
    setFormSubTab("setup");

    setActiveTab("create_form");
  };

  const handleQuickToggleMode = (id, currentStatus) => {
    if (isLoading || processingState) return;
    const isTest = currentStatus === "TEST_MODE";
    const nextStatus = isTest ? "ACTIVE" : "TEST_MODE";
    const nextMode = isTest ? "live" : "test";
    const prevOverride = statusOverrides[id];

    // Optimistic status update while processing modal locks conflicting actions
    setStatusOverrides((prev) => ({ ...prev, [id]: nextStatus }));

    const successMsg = isTest
      ? (lang === "en" ? "🌐 Switched to Live mode" : "🌐 Dialihkan ke Mode Live")
      : (lang === "en" ? "🔒 Switched to Test mode" : "🔒 Dialihkan ke Mode Uji");

    const loadingMsg = isTest
      ? (lang === "en" ? "⏳ Switching to Live..." : "⏳ Mengaktifkan Live...")
      : (lang === "en" ? "⏳ Switching to Test mode..." : "⏳ Mengalihkan ke Mode Uji...");

    try {
      shopify?.toast?.show(loadingMsg, { duration: 4000 });
    } catch (e) { }

    setProcessingState({
      actionType: "TOGGLE_TEST_OR_LIVE",
      accent: isTest ? "live" : "test",
      title: loadingMsg,
      successMsg,
      rollback: () => {
        setStatusOverrides((prev) => {
          const next = { ...prev };
          if (prevOverride === undefined) delete next[id];
          else next[id] = prevOverride;
          return next;
        });
      },
    });

    const formData = new FormData();
    formData.append("actionType", "TOGGLE_TEST_OR_LIVE");
    formData.append("mode", nextMode);
    formData.append("discountId", id || "");
    fetcher.submit(formData, { method: "POST" });
  };

  const handleToggleStatus = (id, currentStatus) => {
    if (isLoading || processingState) return;
    try {
      const effectiveStatus = statusOverrides[id] !== undefined ? statusOverrides[id] : currentStatus;
      const isCurrentlyActive = effectiveStatus === "ACTIVE" || effectiveStatus === "TEST_MODE";
      const targetItem = (effectiveDiscounts || []).find((d) => d.id === id);
      const nextStatus = isCurrentlyActive ? "EXPIRED" : (targetItem?.mode === "test" ? "TEST_MODE" : "ACTIVE");
      const prevOverride = statusOverrides[id];

      setStatusOverrides((prev) => ({ ...prev, [id]: nextStatus }));

      const successMsg = isCurrentlyActive
        ? (lang === "en" ? "Offer deactivated (Draft)" : "Penawaran dinonaktifkan (Draft)")
        : (nextStatus === "TEST_MODE"
          ? (lang === "en" ? "Offer active in Test Mode" : "Penawaran aktif di Mode Uji")
          : (lang === "en" ? "Offer activated (Live)" : "Penawaran berhasil diaktifkan (Live)"));

      if (!id || typeof id !== "string" || id.startsWith("demo-") || !id.startsWith("gid://shopify/")) {
        try {
          shopify?.toast?.show(successMsg, { duration: 1800 });
        } catch (e) { }
        return;
      }

      const loadingMsg = isCurrentlyActive
        ? (lang === "en" ? "⏳ Saving as Draft..." : "⏳ Menonaktifkan (Draft)...")
        : (nextStatus === "TEST_MODE"
          ? (lang === "en" ? "⏳ Activating Test mode..." : "⏳ Mengaktifkan Mode Uji...")
          : (lang === "en" ? "⏳ Activating Live..." : "⏳ Mengaktifkan Live..."));

      try {
        shopify?.toast?.show(loadingMsg, { duration: 4000 });
      } catch (e) { }

      setProcessingState({
        actionType: "TOGGLE_STATUS",
        accent: isCurrentlyActive ? "draft" : (nextStatus === "TEST_MODE" ? "test" : "live"),
        title: loadingMsg,
        successMsg,
        rollback: () => {
          setStatusOverrides((prev) => {
            const next = { ...prev };
            if (prevOverride === undefined) delete next[id];
            else next[id] = prevOverride;
            return next;
          });
        },
      });

      fetcher.submit(
        {
          actionType: "TOGGLE_STATUS",
          id,
          currentStatus: effectiveStatus,
        },
        { method: "POST" },
      );
    } catch (toggleErr) {
      console.error("handleToggleStatus error:", toggleErr);
    }
  };

  const handleDeleteDiscount = (item) => {
    setDeleteConfirmDiscount(item);
  };

  const handleConfirmDelete = () => {
    if (!deleteConfirmDiscount) return;
    const delId = deleteConfirmDiscount.id;
    // Optimistic removal immediately
    setDeletedDiscountIds((prev) => [...prev, delId]);
    setDeleteConfirmDiscount(null);

    if (!delId || typeof delId !== "string" || delId.startsWith("demo-") || !delId.startsWith("gid://shopify/")) {
      shopify?.toast?.show(lang === "en" ? "Discount removed" : "Diskon berhasil dihapus");
      return;
    }

    fetcher.submit(
      {
        actionType: "DELETE_DISCOUNT",
        id: delId,
      },
      { method: "POST" },
    );
  };

  const handleToggleBulkSelectAll = () => {
    const visibleIds = paginatedDiscounts.map((d) => d.id);
    const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedBulkIds.includes(id));
    if (allVisibleSelected) {
      setSelectedBulkIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedBulkIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleToggleBulkRow = (id) => {
    setSelectedBulkIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id],
    );
  };

  const handleOpenBulkStatusConfirm = (targetStatus) => {
    setIsBulkStatusMenuOpen(false);
    if (selectedBulkIds.length === 0) return;
    const selectedItems = selectedBulkIds
      .map((id) => (effectiveDiscounts || []).find((d) => d.id === id))
      .filter(Boolean);
    const wantActive = targetStatus === "ACTIVE";
    const actionableIds = selectedItems
      .filter((d) => {
        const itemActive = d.status === "ACTIVE" || d.status === "TEST_MODE";
        return wantActive ? !itemActive : itemActive;
      })
      .map((d) => d.id);
    const skippedCount = selectedItems.length - actionableIds.length;
    if (actionableIds.length === 0) {
      try {
        shopify?.toast?.show(
          wantActive
            ? (lang === "en" ? "⚠️ Selected promotion(s) are already Active." : "⚠️ Promosi yang dipilih sudah berstatus Aktif.")
            : (lang === "en" ? "⚠️ Selected promotion(s) are already Disabled." : "⚠️ Promosi yang dipilih sudah berstatus Nonaktif."),
          { isError: true, duration: 3000 },
        );
      } catch (e) { }
      return;
    }
    setBulkStatusConfirm({ targetStatus, ids: actionableIds, skippedCount });
  };

  const handleConfirmBulkSetStatus = () => {
    if (!bulkStatusConfirm || !bulkStatusConfirm.ids?.length || isLoading) return;
    const { targetStatus, ids: idsSnapshot } = bulkStatusConfirm;
    const itemsPayload = idsSnapshot.map((id) => {
      const found = (effectiveDiscounts || []).find((d) => d.id === id);
      return { id, isAutomatic: Boolean(found?.isAutomatic || id.includes("DiscountAutomaticNode")) };
    });
    fetcher.submit(
      {
        actionType: "BULK_SET_STATUS",
        ids: JSON.stringify(idsSnapshot),
        items: JSON.stringify(itemsPayload),
        targetStatus,
      },
      { method: "POST" },
    );
  };

  const handleConfirmBulkDelete = () => {
    if (!bulkDeleteConfirmIds || bulkDeleteConfirmIds.length === 0 || isLoading) return;
    const idsToDelete = [...bulkDeleteConfirmIds];
    const realIds = idsToDelete.filter((id) => typeof id === "string" && id.startsWith("gid://shopify/"));
    if (realIds.length === 0) {
      setBulkDeleteConfirmIds(null);
      setSelectedBulkIds([]);
      setDeletedDiscountIds((prev) => Array.from(new Set([...prev, ...idsToDelete])));
      shopify?.toast?.show(lang === "en" ? "Discounts removed" : "Diskon berhasil dihapus");
      return;
    }
    const itemsPayload = realIds.map((id) => {
      const found = (effectiveDiscounts || []).find((d) => d.id === id);
      return { id, isAutomatic: Boolean(found?.isAutomatic || id.includes("DiscountAutomaticNode")) };
    });
    fetcher.submit(
      {
        actionType: "BULK_DELETE_DISCOUNTS",
        ids: JSON.stringify(realIds),
        items: JSON.stringify(itemsPayload),
      },
      { method: "POST" },
    );
  };

  const handleCopyCode = (promoCode) => {
    if (!promoCode || promoCode === "NO_CODE") return;
    try {
      if (typeof navigator !== "undefined" && navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(promoCode);
      } else if (typeof document !== "undefined") {
        const textArea = document.createElement("textarea");
        textArea.value = promoCode;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setCopiedCode(promoCode);
      if (shopify?.toast?.show) {
        shopify.toast.show(`Kode '${promoCode}' disalin ke clipboard!`);
      }
      setTimeout(() => {
        setCopiedCode((prev) => (prev === promoCode ? null : prev));
      }, 2000);
    } catch (err) {
      console.error("Gagal menyalin kode promo:", err);
    }
  };

  const toggleSelectProduct = (productId) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  };

  const handleSelectAllProducts = () => {
    if (selectedProductIds.length === filteredProducts.length) {
      setSelectedProductIds([]);
    } else {
      setSelectedProductIds(filteredProducts.map((p) => p.id));
    }
  };

  const filteredProducts = useMemo(() => {
    if (!productSearch.trim()) return storeProducts;
    return storeProducts.filter((p) =>
      p.title.toLowerCase().includes(productSearch.toLowerCase()),
    );
  }, [storeProducts, productSearch]);

  const defaultSampleDiscounts = useMemo(
    () => [
      {
        id: "demo-1",
        title: "Beli Lebih Banyak, Hemat hingga 15%",
        cleanTitle: "Beli Lebih Banyak, Hemat hingga 15%",
        isAutomatic: true,
        code: "TIERED-AUTO",
        channel: "all",
        value: "15% OFF",
        promoType: "Tiered Discount",
        discountType: "percentage",
        isAllItems: true,
        targetProducts: [],
        status: "TEST_MODE",
        redeemed: 14,
        startsAt: "15/10/2026",
      },
      {
        id: "demo-2",
        title: "Hemat Rp50.000 Min. Belanja Rp500.000",
        cleanTitle: "Hemat Rp50.000 Min. Belanja Rp500.000",
        isAutomatic: true,
        code: "ORDER-AUTO",
        channel: "all",
        value: "Rp 50.000 OFF",
        promoType: "Order discount",
        discountType: "fixed",
        isAllItems: true,
        targetProducts: [],
        status: "TEST_MODE",
        redeemed: 8,
        startsAt: "13/10/2026",
      },
      {
        id: "demo-3",
        title: "Gratis Topi untuk Belanja Rp500.000",
        cleanTitle: "Gratis Topi untuk Belanja Rp500.000",
        isAutomatic: true,
        code: "GIFT-AUTO",
        channel: "all",
        value: "Free Gift",
        promoType: "Free gift",
        discountType: "gift",
        isAllItems: true,
        targetProducts: [],
        status: "TEST_MODE",
        redeemed: 5,
        startsAt: "13/10/2026",
      },
    ],
    [],
  );

  const baseDiscountsList = useMemo(() => {
    return effectiveDiscounts;
  }, [effectiveDiscounts]);

  const filteredDiscounts = useMemo(() => {
    return baseDiscountsList
      .filter((d) => {
        const q = searchQuery.toLowerCase().trim();
        const matchSearch =
          !q ||
          (d.code && d.code.toLowerCase().includes(q)) ||
          (d.title && d.title.toLowerCase().includes(q)) ||
          (d.cleanTitle && d.cleanTitle.toLowerCase().includes(q)) ||
          (d.promoType && d.promoType.toLowerCase().includes(q));

        const matchChannel =
          selectedChannelFilter === "all" || d.channel === selectedChannelFilter;

        const matchStatus =
          statusFilter === "all" ||
          (statusFilter === "ACTIVE" && d.status === "ACTIVE") ||
          (statusFilter === "TEST_MODE" && (d.status === "TEST_MODE" || d.status !== "ACTIVE"));

        const matchType =
          typeFilter === "all" ||
          (d.promoType && d.promoType.toLowerCase().includes(typeFilter.toLowerCase()));

        const matchMethod =
          methodFilter === "all" ||
          (methodFilter === "automatic" && d.isAutomatic) ||
          (methodFilter === "code" && !d.isAutomatic);

        return matchSearch && matchChannel && matchStatus && matchType && matchMethod;
      })
      .sort((a, b) => compareDiscounts(a, b, sortBy, sortOrder));
  }, [
    baseDiscountsList,
    searchQuery,
    selectedChannelFilter,
    statusFilter,
    typeFilter,
    methodFilter,
    sortBy,
    sortOrder,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredDiscounts.length / pageSize));

  // Reset to page 1 whenever any filter, sort, or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedChannelFilter, statusFilter, typeFilter, methodFilter, sortBy, sortOrder]);

  // Ensure currentPage doesn't exceed totalPages
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedDiscounts = useMemo(() => {
    const safePage = Math.min(Math.max(1, currentPage), totalPages);
    const start = (safePage - 1) * pageSize;
    return filteredDiscounts.slice(start, start + pageSize);
  }, [filteredDiscounts, currentPage, pageSize, totalPages]);

  const allRowIds = useMemo(() => paginatedDiscounts.map((d) => d.id), [paginatedDiscounts]);
  const allSelected = allRowIds.length > 0 && allRowIds.every((id) => selectedRowIds.has(id));

  const toggleSelectAll = () => {
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        allRowIds.forEach((id) => next.delete(id));
      } else {
        allRowIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const toggleSelectRow = (id) => {
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const runSimulation = () => {
    const target = initialDiscounts.find(
      (d) => d.code.toUpperCase() === simCode.trim().toUpperCase(),
    );

    if (!target) {
      setSimResult({
        valid: false,
        type: "NOT_FOUND",
        code: simCode.trim(),
        title: lang === "en" ? "❌ Promo Code Not Found" : "❌ Kode Promo Tidak Ditemukan",
        message:
          lang === "en"
            ? `Promo code '${simCode}' was not found in the Shopify discount registry.`
            : `Kode promo '${simCode}' tidak terdaftar di sistem diskon toko Shopify.`,
      });
      return;
    }

    if (target.status !== "ACTIVE") {
      setSimResult({
        valid: false,
        type: "INACTIVE",
        code: target.code,
        target,
        title: lang === "en" ? "⚠️ Discount Currently Inactive" : "⚠️ Diskon Sedang Nonaktif",
        message:
          lang === "en"
            ? `Promo code '${target.code}' is currently deactivated in Shopify Admin.`
            : `Kode promo '${target.code}' sedang dinonaktifkan di Shopify Admin.`,
      });
      return;
    }

    if (target.channel === "all" || target.channel === simChannel) {
      setSimResult({
        valid: true,
        type: "SUCCESS",
        target,
        simChannel,
        value: target.value,
        title:
          lang === "en"
            ? `✅ Discount ${target.value} Applied Successfully!`
            : `✅ Diskon ${target.value} Berhasil Digunakan!`,
        message:
          lang === "en"
            ? `Transaction valid on channel ${simChannel === "mobile" ? "Native Mobile App (Storefront API)" : "Website Browser (Desktop / Mobile Web)"
            }. Discount amount ${target.value} is applied directly at checkout.`
            : `Transaksi valid di saluran ${simChannel === "mobile" ? "Aplikasi Mobile (Storefront API)" : "Browser Website (Desktop / Mobile Web)"
            }. Potongan harga ${target.value} langsung terpotong di kasir checkout toko.`,
      });
    } else {
      recordInterception(target.code, target.channel, simChannel);
      setSimResult({
        valid: false,
        type: "BLOCKED",
        target,
        targetChannel: target.channel,
        simChannel,
        code: target.code,
        title:
          lang === "en"
            ? "🛑 Checkout Blocked (Channel Protection Enforced)!"
            : "🛑 Checkout Dicegah (Proteksi Saluran Ditegakkan)!",
        message:
          lang === "en"
            ? target.channel === "mobile"
              ? "⚠️ This promotional discount voucher is exclusive to transactions completed via the official Mobile App on Google Play / App Store!"
              : "⚠️ This promotion voucher is strictly valid for orders placed through the official online store website."
            : target.channel === "mobile"
              ? "⚠️ Voucher diskon promosi ini eksklusif untuk transaksi yang diselesaikan melalui Aplikasi Mobile resmi di Google Play / App Store!"
              : "⚠️ Voucher promosi ini hanya berlaku untuk pesanan melalui website resmi toko.",
      });
    }
  };

  return (
    <div
      ref={pageTopRef}
      className={isDarkMode ? "at-dark-theme" : "at-light-theme"}
      style={{
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        color: theme.textPrimary,
        backgroundColor: theme.bg,
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        transition: "background-color 0.2s ease, color 0.2s ease",
      }}
    >
      {/* Global CSS Theme Helper Styles */}
      <style>{`
        .at-dark-theme {
          color-scheme: dark;
        }
        .at-dark-theme input[type="text"],
        .at-dark-theme input[type="number"],
        .at-dark-theme input[type="datetime-local"],
        .at-dark-theme select,
        .at-dark-theme textarea {
          background-color: #0c1220 !important;
          color: #f8fafc !important;
          border-color: #22314e !important;
        }
        .at-dark-theme input::placeholder,
        .at-dark-theme textarea::placeholder {
          color: #64748b !important;
        }
        .at-dark-theme input:focus,
        .at-dark-theme select:focus,
        .at-dark-theme textarea:focus {
          border-color: #10b981 !important;
          outline: none !important;
          box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.25) !important;
        }
        /* All card containers with white background */
        .at-dark-theme div[style*="background: #ffffff"],
        .at-dark-theme div[style*="background: \"#ffffff\""],
        .at-dark-theme div[style*="background: rgb(255, 255, 255)"],
        .at-dark-theme div[style*="backgroundColor: \"#ffffff\""],
        .at-dark-theme div[style*="background-color: #ffffff"] {
          background: #131c2e !important;
          border-color: #22314e !important;
        }
        /* Slate inner preview boxes */
        .at-dark-theme div[style*="background: #f8fafc"],
        .at-dark-theme div[style*="background: #f9fafb"],
        .at-dark-theme div[style*="background: #f1f5f9"],
        .at-dark-theme div[style*="background: #f1f2f3"] {
          background: #0a0f1d !important;
          border-color: #1e2b45 !important;
        }
        /* Headings & High Contrast Text */
        .at-dark-theme h1,
        .at-dark-theme h2,
        .at-dark-theme h3,
        .at-dark-theme h4,
        .at-dark-theme strong,
        .at-dark-theme label {
          color: #f8fafc !important;
        }
        /* Body / Muted Text */
        .at-dark-theme p,
        .at-dark-theme span[style*="color: #64748b"],
        .at-dark-theme span[style*="color: #6D7175"],
        .at-dark-theme span[style*="color: #475569"],
        .at-dark-theme span[style*="color: #6b7280"] {
          color: #94a3b8 !important;
        }
        /* Borders */
        .at-dark-theme hr,
        .at-dark-theme div[style*="border: 1px solid #e2e8f0"],
        .at-dark-theme div[style*="border: 1px solid #cbd5e1"],
        .at-dark-theme div[style*="border: 1px solid #e1e3e5"],
        .at-dark-theme div[style*="border: 1px solid #e5e7eb"] {
          border-color: #22314e !important;
        }
        /* Light mode enhancement for depth and readability */
        .at-light-theme {
          color-scheme: light;
        }
        .at-light-theme input:focus,
        .at-light-theme select:focus,
        .at-light-theme textarea:focus {
          border-color: #008060 !important;
          box-shadow: 0 0 0 2px rgba(0, 128, 96, 0.2) !important;
        }
        @keyframes omnipromoSlideDown {
          from {
            opacity: 0;
            transform: translate(-50%, -12px);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }
        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(40px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }
        @keyframes scaleInModal {
          from {
            opacity: 0;
            transform: scale(0.96) translateY(8px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        @keyframes contextualPillSlideDown {
          from {
            opacity: 0;
            transform: translate(-50%, -16px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0) scale(1);
          }
        }
        @keyframes omnipromoSpin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>

      {/* 0. SHOPIFY APP BRIDGE CONTEXTUAL SAVE BAR (Natively in Shopify Admin top bar, controlled via isSaveBarOpen) */}
      <SaveBar id="omnipromo-save-bar" open={isSaveBarOpen}>
        <button
          variant="primary"
          onClick={() => {
            if (pendingStatusModeChange) {
              handleConfirmStatusModeChange();
            } else {
              handleCreateDiscount();
            }
          }}
          loading={isLoading ? "" : undefined}
          disabled={isLoading}
        >
          {lang === "en" ? "Save" : "Simpan"}
        </button>
        <button
          onClick={() => {
            if (pendingStatusModeChange) setPendingStatusModeChange(null);
            handleDiscardChanges();
          }}
        >
          {lang === "en" ? "Discard" : "Buang"}
        </button>
      </SaveBar>

      {/* 1. SHOPIFY POLARIS APP HEADER WITH DARK MODE TOGGLE (Hidden in Create Promotion Flow) */}
      {activeTab !== "catalog" && activeTab !== "create_form" && (
        <div
          style={{
            background: theme.headerBg,
            borderBottom: `1px solid ${theme.border}`,
            position: "sticky",
            top: 0,
            zIndex: 100,
            transition: "background-color 0.2s ease, border-color 0.2s ease",
          }}
        >
          <div
            style={{
              maxWidth: "1160px",
              margin: "0 auto",
              padding: "0 24px",
              width: "100%",
              boxSizing: "border-box",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              height: "60px",
            }}
          >
            {/* Brand Logo & Name */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "8px",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  border: `1px solid ${isDarkMode ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.08)"}`,
                  boxShadow: isDarkMode ? "0 1px 3px rgba(0,0,0,0.3)" : "0 1px 2px rgba(0,0,0,0.04)",
                  background: isDarkMode ? "#1B273E" : "#ffffff",
                }}
              >
                <img
                  src="/omnipromo-icon.png"
                  alt="OmniPromo"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                  }}
                />
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontSize: "15px", fontWeight: 700, color: theme.textPrimary, letterSpacing: "-0.01em" }}>
                    OmniPromo
                  </span>
                  <span
                    style={{
                      background: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#E3F1DF",
                      color: isDarkMode ? "#34D399" : "#008060",
                      border: `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.3)" : "#AEE9D1"}`,
                      fontSize: "11px",
                      fontWeight: 600,
                      padding: "1px 7px",
                      borderRadius: "10px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <span style={{ fontSize: "7px" }}>●</span> {t.active}
                  </span>
                  {billingContext.billingEnabled && (
                    <button
                      type="button"
                      onClick={openPricingPage}
                      title={lang === "en" ? "Manage subscription plan" : "Kelola paket langganan"}
                      style={{
                        background:
                          currentPlan.handle === "pro-plan"
                            ? isDarkMode
                              ? "rgba(139, 92, 246, 0.2)"
                              : "#EDE9FE"
                            : currentPlan.handle === "growth-plan"
                              ? isDarkMode
                                ? "rgba(56, 189, 248, 0.2)"
                                : "#E0F2FE"
                              : isDarkMode
                                ? "#1E293B"
                                : "#F1F5F9",
                        color:
                          currentPlan.handle === "pro-plan"
                            ? isDarkMode
                              ? "#C4B5FD"
                              : "#6D28D9"
                            : currentPlan.handle === "growth-plan"
                              ? isDarkMode
                                ? "#7DD3FC"
                                : "#0369A1"
                              : theme.textSecondary,
                        border: "1px solid transparent",
                        fontSize: "10px",
                        fontWeight: 700,
                        padding: "1px 7px",
                        borderRadius: "10px",
                        cursor: "pointer",
                        letterSpacing: "0.04em",
                      }}
                    >
                      {currentPlan.badge}
                    </button>
                  )}
                </div>
                <div style={{ fontSize: "11px", color: theme.textSecondary, fontWeight: 400, marginTop: "1px" }}>
                  {shopInfo?.name ? `${shopInfo.name} • ${t.subtitle}` : t.subtitle}
                </div>
              </div>
            </div>

            {/* Top Level Navigation Tabs */}
            <div style={{ display: "flex", alignItems: "center", gap: "2px", height: "100%" }}>
              <button
                type="button"
                onClick={() => setActiveTab("promotions")}
                style={{
                  background: "transparent",
                  border: "none",
                  height: "100%",
                  padding: "0 14px",
                  fontSize: "13px",
                  fontWeight: (activeTab === "promotions" || activeTab === "catalog" || activeTab === "create_form") ? 600 : 500,
                  color: (activeTab === "promotions" || activeTab === "catalog" || activeTab === "create_form") ? (isDarkMode ? "#38BDF8" : "#202223") : theme.textSecondary,
                  borderBottom: (activeTab === "promotions" || activeTab === "catalog" || activeTab === "create_form") ? `2px solid ${isDarkMode ? "#38BDF8" : "#202223"}` : "2px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  transition: "all 0.15s ease",
                }}
              >
                {t.tabPromotions}
                <span
                  style={{
                    background: isDarkMode ? "#1E293B" : "#F1F2F3",
                    color: isDarkMode ? "#94A3B8" : "#202223",
                    fontSize: "11px",
                    padding: "1px 6px",
                    borderRadius: "10px",
                    fontWeight: 600,
                  }}
                >
                  {baseDiscountsList.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!currentPlan.features.analytics) {
                    openUpgradePrompt(
                      lang === "en"
                        ? "Order Analytics is available on the Pro Plan. Upgrade to unlock full redemption insights."
                        : "Order Analytics tersedia di paket Pro. Upgrade untuk membuka laporan performa promo.",
                      "pro-plan",
                    );
                    return;
                  }
                  setActiveTab("analytics");
                  try { revalidator?.revalidate(); } catch (e) { }
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  height: "100%",
                  padding: "0 14px",
                  fontSize: "13px",
                  fontWeight: activeTab === "analytics" ? 600 : 500,
                  color: activeTab === "analytics" ? (isDarkMode ? "#38BDF8" : "#202223") : theme.textSecondary,
                  borderBottom: activeTab === "analytics" ? `2px solid ${isDarkMode ? "#38BDF8" : "#202223"}` : "2px solid transparent",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {t.tabAnalytics}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("settings")}
                style={{
                  background: "transparent",
                  border: "none",
                  height: "100%",
                  padding: "0 14px",
                  fontSize: "13px",
                  fontWeight: activeTab === "settings" ? 600 : 500,
                  color: activeTab === "settings" ? (isDarkMode ? "#38BDF8" : "#202223") : theme.textSecondary,
                  borderBottom: activeTab === "settings" ? `2px solid ${isDarkMode ? "#38BDF8" : "#202223"}` : "2px solid transparent",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {t.tabSettings}
              </button>
            </div>

            {/* Action Buttons: Language Selector, Dark Mode Toggle & Create Promotion */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {/* Language Selector Dropdown */}
              <div style={{ position: "relative" }}>
                <button
                  type="button"
                  onClick={() => setIsLangMenuOpen((prev) => !prev)}
                  title={t.changeLang}
                  style={{
                    height: "34px",
                    padding: "0 10px",
                    background: isDarkMode ? "#131C2E" : "#FFFFFF",
                    border: `1px solid ${isDarkMode ? "#22314E" : "#D4D7DA"}`,
                    color: theme.textPrimary,
                    borderRadius: "6px",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "12px",
                    fontWeight: 600,
                    boxShadow: isDarkMode ? "0 1px 3px rgba(0,0,0,0.3)" : "0 1px 2px rgba(0,0,0,0.05)",
                    transition: "all 0.15s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = isDarkMode ? "#38BDF8" : "#008060";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = isDarkMode ? "#22314E" : "#D4D7DA";
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.85 }}>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                  <span>{lang.toUpperCase()}</span>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.6 }}>
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {isLangMenuOpen && (
                  <>
                    <div
                      style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 998 }}
                      onClick={() => setIsLangMenuOpen(false)}
                    />
                    <div
                      style={{
                        position: "absolute",
                        top: "calc(100% + 6px)",
                        right: 0,
                        background: theme.cardBg,
                        border: `1px solid ${theme.border}`,
                        borderRadius: "8px",
                        boxShadow: isDarkMode ? "0 10px 25px -5px rgba(0,0,0,0.5)" : "0 10px 25px -5px rgba(0,0,0,0.1)",
                        zIndex: 999,
                        minWidth: "155px",
                        padding: "4px",
                        overflow: "hidden",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          changeLanguage("en");
                          setIsLangMenuOpen(false);
                        }}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          background: lang === "en" ? (isDarkMode ? "#1E2B45" : "#F0FDF4") : "transparent",
                          color: lang === "en" ? (isDarkMode ? "#38BDF8" : "#008060") : theme.textPrimary,
                          border: "none",
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: lang === "en" ? 700 : 500,
                          cursor: "pointer",
                          textAlign: "left",
                          transition: "background 0.15s ease",
                        }}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span>🇬🇧</span>
                          <span>English (EN)</span>
                        </span>
                        {lang === "en" && <span style={{ fontWeight: 700 }}>✓</span>}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          changeLanguage("id");
                          setIsLangMenuOpen(false);
                        }}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          background: lang === "id" ? (isDarkMode ? "#1E2B45" : "#F0FDF4") : "transparent",
                          color: lang === "id" ? (isDarkMode ? "#38BDF8" : "#008060") : theme.textPrimary,
                          border: "none",
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: lang === "id" ? 700 : 500,
                          cursor: "pointer",
                          textAlign: "left",
                          transition: "background 0.15s ease",
                        }}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span>🇮🇩</span>
                          <span>Bahasa (ID)</span>
                        </span>
                        {lang === "id" && <span style={{ fontWeight: 700 }}>✓</span>}
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Dark / Light Mode Toggle Button (Clean Sun / Moon Icon) */}
              <button
                type="button"
                onClick={toggleDarkMode}
                title={isDarkMode ? t.darkMode : t.lightMode}
                aria-label={isDarkMode ? t.switchToLight : t.switchToDark}
                style={{
                  width: "34px",
                  height: "34px",
                  background: isDarkMode ? "#131C2E" : "#FFFFFF",
                  border: `1px solid ${isDarkMode ? "#22314E" : "#D4D7DA"}`,
                  color: isDarkMode ? "#38BDF8" : "#F59E0B",
                  borderRadius: "6px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: isDarkMode ? "0 1px 3px rgba(0,0,0,0.3)" : "0 1px 2px rgba(0,0,0,0.05)",
                  transition: "all 0.15s ease",
                  padding: 0,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = isDarkMode ? "#38BDF8" : "#F59E0B";
                  e.currentTarget.style.background = isDarkMode ? "#1E293B" : "#FFFBEB";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = isDarkMode ? "#22314E" : "#D4D7DA";
                  e.currentTarget.style.background = isDarkMode ? "#131C2E" : "#FFFFFF";
                }}
              >
                {isDarkMode ? (
                  /* Moon Icon for Dark Mode */
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                ) : (
                  /* Sun Icon for Light Mode */
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="5" fill="#FEF3C7" />
                    <line x1="12" y1="1" x2="12" y2="3" />
                    <line x1="12" y1="21" x2="12" y2="23" />
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                    <line x1="1" y1="12" x2="3" y2="12" />
                    <line x1="21" y1="12" x2="23" y2="12" />
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                  </svg>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("catalog")}
                style={{
                  backgroundColor: isDarkMode ? "#10B981" : "#008060",
                  color: "#ffffff",
                  padding: "7px 16px",
                  borderRadius: "6px",
                  fontSize: "13px",
                  fontWeight: 600,
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: isDarkMode ? "0 2px 8px rgba(16, 185, 129, 0.3)" : "0 1px 0 rgba(0, 0, 0, 0.05)",
                  transition: "all 0.15s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = isDarkMode ? "#059669" : "#006e52")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = isDarkMode ? "#10B981" : "#008060")}
              >
                <span style={{ fontSize: "14px", fontWeight: 700 }}>+</span> {t.createPromoBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. MAIN CONTENT CONTAINER */}
      <div style={{ maxWidth: "1160px", margin: "0 auto", padding: "28px 24px", width: "100%", boxSizing: "border-box" }}>

        {/* ========================================================= */}
        {/* VIEW 1: PROMOTIONS LIST (Your Promotions Table - Kite Style) */}
        {/* ========================================================= */}
        {/* ========================================================= */}
        {/* VIEW 1: YOUR PROMOTIONS (EXACT MATCH USER SPEC & SCREENSHOT) */}
        {/* ========================================================= */}
        {activeTab === "promotions" && (
          <div>
            {/* Page Header (Clean, Bold & Professional) */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
                flexWrap: "wrap",
                gap: "16px",
              }}
            >
              <div>
                <h1 style={{ fontSize: "22px", fontWeight: 800, margin: 0, color: theme.textPrimary, letterSpacing: "-0.02em" }}>
                  {t.promoTitle}
                </h1>
                <p style={{ margin: "4px 0 0 0", color: theme.textSecondary, fontSize: "13px" }}>
                  {t.promoDesc}
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => {
                    if (!currentPlan.features.bulkCodes) {
                      openUpgradePrompt(
                        lang === "en"
                          ? "Bulk discount codes generation is available on the Pro Plan."
                          : "Pembuatan kode diskon massal (Bulk codes) tersedia di paket Pro.",
                        "pro-plan",
                      );
                      return;
                    }
                    setGeneratedCodesResult(null);
                    setIsBulkModalOpen(true);
                  }}
                  style={{
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                    color: theme.textPrimary,
                    padding: "8px 16px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: isDarkMode ? "0 2px 6px rgba(0,0,0,0.3)" : "0 1px 2px rgba(0,0,0,0.05)",
                    transition: "all 0.15s ease",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = isDarkMode ? "#1B273E" : "#f6f6f7")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = theme.cardBg)}
                >
                  {t.bulkCodesBtn}
                </button>
              </div>
            </div>

            {/* Table Card */}
            <div
              style={{
                background: theme.cardBg,
                borderRadius: "10px",
                border: `1px solid ${theme.border}`,
                padding: "20px 24px",
                boxShadow: isDarkMode ? "0 4px 12px rgba(0,0,0,0.2)" : "0 1px 2px rgba(0,0,0,0.03)",
                transition: "all 0.2s ease",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div>
                  <h2 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: theme.textPrimary }}>
                    {t.allDiscounts}
                  </h2>
                  <p style={{ margin: "2px 0 0 0", color: theme.textSecondary, fontSize: "12px" }}>
                    {t.showingDiscounts(filteredDiscounts.length)}
                  </p>
                </div>

                {/* Segmented Filter Pills */}
                <div style={{ display: "flex", background: theme.segmentedBg, padding: "3px", borderRadius: "8px", gap: "2px", border: `1px solid ${theme.border}` }}>
                  <button
                    type="button"
                    onClick={() => setSelectedChannelFilter("all")}
                    style={{
                      padding: "4px 12px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 600,
                      border: "none",
                      background: selectedChannelFilter === "all" ? theme.segmentedActive : "transparent",
                      color: selectedChannelFilter === "all" ? theme.textPrimary : theme.textSecondary,
                      boxShadow: selectedChannelFilter === "all" ? "0 1px 2px rgba(0,0,0,0.12)" : "none",
                      cursor: "pointer",
                      transition: "all 0.1s ease",
                    }}
                  >
                    {t.filterAll}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedChannelFilter("mobile")}
                    style={{
                      padding: "4px 12px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 600,
                      border: "none",
                      background: selectedChannelFilter === "mobile" ? theme.segmentedActive : "transparent",
                      color: selectedChannelFilter === "mobile" ? (isDarkMode ? "#38BDF8" : "#006EA6") : theme.textSecondary,
                      boxShadow: selectedChannelFilter === "mobile" ? "0 1px 2px rgba(0,0,0,0.12)" : "none",
                      cursor: "pointer",
                      transition: "all 0.1s ease",
                    }}
                  >
                    {t.filterMobile}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedChannelFilter("web")}
                    style={{
                      padding: "4px 12px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 600,
                      border: "none",
                      background: selectedChannelFilter === "web" ? theme.segmentedActive : "transparent",
                      color: selectedChannelFilter === "web" ? (isDarkMode ? "#34D399" : "#008060") : theme.textSecondary,
                      boxShadow: selectedChannelFilter === "web" ? "0 1px 2px rgba(0,0,0,0.12)" : "none",
                      cursor: "pointer",
                      transition: "all 0.1s ease",
                    }}
                  >
                    {t.filterWeb}
                  </button>
                </div>
              </div>

              {/* Search + Sort by */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
                <div style={{ position: "relative", flex: 1 }}>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={theme.textSecondary}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ position: "absolute", left: "11px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                  </svg>
                  <input
                    type="text"
                    placeholder={t.searchPlaceholder}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      width: "100%",
                      height: "36px",
                      padding: "6px 12px 6px 34px",
                      borderRadius: "8px",
                      border: `1px solid ${theme.border}`,
                      fontSize: "13px",
                      background: theme.inputBg,
                      color: theme.textPrimary,
                      boxSizing: "border-box",
                      outline: "none",
                      transition: "all 0.2s ease",
                    }}
                    onFocus={(e) => (e.target.style.borderColor = isDarkMode ? "#38BDF8" : "#008060")}
                    onBlur={(e) => (e.target.style.borderColor = theme.border)}
                  />
                </div>
                <PromoSortMenu
                  sortBy={sortBy}
                  setSortBy={setSortBy}
                  sortOrder={sortOrder}
                  setSortOrder={setSortOrder}
                  lang={lang}
                  isDarkMode={isDarkMode}
                  theme={theme}
                />
              </div>

              {/* Table */}
              <div style={{ overflowX: "auto", overflowY: "visible" }}>
                <table style={{ width: "100%", minWidth: "1000px", tableLayout: "fixed", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                  <colgroup>
                    <col style={{ width: "42px" }} />
                    <col style={{ width: "24%" }} />
                    <col style={{ width: "12%" }} />
                    <col style={{ width: "15%" }} />
                    <col style={{ width: "14%" }} />
                    <col style={{ width: "10%" }} />
                    <col style={{ width: "10%" }} />
                    <col style={{ width: "12%" }} />
                  </colgroup>
                  <thead>
                    {selectedBulkIds.length > 0 ? (
                      <tr style={{ background: isDarkMode ? "#1E293B" : "#F7F7F7", borderBottom: `1px solid ${theme.border}` }}>
                        <th style={{ padding: "10px 12px", textAlign: "center", verticalAlign: "middle" }}>
                          <input
                            type="checkbox"
                            aria-label="Select all discounts"
                            checked={paginatedDiscounts.length > 0 && paginatedDiscounts.every((d) => selectedBulkIds.includes(d.id))}
                            onChange={handleToggleBulkSelectAll}
                            style={{ width: "16px", height: "16px", accentColor: "#1A1D20", cursor: "pointer", verticalAlign: "middle" }}
                          />
                        </th>
                        <th colSpan={7} style={{ padding: "8px 12px", textAlign: "left", verticalAlign: "middle", fontWeight: 500 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", position: "relative" }}>
                            <span style={{ fontSize: "13px", fontWeight: 600, color: theme.textPrimary }}>
                              {selectedBulkIds.length} {lang === "en" ? "selected" : "dipilih"}
                            </span>
                            <div style={{ position: "relative" }}>
                              <button
                                ref={bulkStatusBtnRef}
                                type="button"
                                disabled={isLoading}
                                onClick={() => {
                                  if (isBulkStatusMenuOpen) {
                                    setIsBulkStatusMenuOpen(false);
                                    return;
                                  }
                                  const rect = bulkStatusBtnRef.current?.getBoundingClientRect();
                                  if (rect) {
                                    setBulkStatusMenuPos({ top: rect.bottom + 6, left: rect.left });
                                  }
                                  setIsBulkStatusMenuOpen(true);
                                }}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  padding: "5px 12px",
                                  borderRadius: "8px",
                                  fontSize: "12px",
                                  fontWeight: 600,
                                  background: theme.cardBg,
                                  color: theme.textPrimary,
                                  border: `1px solid ${theme.border}`,
                                  cursor: "pointer",
                                  boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                                }}
                              >
                                <span>{lang === "en" ? "Set status" : "Ubah status"}</span>
                                <span style={{ fontSize: "10px", opacity: 0.75 }}>▾</span>
                              </button>
                            </div>
                            <button
                              type="button"
                              disabled={isLoading}
                              onClick={() => {
                                setIsBulkStatusMenuOpen(false);
                                setBulkDeleteConfirmIds([...selectedBulkIds]);
                              }}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                padding: "5px 12px",
                                borderRadius: "8px",
                                fontSize: "12px",
                                fontWeight: 700,
                                background: theme.cardBg,
                                color: isDarkMode ? "#F87171" : "#B91C1C",
                                border: `1px solid ${theme.border}`,
                                cursor: "pointer",
                                boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                              }}
                            >
                              {lang === "en" ? "Delete" : "Hapus"}
                            </button>
                          </div>
                        </th>
                      </tr>
                    ) : (
                      <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textSecondary, fontWeight: 600, fontSize: "11px", letterSpacing: "0.03em", textTransform: "uppercase" }}>
                        <th style={{ padding: "11px 12px", textAlign: "center", verticalAlign: "middle" }}>
                          <input
                            type="checkbox"
                            aria-label="Select all discounts"
                            checked={paginatedDiscounts.length > 0 && paginatedDiscounts.every((d) => selectedBulkIds.includes(d.id))}
                            onChange={handleToggleBulkSelectAll}
                            style={{ width: "16px", height: "16px", accentColor: "#1A1D20", cursor: "pointer", verticalAlign: "middle" }}
                          />
                        </th>
                        <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>{t.colTitleCode}</th>
                        <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>{t.colChannel}</th>
                        <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>{t.colType}</th>
                        <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>{t.colAppliesTo}</th>
                        <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>{t.colStatus}</th>
                        <th
                          onClick={() => {
                            if (sortBy !== "last_edited") {
                              setSortBy("last_edited");
                              setSortOrder("desc");
                            } else {
                              setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
                            }
                          }}
                          style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap", cursor: "pointer", userSelect: "none" }}
                          title={lang === "en" ? "Sort by date (newest/oldest)" : "Urutkan berdasarkan tanggal (terbaru/terlama)"}
                        >
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                            {t.colCreated}
                            {sortBy === "last_edited" && (
                              <span style={{ fontSize: "10px", color: sortOrder === "desc" ? "#008060" : theme.textSecondary }}>
                                {sortOrder === "desc" ? "▼" : "▲"}
                              </span>
                            )}
                          </span>
                        </th>
                        <th style={{ padding: "11px 12px", textAlign: "right", whiteSpace: "nowrap" }}>{t.colActions}</th>
                      </tr>
                    )}
                  </thead>
                  <tbody>
                    {filteredDiscounts.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: "center", padding: "40px", color: theme.textSecondary }}>
                          {t.noDiscountsMatch}
                        </td>
                      </tr>
                    ) : (
                      paginatedDiscounts.map((item) => (
                        <tr key={item.id} style={{ borderBottom: `1px solid ${theme.subtleBorder}`, background: selectedBulkIds.includes(item.id) ? (isDarkMode ? "rgba(59, 130, 246, 0.08)" : "#F8FAFC") : "transparent" }}>
                          <td style={{ padding: "12px", textAlign: "center", verticalAlign: "middle" }}>
                            <input
                              type="checkbox"
                              aria-label={`Select ${item.title || item.code}`}
                              checked={selectedBulkIds.includes(item.id)}
                              onChange={() => handleToggleBulkRow(item.id)}
                              style={{ width: "16px", height: "16px", accentColor: "#1A1D20", cursor: "pointer", verticalAlign: "middle" }}
                            />
                          </td>
                          <td style={{ padding: "12px", fontWeight: 600, textAlign: "left", verticalAlign: "middle" }}>
                            <div style={{ color: theme.textPrimary, marginBottom: "4px", fontSize: "13px", wordBreak: "break-word" }}>
                              {cleanPromoTitle(item.cleanTitle || item.title)}
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              {item.isAutomatic ? (
                                <span
                                  style={{
                                    background: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#E3F1DF",
                                    color: isDarkMode ? "#34D399" : "#008060",
                                    border: `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.3)" : "#AEE9D1"}`,
                                    padding: "2px 8px",
                                    borderRadius: "10px",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    display: "inline-block",
                                  }}
                                >
                                  {t.statusAutomatic}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleCopyCode(item.code)}
                                  title={`${t.btnCopy} '${item.code}'`}
                                  style={{
                                    background: copiedCode === item.code
                                      ? (isDarkMode ? "rgba(16, 185, 129, 0.18)" : "#ECFDF5")
                                      : (isDarkMode ? "rgba(59, 130, 246, 0.15)" : "#EFF6FF"),
                                    color: copiedCode === item.code
                                      ? (isDarkMode ? "#34D399" : "#047857")
                                      : (isDarkMode ? "#93C5FD" : "#1D4ED8"),
                                    border: `1px solid ${copiedCode === item.code
                                      ? (isDarkMode ? "#34D399" : "#10B981")
                                      : (isDarkMode ? "rgba(147, 197, 253, 0.35)" : "#BFDBFE")
                                      }`,
                                    padding: "2px 8px",
                                    borderRadius: "6px",
                                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                                    fontSize: "12px",
                                    fontWeight: 600,
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    cursor: "pointer",
                                    transition: "all 0.15s ease",
                                  }}
                                  onMouseEnter={(e) => {
                                    if (copiedCode !== item.code) {
                                      e.currentTarget.style.background = isDarkMode ? "rgba(59, 130, 246, 0.25)" : "#DBEAFE";
                                      e.currentTarget.style.borderColor = isDarkMode ? "#60A5FA" : "#93C5FD";
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    if (copiedCode !== item.code) {
                                      e.currentTarget.style.background = isDarkMode ? "rgba(59, 130, 246, 0.15)" : "#EFF6FF";
                                      e.currentTarget.style.borderColor = isDarkMode ? "rgba(147, 197, 253, 0.35)" : "#BFDBFE";
                                    }
                                  }}
                                >
                                  <span style={{ letterSpacing: "0.02em" }}>{item.code}</span>
                                  <span
                                    style={{
                                      width: "1px",
                                      height: "12px",
                                      background: copiedCode === item.code
                                        ? (isDarkMode ? "rgba(52, 211, 153, 0.4)" : "rgba(16, 185, 129, 0.35)")
                                        : (isDarkMode ? "rgba(147, 197, 253, 0.3)" : "rgba(29, 78, 216, 0.2)"),
                                    }}
                                  />
                                  {copiedCode === item.code ? (
                                    <span
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "3px",
                                        fontSize: "11px",
                                        fontWeight: 600,
                                        color: isDarkMode ? "#34D399" : "#059669",
                                      }}
                                    >
                                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="20 6 9 17 4 12" />
                                      </svg>
                                      {t.btnCopied}
                                    </span>
                                  ) : (
                                    <span
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "3px",
                                        fontSize: "11px",
                                        fontWeight: 500,
                                        opacity: 0.9,
                                      }}
                                    >
                                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                      </svg>
                                      {t.btnCopy}
                                    </span>
                                  )}
                                </button>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: "12px", textAlign: "left", verticalAlign: "middle", whiteSpace: "nowrap" }}>
                            {item.channel === "mobile" ? (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  whiteSpace: "nowrap",
                                  background: isDarkMode ? "rgba(56, 189, 248, 0.15)" : "#E4F0F6",
                                  color: isDarkMode ? "#38BDF8" : "#006EA6",
                                  padding: "3px 8px",
                                  borderRadius: "10px",
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  border: `1px solid ${isDarkMode ? "rgba(56, 189, 248, 0.3)" : "#B4E1FA"}`,
                                }}
                              >
                                {t.channelMobile}
                              </span>
                            ) : item.channel === "web" ? (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  whiteSpace: "nowrap",
                                  background: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#E3F1DF",
                                  color: isDarkMode ? "#34D399" : "#008060",
                                  padding: "3px 8px",
                                  borderRadius: "10px",
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  border: `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.3)" : "#AEE9D1"}`,
                                }}
                              >
                                {t.channelWeb}
                              </span>
                            ) : (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  whiteSpace: "nowrap",
                                  background: isDarkMode ? "#1E293B" : "#F1F2F3",
                                  color: isDarkMode ? "#94A3B8" : "#454F5B",
                                  padding: "3px 8px",
                                  borderRadius: "10px",
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  border: `1px solid ${theme.border}`,
                                }}
                              >
                                {t.channelAll}
                              </span>
                            )}
                          </td>

                          <td style={{ padding: "12px", textAlign: "left", verticalAlign: "middle", fontWeight: 500, color: theme.textPrimary, whiteSpace: "nowrap" }}>
                            <div>{item.promoType || getPromoType(item)}</div>
                            {item.minReqText && item.minReqText.trim() !== "" && (
                              <div style={{ fontSize: "11px", color: theme.textSecondary, marginTop: "2px" }}>
                                {item.minReqText}
                              </div>
                            )}
                          </td>

                          <td style={{ padding: "12px", textAlign: "left", verticalAlign: "middle", whiteSpace: "nowrap" }}>
                            {item.isAllItems ? (
                              <span style={{ display: "inline-flex", alignItems: "center", gap: "7px", color: theme.textSecondary, fontSize: "12px" }}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.65, flexShrink: 0 }}>
                                  <circle cx="12" cy="12" r="10" />
                                  <line x1="2" y1="12" x2="22" y2="12" />
                                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                                </svg>
                                <span>{t.allProducts}</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setViewingProductsDiscount(item)}
                                title="Click to view target products"
                                style={{
                                  background: "none",
                                  border: "none",
                                  padding: 0,
                                  margin: 0,
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "7px",
                                  fontSize: "12px",
                                  color: isDarkMode ? "#38BDF8" : "#006EA6",
                                  textAlign: "left",
                                  transition: "color 0.15s ease",
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.color = isDarkMode ? "#7DD3FC" : "#004C73")}
                                onMouseLeave={(e) => (e.currentTarget.style.color = isDarkMode ? "#38BDF8" : "#006EA6")}
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                                  <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                                  <line x1="12" y1="22.08" x2="12" y2="12" />
                                </svg>
                                <span style={{ fontWeight: 600, textDecoration: "underline", textUnderlineOffset: "3px" }}>
                                  {t.specificItems(item.targetProducts?.length || 0)}
                                </span>
                              </button>
                            )}
                          </td>

                          <td style={{ padding: "12px", textAlign: "left", verticalAlign: "middle", whiteSpace: "nowrap" }}>
                            {item.status === "TEST_MODE" ? (
                              <button
                                type="button"
                                disabled={isLoading || Boolean(processingState)}
                                onClick={() => handleQuickToggleMode(item.id, item.status)}
                                title={lang === "en" ? "Click to switch to Live mode" : "Klik untuk beralih ke Mode Live"}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  whiteSpace: "nowrap",
                                  padding: "3px 9px",
                                  borderRadius: "10px",
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  background: isDarkMode ? "rgba(245, 158, 11, 0.18)" : "#FEF3C7",
                                  color: isDarkMode ? "#FBBF24" : "#D97706",
                                  border: isDarkMode ? "1px solid rgba(245, 158, 11, 0.35)" : "1px solid #FDE68A",
                                  cursor: "pointer",
                                  transition: "all 0.15s ease",
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.04)")}
                                onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
                              >
                                🔒 {t.statusTestMode || "Test mode"}
                              </button>
                            ) : item.status === "ACTIVE" ? (
                              <button
                                type="button"
                                disabled={isLoading || Boolean(processingState)}
                                onClick={() => handleQuickToggleMode(item.id, item.status)}
                                title={lang === "en" ? "Click to switch to Test mode" : "Klik untuk beralih ke Mode Uji"}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  whiteSpace: "nowrap",
                                  padding: "3px 9px",
                                  borderRadius: "10px",
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  background: isDarkMode ? "rgba(16, 185, 129, 0.18)" : "#E3F1DF",
                                  color: isDarkMode ? "#34D399" : "#008060",
                                  border: isDarkMode ? "1px solid rgba(16, 185, 129, 0.35)" : "1px solid #AEE9D1",
                                  cursor: "pointer",
                                  transition: "all 0.15s ease",
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.04)")}
                                onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
                              >
                                ● {t.statusActive}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isLoading || Boolean(processingState)}
                                onClick={() => handleToggleStatus(item.id, item.status)}
                                title={lang === "en" ? "Click to activate offer" : "Klik untuk aktifkan penawaran"}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  whiteSpace: "nowrap",
                                  padding: "3px 9px",
                                  borderRadius: "10px",
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  background: isDarkMode ? "#1E293B" : "#F1F2F3",
                                  color: isDarkMode ? "#94A3B8" : "#5C5F62",
                                  border: `1px solid ${theme.border}`,
                                  cursor: "pointer",
                                  transition: "all 0.15s ease",
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.04)")}
                                onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
                              >
                                ○ {t.statusDraft}
                              </button>
                            )}
                          </td>

                          <td style={{ padding: "12px", textAlign: "left", verticalAlign: "middle", color: theme.textSecondary, fontSize: "12px", whiteSpace: "nowrap" }}>
                            {item.createdAt || item.startsAt}
                          </td>

                          <td style={{ padding: "12px", textAlign: "right", verticalAlign: "middle", whiteSpace: "nowrap" }}>
                            {/* Grouped 3-Action Toolbar matching User Screenshot: [ Edit | Duplicate | Deactivate ] */}
                            <div
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                border: `1px solid ${isDarkMode ? "#334155" : "#cbd5e1"}`,
                                borderRadius: "8px",
                                background: isDarkMode ? "#1e293b" : "#ffffff",
                                overflow: "hidden",
                                boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                              }}
                            >
                              {/* 1. Edit Offer (Pencil Icon) */}
                              <button
                                type="button"
                                onClick={() => handleEditOffer(item)}
                                title={t.btnEditOffer || (lang === "en" ? "Edit offer" : "Edit penawaran")}
                                style={{
                                  width: "36px",
                                  height: "32px",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  border: "none",
                                  borderRight: `1px solid ${isDarkMode ? "#334155" : "#e2e8f0"}`,
                                  background: "transparent",
                                  color: isDarkMode ? "#cbd5e1" : "#374151",
                                  cursor: "pointer",
                                  padding: 0,
                                  transition: "background 0.15s ease, color 0.15s ease",
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.background = isDarkMode ? "#334155" : "#f1f5f9";
                                  e.currentTarget.style.color = isDarkMode ? "#38bdf8" : "#0284c7";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.background = "transparent";
                                  e.currentTarget.style.color = isDarkMode ? "#cbd5e1" : "#374151";
                                }}
                              >
                                <svg
                                  width="16"
                                  height="16"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                                </svg>
                              </button>

                              {/* 2. Duplicate Offer (Document with Plus Icon) */}
                              <button
                                type="button"
                                onClick={() => handleDuplicateOffer(item)}
                                title={t.btnDuplicateOffer || (lang === "en" ? "Duplicate offer" : "Duplikat penawaran")}
                                style={{
                                  width: "36px",
                                  height: "32px",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  border: "none",
                                  borderRight: `1px solid ${isDarkMode ? "#334155" : "#e2e8f0"}`,
                                  background: "transparent",
                                  color: isDarkMode ? "#cbd5e1" : "#374151",
                                  cursor: "pointer",
                                  padding: 0,
                                  transition: "background 0.15s ease, color 0.15s ease",
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.background = isDarkMode ? "#334155" : "#f1f5f9";
                                  e.currentTarget.style.color = isDarkMode ? "#34d399" : "#059669";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.background = "transparent";
                                  e.currentTarget.style.color = isDarkMode ? "#cbd5e1" : "#374151";
                                }}
                              >
                                <svg
                                  width="16"
                                  height="16"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <rect x="8" y="8" width="13" height="13" rx="2" ry="2" />
                                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                                  <line x1="14.5" y1="11.5" x2="14.5" y2="17.5" />
                                  <line x1="11.5" y1="14.5" x2="17.5" y2="14.5" />
                                </svg>
                              </button>

                              {/* 3. Disable / Toggle Status (Circle with Diagonal Slash Icon) */}
                              {(() => {
                                const isRowToggling = fetcher.state !== "idle" && fetcher.formData?.get("id") === item.id;
                                const isActive = item.status === "ACTIVE" || item.status === "TEST_MODE";
                                return (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleStatus(item.id, item.status)}
                                    disabled={isRowToggling || isLoading || Boolean(processingState)}
                                    title={
                                      isActive
                                        ? (lang === "en" ? "Deactivate offer" : "Nonaktifkan penawaran")
                                        : (lang === "en" ? "Activate offer" : "Aktifkan penawaran")
                                    }
                                    style={{
                                      width: "36px",
                                      height: "32px",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      border: "none",
                                      background: isRowToggling ? (isDarkMode ? "#334155" : "#f1f5f9") : "transparent",
                                      color: isActive ? (isDarkMode ? "#cbd5e1" : "#374151") : (isDarkMode ? "#f87171" : "#dc2626"),
                                      cursor: isRowToggling ? "wait" : "pointer",
                                      opacity: isRowToggling ? 0.6 : 1,
                                      padding: 0,
                                      transition: "all 0.15s ease",
                                    }}
                                    onMouseEnter={(e) => {
                                      if (!isRowToggling) {
                                        e.currentTarget.style.background = isDarkMode ? "#334155" : "#f1f5f9";
                                        e.currentTarget.style.color = isDarkMode ? "#f87171" : "#dc2626";
                                      }
                                    }}
                                    onMouseLeave={(e) => {
                                      if (!isRowToggling) {
                                        e.currentTarget.style.background = "transparent";
                                        e.currentTarget.style.color = isActive ? (isDarkMode ? "#cbd5e1" : "#374151") : (isDarkMode ? "#f87171" : "#dc2626");
                                      }
                                    }}
                                  >
                                    <svg
                                      width="16"
                                      height="16"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      style={{
                                        animation: isRowToggling ? "spin 0.75s linear infinite" : "none",
                                      }}
                                    >
                                      <circle cx="12" cy="12" r="10" />
                                      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                                    </svg>
                                  </button>
                                );
                              })()}

                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Centered Pagination Controls matching user's spec: [ < ] Page X of Y [ > ] */}
              {filteredDiscounts.length > 0 && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: "12px",
                    marginTop: "16px",
                    paddingTop: "14px",
                    borderTop: `1px solid ${theme.subtleBorder}`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage <= 1}
                    aria-label="Previous page"
                    title="Previous page"
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "6px",
                      border: `1px solid ${isDarkMode
                        ? currentPage <= 1
                          ? "rgba(255, 255, 255, 0.06)"
                          : "#334155"
                        : currentPage <= 1
                          ? "#E2E8F0"
                          : "#CBD5E1"
                        }`,
                      background: currentPage <= 1
                        ? (isDarkMode ? "rgba(255, 255, 255, 0.03)" : "#F1F2F4")
                        : (isDarkMode ? "#1E293B" : "#FFFFFF"),
                      color: currentPage <= 1
                        ? (isDarkMode ? "#475569" : "#94A3B8")
                        : (isDarkMode ? "#F1F5F9" : "#1E293B"),
                      cursor: currentPage <= 1 ? "not-allowed" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "all 0.15s ease",
                      boxShadow: currentPage <= 1 ? "none" : "0 1px 2px rgba(0,0,0,0.04)",
                    }}
                    onMouseEnter={(e) => {
                      if (currentPage > 1) {
                        e.currentTarget.style.background = isDarkMode ? "#334155" : "#F8FAFC";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (currentPage > 1) {
                        e.currentTarget.style.background = isDarkMode ? "#1E293B" : "#FFFFFF";
                      }
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                  </button>

                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 500,
                      color: theme.textSecondary,
                      userSelect: "none",
                      minWidth: "80px",
                      textAlign: "center",
                    }}
                  >
                    {t.pageOf(currentPage, totalPages)}
                  </span>

                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage >= totalPages}
                    aria-label="Next page"
                    title="Next page"
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "6px",
                      border: `1px solid ${isDarkMode
                        ? currentPage >= totalPages
                          ? "rgba(255, 255, 255, 0.06)"
                          : "#334155"
                        : currentPage >= totalPages
                          ? "#E2E8F0"
                          : "#CBD5E1"
                        }`,
                      background: currentPage >= totalPages
                        ? (isDarkMode ? "rgba(255, 255, 255, 0.03)" : "#F1F2F4")
                        : (isDarkMode ? "#1E293B" : "#FFFFFF"),
                      color: currentPage >= totalPages
                        ? (isDarkMode ? "#475569" : "#94A3B8")
                        : (isDarkMode ? "#F1F5F9" : "#1E293B"),
                      cursor: currentPage >= totalPages ? "not-allowed" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "all 0.15s ease",
                      boxShadow: currentPage >= totalPages ? "none" : "0 1px 2px rgba(0,0,0,0.04)",
                    }}
                    onMouseEnter={(e) => {
                      if (currentPage < totalPages) {
                        e.currentTarget.style.background = isDarkMode ? "#334155" : "#F8FAFC";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (currentPage < totalPages) {
                        e.currentTarget.style.background = isDarkMode ? "#1E293B" : "#FFFFFF";
                      }
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 2: THE DISCOUNTS CATALOG (EXACT MATCH USER SCREENSHOT) */}
        {/* ========================================================= */}
        {activeTab === "catalog" && (
          <div>
            {/* Header matching Kite screenshot */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <button
                  type="button"
                  onClick={() => setActiveTab("promotions")}
                  title={t.backToPromotions}
                  style={{
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    padding: "4px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: theme.textPrimary,
                    borderRadius: "6px",
                    transition: "all 0.15s ease",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = isDarkMode ? "#38BDF8" : "#008060")}
                  onMouseLeave={(e) => (e.currentTarget.style.color = theme.textPrimary)}
                >
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 5 12 12 5" />
                  </svg>
                </button>
                <h1 style={{ fontSize: "20px", fontWeight: 700, margin: 0, color: theme.textPrimary }}>
                  {t.catalogTitle}
                </h1>
              </div>

              {/* Right Button matching Kite screenshot */}
              <button
                type="button"
                style={{
                  background: theme.cardBg,
                  border: `1px solid ${theme.border}`,
                  borderRadius: "20px",
                  padding: "6px 14px",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: theme.textPrimary,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                  boxShadow: isDarkMode ? "0 1px 3px rgba(0,0,0,0.3)" : "0 1px 2px rgba(0,0,0,0.05)",
                  transition: "all 0.15s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = isDarkMode ? "#38BDF8" : "#008060")}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = theme.border)}
              >
                <span
                  style={{
                    width: "20px",
                    height: "20px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #006EA6 0%, #10B981 100%)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#ffffff",
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                >
                  💬
                </span>
                <span>{t.catalogExpertBtn}</span>
              </button>
            </div>

            {/* 4 Architecture Cards with OmniPromo Icon-Matching Gradient Diagrams */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                gap: "20px",
              }}
            >
              {/* Card 1: Order Discount */}
              <div
                onClick={() => handleSelectTemplate("order_discount")}
                style={{
                  background: theme.cardBg,
                  borderRadius: "14px",
                  border: `1px solid ${theme.border}`,
                  padding: "20px",
                  cursor: "pointer",
                  boxShadow: isDarkMode ? "0 4px 12px rgba(0,0,0,0.25)" : "0 1px 3px rgba(0,0,0,0.04)",
                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = isDarkMode ? "#38BDF8" : "#4F46E5";
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = isDarkMode ? "0 8px 24px rgba(56, 189, 248, 0.2)" : "0 8px 20px rgba(79, 70, 229, 0.12)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = theme.border;
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = isDarkMode ? "0 4px 12px rgba(0,0,0,0.25)" : "0 1px 3px rgba(0,0,0,0.04)";
                }}
              >
                <div>
                  {/* Visual Diagram with OmniPromo Icon Gradient */}
                  <div
                    style={{
                      background: "linear-gradient(135deg, #0F172A 0%, #1E1B4B 55%, #312E81 100%)",
                      border: "1px solid rgba(99, 102, 241, 0.28)",
                      borderRadius: "12px",
                      padding: "22px 18px",
                      marginBottom: "18px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      minHeight: "140px",
                      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 4px 12px rgba(15, 23, 42, 0.2)",
                    }}
                  >
                    <div
                      style={{
                        background: isDarkMode ? "#131C2E" : "#FFFFFF",
                        border: isDarkMode ? "1px solid #22314E" : "1px solid rgba(255, 255, 255, 0.3)",
                        borderRadius: "10px",
                        padding: "12px 18px",
                        width: "82%",
                        maxWidth: "200px",
                        position: "relative",
                        boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
                      }}
                    >
                      <span style={{ fontSize: "18px" }}>🛒</span>
                      <div style={{ height: "4px", background: isDarkMode ? "#22314E" : "#CBD5E1", borderRadius: "2px", margin: "8px 0 4px 0", width: "60%" }}></div>
                      <div style={{ height: "4px", background: isDarkMode ? "#1B2840" : "#E2E8F0", borderRadius: "2px", width: "40%" }}></div>
                      <span
                        style={{
                          position: "absolute",
                          right: "-10px",
                          top: "14px",
                          background: "linear-gradient(135deg, #38BDF8 0%, #0284C7 100%)",
                          color: "#FFFFFF",
                          fontSize: "11px",
                          fontWeight: 800,
                          padding: "2px 8px",
                          borderRadius: "12px",
                          boxShadow: "0 2px 6px rgba(2, 132, 199, 0.4)",
                          letterSpacing: "0.2px",
                        }}
                      >
                        20% off
                      </span>
                      <div style={{ marginTop: "12px", display: "flex", justifyContent: "space-between", fontSize: "11px", fontWeight: 700 }}>
                        <span style={{ color: isDarkMode ? "#94A3B8" : "#64748B" }}>Order total</span>
                        <span style={{ color: isDarkMode ? "#F8FAFC" : "#0F172A" }}><s style={{ color: isDarkMode ? "#64748B" : "#94A3B8" }}>$200</s> $160</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                    <span style={{ fontSize: "15px", fontWeight: 700, color: theme.textPrimary }}>{t.cardOrderTitle}</span>
                    <span style={{ background: theme.segmentedBg, color: theme.textSecondary, fontSize: "10px", padding: "1px 6px", borderRadius: "10px", fontWeight: 600 }}>Standard</span>
                  </div>
                  <div style={{ fontSize: "13px", color: theme.textSecondary, lineHeight: "1.4" }}>
                    {t.cardOrderDesc}
                  </div>
                </div>

                <div style={{ marginTop: "16px", fontSize: "12px", fontWeight: 600, color: isDarkMode ? "#38BDF8" : "#4F46E5", display: "flex", alignItems: "center", gap: "4px" }}>
                  {t.configureTemplate}
                </div>
              </div>

              {/* Card 2: Tiered Discount */}
              <div
                onClick={() => handleSelectTemplate("tiered_discount")}
                style={{
                  background: theme.cardBg,
                  borderRadius: "14px",
                  border: `1px solid ${theme.border}`,
                  padding: "20px",
                  cursor: "pointer",
                  boxShadow: isDarkMode ? "0 4px 12px rgba(0,0,0,0.25)" : "0 1px 3px rgba(0,0,0,0.04)",
                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = isDarkMode ? "#38BDF8" : "#4F46E5";
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = isDarkMode ? "0 8px 24px rgba(56, 189, 248, 0.2)" : "0 8px 20px rgba(79, 70, 229, 0.12)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = theme.border;
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = isDarkMode ? "0 4px 12px rgba(0,0,0,0.25)" : "0 1px 3px rgba(0,0,0,0.04)";
                }}
              >
                <div>
                  {/* Visual Diagram with OmniPromo Icon Gradient */}
                  <div
                    style={{
                      background: "linear-gradient(135deg, #0F172A 0%, #1E1B4B 55%, #312E81 100%)",
                      border: "1px solid rgba(99, 102, 241, 0.28)",
                      borderRadius: "12px",
                      padding: "20px 16px",
                      marginBottom: "18px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "14px",
                      minHeight: "140px",
                      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 4px 12px rgba(15, 23, 42, 0.2)",
                    }}
                  >
                    <div
                      style={{
                        background: isDarkMode ? "#131C2E" : "#FFFFFF",
                        border: isDarkMode ? "1px solid #22314E" : "1px solid rgba(255, 255, 255, 0.3)",
                        borderRadius: "10px",
                        padding: "14px 16px",
                        textAlign: "center",
                        boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
                      }}
                    >
                      <div style={{ fontSize: "10px", fontWeight: 800, background: "linear-gradient(135deg, #4F46E5, #7C3AED)", color: "#FFFFFF", padding: "2px 6px", borderRadius: "4px", marginBottom: "4px" }}>
                        Buy
                      </div>
                      <span style={{ fontSize: "28px" }}>🧳</span>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      <div style={{ background: "rgba(255, 255, 255, 0.12)", border: "1px solid rgba(56, 189, 248, 0.35)", color: "#FFFFFF", padding: "3px 10px", borderRadius: "12px", fontSize: "11px", fontWeight: 700, backdropFilter: "blur(4px)" }}>
                        <span style={{ color: "#38BDF8", marginRight: "4px" }}>●</span> x2 Get 20% OFF
                      </div>
                      <div style={{ background: "rgba(255, 255, 255, 0.12)", border: "1px solid rgba(56, 189, 248, 0.35)", color: "#FFFFFF", padding: "3px 10px", borderRadius: "12px", fontSize: "11px", fontWeight: 700, backdropFilter: "blur(4px)" }}>
                        <span style={{ color: "#38BDF8", marginRight: "4px" }}>●</span> x3 Get 30% OFF
                      </div>
                      <div style={{ background: "rgba(255, 255, 255, 0.12)", border: "1px solid rgba(56, 189, 248, 0.35)", color: "#FFFFFF", padding: "3px 10px", borderRadius: "12px", fontSize: "11px", fontWeight: 700, backdropFilter: "blur(4px)" }}>
                        <span style={{ color: "#38BDF8", marginRight: "4px" }}>●</span> x4 Get 40% OFF
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                    <span style={{ fontSize: "15px", fontWeight: 700, color: theme.textPrimary }}>{t.cardTieredTitle}</span>
                    <span style={{ background: isDarkMode ? "rgba(56, 189, 248, 0.15)" : "#E4F0F6", color: isDarkMode ? "#38BDF8" : "#006EA6", fontSize: "10px", padding: "1px 6px", borderRadius: "10px", fontWeight: 600 }}>Volume</span>
                  </div>
                  <div style={{ fontSize: "13px", color: theme.textSecondary, lineHeight: "1.4" }}>
                    {t.cardTieredDesc}
                  </div>
                </div>

                <div style={{ marginTop: "16px", fontSize: "12px", fontWeight: 600, color: isDarkMode ? "#38BDF8" : "#4F46E5", display: "flex", alignItems: "center", gap: "4px" }}>
                  {t.configureTemplate}
                </div>
              </div>

              {/* Card 3: Combined Discount */}
              <div
                onClick={() => handleSelectTemplate("combined_discount")}
                style={{
                  background: theme.cardBg,
                  borderRadius: "14px",
                  border: `1px solid ${theme.border}`,
                  padding: "20px",
                  cursor: "pointer",
                  boxShadow: isDarkMode ? "0 4px 12px rgba(0,0,0,0.25)" : "0 1px 3px rgba(0,0,0,0.04)",
                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = isDarkMode ? "#38BDF8" : "#4F46E5";
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = isDarkMode ? "0 8px 24px rgba(56, 189, 248, 0.2)" : "0 8px 20px rgba(79, 70, 229, 0.12)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = theme.border;
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = isDarkMode ? "0 4px 12px rgba(0,0,0,0.25)" : "0 1px 3px rgba(0,0,0,0.04)";
                }}
              >
                <div>
                  {/* Visual Diagram with OmniPromo Icon Gradient */}
                  <div
                    style={{
                      background: "linear-gradient(135deg, #0F172A 0%, #1E1B4B 55%, #312E81 100%)",
                      border: "1px solid rgba(99, 102, 241, 0.28)",
                      borderRadius: "12px",
                      padding: "24px 18px",
                      marginBottom: "18px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      minHeight: "140px",
                      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 4px 12px rgba(15, 23, 42, 0.2)",
                    }}
                  >
                    <div style={{ width: "92%", position: "relative" }}>
                      <div style={{ height: "6px", background: "linear-gradient(90deg, #38BDF8 0%, #6366F1 75%, rgba(255,255,255,0.2) 75%)", borderRadius: "3px", width: "100%" }}></div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "-12px" }}>
                        <div style={{ textAlign: "center" }}>
                          <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#38BDF8", color: "#0B0F17", fontSize: "11px", fontWeight: 800, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 10px rgba(56, 189, 248, 0.5)" }}>✓</div>
                          <div style={{ fontSize: "10px", fontWeight: 700, marginTop: "6px", color: "#F8FAFC" }}>Free gift<br /><span style={{ color: "#94A3B8" }}>@ $100</span></div>
                        </div>
                        <div style={{ textAlign: "center" }}>
                          <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#6366F1", color: "#FFFFFF", fontSize: "11px", fontWeight: 800, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 10px rgba(99, 102, 241, 0.5)" }}>✓</div>
                          <div style={{ fontSize: "10px", fontWeight: 700, marginTop: "6px", color: "#F8FAFC" }}>10% Off<br /><span style={{ color: "#94A3B8" }}>@ $200</span></div>
                        </div>
                        <div style={{ textAlign: "center" }}>
                          <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: "rgba(255,255,255,0.2)", border: "2px solid #94A3B8", margin: "0 auto", boxSizing: "border-box" }}></div>
                          <div style={{ fontSize: "10px", color: "#94A3B8", marginTop: "6px" }}>Free shipping<br /><span style={{ color: "#64748B" }}>@ $300</span></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                    <span style={{ fontSize: "15px", fontWeight: 700, color: theme.textPrimary }}>{t.cardCombinedTitle}</span>
                    <span style={{ background: isDarkMode ? "rgba(167, 139, 250, 0.15)" : "#EDE9FE", color: isDarkMode ? "#A78BFA" : "#5B21B6", fontSize: "10px", padding: "1px 6px", borderRadius: "10px", fontWeight: 600 }}>Combined</span>
                  </div>
                  <div style={{ fontSize: "13px", color: theme.textSecondary, lineHeight: "1.4" }}>
                    {t.cardCombinedDesc}
                  </div>
                </div>

                <div style={{ marginTop: "16px", fontSize: "12px", fontWeight: 600, color: isDarkMode ? "#38BDF8" : "#4F46E5", display: "flex", alignItems: "center", gap: "4px" }}>
                  {t.configureTemplate}
                </div>
              </div>

              {/* Card 4: Shipping Discount */}
              <div
                onClick={() => handleSelectTemplate("shipping_discount")}
                style={{
                  background: theme.cardBg,
                  borderRadius: "14px",
                  border: `1px solid ${theme.border}`,
                  padding: "20px",
                  cursor: "pointer",
                  boxShadow: isDarkMode ? "0 4px 12px rgba(0,0,0,0.25)" : "0 1px 3px rgba(0,0,0,0.04)",
                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = isDarkMode ? "#38BDF8" : "#4F46E5";
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = isDarkMode ? "0 8px 24px rgba(56, 189, 248, 0.2)" : "0 8px 20px rgba(79, 70, 229, 0.12)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = theme.border;
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = isDarkMode ? "0 4px 12px rgba(0,0,0,0.25)" : "0 1px 3px rgba(0,0,0,0.04)";
                }}
              >
                <div>
                  {/* Visual Diagram with OmniPromo Icon Gradient */}
                  <div
                    style={{
                      background: "linear-gradient(135deg, #0F172A 0%, #1E1B4B 55%, #312E81 100%)",
                      border: "1px solid rgba(99, 102, 241, 0.28)",
                      borderRadius: "12px",
                      padding: "24px 18px",
                      marginBottom: "18px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      minHeight: "140px",
                      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 4px 12px rgba(15, 23, 42, 0.2)",
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: "14px", color: "#FFFFFF", marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px", letterSpacing: "-0.01em" }}>
                      <span style={{ fontSize: "18px" }}>🚚</span> Get Free Shipping on $300
                    </div>
                    <div style={{ width: "85%", height: "8px", background: "rgba(255, 255, 255, 0.15)", borderRadius: "4px", overflow: "hidden", border: "1px solid rgba(56, 189, 248, 0.3)" }}>
                      <div style={{ width: "70%", height: "100%", background: "linear-gradient(90deg, #38BDF8 0%, #06B6D4 100%)", boxShadow: "0 0 10px rgba(56, 189, 248, 0.6)" }}></div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                    <span style={{ fontSize: "15px", fontWeight: 700, color: theme.textPrimary }}>{t.cardShippingTitle}</span>
                    <span style={{ background: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#E3F1DF", color: isDarkMode ? "#34D399" : "#008060", fontSize: "10px", padding: "1px 6px", borderRadius: "10px", fontWeight: 600 }}>Fulfillment</span>
                  </div>
                  <div style={{ fontSize: "13px", color: theme.textSecondary, lineHeight: "1.4" }}>
                    {t.cardShippingDesc}
                  </div>
                </div>

                <div style={{ marginTop: "16px", fontSize: "12px", fontWeight: 600, color: isDarkMode ? "#38BDF8" : "#4F46E5", display: "flex", alignItems: "center", gap: "4px" }}>
                  {t.configureTemplate}
                </div>
              </div>
            </div>

            <FreeGiftBogoCatalogSection
              handleSelectTemplate={handleSelectTemplate}
              isDarkMode={isDarkMode}
              lang={lang}
              theme={theme}
            />
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 3: DEDICATED FULL-PAGE CREATE FORM (POLARIS SPEC)    */}
        {/* ========================================================= */}
        {activeTab === "create_form" && (
          <div>
            {/* Page Subheader with Test Mode Pill */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
                flexWrap: "wrap",
                gap: "14px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsSaveBarOpen(false);
                    try {
                      shopify?.saveBar?.hide("omnipromo-save-bar");
                    } catch (e) { }
                    setActiveTab(isEditMode || isOfferSaved ? "promotions" : "catalog");
                  }}
                  title={isEditMode || isOfferSaved ? t.backToPromotions : t.backToCatalog}
                  style={{
                    background: "transparent",
                    border: "none",
                    fontSize: "18px",
                    cursor: "pointer",
                    color: theme.textPrimary,
                    fontWeight: 700,
                    padding: 0,
                  }}
                >
                  ←
                </button>
                <h1 style={{ fontSize: "20px", fontWeight: 700, margin: 0, color: theme.textPrimary }}>
                  {getSelectedTemplateDisplayName(selectedTemplateKey, lang)}
                </h1>

                {selectedTemplateKey === "free_gift_checkout" && (
                  <span
                    style={{
                      background: offerStatusMode === "live" ? "#d1fae5" : "#e5e7eb",
                      color: offerStatusMode === "live" ? "#065f46" : "#374151",
                      fontSize: "12px",
                      fontWeight: 600,
                      padding: "2px 10px",
                      borderRadius: "10px",
                    }}
                  >
                    {offerStatusMode === "live" ? (lang === "en" ? "Active" : "Aktif") : (lang === "en" ? "Test mode" : "Mode Uji")}
                  </span>
                )}

                {/* Test Mode vs Live Switcher (Matching User Screenshot) - Only shown when editing an existing promotion */}
                {isEditMode && Boolean(editingDiscountId) && (
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      background: isDarkMode ? "#1e293b" : "#ffffff",
                      border: `1px solid ${isDarkMode ? "#334155" : "#d1d5db"}`,
                      borderRadius: "8px",
                      padding: "2px",
                      gap: "2px",
                      marginLeft: "4px",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                    }}
                  >
                    <button
                      type="button"
                      disabled={isLoading || Boolean(processingState)}
                      onClick={() => handleRequestToggleOfferStatusMode("test")}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "4px 12px",
                        borderRadius: "6px",
                        border: (pendingStatusModeChange || offerStatusMode) === "test" ? `1px solid ${isDarkMode ? "#475569" : "#d1d5db"}` : "1px solid transparent",
                        fontSize: "12.5px",
                        fontWeight: (pendingStatusModeChange || offerStatusMode) === "test" ? 700 : 500,
                        background:
                          (pendingStatusModeChange || offerStatusMode) === "test"
                            ? isDarkMode
                              ? "#334155"
                              : "#ffffff"
                            : "transparent",
                        color:
                          (pendingStatusModeChange || offerStatusMode) === "test"
                            ? isDarkMode
                              ? "#ffffff"
                              : "#111827"
                            : isDarkMode
                              ? "#94a3b8"
                              : "#6b7280",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                        boxShadow:
                          (pendingStatusModeChange || offerStatusMode) === "test" ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                      }}
                    >
                      <span style={{ fontSize: "12px" }}>🔒</span>
                      <span>{lang === "en" ? "Test mode" : "Mode Uji"}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isLoading || Boolean(processingState)}
                      onClick={() => handleRequestToggleOfferStatusMode("live")}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "4px 12px",
                        borderRadius: "6px",
                        border: (pendingStatusModeChange || offerStatusMode) === "live" ? `1px solid ${isDarkMode ? "#16a34a" : "#4ade80"}` : "1px solid transparent",
                        fontSize: "12.5px",
                        fontWeight: (pendingStatusModeChange || offerStatusMode) === "live" ? 700 : 500,
                        background:
                          (pendingStatusModeChange || offerStatusMode) === "live"
                            ? isDarkMode
                              ? "#15803d"
                              : "#86efac"
                            : "transparent",
                        color:
                          (pendingStatusModeChange || offerStatusMode) === "live"
                            ? isDarkMode
                              ? "#ffffff"
                              : "#14532d"
                            : isDarkMode
                              ? "#94a3b8"
                              : "#6b7280",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                        boxShadow:
                          (pendingStatusModeChange || offerStatusMode) === "live" ? "0 1px 2px rgba(34, 197, 94, 0.2)" : "none",
                      }}
                    >
                      <span style={{ fontSize: "13px" }}>🌐</span>
                      <span>{lang === "en" ? "Live" : "Live"}</span>
                    </button>
                  </div>
                )}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                {/* Edit Offer Button (Matching User Screenshot) */}
                <button
                  type="button"
                  onClick={() => {
                    setFormSubTab("setup");
                    setIsSaveBarOpen(true);
                  }}
                  style={{
                    background: "#1f2937",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "7px 14px",
                    fontSize: "12.5px",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 1px 2px rgba(0,0,0,0.12)",
                    transition: "background 0.15s ease",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#111827")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "#1f2937")}
                >
                  <span>Edit offer</span>
                </button>

                {/* Disable / Activate Button */}
                {(() => {
                  const currentEditingStatus = editingDiscountId
                    ? (statusOverrides[editingDiscountId] !== undefined
                      ? statusOverrides[editingDiscountId]
                      : (effectiveDiscounts.find((d) => d.id === editingDiscountId)?.status || (offerStatusMode === "test" ? "TEST_MODE" : "ACTIVE")))
                    : (offerStatusMode === "test" ? "TEST_MODE" : "ACTIVE");
                  const isEditingActive = currentEditingStatus === "ACTIVE" || currentEditingStatus === "TEST_MODE";
                  return (
                    <button
                      type="button"
                      disabled={isLoading || Boolean(processingState)}
                      onClick={() => {
                        if (editingDiscountId) {
                          handleToggleStatus(editingDiscountId, currentEditingStatus);
                        } else {
                          setOfferStatusMode(isEditingActive ? "test" : "live");
                        }
                      }}
                      style={{
                        background: theme.cardBg,
                        border: isEditingActive
                          ? `1px solid ${isDarkMode ? "rgba(239, 68, 68, 0.4)" : "#fecaca"}`
                          : `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.4)" : "#86efac"}`,
                        borderRadius: "8px",
                        padding: "6px 14px",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: isEditingActive
                          ? (isDarkMode ? "#F87171" : "#991b1b")
                          : (isDarkMode ? "#34D399" : "#15803d"),
                        cursor: isLoading || processingState ? "wait" : "pointer",
                        opacity: isLoading || processingState ? 0.65 : 1,
                      }}
                    >
                      {isEditingActive ? t.disableBtn : (lang === "en" ? "Activate" : "Aktifkan")}
                    </button>
                  );
                })()}

                <button
                  type="button"
                  style={{
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                    borderRadius: "8px",
                    padding: "6px 10px",
                    fontSize: "12px",
                    color: theme.textSecondary,
                    cursor: "pointer",
                  }}
                >
                  •••
                </button>
              </div>
            </div>

            {/* Split layout: Left Navigation (Offer setup / Offer display) + Right Content */}
            <div style={{ display: "flex", gap: "24px", alignItems: "flex-start" }}>
              {/* Left Sidebar Navigation */}
              {selectedTemplateKey !== "free_gift_checkout" && (
                <div
                  style={{
                    width: "220px",
                    background: isDarkMode ? theme.cardBg : "#ffffff",
                    border: `1px solid ${theme.border}`,
                    borderRadius: "12px",
                    padding: "12px",
                    position: "sticky",
                    top: "20px",
                    flexShrink: 0,
                    boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setFormSubTab("setup")}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "10px 14px",
                      border: "none",
                      borderRadius: "8px",
                      background: formSubTab === "setup" ? (isDarkMode ? theme.segmentedActive : "#f1f5f9") : "transparent",
                      color: formSubTab === "setup" ? theme.textPrimary : theme.textSecondary,
                      fontSize: "13px",
                      fontWeight: formSubTab === "setup" ? 700 : 500,
                      cursor: "pointer",
                      textAlign: "left",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <span>⚙️</span> {t.offerSetup}
                  </button>

                  {/* Offer Display Button (Locked if creating a new promotion until saved) */}
                  <div style={{ position: "relative", width: "100%", marginTop: "4px" }}>
                    <button
                      type="button"
                      onClick={() => {
                        if (!editingDiscountId && !isOfferSaved) {
                          setShowDisplayLockedTooltip(true);
                          shopify.toast.show(
                            lang === "en"
                              ? "🔒 Please save the promotion first before opening Offer Display!"
                              : "🔒 Promosi harus disimpan terlebih dahulu sebelum membuka Offer Display!",
                            { isError: true }
                          );
                          return;
                        }
                        handleOpenOfferDisplayModal();
                      }}
                      onMouseEnter={() => {
                        if (!editingDiscountId && !isOfferSaved) {
                          setShowDisplayLockedTooltip(true);
                        }
                      }}
                      onMouseLeave={() => {
                        setShowDisplayLockedTooltip(false);
                      }}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "10px 14px",
                        border: "none",
                        borderRadius: "8px",
                        background: "transparent",
                        color: (!editingDiscountId && !isOfferSaved)
                          ? (isDarkMode ? "#64748b" : "#94a3b8")
                          : theme.textSecondary,
                        fontSize: "13px",
                        fontWeight: 600,
                        cursor: (!editingDiscountId && !isOfferSaved) ? "not-allowed" : "pointer",
                        textAlign: "left",
                        transition: "all 0.15s ease",
                        opacity: (!editingDiscountId && !isOfferSaved) ? 0.65 : 1,
                      }}
                    >
                      <span>{(!editingDiscountId && !isOfferSaved) ? "🔒" : "🏪"}</span>
                      <span style={{ flex: 1 }}>{t.offerDisplay}</span>
                      {(!editingDiscountId && !isOfferSaved) ? (
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: "4px",
                            background: isDarkMode ? "rgba(148, 163, 184, 0.2)" : "#f1f5f9",
                            color: isDarkMode ? "#94a3b8" : "#64748b",
                            textTransform: "uppercase",
                            letterSpacing: "0.03em",
                          }}
                        >
                          {lang === "en" ? "Locked" : "Terkunci"}
                        </span>
                      ) : (
                        <span style={{ fontSize: "11px", color: "#005bd3", fontWeight: 700 }}>↗</span>
                      )}
                    </button>

                    {/* Tooltip explaining why it is locked */}
                    {!editingDiscountId && !isOfferSaved && showDisplayLockedTooltip && (
                      <div
                        style={{
                          position: "absolute",
                          top: "100%",
                          left: "0",
                          right: "0",
                          marginTop: "6px",
                          background: "#0f172a",
                          color: "#ffffff",
                          padding: "8px 12px",
                          borderRadius: "8px",
                          fontSize: "11px",
                          lineHeight: "1.4",
                          boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
                          zIndex: 1000,
                          animation: "fadeIn 0.15s ease-out",
                        }}
                      >
                        <div style={{ fontWeight: 700, marginBottom: "2px", display: "flex", alignItems: "center", gap: "4px" }}>
                          <span>🔒</span> {lang === "en" ? "Display Locked" : "Tampilan Terkunci"}
                        </div>
                        <div>
                          {lang === "en"
                            ? "Save this promotion first to customize how it appears on your storefront."
                            : "Simpan promosi terlebih dahulu untuk membuka pengaturan tampilan toko."}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Right Form Cards Area */}
              <div
                style={{
                  flex: 1,
                  maxWidth: selectedTemplateKey === "free_gift_checkout" ? "1180px" : "860px",
                  display: selectedTemplateKey === "free_gift_checkout" ? "flex" : "block",
                  gap: "20px",
                  alignItems: "flex-start",
                }}
              >
                <form style={{ flex: 1, minWidth: 0 }} onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); handleCreateDiscount(e); }}>
                  {/* CARD 1: OFFER / PROMOTION NAME */}
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "14px",
                      padding: "20px 24px",
                      marginBottom: "16px",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                    }}
                  >
                    <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#111827", marginBottom: "6px" }}>
                      {selectedTemplateKey === "free_gift_checkout"
                        ? (lang === "en" ? "Promotion name" : "Nama promosi")
                        : (lang === "en" ? "Offer name" : "Nama penawaran / promosi")} <span style={{ color: "#9ca3af", fontWeight: 400 }}>ⓘ</span>
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={
                        selectedTemplateKey === "free_gift"
                          ? (lang === "en" ? "e.g. Summer free gift campaign" : "cth: Promo hadiah gratis musim liburan")
                          : selectedTemplateKey === "bogo"
                            ? (lang === "en" ? "e.g. Buy 2 get 1 free" : "cth: Beli 2 gratis 1")
                            : (selectedTemplateKey === "buy_x_get_y" || selectedTemplateKey === "free_gift_checkout")
                              ? ""
                              : (lang === "en"
                                ? "e.g. Buy More Save More - Storewide Tiered"
                                : "cth: Beli Banyak Lebih Hemat (Tiered)")
                      }
                      required
                      style={{
                        width: "100%",
                        height: "36px",
                        padding: "0 12px",
                        borderRadius: "6px",
                        border: "1px solid #d1d5db",
                        fontSize: "13px",
                        fontWeight: 400,
                        color: "#111827",
                        boxSizing: "border-box",
                      }}
                    />

                    {/* Helper text below Offer name matching User Screenshot 1 */}
                    {selectedTemplateKey !== "free_gift_checkout" && (
                      <div style={{ marginTop: "8px", fontSize: "12px", color: "#6b7280" }}>
                        {discountMethod === "code" ? (
                          <span>
                            {lang === "en" ? `This discount requires a code (${code || "AT20"}). ` : `Diskon ini memerlukan kode voucher (${code || "AT20"}). `}
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setDiscountMethod("automatic");
                                setCode("");
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setDiscountMethod("automatic");
                                  setCode("");
                                }
                              }}
                              style={{
                                color: "#2563eb",
                                fontSize: "12px",
                                fontWeight: 500,
                                cursor: "pointer",
                                textDecoration: "underline",
                                display: "inline",
                              }}
                            >
                              {lang === "en" ? "Change to automatic discount →" : "Ubah ke diskon otomatis →"}
                            </span>
                          </span>
                        ) : (
                          <span>
                            {lang === "en" ? "This discount applies automatically." : "Diskon ini berlaku otomatis."}{" "}
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setDiscountMethod("code");
                                if (!code) {
                                  handleGenerateRandomCode();
                                }
                                setIsAdvancedSettingsOpen(true);
                                setTimeout(() => {
                                  try {
                                    const el = document.getElementById("manual-code-section");
                                    if (el && typeof el.scrollIntoView === "function") {
                                      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
                                    }
                                  } catch (scrollErr) {
                                    console.warn("scrollIntoView error:", scrollErr);
                                  }
                                }, 100);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setDiscountMethod("code");
                                  if (!code) {
                                    handleGenerateRandomCode();
                                  }
                                  setIsAdvancedSettingsOpen(true);
                                }
                              }}
                              style={{
                                color: "#2563eb",
                                fontSize: "12px",
                                fontWeight: 500,
                                cursor: "pointer",
                                textDecoration: "underline",
                                display: "inline",
                              }}
                            >
                              {lang === "en" ? "Change to discount code →" : "Ubah ke kode diskon →"}
                            </span>
                          </span>
                        )}
                      </div>
                    )}

                    {/* Collapsible Internal Name */}
                    <div style={{ marginTop: "12px" }}>
                      <button
                        type="button"
                        onClick={() => setShowInternalName(!showInternalName)}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "#4f46e5",
                          fontSize: "12px",
                          fontWeight: 600,
                          padding: 0,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <span>{showInternalName ? "∧" : "∨"}</span> {lang === "en" ? "Set Internal name (Optional)" : "Atur nama internal (Opsional)"} <span style={{ color: "#94a3b8" }}>ⓘ</span>
                      </button>

                      {showInternalName && (
                        <input
                          type="text"
                          value={internalName}
                          onChange={(e) => setInternalName(e.target.value)}
                          placeholder={lang === "en" ? "e.g. Q4 Campaign - Volume Promo" : "cth: Kampanye Q4 - Promo Volume Produk"}
                          style={{
                            width: "100%",
                            height: "36px",
                            padding: "0 12px",
                            borderRadius: "8px",
                            border: "1px solid #cbd5e1",
                            fontSize: "13px",
                            color: "#0f172a",
                            marginTop: "8px",
                            boxSizing: "border-box",
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {/* ========================================================================= */}
                  {/* DYNAMIC CARD 2 & CARD 3 PER FEATURE TYPE (EXACT MATCH TO KITE UX & SCREENSHOTS) */}
                  {/* ========================================================================= */}

                  {selectedTemplateKey === "combined_discount" ? (
                    /* ===== 1. COMBINED DISCOUNT (EXACT KITE LAYOUT & SCREENSHOT MATCH) ===== */
                    <>
                      {/* CARD 2: DISCOUNT OPTIONS ARE BASED ON */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "14px",
                          padding: "20px 24px",
                          marginBottom: "16px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                        }}
                      >
                        <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginBottom: "8px" }}>
                          {lang === "en" ? "Discount options are based on" : "Opsi diskon berdasarkan"}
                        </div>
                        <select
                          value={combinedBasedOn}
                          onChange={(e) => setCombinedBasedOn(e.target.value)}
                          style={{
                            width: "100%",
                            height: "40px",
                            padding: "0 12px",
                            borderRadius: "8px",
                            border: "1px solid #cbd5e1",
                            fontSize: "13px",
                            fontWeight: 600,
                            color: "#0f172a",
                            backgroundColor: "#ffffff",
                            cursor: "pointer",
                          }}
                        >
                          <option value="subtotal">{lang === "en" ? "Cart subtotal" : "Subtotal keranjang"}</option>
                          <option value="quantity">{lang === "en" ? "Cart quantity" : "Jumlah kuantitas keranjang"}</option>
                        </select>
                        <div style={{ fontSize: "12px", color: "#64748b", marginTop: "6px" }}>
                          {lang === "en"
                            ? "Applies to all options. Each option sets its own minimum threshold."
                            : "Berlaku untuk semua opsi. Setiap opsi menentukan nilai minimumnya sendiri."}
                        </div>

                        <div style={{ marginTop: "16px" }}>
                          <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a", marginBottom: "8px" }}>
                            {lang === "en" ? "Consider subtotal" : "Perhitungan subtotal"}
                          </div>
                          <div style={{ display: "flex", gap: "24px", alignItems: "center" }}>
                            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#0f172a", cursor: "pointer" }}>
                              <input
                                type="radio"
                                name="considerSubtotal"
                                checked={considerSubtotal === "before"}
                                onChange={() => setConsiderSubtotal("before")}
                                style={{ width: "16px", height: "16px", accentColor: "#0f172a" }}
                              />
                              <span>{lang === "en" ? "Before discount" : "Sebelum diskon"}</span>
                            </label>
                            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#0f172a", cursor: "pointer" }}>
                              <input
                                type="radio"
                                name="considerSubtotal"
                                checked={considerSubtotal === "after"}
                                onChange={() => setConsiderSubtotal("after")}
                                style={{ width: "16px", height: "16px", accentColor: "#0f172a" }}
                              />
                              <span>{lang === "en" ? "After discount" : "Setelah diskon"}</span>
                            </label>
                          </div>
                          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "8px", lineHeight: "1.4" }}>
                            {lang === "en"
                              ? "Note: Progress is calculated based on item prices before any discounts are applied. Discounts will not reduce your progress. (This does not include the value of free gifts)"
                              : "Catatan: Progres dihitung berdasarkan harga produk sebelum diskon diterapkan. Diskon tidak akan mengurangi progres Anda. (Tidak termasuk nilai hadiah gratis)"}
                          </div>
                        </div>

                        <div style={{ marginTop: "14px", borderTop: "1px solid #f1f5f9", paddingTop: "12px" }}>
                          <a
                            href="#omnipromo-discount-options-card"
                            onClick={(e) => {
                              e.preventDefault();
                              document.getElementById("omnipromo-discount-options-card")?.scrollIntoView({ behavior: "smooth" });
                            }}
                            style={{ fontSize: "12px", color: "#4f46e5", textDecoration: "none", fontWeight: 600 }}
                          >
                            {lang === "en" ? "Set conditions independently for each option" : "Atur kondisi secara independen untuk tiap opsi"}
                          </a>
                        </div>
                      </div>

                      {/* CARD 3: DISCOUNT OPTIONS WITH COUNTER BADGE */}
                      <div
                        id="omnipromo-discount-options-card"
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "14px",
                          padding: "20px 24px",
                          marginBottom: "16px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>
                            <span>:≡</span> {lang === "en" ? "Discount options" : "Opsi diskon"}
                            <span style={{ background: "#f1f5f9", color: "#475569", padding: "2px 8px", borderRadius: "10px", fontSize: "11px", fontWeight: 700, border: "1px solid #e2e8f0" }}>
                              {combinedOptions.length}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleAddCombinedOption}
                            style={{
                              background: "#0f172a",
                              color: "#ffffff",
                              border: "none",
                              borderRadius: "8px",
                              padding: "6px 14px",
                              fontSize: "12px",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            {lang === "en" ? "+ Add option" : "+ Tambah opsi"}
                          </button>
                        </div>

                        {/* Options List */}
                        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                          {combinedOptions.map((opt, idx) => (
                            <div
                              key={opt.id}
                              style={{
                                border: "1px solid #e2e8f0",
                                borderRadius: "12px",
                                background: "#ffffff",
                                overflow: "hidden",
                              }}
                            >
                              {/* Option Header */}
                              <div
                                style={{
                                  background: "#f8fafc",
                                  borderBottom: opt.isOpen === false ? "none" : "1px solid #e2e8f0",
                                  padding: "12px 16px",
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                }}
                              >
                                <div
                                  onClick={() => handleToggleOptionAccordion(opt.id)}
                                  style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}
                                >
                                  <span style={{ color: "#94a3b8" }}>⠿</span>
                                  <span style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                                    {lang === "en" ? `Option ${idx + 1}` : `Opsi ${idx + 1}`}
                                  </span>
                                  <span style={{ fontSize: "12px", color: "#64748b" }}>
                                    {opt.isOpen === false ? "∨" : "∧"}
                                  </span>
                                  <span
                                    style={{
                                      background: "#f1f5f9",
                                      color: "#475569",
                                      border: "1px solid #cbd5e1",
                                      padding: "2px 8px",
                                      borderRadius: "6px",
                                      fontSize: "11px",
                                      fontWeight: 600,
                                    }}
                                  >
                                    {lang === "en"
                                      ? opt.type === "free_gift"
                                        ? "Free gift"
                                        : opt.type === "order_discount"
                                          ? "Order discount"
                                          : opt.type === "free_shipping"
                                            ? "Free shipping"
                                            : "Product discount"
                                      : opt.type === "free_gift"
                                        ? "Hadiah gratis"
                                        : opt.type === "order_discount"
                                          ? "Diskon pesanan"
                                          : opt.type === "free_shipping"
                                            ? "Gratis ongkir"
                                            : "Diskon produk"}
                                  </span>
                                </div>

                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicateCombinedOption(opt)}
                                    title={lang === "en" ? "Duplicate option" : "Duplikat opsi"}
                                    style={{
                                      background: "transparent",
                                      border: "none",
                                      fontSize: "14px",
                                      color: "#64748b",
                                      cursor: "pointer",
                                      padding: "2px 4px",
                                    }}
                                  >
                                    ❐
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveCombinedOption(opt.id)}
                                    title={lang === "en" ? "Delete option" : "Hapus opsi"}
                                    style={{
                                      background: "transparent",
                                      border: "none",
                                      fontSize: "14px",
                                      color: "#b91c1c",
                                      cursor: "pointer",
                                      padding: "2px 4px",
                                    }}
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </div>

                              {/* Option Body */}
                              {opt.isOpen !== false && (
                                <div style={{ padding: "16px 20px" }}>
                                  {/* Select discount type */}
                                  <div style={{ marginBottom: "14px" }}>
                                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                      {lang === "en" ? "Select discount type" : "Pilih tipe diskon"}
                                    </label>
                                    <select
                                      value={opt.type}
                                      onChange={(e) => handleUpdateCombinedOption(opt.id, "type", e.target.value)}
                                      style={{
                                        width: "100%",
                                        height: "38px",
                                        padding: "0 12px",
                                        borderRadius: "8px",
                                        border: "1px solid #cbd5e1",
                                        fontSize: "13px",
                                        color: "#0f172a",
                                        backgroundColor: "#ffffff",
                                      }}
                                    >
                                      <option value="product_discount">{lang === "en" ? "🏷️ Product discount" : "🏷️ Diskon produk"}</option>
                                      <option value="free_gift">{lang === "en" ? "🎁 Free gift" : "🎁 Hadiah gratis"}</option>
                                      <option value="order_discount">{lang === "en" ? "🛒 Order discount" : "🛒 Diskon pesanan"}</option>
                                      <option value="free_shipping">{lang === "en" ? "🚚 Free shipping" : "🚚 Bebas ongkir"}</option>
                                    </select>
                                  </div>

                                  {/* Minimum amount to unlock discount */}
                                  <div style={{ marginBottom: "14px" }}>
                                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                      {combinedBasedOn === "quantity"
                                        ? (lang === "en" ? "Minimum quantity to unlock discount" : "Kuantitas minimal untuk membuka diskon")
                                        : (lang === "en" ? "Minimum amount to unlock discount" : "Nominal minimal belanja untuk membuka diskon")}
                                    </label>
                                    <div style={{ position: "relative" }}>
                                      {combinedBasedOn !== "quantity" && (
                                        <span style={{ position: "absolute", left: "12px", top: "10px", fontSize: "13px", fontWeight: 600, color: "#64748b" }}>
                                          Rp
                                        </span>
                                      )}
                                      <input
                                        type="number"
                                        value={opt.minAmount}
                                        onChange={(e) => handleUpdateCombinedOption(opt.id, "minAmount", e.target.value)}
                                        placeholder={combinedBasedOn === "quantity" ? "2" : "500000"}
                                        style={{
                                          width: "100%",
                                          height: "38px",
                                          padding: combinedBasedOn === "quantity" ? "0 40px 0 12px" : "0 40px 0 38px",
                                          borderRadius: "8px",
                                          border: "1px solid #cbd5e1",
                                          fontSize: "13px",
                                          fontWeight: 600,
                                          color: "#0f172a",
                                          boxSizing: "border-box",
                                        }}
                                      />
                                      <span style={{ position: "absolute", right: "12px", top: "10px", fontSize: "14px", color: "#64748b" }}>
                                        🌐
                                      </span>
                                    </div>
                                  </div>

                                  {/* Discount applies to */}
                                  <div style={{ marginBottom: "14px" }}>
                                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                      {lang === "en" ? "Discount applies to" : "Diskon berlaku untuk"}
                                    </label>
                                    <select
                                      value={opt.appliesTo}
                                      onChange={(e) => handleUpdateCombinedOption(opt.id, "appliesTo", e.target.value)}
                                      style={{
                                        width: "100%",
                                        height: "38px",
                                        padding: "0 12px",
                                        borderRadius: "8px",
                                        border: "1px solid #cbd5e1",
                                        fontSize: "13px",
                                        color: "#0f172a",
                                        backgroundColor: "#ffffff",
                                      }}
                                    >
                                      <option value="all">{lang === "en" ? "All products" : "Semua produk"}</option>
                                      <option value="specific">{lang === "en" ? "Specific products" : "Produk tertentu"}</option>
                                    </select>
                                  </div>

                                  {/* Discount value (percentage vs fixed amount) */}
                                  <div style={{ marginBottom: "14px" }}>
                                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                      {lang === "en" ? "Discount value" : "Nilai potongan diskon"}
                                    </label>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                                      <select
                                        value={opt.discountType}
                                        onChange={(e) => handleUpdateCombinedOption(opt.id, "discountType", e.target.value)}
                                        style={{
                                          height: "38px",
                                          padding: "0 12px",
                                          borderRadius: "8px",
                                          border: "1px solid #cbd5e1",
                                          fontSize: "13px",
                                          color: "#0f172a",
                                          backgroundColor: "#ffffff",
                                        }}
                                      >
                                        <option value="percentage">{lang === "en" ? "Percentage off" : "Potongan persentase (%)"}</option>
                                        <option value="fixed">{lang === "en" ? "Fixed amount off" : "Potongan nominal tetap (Rp)"}</option>
                                      </select>

                                      <div style={{ position: "relative" }}>
                                        <input
                                          type="number"
                                          value={opt.discountVal}
                                          onChange={(e) => handleUpdateCombinedOption(opt.id, "discountVal", e.target.value)}
                                          style={{
                                            width: "100%",
                                            height: "38px",
                                            padding: "0 28px 0 12px",
                                            borderRadius: "8px",
                                            border: "1px solid #cbd5e1",
                                            fontSize: "13px",
                                            fontWeight: 700,
                                            color: "#0f172a",
                                            boxSizing: "border-box",
                                          }}
                                        />
                                        <span style={{ position: "absolute", right: "10px", top: "10px", fontSize: "13px", color: "#64748b", fontWeight: 600 }}>
                                          {opt.discountType === "percentage" ? "%" : "Rp"}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Limit discount usage toggle */}
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: "1px solid #f1f5f9", marginBottom: "14px" }}>
                                    <div>
                                      <div style={{ fontSize: "12px", fontWeight: 600, color: "#0f172a" }}>
                                        {lang === "en" ? "Limit discount usage" : "Batasi penggunaan diskon"}
                                      </div>
                                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                                        {lang === "en" ? "Cap how many products this option can discount" : "Batasi jumlah produk yang dapat dipotong oleh opsi ini"}
                                      </div>
                                    </div>
                                    <div
                                      onClick={() => handleUpdateCombinedOption(opt.id, "limitUsage", !opt.limitUsage)}
                                      style={{
                                        width: "36px",
                                        height: "20px",
                                        borderRadius: "10px",
                                        background: opt.limitUsage ? "#0f172a" : "#cbd5e1",
                                        position: "relative",
                                        cursor: "pointer",
                                        transition: "background 0.2s ease",
                                      }}
                                    >
                                      <div
                                        style={{
                                          width: "16px",
                                          height: "16px",
                                          borderRadius: "50%",
                                          background: "#ffffff",
                                          position: "absolute",
                                          top: "2px",
                                          left: opt.limitUsage ? "18px" : "2px",
                                          transition: "left 0.2s ease",
                                        }}
                                      />
                                    </div>
                                  </div>

                                  {opt.limitUsage && (
                                    <div style={{ marginBottom: "14px", padding: "10px 14px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                                      <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                        {lang === "en" ? "Max discounted products" : "Maksimal produk yang didiskon"}
                                      </label>
                                      <input
                                        type="number"
                                        min="1"
                                        value={opt.limitQty || "1"}
                                        onChange={(e) => handleUpdateCombinedOption(opt.id, "limitQty", e.target.value)}
                                        style={{
                                          width: "120px",
                                          height: "32px",
                                          padding: "0 10px",
                                          borderRadius: "6px",
                                          border: "1px solid #cbd5e1",
                                          fontSize: "12px",
                                          fontWeight: 700,
                                        }}
                                      />
                                    </div>
                                  )}

                                  {/* Cart label */}
                                  <div>
                                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                      {lang === "en" ? "Cart label" : "Label keranjang"} <span style={{ color: "#94a3b8" }}>ⓘ</span>
                                    </label>
                                    <input
                                      type="text"
                                      placeholder={lang === "en" ? "e.g. Spend Min. $50 Save 10%" : "cth: Belanja Min. Rp 500rb Hemat 10%"}
                                      value={opt.label || ""}
                                      onChange={(e) => handleUpdateCombinedOption(opt.id, "label", e.target.value)}
                                      style={{
                                        width: "100%",
                                        height: "38px",
                                        padding: "0 12px",
                                        borderRadius: "8px",
                                        border: "1px solid #cbd5e1",
                                        fontSize: "13px",
                                        color: "#0f172a",
                                        boxSizing: "border-box",
                                      }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Bottom + Add option button */}
                        <button
                          type="button"
                          onClick={handleAddCombinedOption}
                          style={{
                            width: "100%",
                            background: "#0f172a",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "8px",
                            padding: "10px",
                            fontSize: "13px",
                            fontWeight: 600,
                            cursor: "pointer",
                            marginTop: "16px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                          }}
                        >
                          {lang === "en" ? "+ Add option" : "+ Tambah opsi"}
                        </button>
                      </div>
                    </>
                  ) : selectedTemplateKey === "tiered_discount" ? (
                    /* ===== 2. TIERED DISCOUNT (KITE TIER BUILDER) ===== */
                    <>
                      {/* CARD 2: DISCOUNTABLE PRODUCTS */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "14px",
                          padding: "20px 24px",
                          marginBottom: "16px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                          <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>
                            {lang === "en" ? "Discountable products" : "Produk yang Berlaku Diskon"}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ fontSize: "12px", color: "#64748b" }}>
                              {lang === "en" ? "Apply more than one rule" : "Terapkan lebih dari satu aturan"}
                            </span>
                            <div
                              onClick={() => setApplyMoreThanOneRule(!applyMoreThanOneRule)}
                              style={{
                                width: "36px",
                                height: "20px",
                                borderRadius: "10px",
                                background: applyMoreThanOneRule ? "#0f172a" : "#cbd5e1",
                                position: "relative",
                                cursor: "pointer",
                                transition: "background 0.2s ease",
                              }}
                            >
                              <div
                                style={{
                                  width: "16px",
                                  height: "16px",
                                  borderRadius: "50%",
                                  background: "#ffffff",
                                  position: "absolute",
                                  top: "2px",
                                  left: applyMoreThanOneRule ? "18px" : "2px",
                                  transition: "left 0.2s ease",
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        <div style={{ marginBottom: "12px" }}>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>
                            {lang === "en" ? "Apply discount on" : "Terapkan diskon pada"}
                          </label>
                          <select
                            value={appliesTo}
                            onChange={(e) => setAppliesTo(e.target.value)}
                            style={{
                              width: "100%",
                              boxSizing: "border-box",
                              height: "40px",
                              padding: "0 38px 0 12px",
                              borderRadius: "8px",
                              border: "1px solid #cbd5e1",
                              fontSize: "13px",
                              fontWeight: 600,
                              color: "#0f172a",
                              backgroundColor: "#ffffff",
                              cursor: "pointer",
                            }}
                          >
                            <option value="all">{lang === "en" ? "All products" : "Semua produk"}</option>
                            <option value="specific">{lang === "en" ? "Specific products" : "Produk tertentu"}</option>
                            <option value="specific_variants">{lang === "en" ? "Specific products with variants" : "Produk tertentu dengan varian"}</option>
                            <option value="collections">{lang === "en" ? "Collections" : "Koleksi"}</option>
                            <option value="tags">{lang === "en" ? "Product tags" : "Tag produk"}</option>
                            <option value="types">{lang === "en" ? "Product types" : "Tipe produk"}</option>
                            <option value="attributes">{lang === "en" ? "Product (line) attributes" : "Atribut (line) produk"}</option>
                          </select>
                        </div>

                        {/* Specific Luggage Product Picker */}
                        {(appliesTo === "specific" || appliesTo === "specific_variants") && (
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              borderRadius: "10px",
                              padding: "16px",
                              marginTop: "12px",
                            }}
                          >
                            {appliesTo === "specific_variants" && (
                              <div
                                style={{
                                  background: "#eff6ff",
                                  border: "1px solid #bfdbfe",
                                  borderRadius: "8px",
                                  padding: "8px 12px",
                                  marginBottom: "12px",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "8px",
                                  fontSize: "12px",
                                  color: "#1d4ed8",
                                }}
                              >
                                <span>ℹ️</span>
                                <span>
                                  {lang === "en"
                                    ? "Specific products with variants: All active variants of selected products are eligible for tiered discounts."
                                    : "Produk tertentu dengan varian: Seluruh varian aktif dari produk yang dipilih memenuhi syarat diskon bertingkat."}
                                </span>
                              </div>
                            )}
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", gap: "10px", flexWrap: "wrap" }}>
                              <input
                                type="text"
                                placeholder={lang === "en" ? "🔍 Search product name..." : "🔍 Cari nama produk..."}
                                value={productSearch}
                                onChange={(e) => setProductSearch(e.target.value)}
                                style={{
                                  height: "36px",
                                  padding: "0 12px",
                                  borderRadius: "6px",
                                  border: "1px solid #cbd5e1",
                                  fontSize: "12px",
                                  width: "260px",
                                  backgroundColor: "#ffffff",
                                }}
                              />
                              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <button
                                  type="button"
                                  onClick={handleSelectAllProducts}
                                  style={{
                                    background: "#ffffff",
                                    border: "1px solid #cbd5e1",
                                    borderRadius: "6px",
                                    padding: "6px 12px",
                                    fontSize: "12px",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                  }}
                                >
                                  {selectedProductIds.length === filteredProducts.length
                                    ? (lang === "en" ? "Deselect all" : "Batalkan Semua")
                                    : (lang === "en" ? "Select all" : "Pilih Semua")}
                                </button>
                                <span style={{ background: "#ede9fe", color: "#4338ca", padding: "4px 10px", borderRadius: "12px", fontSize: "11px", fontWeight: 700 }}>
                                  ✓ {selectedProductIds.length} {lang === "en" ? "selected" : "terpilih"}
                                </span>
                              </div>
                            </div>

                            <div
                              style={{
                                maxHeight: "220px",
                                overflowY: "auto",
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                                gap: "8px",
                              }}
                            >
                              {filteredProducts.map((prod) => {
                                const isSelected = selectedProductIds.includes(prod.id);
                                return (
                                  <div
                                    key={prod.id}
                                    onClick={() => toggleSelectProduct(prod.id)}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "10px",
                                      background: isSelected ? "#eef2ff" : "#ffffff",
                                      border: isSelected ? "2px solid #4f46e5" : "1px solid #e2e8f0",
                                      padding: "8px 12px",
                                      borderRadius: "8px",
                                      cursor: "pointer",
                                      transition: "all 0.15s ease",
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => { }}
                                      style={{ width: "16px", height: "16px", pointerEvents: "none" }}
                                    />
                                    {prod.imageUrl ? (
                                      <img
                                        src={prod.imageUrl}
                                        alt={prod.title}
                                        style={{ width: "36px", height: "36px", objectFit: "cover", borderRadius: "4px" }}
                                      />
                                    ) : (
                                      <div style={{ width: "36px", height: "36px", borderRadius: "4px", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px" }}>
                                        🧳
                                      </div>
                                    )}
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ fontSize: "12px", fontWeight: 600, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                        {prod.title}
                                      </div>
                                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                                        Rp {parseFloat(prod.price || "0").toLocaleString("id-ID")}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Collections Picker */}
                        {appliesTo === "collections" && (
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              borderRadius: "10px",
                              padding: "16px",
                              marginTop: "12px",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                              <span style={{ fontSize: "16px" }}>📁</span>
                              <span style={{ fontSize: "13px", fontWeight: 700, color: "#1e293b" }}>
                                {lang === "en" ? "Target Collections" : "Koleksi Sasaran"}
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0", lineHeight: "1.4" }}>
                              {lang === "en"
                                ? "Specify collection names or handles (comma separated). Products belonging to these collections will receive the tiered discount."
                                : "Tentukan nama atau handle koleksi (pisahkan dengan koma). Produk dalam koleksi ini akan menerima diskon bertingkat."}
                            </p>
                            <input
                              type="text"
                              placeholder={lang === "en" ? "e.g. Carry-On Luggage, Check-In, Hard Side, Backpacks..." : "contoh: Carry-On Luggage, Check-In, Hard Side, Backpacks..."}
                              value={targetCollections}
                              onChange={(e) => setTargetCollections(e.target.value)}
                              style={{
                                width: "100%",
                                boxSizing: "border-box",
                                height: "38px",
                                padding: "0 12px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                backgroundColor: "#ffffff",
                              }}
                            />
                          </div>
                        )}

                        {/* Product Tags */}
                        {appliesTo === "tags" && (
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              borderRadius: "10px",
                              padding: "16px",
                              marginTop: "12px",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                              <span style={{ fontSize: "16px" }}>🏷️</span>
                              <span style={{ fontSize: "13px", fontWeight: 700, color: "#1e293b" }}>
                                {lang === "en" ? "Target Product Tags" : "Tag Produk Sasaran"}
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0", lineHeight: "1.4" }}>
                              {lang === "en"
                                ? "Apply tiered discount only to products containing these tags (comma separated)."
                                : "Terapkan diskon bertingkat hanya pada produk yang memiliki tag ini (pisahkan dengan koma)."}
                            </p>
                            <input
                              type="text"
                              placeholder={lang === "en" ? "e.g. tiered-promo, luggage-deal, cabin-spinner, new-arrival..." : "contoh: tiered-promo, luggage-deal, cabin-spinner, new-arrival..."}
                              value={targetTags}
                              onChange={(e) => setTargetTags(e.target.value)}
                              style={{
                                width: "100%",
                                boxSizing: "border-box",
                                height: "38px",
                                padding: "0 12px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                backgroundColor: "#ffffff",
                              }}
                            />
                          </div>
                        )}

                        {/* Product Types */}
                        {appliesTo === "types" && (
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              borderRadius: "10px",
                              padding: "16px",
                              marginTop: "12px",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                              <span style={{ fontSize: "16px" }}>🧳</span>
                              <span style={{ fontSize: "13px", fontWeight: 700, color: "#1e293b" }}>
                                {lang === "en" ? "Target Product Types" : "Tipe Produk Sasaran"}
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0", lineHeight: "1.4" }}>
                              {lang === "en"
                                ? "Apply tiered discount to products matching specific product types (comma separated)."
                                : "Terapkan diskon bertingkat pada produk dengan tipe tertentu (pisahkan dengan koma)."}
                            </p>
                            <input
                              type="text"
                              placeholder={lang === "en" ? "e.g. Hard Luggage, Soft Suitcase, Duffle Bag, Travel Accessories..." : "contoh: Hard Luggage, Soft Suitcase, Duffle Bag..."}
                              value={targetTypes}
                              onChange={(e) => setTargetTypes(e.target.value)}
                              style={{
                                width: "100%",
                                boxSizing: "border-box",
                                height: "38px",
                                padding: "0 12px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                backgroundColor: "#ffffff",
                              }}
                            />
                          </div>
                        )}

                        {/* Product (Line) Attributes */}
                        {appliesTo === "attributes" && (
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              borderRadius: "10px",
                              padding: "16px",
                              marginTop: "12px",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                              <span style={{ fontSize: "16px" }}>⚙️</span>
                              <span style={{ fontSize: "13px", fontWeight: 700, color: "#1e293b" }}>
                                {lang === "en" ? "Product (Line) Attributes" : "Atribut (Baris) Produk"}
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0", lineHeight: "1.4" }}>
                              {lang === "en"
                                ? "Evaluate custom line item attributes or properties in cart (e.g. Material:Polycarbonate, LockType:TSA)."
                                : "Evaluasi atribut atau properti kustom pada item keranjang (contoh: Material:Polycarbonate, LockType:TSA)."}
                            </p>
                            <input
                              type="text"
                              placeholder={lang === "en" ? "e.g. Material:Polycarbonate, LockType:TSA, Warranty:3Years..." : "contoh: Material:Polycarbonate, LockType:TSA, Garansi:3Tahun..."}
                              value={targetAttributes}
                              onChange={(e) => setTargetAttributes(e.target.value)}
                              style={{
                                width: "100%",
                                boxSizing: "border-box",
                                height: "38px",
                                padding: "0 12px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                backgroundColor: "#ffffff",
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {/* CARD 3: DISCOUNT TIERS */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "14px",
                          padding: "20px 24px",
                          marginBottom: "16px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>
                            <span>⊞</span> {lang === "en" ? "Discount tiers" : "Tingkatan diskon"}
                          </div>
                          <button
                            type="button"
                            onClick={handleAddTier}
                            style={{
                              background: "#0f172a",
                              color: "#ffffff",
                              border: "none",
                              borderRadius: "8px",
                              padding: "6px 14px",
                              fontSize: "12px",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            {lang === "en" ? "+ Add tier" : "+ Tambah tingkatan"}
                          </button>
                        </div>

                        {/* Tiers are based on */}
                        <div style={{ marginBottom: "14px" }}>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                            {lang === "en" ? "Tiers are based on" : "Tingkatan berdasarkan"}
                          </label>
                          <select
                            value={tiersBasedOn === "quantity" ? "cart_quantity" : (tiersBasedOn === "spend" ? "cart_subtotal" : tiersBasedOn)}
                            onChange={(e) => setTiersBasedOn(e.target.value)}
                            style={{
                              width: "100%",
                              height: "38px",
                              padding: "0 12px",
                              borderRadius: "8px",
                              border: "1px solid #cbd5e1",
                              fontSize: "13px",
                              color: "#0f172a",
                              backgroundColor: "#ffffff",
                              cursor: "pointer",
                            }}
                          >
                            <option value="cart_subtotal">{lang === "en" ? "Cart subtotal" : "Subtotal keranjang"}</option>
                            <option value="cart_quantity">{lang === "en" ? "Cart quantity" : "Jumlah kuantitas keranjang"}</option>
                            <option value="quantity_all_products">{lang === "en" ? "Quantity of all selected products" : "Kuantitas semua produk terpilih"}</option>
                            <option value="quantity_each_product">{lang === "en" ? "Quantity of each selected product" : "Kuantitas masing-masing produk terpilih"}</option>
                            <option value="subtotal_all_products">{lang === "en" ? "Subtotal of all selected products" : "Subtotal semua produk terpilih"}</option>
                            <option value="subtotal_each_product">{lang === "en" ? "Subtotal of each selected product" : "Subtotal masing-masing produk terpilih"}</option>
                          </select>
                          <span style={{ fontSize: "11px", color: "#64748b", marginTop: "4px", display: "block" }}>
                            {tiersBasedOn === "cart_subtotal"
                              ? (lang === "en" ? "Ex: Spend Rp 1.000.000 across entire cart to get tier discount" : "Contoh: Belanja Rp 1.000.000 di keranjang untuk dapat diskon tingkatan")
                              : tiersBasedOn === "quantity_all_products"
                                ? (lang === "en" ? "Ex: Buy 3 or more of any selected products combined" : "Contoh: Beli 3 atau lebih gabungan produk terpilih")
                                : tiersBasedOn === "quantity_each_product"
                                  ? (lang === "en" ? "Ex: Buy 2 or more units of each individual selected product" : "Contoh: Beli 2 atau lebih unit dari masing-masing produk terpilih")
                                  : tiersBasedOn === "subtotal_all_products"
                                    ? (lang === "en" ? "Ex: Total spend on all selected products reaches Rp 1.500.000" : "Contoh: Total belanja semua produk terpilih mencapai Rp 1.500.000")
                                    : tiersBasedOn === "subtotal_each_product"
                                      ? (lang === "en" ? "Ex: Spend Rp 800.000 or more on each individual selected product" : "Contoh: Belanja Rp 800.000 atau lebih pada masing-masing produk terpilih")
                                      : (lang === "en" ? "Ex: Buy 2 products to get the discount" : "Contoh: Beli 2 item untuk dapat diskon")}
                          </span>
                        </div>

                        {/* Discount type */}
                        <div style={{ marginBottom: "14px" }}>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                            {lang === "en" ? "Discount type" : "Tipe diskon"}
                          </label>
                          <select
                            value={discountType}
                            onChange={(e) => setDiscountType(e.target.value)}
                            style={{
                              width: "100%",
                              height: "38px",
                              padding: "0 12px",
                              borderRadius: "8px",
                              border: "1px solid #cbd5e1",
                              fontSize: "13px",
                              color: "#0f172a",
                              backgroundColor: "#ffffff",
                            }}
                          >
                            <option value="percentage">{lang === "en" ? "Percentage off" : "Potongan persentase (%)"}</option>
                            <option value="fixed">{lang === "en" ? "Fixed amount off" : "Potongan nominal tetap (Rp)"}</option>
                            <option value="each">{lang === "en" ? "Amount off each item" : "Potongan per item produk"}</option>
                          </select>
                        </div>

                        {/* Repeat this offer for every set toggle */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: "1px solid #f1f5f9", borderBottom: "1px solid #f1f5f9", marginBottom: "16px" }}>
                          <div>
                            <div style={{ fontSize: "12px", fontWeight: 600, color: "#0f172a" }}>
                              {lang === "en" ? "Repeat this offer for every set" : "Ulangi penawaran ini untuk setiap set"}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              {lang === "en"
                                ? "The offer applies again for each further complete set in the cart."
                                : "Penawaran ini berlaku kembali untuk setiap kelipatan set lengkap di keranjang."}
                            </div>
                          </div>
                          <div
                            onClick={() => setRepeatForEverySet(!repeatForEverySet)}
                            style={{
                              width: "36px",
                              height: "20px",
                              borderRadius: "10px",
                              background: repeatForEverySet ? "#0f172a" : "#cbd5e1",
                              position: "relative",
                              cursor: "pointer",
                              transition: "background 0.2s ease",
                            }}
                          >
                            <div
                              style={{
                                width: "16px",
                                height: "16px",
                                borderRadius: "50%",
                                background: "#ffffff",
                                position: "absolute",
                                top: "2px",
                                left: repeatForEverySet ? "18px" : "2px",
                                transition: "left 0.2s ease",
                              }}
                            />
                          </div>
                        </div>

                        {/* Tier Cards List */}
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                          {tiers.map((tier, idx) => (
                            <div
                              key={tier.id}
                              style={{
                                background: "#f8fafc",
                                border: "1px solid #e2e8f0",
                                borderRadius: "10px",
                                padding: "14px 16px",
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                                  <span style={{ color: "#94a3b8", cursor: "grab" }}>⠿</span> {lang === "en" ? `Tier #${idx + 1}` : `Tingkat #${idx + 1}`}
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicateTier(tier)}
                                    title={lang === "en" ? "Duplicate tier" : "Duplikat tingkatan"}
                                    style={{
                                      background: "transparent",
                                      border: "none",
                                      fontSize: "14px",
                                      color: "#64748b",
                                      cursor: "pointer",
                                      padding: "2px",
                                    }}
                                  >
                                    ❐
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveTier(tier.id)}
                                    title={lang === "en" ? "Delete tier" : "Hapus tingkatan"}
                                    style={{
                                      background: "transparent",
                                      border: "none",
                                      fontSize: "14px",
                                      color: "#b91c1c",
                                      cursor: "pointer",
                                      padding: "2px",
                                    }}
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </div>

                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "10px" }}>
                                <div>
                                  <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                    {(tiersBasedOn === "cart_subtotal" || tiersBasedOn === "subtotal_all_products" || tiersBasedOn === "subtotal_each_product" || tiersBasedOn === "spend")
                                      ? (lang === "en" ? "Minimum subtotal (Rp)" : "Subtotal belanja minimal (Rp)")
                                      : (lang === "en" ? "Minimum quantity" : "Jumlah kuantitas minimal")}
                                  </label>
                                  <input
                                    type="number"
                                    min="1"
                                    value={tier.minQty}
                                    onChange={(e) => handleUpdateTier(tier.id, "minQty", e.target.value)}
                                    style={{
                                      width: "100%",
                                      height: "36px",
                                      padding: "0 12px",
                                      borderRadius: "6px",
                                      border: "1px solid #cbd5e1",
                                      fontSize: "13px",
                                      fontWeight: 600,
                                      color: "#0f172a",
                                      boxSizing: "border-box",
                                    }}
                                  />
                                </div>

                                <div>
                                  <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                    {lang === "en"
                                      ? (discountType === "percentage" ? "Percentage off" : "Amount off")
                                      : (discountType === "percentage" ? "Potongan persentase" : "Potongan nominal")}
                                  </label>
                                  <div style={{ position: "relative" }}>
                                    <input
                                      type="number"
                                      min="1"
                                      value={tier.discountVal}
                                      onChange={(e) => handleUpdateTier(tier.id, "discountVal", e.target.value)}
                                      style={{
                                        width: "100%",
                                        height: "36px",
                                        padding: "0 28px 0 12px",
                                        borderRadius: "6px",
                                        border: "1px solid #cbd5e1",
                                        fontSize: "13px",
                                        fontWeight: 700,
                                        color: "#0f172a",
                                        boxSizing: "border-box",
                                      }}
                                    />
                                    <span style={{ position: "absolute", right: "10px", top: "8px", fontSize: "13px", color: "#64748b", fontWeight: 600 }}>
                                      {discountType === "percentage" ? "%" : "Rp"}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div>
                                <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                                  {lang === "en" ? "Cart label" : "Label keranjang"} <span style={{ color: "#94a3b8" }}>ⓘ</span>
                                </label>
                                <input
                                  type="text"
                                  placeholder={lang === "en" ? "e.g. Buy 2 Save 10%" : "cth: Beli 2 Hemat 10%"}
                                  value={tier.label}
                                  onChange={(e) => handleUpdateTier(tier.id, "label", e.target.value)}
                                  style={{
                                    width: "100%",
                                    height: "36px",
                                    padding: "0 12px",
                                    borderRadius: "6px",
                                    border: "1px solid #cbd5e1",
                                    fontSize: "13px",
                                    color: "#0f172a",
                                    boxSizing: "border-box",
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Bottom + Add tier button */}
                        <button
                          type="button"
                          onClick={handleAddTier}
                          style={{
                            width: "100%",
                            background: "#0f172a",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "8px",
                            padding: "10px",
                            fontSize: "13px",
                            fontWeight: 600,
                            cursor: "pointer",
                            marginTop: "12px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                          }}
                        >
                          {lang === "en" ? "+ Add tier" : "+ Tambah tingkatan"}
                        </button>
                      </div>
                    </>
                  ) : selectedTemplateKey === "order_discount" ? (
                    /* ===== 3. ORDER DISCOUNT (CART-WIDE PROMO) ===== */
                    <>
                      {/* CARD 2: ORDER DISCOUNT VALUE */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "14px",
                          padding: "20px 24px",
                          marginBottom: "16px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                        }}
                      >
                        <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
                          🛒 {lang === "en" ? "Order Discount Value" : "Nilai Diskon Pesanan"}
                        </div>
                        <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "16px" }}>
                          {lang === "en"
                            ? "Discount is applied directly to the order subtotal in the cart."
                            : "Diskon langsung dipotongkan pada total subtotal pesanan di keranjang belanja."}
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                          <div>
                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                              {lang === "en" ? "Discount type" : "Tipe diskon"}
                            </label>
                            <select
                              value={discountType}
                              onChange={(e) => setDiscountType(e.target.value)}
                              style={{
                                width: "100%",
                                boxSizing: "border-box",
                                height: "38px",
                                padding: "0 38px 0 12px",
                                borderRadius: "8px",
                                border: "1px solid #cbd5e1",
                                fontSize: "13px",
                                color: "#0f172a",
                                backgroundColor: "#ffffff",
                              }}
                            >
                              <option value="percentage">{lang === "en" ? "Percentage off (%)" : "Potongan persentase (%)"}</option>
                              <option value="fixed">{lang === "en" ? "Fixed amount off (Rp)" : "Potongan nominal tetap (Rp)"}</option>
                            </select>
                          </div>

                          <div>
                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                              {lang === "en" ? "Discount value" : "Nilai potongan diskon"}
                            </label>
                            <div style={{ position: "relative" }}>
                              <input
                                type="number"
                                value={discountValue}
                                onChange={(e) => setDiscountValue(e.target.value)}
                                style={{
                                  width: "100%",
                                  height: "38px",
                                  padding: "0 30px 0 12px",
                                  borderRadius: "8px",
                                  border: "1px solid #cbd5e1",
                                  fontSize: "13px",
                                  fontWeight: 700,
                                  color: "#0f172a",
                                  boxSizing: "border-box",
                                }}
                              />
                              <span style={{ position: "absolute", right: "12px", top: "10px", fontSize: "13px", color: "#64748b", fontWeight: 600 }}>
                                {discountType === "percentage" ? "%" : "Rp"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* CARD 3: MINIMUM PURCHASE REQUIREMENTS */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "14px",
                          padding: "20px 24px",
                          marginBottom: "16px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                        }}
                      >
                        <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
                          🏷️ {lang === "en" ? "Minimum purchase requirements" : "Syarat pembelian minimal"}
                        </div>
                        <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "14px" }}>
                          {lang === "en"
                            ? "Set spending limits before this discount can be applied by shoppers."
                            : "Tentukan batasan belanja sebelum diskon ini dapat digunakan oleh pembeli."}
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                          <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", color: "#0f172a", cursor: "pointer" }}>
                            <input
                              type="radio"
                              name="orderMinReq"
                              checked={minReqType === "none"}
                              onChange={() => {
                                setMinReqType("none");
                                setMinReqValue("0");
                              }}
                              style={{ width: "16px", height: "16px", accentColor: "#0f172a" }}
                            />
                            <span>{lang === "en" ? "No minimum requirements" : "Tanpa syarat minimal"}</span>
                          </label>

                          <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", color: "#0f172a", cursor: "pointer" }}>
                            <input
                              type="radio"
                              name="orderMinReq"
                              checked={minReqType === "subtotal"}
                              onChange={() => {
                                setMinReqType("subtotal");
                                setMinReqValue((prev) => (prev && Number(prev) > 0 ? prev : "1000000"));
                              }}
                              style={{ width: "16px", height: "16px", accentColor: "#0f172a" }}
                            />
                            <span>{lang === "en" ? "Minimum purchase amount (Rp)" : "Nominal belanja minimal (Rp)"}</span>
                          </label>

                          {minReqType === "subtotal" && (
                            <div style={{ marginLeft: "26px", position: "relative", width: "280px" }}>
                              <span style={{ position: "absolute", left: "12px", top: "10px", fontSize: "13px", fontWeight: 600, color: "#64748b" }}>
                                Rp
                              </span>
                              <input
                                type="number"
                                value={minReqValue}
                                onChange={(e) => setMinReqValue(e.target.value)}
                                placeholder="1000000"
                                style={{
                                  width: "100%",
                                  height: "36px",
                                  padding: "0 12px 0 38px",
                                  borderRadius: "6px",
                                  border: "1px solid #cbd5e1",
                                  fontSize: "13px",
                                  fontWeight: 700,
                                  color: "#0f172a",
                                  boxSizing: "border-box",
                                }}
                              />
                            </div>
                          )}

                          <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", color: "#0f172a", cursor: "pointer" }}>
                            <input
                              type="radio"
                              name="orderMinReq"
                              checked={minReqType === "quantity"}
                              onChange={() => {
                                setMinReqType("quantity");
                                setMinReqValue("2");
                              }}
                              style={{ width: "16px", height: "16px", accentColor: "#0f172a" }}
                            />
                            <span>{lang === "en" ? "Minimum quantity of items" : "Jumlah kuantitas item minimal"}</span>
                          </label>

                          {minReqType === "quantity" && (
                            <div style={{ marginLeft: "26px", width: "200px" }}>
                              <input
                                type="number"
                                min="1"
                                value={minReqValue}
                                onChange={(e) => setMinReqValue(e.target.value)}
                                placeholder="2"
                                style={{
                                  width: "100%",
                                  height: "36px",
                                  padding: "0 12px",
                                  borderRadius: "6px",
                                  border: "1px solid #cbd5e1",
                                  fontSize: "13px",
                                  fontWeight: 700,
                                  color: "#0f172a",
                                  boxSizing: "border-box",
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  ) : selectedTemplateKey === "shipping_discount" ? (
                    /* ===== 4. SHIPPING DISCOUNT (FREE SHIPPING & SUBSIDY) ===== */
                    <>
                      {/* CARD 2: ELIGIBLE SHIPPING RATES & CARRIERS */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "14px",
                          padding: "20px 24px",
                          marginBottom: "16px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                        }}
                      >
                        <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
                          🚚 {lang === "en" ? "Eligible Shipping Rates & Carriers" : "Ekspedisi Pengiriman yang Memenuhi Syarat"}
                        </div>
                        <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "16px" }}>
                          {lang === "en"
                            ? "Select shipping carriers eligible for free shipping."
                            : "Pilih ekspedisi pengiriman yang berhak mendapatkan gratis ongkir."}
                        </div>

                        <div style={{ marginBottom: "14px" }}>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>
                            {lang === "en" ? "Shipping Carrier Selection" : "Pilihan Ekspedisi"}
                          </label>
                          <select
                            value={shippingCarrierScope}
                            onChange={(e) => setShippingCarrierScope(e.target.value)}
                            style={{
                              width: "100%",
                              boxSizing: "border-box",
                              height: "38px",
                              padding: "0 12px",
                              borderRadius: "8px",
                              border: "1px solid #cbd5e1",
                              fontSize: "13px",
                              color: "#0f172a",
                              backgroundColor: "#ffffff",
                            }}
                          >
                            <option value="all">
                              {lang === "en"
                                ? "All Domestic Carriers (Regular, Express, Cargo)"
                                : "Semua Layanan Domestik (JNE Regular, SiCepat, J&T, Lion)"}
                            </option>
                            <option value="express">
                              {lang === "en"
                                ? "Express / Instant Courier Only"
                                : "Layanan Express / Instant Kurir Saja (JNE YES, Grab/Gojek Instant)"}
                            </option>
                          </select>
                        </div>

                        {/* Rate Cap Limit Toggle */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: "1px solid #f1f5f9" }}>
                          <div>
                            <div style={{ fontSize: "12px", fontWeight: 600, color: "#0f172a" }}>
                              {lang === "en" ? "Limit maximum shipping subsidy" : "Batasi subsidi ongkir maksimum"}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              {lang === "en"
                                ? "Set max shipping discount amount (e.g. subsidy up to Rp 50,000)"
                                : "Beri batas maksimum potongan ongkos kirim (cth: Subsidi s/d Rp 50.000)"}
                            </div>
                          </div>
                          <div
                            onClick={() => setShippingRateCapEnabled(!shippingRateCapEnabled)}
                            style={{
                              width: "36px",
                              height: "20px",
                              borderRadius: "10px",
                              background: shippingRateCapEnabled ? "#0f172a" : "#cbd5e1",
                              position: "relative",
                              cursor: "pointer",
                              transition: "background 0.2s ease",
                            }}
                          >
                            <div
                              style={{
                                width: "16px",
                                height: "16px",
                                borderRadius: "50%",
                                background: "#ffffff",
                                position: "absolute",
                                top: "2px",
                                left: shippingRateCapEnabled ? "18px" : "2px",
                                transition: "left 0.2s ease",
                              }}
                            />
                          </div>
                        </div>

                        {shippingRateCapEnabled && (
                          <div style={{ marginTop: "12px", width: "240px", position: "relative" }}>
                            <span style={{ position: "absolute", left: "12px", top: "8px", fontSize: "12px", fontWeight: 600, color: "#64748b" }}>
                              Rp
                            </span>
                            <input
                              type="number"
                              value={shippingRateCap}
                              onChange={(e) => setShippingRateCap(e.target.value)}
                              style={{
                                width: "100%",
                                height: "34px",
                                padding: "0 10px 0 34px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                fontWeight: 700,
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {/* CARD 3: FREE SHIPPING SPEND THRESHOLD */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "14px",
                          padding: "20px 24px",
                          marginBottom: "16px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                        }}
                      >
                        <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
                          🏷️ {lang === "en" ? "Free Shipping Eligibility Threshold" : "Ambang Batas Kelayakan Bebas Ongkir"}
                        </div>
                        <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "14px" }}>
                          {lang === "en"
                            ? "Shoppers qualify for free shipping when order reaches this minimum threshold."
                            : "Pelanggan berhak atas gratis ongkir ketika belanja mencapai nilai minimal ini."}
                        </div>

                        <div style={{ marginBottom: "14px" }}>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>
                            {lang === "en" ? "Minimum purchase amount for Free Shipping (Rp)" : "Nominal belanja minimum untuk Bebas Ongkir (Rp)"}
                          </label>
                          <div style={{ position: "relative" }}>
                            <span style={{ position: "absolute", left: "12px", top: "10px", fontSize: "13px", fontWeight: 600, color: "#64748b" }}>
                              Rp
                            </span>
                            <input
                              type="number"
                              value={minReqValue}
                              onChange={(e) => setMinReqValue(e.target.value)}
                              placeholder="500000"
                              style={{
                                width: "100%",
                                height: "38px",
                                padding: "0 12px 0 38px",
                                borderRadius: "8px",
                                border: "1px solid #cbd5e1",
                                fontSize: "13px",
                                fontWeight: 700,
                                color: "#0f172a",
                                boxSizing: "border-box",
                              }}
                            />
                          </div>
                          <span style={{ fontSize: "11px", color: "#64748b", marginTop: "4px", display: "block" }}>
                            {lang === "en"
                              ? "Free shipping automatically activates once shopper cart hits this value."
                              : "Gratis ongkos kirim otomatis aktif jika keranjang pembeli mencapai nilai ini."}
                          </span>
                        </div>
                      </div>
                    </>
                  ) : isBxgyTemplate(selectedTemplateKey) ? (
                    <FreeGiftBogoFormSection
                      lang={lang}
                      selectedTemplateKey={selectedTemplateKey}
                      storeProducts={storeProducts}
                      storeCollections={storeCollections}
                      bxgyBuyType={bxgyBuyType}
                      setBxgyBuyType={setBxgyBuyType}
                      bxgyBuyValue={bxgyBuyValue}
                      setBxgyBuyValue={setBxgyBuyValue}
                      bxgyBuyScope={bxgyBuyScope}
                      setBxgyBuyScope={setBxgyBuyScope}
                      bxgyBuyProductIds={bxgyBuyProductIds}
                      setBxgyBuyProductIds={setBxgyBuyProductIds}
                      bxgyBuyCollectionIds={bxgyBuyCollectionIds}
                      setBxgyBuyCollectionIds={setBxgyBuyCollectionIds}
                      bxgyGetQty={bxgyGetQty}
                      setBxgyGetQty={setBxgyGetQty}
                      bxgyGetDiscountType={bxgyGetDiscountType}
                      setBxgyGetDiscountType={setBxgyGetDiscountType}
                      bxgyGetPercent={bxgyGetPercent}
                      setBxgyGetPercent={setBxgyGetPercent}
                      bxgyGetAmount={bxgyGetAmount}
                      setBxgyGetAmount={setBxgyGetAmount}
                      bxgyGetProductIds={bxgyGetProductIds}
                      setBxgyGetProductIds={setBxgyGetProductIds}
                      bxgyUsesPerOrderLimit={bxgyUsesPerOrderLimit}
                      setBxgyUsesPerOrderLimit={setBxgyUsesPerOrderLimit}
                      bxgyAutoAddGift={bxgyAutoAddGift}
                      setBxgyAutoAddGift={setBxgyAutoAddGift}
                      bxgyMultipleTiers={bxgyMultipleTiers}
                      setBxgyMultipleTiers={setBxgyMultipleTiers}
                      bxgyGiftTiers={bxgyGiftTiers}
                      setBxgyGiftTiers={setBxgyGiftTiers}
                      bxgySameProductOnly={bxgySameProductOnly}
                      setBxgySameProductOnly={setBxgySameProductOnly}
                      discountMethod={discountMethod}
                      setDiscountMethod={setDiscountMethod}
                      code={code}
                      setCode={setCode}
                      handleGenerateRandomCode={handleGenerateRandomCode}
                      appliesOncePerCustomer={appliesOncePerCustomer}
                      setAppliesOncePerCustomer={setAppliesOncePerCustomer}
                    />
                  ) : (
                    /* ===== 5. CUSTOM BUILDER (FULL PRODUCT TARGETING & LIMITS) ===== */
                    <>
                      {/* CARD 2: TARGET PRODUCTS */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "14px",
                          padding: "20px 24px",
                          marginBottom: "16px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                        }}
                      >
                        <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
                          🧳 {lang === "en" ? "Target Products & Collections" : "Target Produk & Koleksi"}
                        </div>
                        <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "12px" }}>
                          {lang === "en"
                            ? "Select which products can be discounted by this custom promo."
                            : "Pilih produk mana saja yang bisa dipotong oleh kupon diskon kustom ini."}
                        </div>

                        <div style={{ marginBottom: "12px" }}>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>
                            {lang === "en" ? "Apply discount on" : "Terapkan diskon pada"}
                          </label>
                          <select
                            value={appliesTo}
                            onChange={(e) => setAppliesTo(e.target.value)}
                            style={{
                              width: "100%",
                              boxSizing: "border-box",
                              height: "40px",
                              padding: "0 12px",
                              borderRadius: "8px",
                              border: "1px solid #cbd5e1",
                              fontSize: "13px",
                              fontWeight: 600,
                              color: "#0f172a",
                              backgroundColor: "#ffffff",
                            }}
                          >
                            <option value="all">{lang === "en" ? "All products" : "Semua produk"}</option>
                            <option value="specific">{lang === "en" ? "Specific products" : "Produk tertentu"}</option>
                            <option value="specific_variants">{lang === "en" ? "Specific products with variants" : "Produk tertentu dengan varian"}</option>
                            <option value="collections">{lang === "en" ? "Collections" : "Koleksi"}</option>
                            <option value="tags">{lang === "en" ? "Product tags" : "Tag produk"}</option>
                            <option value="types">{lang === "en" ? "Product types" : "Tipe produk"}</option>
                            <option value="attributes">{lang === "en" ? "Product (line) attributes" : "Atribut (line) produk"}</option>
                          </select>
                        </div>

                        {/* Specific Luggage Product Picker */}
                        {(appliesTo === "specific" || appliesTo === "specific_variants") && (
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              borderRadius: "10px",
                              padding: "16px",
                              marginTop: "12px",
                            }}
                          >
                            {appliesTo === "specific_variants" && (
                              <div
                                style={{
                                  background: "#eff6ff",
                                  border: "1px solid #bfdbfe",
                                  borderRadius: "8px",
                                  padding: "8px 12px",
                                  marginBottom: "12px",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "8px",
                                  fontSize: "12px",
                                  color: "#1d4ed8",
                                }}
                              >
                                <span>ℹ️</span>
                                <span>
                                  {lang === "en"
                                    ? "Specific products with variants: All active variants of selected products are eligible."
                                    : "Produk tertentu dengan varian: Seluruh varian aktif dari produk yang dipilih memenuhi syarat."}
                                </span>
                              </div>
                            )}
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", gap: "10px", flexWrap: "wrap" }}>
                              <input
                                type="text"
                                placeholder={lang === "en" ? "🔍 Search product name..." : "🔍 Cari nama produk..."}
                                value={productSearch}
                                onChange={(e) => setProductSearch(e.target.value)}
                                style={{
                                  height: "36px",
                                  padding: "0 12px",
                                  borderRadius: "6px",
                                  border: "1px solid #cbd5e1",
                                  fontSize: "12px",
                                  width: "260px",
                                  backgroundColor: "#ffffff",
                                }}
                              />
                              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <button
                                  type="button"
                                  onClick={handleSelectAllProducts}
                                  style={{
                                    background: "#ffffff",
                                    border: "1px solid #cbd5e1",
                                    borderRadius: "6px",
                                    padding: "6px 12px",
                                    fontSize: "12px",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                  }}
                                >
                                  {selectedProductIds.length === filteredProducts.length
                                    ? (lang === "en" ? "Deselect all" : "Batalkan Semua")
                                    : (lang === "en" ? "Select all" : "Pilih Semua")}
                                </button>
                                <span style={{ background: "#ede9fe", color: "#4338ca", padding: "4px 10px", borderRadius: "12px", fontSize: "11px", fontWeight: 700 }}>
                                  ✓ {selectedProductIds.length} {lang === "en" ? "selected" : "terpilih"}
                                </span>
                              </div>
                            </div>

                            <div
                              style={{
                                maxHeight: "220px",
                                overflowY: "auto",
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                                gap: "8px",
                              }}
                            >
                              {filteredProducts.map((prod) => {
                                const isSelected = selectedProductIds.includes(prod.id);
                                return (
                                  <div
                                    key={prod.id}
                                    onClick={() => toggleSelectProduct(prod.id)}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "10px",
                                      background: isSelected ? "#eef2ff" : "#ffffff",
                                      border: isSelected ? "2px solid #4f46e5" : "1px solid #e2e8f0",
                                      padding: "8px 12px",
                                      borderRadius: "8px",
                                      cursor: "pointer",
                                      transition: "all 0.15s ease",
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => { }}
                                      style={{ width: "16px", height: "16px", pointerEvents: "none" }}
                                    />
                                    {prod.imageUrl ? (
                                      <img
                                        src={prod.imageUrl}
                                        alt={prod.title}
                                        style={{ width: "36px", height: "36px", objectFit: "cover", borderRadius: "4px" }}
                                      />
                                    ) : (
                                      <div style={{ width: "36px", height: "36px", borderRadius: "4px", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px" }}>
                                        🧳
                                      </div>
                                    )}
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ fontSize: "12px", fontWeight: 600, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                        {prod.title}
                                      </div>
                                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                                        Rp {parseFloat(prod.price || "0").toLocaleString("id-ID")}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Collections Picker */}
                        {appliesTo === "collections" && (
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              borderRadius: "10px",
                              padding: "16px",
                              marginTop: "12px",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                              <span style={{ fontSize: "16px" }}>📁</span>
                              <span style={{ fontSize: "13px", fontWeight: 700, color: "#1e293b" }}>
                                {lang === "en" ? "Target Collections" : "Koleksi Sasaran"}
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0", lineHeight: "1.4" }}>
                              {lang === "en"
                                ? "Specify collection names or handles (comma separated). Products belonging to these collections will receive the tiered discount."
                                : "Tentukan nama atau handle koleksi (pisahkan dengan koma). Produk dalam koleksi ini akan menerima diskon bertingkat."}
                            </p>
                            <input
                              type="text"
                              placeholder={lang === "en" ? "e.g. Carry-On Luggage, Check-In, Hard Side, Backpacks..." : "contoh: Carry-On Luggage, Check-In, Hard Side, Backpacks..."}
                              value={targetCollections}
                              onChange={(e) => setTargetCollections(e.target.value)}
                              style={{
                                width: "100%",
                                boxSizing: "border-box",
                                height: "38px",
                                padding: "0 12px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                backgroundColor: "#ffffff",
                              }}
                            />
                          </div>
                        )}

                        {/* Product Tags */}
                        {appliesTo === "tags" && (
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              borderRadius: "10px",
                              padding: "16px",
                              marginTop: "12px",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                              <span style={{ fontSize: "16px" }}>🏷️</span>
                              <span style={{ fontSize: "13px", fontWeight: 700, color: "#1e293b" }}>
                                {lang === "en" ? "Target Product Tags" : "Tag Produk Sasaran"}
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0", lineHeight: "1.4" }}>
                              {lang === "en"
                                ? "Apply tiered discount only to products containing these tags (comma separated)."
                                : "Terapkan diskon bertingkat hanya pada produk yang memiliki tag ini (pisahkan dengan koma)."}
                            </p>
                            <input
                              type="text"
                              placeholder={lang === "en" ? "e.g. tiered-promo, luggage-deal, cabin-spinner, new-arrival..." : "contoh: tiered-promo, luggage-deal, cabin-spinner, new-arrival..."}
                              value={targetTags}
                              onChange={(e) => setTargetTags(e.target.value)}
                              style={{
                                width: "100%",
                                boxSizing: "border-box",
                                height: "38px",
                                padding: "0 12px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                backgroundColor: "#ffffff",
                              }}
                            />
                          </div>
                        )}

                        {/* Product Types */}
                        {appliesTo === "types" && (
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              borderRadius: "10px",
                              padding: "16px",
                              marginTop: "12px",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                              <span style={{ fontSize: "16px" }}>🧳</span>
                              <span style={{ fontSize: "13px", fontWeight: 700, color: "#1e293b" }}>
                                {lang === "en" ? "Target Product Types" : "Tipe Produk Sasaran"}
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0", lineHeight: "1.4" }}>
                              {lang === "en"
                                ? "Apply tiered discount to products matching specific product types (comma separated)."
                                : "Terapkan diskon bertingkat pada produk dengan tipe tertentu (pisahkan dengan koma)."}
                            </p>
                            <input
                              type="text"
                              placeholder={lang === "en" ? "e.g. Hard Luggage, Soft Suitcase, Duffle Bag, Travel Accessories..." : "contoh: Hard Luggage, Soft Suitcase, Duffle Bag..."}
                              value={targetTypes}
                              onChange={(e) => setTargetTypes(e.target.value)}
                              style={{
                                width: "100%",
                                boxSizing: "border-box",
                                height: "38px",
                                padding: "0 12px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                backgroundColor: "#ffffff",
                              }}
                            />
                          </div>
                        )}

                        {/* Product (Line) Attributes */}
                        {appliesTo === "attributes" && (
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              borderRadius: "10px",
                              padding: "16px",
                              marginTop: "12px",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                              <span style={{ fontSize: "16px" }}>⚙️</span>
                              <span style={{ fontSize: "13px", fontWeight: 700, color: "#1e293b" }}>
                                {lang === "en" ? "Product (Line) Attributes" : "Atribut (Baris) Produk"}
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0", lineHeight: "1.4" }}>
                              {lang === "en"
                                ? "Evaluate custom line item attributes or properties in cart (e.g. Material:Polycarbonate, LockType:TSA)."
                                : "Evaluasi atribut atau properti kustom pada item keranjang (contoh: Material:Polycarbonate, LockType:TSA)."}
                            </p>
                            <input
                              type="text"
                              placeholder={lang === "en" ? "e.g. Material:Polycarbonate, LockType:TSA, Warranty:3Years..." : "contoh: Material:Polycarbonate, LockType:TSA, Garansi:3Tahun..."}
                              value={targetAttributes}
                              onChange={(e) => setTargetAttributes(e.target.value)}
                              style={{
                                width: "100%",
                                boxSizing: "border-box",
                                height: "38px",
                                padding: "0 12px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                backgroundColor: "#ffffff",
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {/* CARD 3: CALCULATION & USAGE CAPS */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "14px",
                          padding: "20px 24px",
                          marginBottom: "16px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                        }}
                      >
                        <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
                          ⚡ {lang === "en" ? "Discount Calculation & Limits" : "Perhitungan Diskon & Batas"}
                        </div>
                        <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "16px" }}>
                          {lang === "en"
                            ? "Configure percentage or fixed discount amount and customer usage limits."
                            : "Atur persentase atau potongan rupiah serta batas penggunaan pelanggan."}
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "14px" }}>
                          <div>
                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                              {lang === "en" ? "Discount type" : "Tipe Diskon"}
                            </label>
                            <select
                              value={discountType}
                              onChange={(e) => setDiscountType(e.target.value)}
                              style={{
                                width: "100%",
                                boxSizing: "border-box",
                                height: "38px",
                                padding: "0 12px",
                                borderRadius: "8px",
                                border: "1px solid #cbd5e1",
                                fontSize: "13px",
                                color: "#0f172a",
                              }}
                            >
                              <option value="percentage">{lang === "en" ? "Percentage (%)" : "Persentase (%)"}</option>
                              <option value="fixed">{lang === "en" ? "Fixed amount (Rp)" : "Nominal Tetap (Rp)"}</option>
                            </select>
                          </div>

                          <div>
                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                              {lang === "en" ? "Discount value" : "Nilai Diskon"}
                            </label>
                            <div style={{ position: "relative" }}>
                              <input
                                type="number"
                                value={discountValue}
                                onChange={(e) => setDiscountValue(e.target.value)}
                                style={{
                                  width: "100%",
                                  height: "38px",
                                  padding: "0 30px 0 12px",
                                  borderRadius: "8px",
                                  border: "1px solid #cbd5e1",
                                  fontSize: "13px",
                                  fontWeight: 700,
                                  color: "#0f172a",
                                  boxSizing: "border-box",
                                }}
                              />
                              <span style={{ position: "absolute", right: "12px", top: "10px", fontSize: "13px", color: "#64748b", fontWeight: 600 }}>
                                {discountType === "percentage" ? "%" : "Rp"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* CARD 4: DISCOUNT COMBINATION */}
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "12px",
                      padding: "20px 24px",
                      marginBottom: "16px",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 700, color: "#111827" }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="9" cy="9" r="2" />
                          <circle cx="15" cy="15" r="2" />
                          <path d="M16 8l-8 8" />
                          <path d="M12 2l2.4 2.4h3.4v3.4L20 10l-2.2 2.2v3.4h-3.4L12 18l-2.4-2.4H6.2v-3.4L4 10l2.2-2.2V4.4h3.4z" />
                        </svg>
                        <span>{lang === "en" ? "Discount combination" : "Kombinasi diskon"}</span>
                      </div>
                      <a
                        href="https://help.shopify.com/en/manual/discounts/combining-discounts"
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: "12.5px", color: "#2563eb", textDecoration: "none", fontWeight: 500 }}
                      >
                        {lang === "en" ? "Learn more" : "Pelajari selengkapnya"}
                      </a>
                    </div>

                    <p style={{ margin: "0 0 12px 0", fontSize: "13px", color: "#374151" }}>
                      {lang === "en"
                        ? "This offer's discount can be combined with other"
                        : "Diskon penawaran ini dapat dikombinasikan dengan"}
                    </p>

                    <div style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap", marginBottom: "12px" }}>
                      <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#111827", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={combinesWith.order}
                          onChange={(e) => setCombinesWith({ ...combinesWith, order: e.target.checked })}
                          style={{ width: "16px", height: "16px", accentColor: "#1f2937" }}
                        />
                        <span>{lang === "en" ? "Order discounts" : "Diskon pesanan"}</span>
                      </label>

                      <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#111827", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={combinesWith.product}
                          onChange={(e) => setCombinesWith({ ...combinesWith, product: e.target.checked })}
                          style={{ width: "16px", height: "16px", accentColor: "#1f2937" }}
                        />
                        <span>{lang === "en" ? "Product discounts" : "Diskon produk"}</span>
                      </label>

                      <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#111827", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={combinesWith.shipping}
                          onChange={(e) => setCombinesWith({ ...combinesWith, shipping: e.target.checked })}
                          style={{ width: "16px", height: "16px", accentColor: "#1f2937" }}
                        />
                        <span>{lang === "en" ? "Shipping discounts" : "Diskon ongkos kirim"}</span>
                      </label>
                    </div>

                    <p style={{ margin: "0 0 14px 0", fontSize: "12.5px", color: "#4b5563", lineHeight: "1.45" }}>
                      {lang === "en"
                        ? "Note: To make this work, make sure to enable discount combinations on all your other active discounts across your store."
                        : "Catatan: Pastikan opsi kombinasi diskon juga diaktifkan pada promo aktif lainnya di toko Anda."}
                    </p>

                    <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "12px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <button
                          type="button"
                          onClick={() => setIsStackSectionOpen(!isStackSectionOpen)}
                          style={{
                            background: "transparent",
                            border: "none",
                            padding: 0,
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            fontSize: "13px",
                            fontWeight: 600,
                            color: "#111827",
                            cursor: "pointer",
                          }}
                        >
                          <span style={{ fontSize: "11px", color: "#4b5563" }}>{isStackSectionOpen ? "∧" : "∨"}</span>
                          <span>{lang === "en" ? "Stack discounts on the same line item" : "Tumpuk diskon pada item yang sama"}</span>
                        </button>
                        <a
                          href="https://help.shopify.com/en/manual/discounts/combining-discounts"
                          target="_blank"
                          rel="noreferrer"
                          style={{ fontSize: "12.5px", color: "#2563eb", textDecoration: "none", fontWeight: 500 }}
                        >
                          {lang === "en" ? "Learn more" : "Pelajari selengkapnya"}
                        </a>
                      </div>

                      {isStackSectionOpen && (
                        <div style={{ marginTop: "10px", padding: "10px 12px", background: "#f9fafb", borderRadius: "8px", border: "1px solid #e5e7eb" }}>
                          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px", color: "#111827", cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={stackSameLineItem}
                              onChange={(e) => setStackSameLineItem(e.target.checked)}
                              style={{ width: "15px", height: "15px", accentColor: "#1f2937" }}
                            />
                            <span>
                              {lang === "en"
                                ? "Allow eligible product discount & BXGY gift rules to stack together when applicable"
                                : "Izinkan diskon produk dan hadiah gratis bertumpuk pada item yang sama bila memenuhi syarat"}
                            </span>
                          </label>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* CARD 4B: SCHEDULE SETTINGS (Matching User Screenshot 2) */}
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "12px",
                      padding: "20px 24px",
                      marginBottom: "16px",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 700, color: "#111827", marginBottom: "12px" }}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                      <span>{lang === "en" ? "Schedule settings" : "Pengaturan jadwal"}</span>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      <label
                        onClick={() => setScheduleMode("continuous")}
                        style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontSize: "13px", color: "#111827", fontWeight: scheduleMode === "continuous" ? 500 : 400 }}
                      >
                        <span
                          style={{
                            width: "16px",
                            height: "16px",
                            borderRadius: "50%",
                            border: scheduleMode === "continuous" ? "5px solid #1f2937" : "1.5px solid #9ca3af",
                            background: "#ffffff",
                            boxSizing: "border-box",
                            display: "inline-block",
                            flexShrink: 0,
                          }}
                        />
                        <span>{lang === "en" ? "Run campaign continuously" : "Jalankan promo terus-menerus"}</span>
                      </label>

                      <label
                        onClick={() => {
                          setScheduleMode("scheduled");
                          if (!scheduleStartAt) {
                            const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                            setScheduleStartAt(nowLocal);
                          }
                        }}
                        style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontSize: "13px", color: "#111827", fontWeight: scheduleMode === "scheduled" ? 500 : 400 }}
                      >
                        <span
                          style={{
                            width: "16px",
                            height: "16px",
                            borderRadius: "50%",
                            border: scheduleMode === "scheduled" ? "5px solid #1f2937" : "1.5px solid #9ca3af",
                            background: "#ffffff",
                            boxSizing: "border-box",
                            display: "inline-block",
                            flexShrink: 0,
                          }}
                        />
                        <span>{lang === "en" ? "Run campaign on schedule" : "Jalankan promo sesuai jadwal"}</span>
                      </label>
                    </div>

                    {scheduleMode === "scheduled" && (
                      <div style={{ marginTop: "14px", padding: "12px 14px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", display: "flex", flexDirection: "column", gap: "12px" }}>
                        <div>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#374151", marginBottom: "4px" }}>
                            {lang === "en" ? "Start date & time" : "Tanggal & waktu mulai"}
                          </label>
                          <input
                            type="datetime-local"
                            value={scheduleStartAt}
                            onChange={(e) => setScheduleStartAt(e.target.value)}
                            style={{ height: "34px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12.5px", background: "#ffffff", color: "#111827" }}
                          />
                        </div>

                        <div>
                          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px", color: "#111827", cursor: "pointer", marginBottom: scheduleHasEnd ? "6px" : 0 }}>
                            <input
                              type="checkbox"
                              checked={scheduleHasEnd}
                              onChange={(e) => setScheduleHasEnd(e.target.checked)}
                              style={{ width: "15px", height: "15px", accentColor: "#1f2937" }}
                            />
                            <span>{lang === "en" ? "Set end date" : "Atur tanggal berakhir"}</span>
                          </label>

                          {scheduleHasEnd && (
                            <input
                              type="datetime-local"
                              value={scheduleEndAt}
                              onChange={(e) => setScheduleEndAt(e.target.value)}
                              style={{ height: "34px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12.5px", background: "#ffffff", color: "#111827" }}
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {selectedTemplateKey === "free_gift_checkout" && (
                    <FreeGiftCheckoutCampaignUrlCard
                      lang={lang}
                      shopDomain={shopInfo?.myshopifyDomain || ""}
                      campaignUrlEnabled={campaignUrlEnabled}
                      setCampaignUrlEnabled={setCampaignUrlEnabled}
                      campaignUrlSlug={campaignUrlSlug}
                      setCampaignUrlSlug={setCampaignUrlSlug}
                      onCopyToast={(msg) => shopify?.toast?.show(msg)}
                    />
                  )}

                  {selectedTemplateKey !== "free_gift_checkout" && (
                    <>
                      {/* CARD 5: SALES CHANNEL TARGETING (OUR AMERICAN TOURISTER ENGINE SUPERPOWER) */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "14px",
                          padding: "20px 24px",
                          marginBottom: "20px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                        }}
                      >
                        <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", marginBottom: "4px", display: "flex", alignItems: "center", gap: "8px" }}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#009fe3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            <path d="m9 12 2 2 4-4" />
                          </svg>
                          <span>{lang === "en" ? "Sales Channel Targeting & Protection" : "Target & Proteksi Saluran Penjualan"}</span>
                        </div>
                        <p style={{ margin: "0 0 14px 0", fontSize: "12px", color: "#64748b" }}>
                          {lang === "en"
                            ? "Shopify Function rules will lock this discount to only be redeemed on your designated sales channels:"
                            : "Aturan Shopify Function akan mengunci kupon ini agar hanya bisa digunakan pada platform penjualan yang Anda tentukan:"}
                        </p>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                          {/* Option 1: Mobile App */}
                          <div
                            onClick={() => setChannel("mobile")}
                            style={{
                              border: channel === "mobile" ? "2px solid #009fe3" : "1px solid #e2e8f0",
                              background: channel === "mobile" ? "#f0f9ff" : "#ffffff",
                              borderRadius: "10px",
                              padding: "14px",
                              cursor: "pointer",
                              transition: "all 0.15s ease",
                            }}
                          >
                            <div style={{ color: channel === "mobile" ? "#0284c7" : "#64748b", marginBottom: "8px" }}>
                              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="5" y="2" width="14" height="20" rx="3" ry="3" />
                                <path d="M10 18h4" />
                              </svg>
                            </div>
                            <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                              {lang === "en" ? "Mobile App Exclusive" : "Khusus Mobile App"}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                              {lang === "en" ? "Only shoppers on iOS / Android mobile apps." : "Hanya pembeli dari aplikasi Play Store / App Store."}
                            </div>
                          </div>

                          {/* Option 2: Web Only */}
                          <div
                            onClick={() => setChannel("web")}
                            style={{
                              border: channel === "web" ? "2px solid #009fe3" : "1px solid #e2e8f0",
                              background: channel === "web" ? "#f0f9ff" : "#ffffff",
                              borderRadius: "10px",
                              padding: "14px",
                              cursor: "pointer",
                              transition: "all 0.15s ease",
                            }}
                          >
                            <div style={{ color: channel === "web" ? "#0284c7" : "#64748b", marginBottom: "8px" }}>
                              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <line x1="2" y1="12" x2="22" y2="12" />
                                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                              </svg>
                            </div>
                            <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                              {lang === "en" ? "Website Only" : "Khusus Website"}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                              {lang === "en" ? "Only shoppers on web browser." : "Hanya pembeli melalui browser website toko."}
                            </div>
                          </div>

                          {/* Option 3: All Channels */}
                          <div
                            onClick={() => setChannel("all")}
                            style={{
                              border: channel === "all" ? "2px solid #009fe3" : "1px solid #e2e8f0",
                              background: channel === "all" ? "#f0f9ff" : "#ffffff",
                              borderRadius: "10px",
                              padding: "14px",
                              cursor: "pointer",
                              transition: "all 0.15s ease",
                            }}
                          >
                            <div style={{ color: channel === "all" ? "#0284c7" : "#64748b", marginBottom: "8px" }}>
                              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                                <line x1="8" y1="21" x2="16" y2="21" />
                                <line x1="12" y1="17" x2="12" y2="21" />
                              </svg>
                            </div>
                            <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                              {lang === "en" ? "All Channels" : "Semua Saluran"}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                              {lang === "en" ? "Valid on both Website and Mobile Apps." : "Berlaku di Website maupun Aplikasi Mobile."}
                            </div>
                          </div>
                        </div>

                        {channel !== "all" && (
                          <div>
                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
                              {lang === "en" ? "Rejection Message When Opened On Other Platforms" : "Pesan Penolakan Jika Dibuka di Saluran Lain"}
                            </label>
                            <input
                              type="text"
                              value={rejectionMsg}
                              onChange={(e) => setRejectionMsg(e.target.value)}
                              style={{
                                width: "100%",
                                height: "36px",
                                padding: "0 12px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                color: "#0f172a",
                                boxSizing: "border-box",
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {/* CARD 6: ADVANCED SETTINGS */}
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "14px",
                          padding: "20px 24px",
                          marginBottom: "20px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                        }}
                      >
                        {/* Header with Collapsible Toggle */}
                        <div
                          onClick={() => setIsAdvancedSettingsOpen(!isAdvancedSettingsOpen)}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            cursor: "pointer",
                            userSelect: "none",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 600, color: "#111827" }}>
                            <span style={{ fontSize: "14px" }}>⚙️</span>
                            <span>{lang === "en" ? "Advanced settings" : "Pengaturan lanjutan"}</span>
                          </div>
                          <span style={{ fontSize: "11px", color: "#6b7280", fontWeight: 600 }}>
                            {isAdvancedSettingsOpen ? "∧" : "∨"}
                          </span>
                        </div>

                        {/* Content Box */}
                        {isAdvancedSettingsOpen && (
                          <div
                            style={{
                              marginTop: "16px",
                              border: "1px solid #e2e8f0",
                              borderRadius: "10px",
                              background: "#ffffff",
                              overflow: "hidden",
                            }}
                          >
                            {/* Row 1: Enable manual discount code (Matching User Screenshot 2) */}
                            <div
                              id="manual-code-section"
                              style={{
                                padding: "16px 20px",
                                borderBottom: "1px solid #f1f5f9",
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px" }}>
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontSize: "13px", fontWeight: 600, color: "#111827" }}>
                                    {lang === "en" ? "Enable manual discount code" : "Aktifkan kode diskon manual"}
                                  </div>
                                  <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "2px", lineHeight: "1.4" }}>
                                    {lang === "en"
                                      ? "Customers must enter the discount code manually on cart/checkout to get the discount."
                                      : "Pelanggan harus memasukkan kode diskon secara manual di keranjang/checkout untuk mendapatkan diskon."}
                                  </div>
                                </div>
                                {/* Toggle Switch */}
                                <div
                                  role="button"
                                  tabIndex={0}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    if (discountMethod === "code") {
                                      setDiscountMethod("automatic");
                                      setCode("");
                                    } else {
                                      setDiscountMethod("code");
                                      if (!code) {
                                        handleGenerateRandomCode();
                                      }
                                    }
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      if (discountMethod === "code") {
                                        setDiscountMethod("automatic");
                                        setCode("");
                                      } else {
                                        setDiscountMethod("code");
                                        if (!code) {
                                          handleGenerateRandomCode();
                                        }
                                      }
                                    }
                                  }}
                                  style={{
                                    width: "36px",
                                    height: "20px",
                                    borderRadius: "10px",
                                    background: discountMethod === "code" ? "#0f172a" : "#cbd5e1",
                                    position: "relative",
                                    cursor: "pointer",
                                    transition: "background 0.2s ease",
                                    flexShrink: 0,
                                    marginTop: "2px",
                                  }}
                                >
                                  <div
                                    style={{
                                      width: "16px",
                                      height: "16px",
                                      borderRadius: "50%",
                                      background: "#ffffff",
                                      position: "absolute",
                                      top: "2px",
                                      left: discountMethod === "code" ? "18px" : "2px",
                                      transition: "left 0.2s ease",
                                      boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
                                    }}
                                  />
                                </div>
                              </div>

                              {/* When manual discount code is enabled */}
                              {discountMethod === "code" && (
                                <div style={{ marginTop: "14px" }}>
                                  {/* Code input + Generate random code button */}
                                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                    <input
                                      type="text"
                                      value={code}
                                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                                      placeholder={lang === "en" ? "e.g. AT20, PROMO50, HEMAT" : "cth: AT20, PROMO50, HEMAT"}
                                      style={{
                                        flex: 1,
                                        height: "36px",
                                        padding: "0 12px",
                                        borderRadius: "6px",
                                        border: "1px solid #d1d5db",
                                        fontSize: "13px",
                                        fontWeight: 500,
                                        color: "#111827",
                                        letterSpacing: "0.5px",
                                        backgroundColor: "#ffffff",
                                        boxSizing: "border-box",
                                      }}
                                    />
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleGenerateRandomCode();
                                      }}
                                      style={{
                                        background: "#ffffff",
                                        border: "1px solid #d1d5db",
                                        borderRadius: "6px",
                                        padding: "0 14px",
                                        height: "36px",
                                        fontSize: "12px",
                                        fontWeight: 500,
                                        color: "#111827",
                                        cursor: "pointer",
                                        whiteSpace: "nowrap",
                                        transition: "all 0.15s ease",
                                      }}
                                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#f9fafb")}
                                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#ffffff")}
                                    >
                                      {lang === "en" ? "Generate random code" : "Generate random code"}
                                    </button>
                                  </div>

                                  {/* Bulk discount generator banner matching Screenshot 2 */}
                                  <div
                                    style={{
                                      marginTop: "12px",
                                      border: "1px solid #e5e7eb",
                                      borderRadius: "8px",
                                      padding: "10px 14px",
                                      background: "#ffffff",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "space-between",
                                      gap: "12px",
                                    }}
                                  >
                                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                      {/* Icon matching Screenshot 2 */}
                                      <div
                                        style={{
                                          width: "32px",
                                          height: "32px",
                                          borderRadius: "6px",
                                          background: "#0f172a",
                                          display: "flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          flexShrink: 0,
                                          position: "relative",
                                        }}
                                      >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                                          <line x1="7" y1="7" x2="7.01" y2="7" />
                                        </svg>
                                        <div
                                          style={{
                                            position: "absolute",
                                            top: "-3px",
                                            right: "-3px",
                                            width: "12px",
                                            height: "12px",
                                            borderRadius: "50%",
                                            background: "#2563eb",
                                            color: "#ffffff",
                                            fontSize: "9px",
                                            fontWeight: 900,
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            border: "1.5px solid #ffffff",
                                          }}
                                        >
                                          +
                                        </div>
                                      </div>

                                      <div>
                                        <div style={{ fontSize: "12px", fontWeight: 500, color: "#111827" }}>
                                          {lang === "en"
                                            ? "Need one-time-use codes for an email or influencer campaign?"
                                            : "Butuh kode sekali pakai untuk email atau kampanye influencer?"}
                                        </div>
                                        <div style={{ fontSize: "11px", color: "#6b7280", marginTop: "1px" }}>
                                          {lang === "en"
                                            ? "Generate thousands from this discount in seconds."
                                            : "Generate ribuan kode dari diskon ini dalam hitungan detik."}
                                        </div>
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (editingDiscountId?.startsWith("gid://shopify/DiscountCodeNode/")) {
                                          setBulkDiscountId(editingDiscountId);
                                        }
                                        setBulkPrefix((code || "SAVE") + "-");
                                        setGeneratedCodesResult(null);
                                        setIsBulkModalOpen(true);
                                      }}
                                      style={{
                                        background: "#ffffff",
                                        border: "1px solid #d1d5db",
                                        borderRadius: "6px",
                                        padding: "0 12px",
                                        height: "30px",
                                        fontSize: "11.5px",
                                        fontWeight: 500,
                                        color: "#111827",
                                        cursor: "pointer",
                                        whiteSpace: "nowrap",
                                        transition: "all 0.15s ease",
                                        flexShrink: 0,
                                      }}
                                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#f9fafb")}
                                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#ffffff")}
                                    >
                                      {lang === "en" ? "Bulk discount generator" : "Bulk discount generator"}
                                    </button>
                                  </div>

                                  {/* Maximum discount uses (Matching Screenshot 2) */}
                                  <div style={{ marginTop: "18px" }}>
                                    <div style={{ fontSize: "12.5px", fontWeight: 600, color: "#111827", marginBottom: "10px" }}>
                                      {lang === "en" ? "Maximum discount uses" : "Batas penggunaan diskon"}
                                    </div>

                                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                      {/* Limit number of times this discount can be used in total */}
                                      <div>
                                        <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#374151", cursor: "pointer" }}>
                                          <input
                                            type="checkbox"
                                            checked={usageLimitEnabled}
                                            onChange={(e) => setUsageLimitEnabled(e.target.checked)}
                                            style={{ width: "14px", height: "14px", accentColor: "#0f172a", cursor: "pointer" }}
                                          />
                                          <span>
                                            {lang === "en"
                                              ? "Limit number of times this discount can be used in total"
                                              : "Batasi berapa kali diskon ini dapat digunakan secara total"}
                                          </span>
                                        </label>

                                        {usageLimitEnabled && (
                                          <div style={{ marginLeft: "22px", marginTop: "6px" }}>
                                            <input
                                              type="number"
                                              min="1"
                                              value={usageLimit}
                                              onChange={(e) => setUsageLimit(e.target.value)}
                                              placeholder="100"
                                              style={{
                                                width: "110px",
                                                height: "32px",
                                                padding: "0 8px",
                                                borderRadius: "6px",
                                                border: "1px solid #d1d5db",
                                                fontSize: "12px",
                                                fontWeight: 500,
                                                color: "#111827",
                                                boxSizing: "border-box",
                                              }}
                                            />
                                            <span style={{ fontSize: "11.5px", color: "#6b7280", marginLeft: "6px" }}>
                                              {lang === "en" ? "times" : "kali"}
                                            </span>
                                          </div>
                                        )}
                                      </div>

                                      {/* Limit to one use per customer */}
                                      <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#374151", cursor: "pointer" }}>
                                        <input
                                          type="checkbox"
                                          checked={appliesOncePerCustomer}
                                          onChange={(e) => setAppliesOncePerCustomer(e.target.checked)}
                                          style={{ width: "14px", height: "14px", accentColor: "#0f172a", cursor: "pointer" }}
                                        />
                                        <span>
                                          {lang === "en"
                                            ? "Limit to one use per customer"
                                            : "Batasi satu penggunaan per pelanggan"}
                                        </span>
                                      </label>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Row 2: Automatically add free gift */}
                            <div
                              style={{
                                padding: "16px 20px",
                                borderBottom: "1px solid #f1f5f9",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "flex-start",
                                gap: "16px",
                              }}
                            >
                              <div style={{ flex: 1 }}>
                                <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                                  {lang === "en" ? "Automatically add free gift" : "Tambahkan hadiah gratis otomatis"}
                                </div>
                                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px", lineHeight: "1.4" }}>
                                  {lang === "en"
                                    ? "Add the free gift to the cart automatically when its option unlocks"
                                    : "Tambahkan hadiah gratis ke keranjang secara otomatis saat opsinya terbuka"}
                                </div>
                              </div>
                              <div
                                onClick={() => setAutoAddFreeGift(!autoAddFreeGift)}
                                style={{
                                  width: "36px",
                                  height: "20px",
                                  borderRadius: "10px",
                                  background: autoAddFreeGift ? "#0f172a" : "#cbd5e1",
                                  position: "relative",
                                  cursor: "pointer",
                                  transition: "background 0.2s ease",
                                  flexShrink: 0,
                                  marginTop: "2px",
                                }}
                              >
                                <div
                                  style={{
                                    width: "16px",
                                    height: "16px",
                                    borderRadius: "50%",
                                    background: "#ffffff",
                                    position: "absolute",
                                    top: "2px",
                                    left: autoAddFreeGift ? "18px" : "2px",
                                    transition: "left 0.2s ease",
                                  }}
                                />
                              </div>
                            </div>

                            {/* Row 3: Add Free gift from the highest tier */}
                            <div
                              style={{
                                padding: "16px 20px",
                                borderBottom: "1px solid #f1f5f9",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "flex-start",
                                gap: "16px",
                              }}
                            >
                              <div style={{ flex: 1 }}>
                                <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                                  {lang === "en" ? "Add Free gift from the highest tier" : "Tambahkan hadiah gratis dari tingkatan tertinggi"}
                                </div>
                                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px", lineHeight: "1.4" }}>
                                  {lang === "en"
                                    ? "If enabled, customer will only get free gift from the highest unlocked option only"
                                    : "Jika diaktifkan, pelanggan hanya akan menerima hadiah gratis dari opsi tertinggi yang terbuka"}
                                </div>
                              </div>
                              <div
                                onClick={() => setGiftHighestTierOnly(!giftHighestTierOnly)}
                                style={{
                                  width: "36px",
                                  height: "20px",
                                  borderRadius: "10px",
                                  background: giftHighestTierOnly ? "#0f172a" : "#cbd5e1",
                                  position: "relative",
                                  cursor: "pointer",
                                  transition: "background 0.2s ease",
                                  flexShrink: 0,
                                  marginTop: "2px",
                                }}
                              >
                                <div
                                  style={{
                                    width: "16px",
                                    height: "16px",
                                    borderRadius: "50%",
                                    background: "#ffffff",
                                    position: "absolute",
                                    top: "2px",
                                    left: giftHighestTierOnly ? "18px" : "2px",
                                    transition: "left 0.2s ease",
                                  }}
                                />
                              </div>
                            </div>

                            {/* Row 4: Enable offer on POS */}
                            <div
                              style={{
                                padding: "16px 20px",
                                borderBottom: "1px solid #f1f5f9",
                              }}
                            >
                              <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a", marginBottom: "8px" }}>
                                {lang === "en" ? "Enable offer on POS" : "Aktifkan penawaran pada POS"}
                              </div>
                              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", color: "#0f172a", cursor: "pointer" }}>
                                  <input
                                    type="checkbox"
                                    checked={channelOnlineStore}
                                    onChange={(e) => setChannelOnlineStore(e.target.checked)}
                                    style={{ width: "16px", height: "16px", accentColor: "#0f172a" }}
                                  />
                                  <span>{lang === "en" ? "Online store" : "Toko online (Website)"}</span>
                                </label>
                                <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", color: "#0f172a", cursor: "pointer" }}>
                                  <input
                                    type="checkbox"
                                    checked={channelPos}
                                    onChange={(e) => setChannelPos(e.target.checked)}
                                    style={{ width: "16px", height: "16px", accentColor: "#0f172a" }}
                                  />
                                  <span>POS</span>
                                </label>
                              </div>
                            </div>

                            {/* Row 5: Make this offer private (Custom URL) */}
                            <div
                              style={{
                                padding: "16px 20px",
                                borderBottom: "1px solid #f1f5f9",
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px" }}>
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                                    {lang === "en" ? "Make this offer private (Custom URL)" : "Jadikan penawaran ini privat (URL Khusus)"}
                                  </div>
                                  <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px", lineHeight: "1.4" }}>
                                    {lang === "en"
                                      ? "Only visitors with this link will be able to see and claim it."
                                      : "Hanya pengunjung dengan tautan ini yang dapat melihat dan mengklaim penawaran."}
                                  </div>
                                </div>
                                <div
                                  onClick={() => setIsPrivateOffer(!isPrivateOffer)}
                                  style={{
                                    width: "36px",
                                    height: "20px",
                                    borderRadius: "10px",
                                    background: isPrivateOffer ? "#0f172a" : "#cbd5e1",
                                    position: "relative",
                                    cursor: "pointer",
                                    transition: "background 0.2s ease",
                                    flexShrink: 0,
                                    marginTop: "2px",
                                  }}
                                >
                                  <div
                                    style={{
                                      width: "16px",
                                      height: "16px",
                                      borderRadius: "50%",
                                      background: "#ffffff",
                                      position: "absolute",
                                      top: "2px",
                                      left: isPrivateOffer ? "18px" : "2px",
                                      transition: "left 0.2s ease",
                                    }}
                                  />
                                </div>
                              </div>

                              {isPrivateOffer && (
                                <div
                                  style={{
                                    marginTop: "10px",
                                    background: "#f8fafc",
                                    padding: "10px 14px",
                                    borderRadius: "8px",
                                    border: "1px solid #cbd5e1",
                                  }}
                                >
                                  <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px" }}>
                                    {lang === "en" ? "Direct claim URL:" : "Tautan klaim langsung:"}
                                  </div>
                                  <div style={{ fontSize: "12px", fontFamily: "monospace", color: "#0f172a", background: "#ffffff", padding: "6px 10px", borderRadius: "4px", border: "1px solid #e2e8f0" }}>
                                    {`https://${shopInfo?.myshopifyDomain || "your-store.myshopify.com"}/discount/${code || "special-deal"}?redirect=/collections/all`}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Row 6: Use this feature only as a widget */}
                            <div
                              style={{
                                padding: "16px 20px",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "flex-start",
                                gap: "16px",
                              }}
                            >
                              <div style={{ flex: 1 }}>
                                <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                                  {lang === "en" ? "Use this feature only as a widget" : "Gunakan fitur ini hanya sebagai widget"}
                                </div>
                                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px", lineHeight: "1.4" }}>
                                  {lang === "en" ? (
                                    <>The discount is disabled, products must be manually added at full price. <span style={{ color: "#4f46e5", cursor: "pointer", textDecoration: "underline" }}>Learn more</span></>
                                  ) : (
                                    <>Diskon dinonaktifkan, produk harus ditambahkan secara manual dengan harga penuh. <span style={{ color: "#4f46e5", cursor: "pointer", textDecoration: "underline" }}>Pelajari selengkapnya</span></>
                                  )}
                                </div>
                              </div>
                              <div
                                onClick={() => setWidgetOnlyMode(!widgetOnlyMode)}
                                style={{
                                  width: "36px",
                                  height: "20px",
                                  borderRadius: "10px",
                                  background: widgetOnlyMode ? "#0f172a" : "#cbd5e1",
                                  position: "relative",
                                  cursor: "pointer",
                                  transition: "background 0.2s ease",
                                  flexShrink: 0,
                                  marginTop: "2px",
                                }}
                              >
                                <div
                                  style={{
                                    width: "16px",
                                    height: "16px",
                                    borderRadius: "50%",
                                    background: "#ffffff",
                                    position: "absolute",
                                    top: "2px",
                                    left: widgetOnlyMode ? "18px" : "2px",
                                    transition: "left 0.2s ease",
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </form>

                {selectedTemplateKey === "free_gift_checkout" && (
                  <FreeGiftCheckoutSidebar
                    lang={lang}
                    extensionId={checkoutExtensionId}
                    isOfferSaved={isOfferSaved && Boolean(editingDiscountId)}
                    hasUnsavedChanges={isSaveBarOpen}
                    offerEnabled={offerStatusMode !== "test"}
                    checkoutProfiles={loaderData?.checkoutProfiles || []}
                    shopDomain={shopInfo.myshopifyDomain}
                    selectedGiftProducts={(storeProducts || []).filter((p) => bxgyGetProductIds.includes(p.id))}
                    onCopyToast={(msg, opts) => shopify?.toast?.show(msg, opts)}
                  />
                )}
              </div>
            </div>

            <PromoWidgetEditor
              bxgyAutoAddGift={bxgyAutoAddGift}
              bxgyBuyCollectionIds={bxgyBuyCollectionIds}
              bxgyBuyProductIds={bxgyBuyProductIds}
              bxgyBuyScope={bxgyBuyScope}
              bxgyBuyType={bxgyBuyType}
              bxgyBuyValue={bxgyBuyValue}
              bxgyGetAmount={bxgyGetAmount}
              bxgyGetDiscountType={bxgyGetDiscountType}
              bxgyGetPercent={bxgyGetPercent}
              bxgyGetProductIds={bxgyGetProductIds}
              bxgyGetQty={bxgyGetQty}
              bxgySameProductOnly={bxgySameProductOnly}
              code={code}
              combinedOptions={combinedOptions}
              combinedWidgetTitle={combinedWidgetTitle}
              customAccentHex={customAccentHex}
              discountMethod={discountMethod}
              discountValue={discountValue}
              displayActiveTab={displayActiveTab}
              displayBadgeText={displayBadgeText}
              displayBannerVisible={displayBannerVisible}
              displayEnabledPages={displayEnabledPages}
              displayInspectMode={displayInspectMode}
              displayMoreMenuOpen={displayMoreMenuOpen}
              displayPaddingBottom={displayPaddingBottom}
              displayPaddingTop={displayPaddingTop}
              displayProdSearch={displayProdSearch}
              displaySelectedPage={displaySelectedPage}
              displaySelectedProductIds={displaySelectedProductIds}
              displayStyle={displayStyle}
              displaySubtitleText={displaySubtitleText}
              displayTargetCollection={displayTargetCollection}
              displayWhereToShow={displayWhereToShow}
              displayWidgetPlacement={displayWidgetPlacement}
              editingDiscountId={editingDiscountId}
              fetcher={fetcher}
              handleCloseOfferDisplayModal={handleCloseOfferDisplayModal}
              handleRequestToggleOfferStatusMode={handleRequestToggleOfferStatusMode}
              handleSaveDisplaySettings={handleSaveDisplaySettings}
              isDarkMode={isDarkMode}
              isEditMode={isEditMode}
              isFullscreenActive={isFullscreenActive}
              isOfferDisplayModalOpen={isOfferDisplayModalOpen}
              isStudioFocusMode={isStudioFocusMode}
              isTestBannerDismissed={isTestBannerDismissed}
              isWhereToShowExpanded={isWhereToShowExpanded}
              isWidgetPlacementExpanded={isWidgetPlacementExpanded}
              lang={lang}
              minReqType={minReqType}
              minReqValue={minReqValue}
              offerStatusMode={offerStatusMode}
              orderBarTheme={orderBarTheme}
              orderPreviewDevice={orderPreviewDevice}
              orderSimQty={orderSimQty}
              orderWidgetTitle={orderWidgetTitle}
              pillBgColor={pillBgColor}
              pillHighlightColor={pillHighlightColor}
              pillTextColor={pillTextColor}
              previewSelectedTier={previewSelectedTier}
              previewWidgetTitle={previewWidgetTitle}
              selectedTemplateKey={selectedTemplateKey}
              setCombinedWidgetTitle={setCombinedWidgetTitle}
              setCustomAccentHex={setCustomAccentHex}
              setDisplayActiveTab={setDisplayActiveTab}
              setDisplayBadgeText={setDisplayBadgeText}
              setDisplayBannerVisible={setDisplayBannerVisible}
              setDisplayEnabledPages={setDisplayEnabledPages}
              setDisplayInspectMode={setDisplayInspectMode}
              setDisplayMoreMenuOpen={setDisplayMoreMenuOpen}
              setDisplayPaddingBottom={setDisplayPaddingBottom}
              setDisplayPaddingTop={setDisplayPaddingTop}
              setDisplayProdSearch={setDisplayProdSearch}
              setDisplaySelectedPage={setDisplaySelectedPage}
              setDisplaySelectedProductIds={setDisplaySelectedProductIds}
              setDisplayStyle={setDisplayStyle}
              setDisplaySubtitleText={setDisplaySubtitleText}
              setDisplayTargetCollection={setDisplayTargetCollection}
              setDisplayWhereToShow={setDisplayWhereToShow}
              setDisplayWidgetPlacement={setDisplayWidgetPlacement}
              setIsFullscreenActive={setIsFullscreenActive}
              setIsStudioFocusMode={setIsStudioFocusMode}
              setIsTestBannerDismissed={setIsTestBannerDismissed}
              setIsWhereToShowExpanded={setIsWhereToShowExpanded}
              setIsWidgetPlacementExpanded={setIsWidgetPlacementExpanded}
              setOrderBarTheme={setOrderBarTheme}
              setOrderPreviewDevice={setOrderPreviewDevice}
              setOrderSimQty={setOrderSimQty}
              setOrderWidgetTitle={setOrderWidgetTitle}
              setPillBgColor={setPillBgColor}
              setPillHighlightColor={setPillHighlightColor}
              setPillTextColor={setPillTextColor}
              setPreviewSelectedTier={setPreviewSelectedTier}
              setPreviewWidgetTitle={setPreviewWidgetTitle}
              storeCollections={storeCollections}
              storeProducts={storeProducts}
              theme={theme}
              title={title}
              toggleStudioFullscreen={toggleStudioFullscreen}
            />
          </div>
        )}

        <PromoSecondaryViews
          activeDiscounts={activeDiscounts}
          activeTab={activeTab}
          analytics={analytics}
          bulkCharset={bulkCharset}
          bulkCodeCount={bulkCodeCount}
          bulkCodeLength={bulkCodeLength}
          bulkCodeType={bulkCodeType}
          bulkDiscountId={bulkDiscountId}
          bulkEmail={bulkEmail}
          bulkPrefix={bulkPrefix}
          bulkSuffix={bulkSuffix}
          cleanPromoTitle={cleanPromoTitle}
          code={code}
          deleteConfirmDiscount={deleteConfirmDiscount}
          discounts={discounts}
          fetcher={fetcher}
          generatedCodesResult={generatedCodesResult}
          getProductDetails={getProductDetails}
          getPromoType={getPromoType}
          handleConfirmDelete={handleConfirmDelete}
          handleDiscardChanges={handleDiscardChanges}
          interceptionLogs={interceptionLogs}
          isBulkModalOpen={isBulkModalOpen}
          isDarkMode={isDarkMode}
          isDiscardModalOpen={isDiscardModalOpen}
          isLoading={isLoading}
          lang={lang}
          loaderData={loaderData}
          revalidator={revalidator}
          selectedProductIds={selectedProductIds}
          setActiveTab={setActiveTab}
          setBulkCharset={setBulkCharset}
          setBulkCodeCount={setBulkCodeCount}
          setBulkCodeLength={setBulkCodeLength}
          setBulkCodeType={setBulkCodeType}
          setBulkDiscountId={setBulkDiscountId}
          setBulkEmail={setBulkEmail}
          setBulkPrefix={setBulkPrefix}
          setBulkSuffix={setBulkSuffix}
          setDeleteConfirmDiscount={setDeleteConfirmDiscount}
          setIsBulkModalOpen={setIsBulkModalOpen}
          setIsDiscardModalOpen={setIsDiscardModalOpen}
          setIsOfferDisplayModalOpen={setIsOfferDisplayModalOpen}
          setSuccessModalData={setSuccessModalData}
          setViewingProductsDiscount={setViewingProductsDiscount}
          shopInfo={shopInfo}
          successModalData={successModalData}
          t={t}
          theme={theme}
          title={title}
          viewingProductsDiscount={viewingProductsDiscount}
        />
        {/* FLOATING SET STATUS DROPDOWN (OUTSIDE TABLE OVERFLOW SO NEVER CLIPPED) */}
        {isBulkStatusMenuOpen && bulkStatusMenuPos && selectedBulkIds.length > 0 && (
          <>
            <div
              onClick={() => setIsBulkStatusMenuOpen(false)}
              style={{ position: "fixed", inset: 0, zIndex: 998, background: "transparent" }}
            />
            <div
              style={{
                position: "fixed",
                top: `${bulkStatusMenuPos.top}px`,
                left: `${bulkStatusMenuPos.left}px`,
                zIndex: 999,
                minWidth: "225px",
                background: theme.cardBg,
                border: `1px solid ${theme.border}`,
                borderRadius: "12px",
                boxShadow: "0 12px 28px rgba(0,0,0,0.16)",
                padding: "6px",
              }}
            >
              <button
                type="button"
                onClick={() => handleOpenBulkStatusConfirm("ACTIVE")}
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: "9px 11px",
                  borderRadius: "8px",
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  display: "block",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = theme.tableRowHover)}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <div style={{ fontSize: "13px", fontWeight: 600, color: theme.textPrimary }}>{lang === "en" ? "Active" : "Aktif"}</div>
                <div style={{ fontSize: "11px", color: theme.textSecondary, marginTop: "2px" }}>
                  {lang === "en" ? "Live on your storefront" : "Aktif di toko Anda"}
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleOpenBulkStatusConfirm("DISABLED")}
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: "9px 11px",
                  borderRadius: "8px",
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  display: "block",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = theme.tableRowHover)}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <div style={{ fontSize: "13px", fontWeight: 600, color: theme.textPrimary }}>{lang === "en" ? "Disabled" : "Nonaktif"}</div>
                <div style={{ fontSize: "11px", color: theme.textSecondary, marginTop: "2px" }}>
                  {lang === "en" ? "Hidden from your storefront" : "Disembunyikan dari toko"}
                </div>
              </button>
            </div>
          </>
        )}

        {/* BULK SET STATUS CONFIRMATION MODAL (MATCHING POLARIS DESIGN) */}
        {bulkStatusConfirm && bulkStatusConfirm.ids?.length > 0 && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1000,
              background: "rgba(15, 23, 42, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
            }}
            onClick={() => { if (!isLoading) setBulkStatusConfirm(null); }}
          >
            <div
              style={{
                background: theme.cardBg,
                border: `1px solid ${theme.border}`,
                borderRadius: "16px",
                maxWidth: "480px",
                width: "100%",
                padding: "20px 24px 22px",
                boxShadow: "0 20px 44px rgba(0,0,0,0.20)",
                position: "relative",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="Close modal"
                disabled={isLoading}
                onClick={() => setBulkStatusConfirm(null)}
                style={{
                  position: "absolute",
                  top: "14px",
                  right: "16px",
                  width: "28px",
                  height: "28px",
                  borderRadius: "50%",
                  border: "none",
                  background: "transparent",
                  color: theme.textSecondary,
                  fontSize: "18px",
                  lineHeight: 1,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                ×
              </button>
              <h3 style={{ margin: "0 28px 10px 0", fontSize: "15px", fontWeight: 700, color: theme.textPrimary }}>
                {bulkStatusConfirm.targetStatus === "ACTIVE"
                  ? (lang === "en"
                      ? `Set ${bulkStatusConfirm.ids.length} promotion${bulkStatusConfirm.ids.length > 1 ? "s" : ""} active?`
                      : `Aktifkan ${bulkStatusConfirm.ids.length} promosi?`)
                  : (lang === "en"
                      ? `Disable ${bulkStatusConfirm.ids.length} promotion${bulkStatusConfirm.ids.length > 1 ? "s" : ""}?`
                      : `Nonaktifkan ${bulkStatusConfirm.ids.length} promosi?`)}
              </h3>
              <p style={{ margin: "0 0 14px 0", fontSize: "13px", color: theme.textSecondary, lineHeight: 1.5 }}>
                {bulkStatusConfirm.targetStatus === "ACTIVE"
                  ? (lang === "en"
                      ? "They go live on your storefront immediately and their discount codes start working."
                      : "Promosi akan langsung aktif di toko Anda dan kode diskon mulai berlaku.")
                  : (lang === "en"
                      ? "They will be hidden from your storefront and their discount codes will stop working."
                      : "Promosi akan disembunyikan dari toko Anda dan kode diskon berhenti berlaku.")}
              </p>
              {bulkStatusConfirm.skippedCount > 0 && (
                <div
                  style={{
                    marginBottom: "18px",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    background: isDarkMode ? "rgba(245, 158, 11, 0.14)" : "#FFFBEB",
                    border: `1px solid ${isDarkMode ? "rgba(245, 158, 11, 0.35)" : "#FDE68A"}`,
                    color: isDarkMode ? "#FCD34D" : "#92400E",
                  }}
                >
                  {bulkStatusConfirm.targetStatus === "ACTIVE"
                    ? (lang === "en"
                        ? `ℹ️ ${bulkStatusConfirm.skippedCount} already-active promotion(s) will be skipped.`
                        : `ℹ️ ${bulkStatusConfirm.skippedCount} promosi yang sudah Aktif akan dilewati.`)
                    : (lang === "en"
                        ? `ℹ️ ${bulkStatusConfirm.skippedCount} already-disabled promotion(s) will be skipped.`
                        : `ℹ️ ${bulkStatusConfirm.skippedCount} promosi yang sudah Nonaktif akan dilewati.`)}
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => setBulkStatusConfirm(null)}
                  style={{
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                    color: theme.textPrimary,
                    padding: "7px 14px",
                    borderRadius: "999px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: isLoading ? "not-allowed" : "pointer",
                    opacity: isLoading ? 0.6 : 1,
                  }}
                >
                  {t.btnCancel}
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleConfirmBulkSetStatus}
                  style={{
                    background: "#1A1D20",
                    border: "1px solid #1A1D20",
                    color: "#FFFFFF",
                    padding: "7px 16px",
                    borderRadius: "999px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: isLoading ? "wait" : "pointer",
                    opacity: isLoading ? 0.85 : 1,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.18)",
                  }}
                >
                  {isLoading
                    ? (lang === "en" ? "⏳ Processing..." : "⏳ Memproses...")
                    : bulkStatusConfirm.targetStatus === "ACTIVE"
                      ? (lang === "en"
                          ? `Set ${bulkStatusConfirm.ids.length} promotion${bulkStatusConfirm.ids.length > 1 ? "s" : ""} active`
                          : `Aktifkan ${bulkStatusConfirm.ids.length} promosi`)
                      : (lang === "en"
                          ? `Set ${bulkStatusConfirm.ids.length} promotion${bulkStatusConfirm.ids.length > 1 ? "s" : ""} disabled`
                          : `Nonaktifkan ${bulkStatusConfirm.ids.length} promosi`)}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* BULK DELETE CONFIRMATION MODAL */}
        {bulkDeleteConfirmIds && bulkDeleteConfirmIds.length > 0 && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1000,
              background: "rgba(15, 23, 42, 0.55)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
            }}
            onClick={() => { if (!isLoading) setBulkDeleteConfirmIds(null); }}
          >
            <div
              style={{
                background: theme.cardBg,
                border: `1px solid ${theme.border}`,
                borderRadius: "14px",
                maxWidth: "420px",
                width: "100%",
                padding: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.22)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 style={{ margin: "0 0 8px 0", fontSize: "16px", fontWeight: 700, color: theme.textPrimary }}>
                {lang === "en" ? `Delete ${bulkDeleteConfirmIds.length} discount(s)?` : `Hapus ${bulkDeleteConfirmIds.length} diskon terpilih?`}
              </h3>
              <p style={{ margin: "0 0 20px 0", fontSize: "13px", color: theme.textSecondary, lineHeight: 1.5 }}>
                {lang === "en"
                  ? "This action cannot be undone. Selected discounts will be permanently removed from Shopify."
                  : "Tindakan ini tidak dapat dibatalkan. Diskon yang dipilih akan dihapus permanen dari Shopify."}
              </p>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => setBulkDeleteConfirmIds(null)}
                  style={{
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                    color: theme.textPrimary,
                    padding: "8px 16px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: isLoading ? "not-allowed" : "pointer",
                    opacity: isLoading ? 0.6 : 1,
                  }}
                >
                  {t.btnCancel}
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleConfirmBulkDelete}
                  style={{
                    background: "#DC2626",
                    border: "none",
                    color: "#FFFFFF",
                    padding: "8px 18px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: isLoading ? "wait" : "pointer",
                    opacity: isLoading ? 0.85 : 1,
                  }}
                >
                  {isLoading ? (lang === "en" ? "⏳ Deleting..." : "⏳ Menghapus...") : (lang === "en" ? "Delete" : "Hapus")}
                </button>
              </div>
            </div>
          </div>
        )}
        {/* UPGRADE PLAN MODAL */}
        {upgradePrompt && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setUpgradePrompt(null)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15, 23, 42, 0.55)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 99999,
              padding: "16px",
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                background: theme.cardBg,
                border: `1px solid ${theme.border}`,
                borderRadius: "14px",
                padding: "24px",
                maxWidth: "440px",
                width: "100%",
                boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
              }}
            >
              <div style={{ fontSize: "17px", fontWeight: 700, color: theme.textPrimary, marginBottom: "8px" }}>
                {lang === "en" ? `Upgrade to ${upgradePrompt.requiredPlanName}` : `Upgrade ke paket ${upgradePrompt.requiredPlanName}`}
              </div>
              <div style={{ fontSize: "13px", color: theme.textSecondary, lineHeight: 1.5, marginBottom: "18px" }}>
                {upgradePrompt.message}{" "}
                {upgradePrompt.requiredPlanPrice > 0 && (
                  <span style={{ fontWeight: 600, color: theme.textPrimary }}>
                    (${upgradePrompt.requiredPlanPrice}/month, 7-day free trial)
                  </span>
                )}
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => setUpgradePrompt(null)}
                  style={{
                    background: "transparent",
                    border: `1px solid ${theme.border}`,
                    color: theme.textPrimary,
                    padding: "8px 14px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {lang === "en" ? "Maybe later" : "Nanti saja"}
                </button>
                <button
                  type="button"
                  onClick={openPricingPage}
                  style={{
                    background: "#008060",
                    border: "none",
                    color: "#FFFFFF",
                    padding: "8px 16px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {lang === "en" ? "View plans" : "Lihat paket"}
                </button>
              </div>
            </div>
          </div>
        )}
        {/* INVISIBLE CLICK SHIELD WHILE TOP SHOPIFY TOAST SHOWS PROCESSING STATUS */}
        {processingState && (
          <div
            aria-hidden="true"
            style={{
              position: "fixed",
              inset: 0,
              background: "transparent",
              zIndex: 99998,
              cursor: "wait",
            }}
          />
        )}
      </div>
    </div>
  );
}
