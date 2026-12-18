import db from "../db.server.js";
import { enqueuePersistentSyncJob } from "./syncJobQueue.server.js";
import {
  BoundedTtlCache,
  CoalescedShopTaskQueue,
  executeShopifyGraphql,
  runWithConcurrency,
} from "./shopifyResilience.server.js";

const storefrontSyncQueue = new CoalescedShopTaskQueue();

/**
 * Per-shop coalesced storefront sync:
 * - When `ENABLE_EXTERNAL_WORKER=true`, enqueues a coalesced persistent `SyncJob` for the dedicated
 *   worker process (`scripts/worker.mjs`) so HTTP responses return immediately.
 * - Otherwise, runs inline via in-process `CoalescedShopTaskQueue` (single-container / `shopify app dev`).
 */
export async function enqueueStorefrontSync(
  shopKey,
  admin,
  optimisticDiscount = null,
  modeOverride = null,
  statusOverride = null,
) {
  const normalizedShop = shopKey || "_default";
  if (process.env.ENABLE_EXTERNAL_WORKER === "true" && normalizedShop !== "_default") {
    return enqueuePersistentSyncJob(db, normalizedShop, {
      optimisticDiscount,
      modeOverride,
      statusOverride,
    });
  }
  return storefrontSyncQueue.enqueue(normalizedShop, () =>
    syncAllDiscountsToStorefront(admin, optimisticDiscount, modeOverride, statusOverride),
  );
}

// Helper to automatically sync discount percentage, min requirement, promo type, and title to product metafields
export async function syncProductDiscountMetafield(admin, productGids, percent, minSpendStr, promoType, promoTitle, milestonesJson) {
  if (!productGids || !productGids.length) return;
  const metafields = [];
  for (const gid of productGids) {
    metafields.push({
      ownerId: gid,
      namespace: "custom",
      key: "discount_percent",
      type: "number_integer",
      value: String(Math.round(percent))
    });
    if (minSpendStr) {
      metafields.push({
        ownerId: gid,
        namespace: "custom",
        key: "discount_min_spend",
        type: "single_line_text_field",
        value: minSpendStr
      });
    }
    if (promoType) {
      metafields.push({
        ownerId: gid,
        namespace: "custom",
        key: "discount_promo_type",
        type: "single_line_text_field",
        value: promoType
      });
    }
    if (promoTitle) {
      metafields.push({
        ownerId: gid,
        namespace: "custom",
        key: "discount_title",
        type: "single_line_text_field",
        value: promoTitle
      });
    }
    if (milestonesJson && milestonesJson !== "[]" && milestonesJson !== "") {
      metafields.push({
        ownerId: gid,
        namespace: "custom",
        key: "discount_milestones",
        type: "json",
        value: typeof milestonesJson === "string" ? milestonesJson : JSON.stringify(milestonesJson)
      });
    }
    metafields.push({
      ownerId: gid,
      namespace: "custom",
      key: "discount_mode",
      type: "single_line_text_field",
      value: "live"
    });
  }
  try {
    // Chunk into at most 25 items per request to respect Shopify API limit
    for (let i = 0; i < metafields.length; i += 25) {
      const chunk = metafields.slice(i, i + 25);
      await admin.graphql(
        `#graphql
          mutation SyncProductDiscountMetafield($metafields: [MetafieldsSetInput!]!) {
            metafieldsSet(metafields: $metafields) {
              userErrors { field message }
            }
          }
        `,
        { variables: { metafields: chunk } }
      );
    }

    const validProductGids = (productGids || []).filter(
      (gid) => gid && typeof gid === "string" && gid.startsWith("gid://shopify/Product/")
    );

    if (promoType === "tiered" && validProductGids.length <= 25) {
      await Promise.all(
        validProductGids.map((gid) =>
          admin.graphql(
            `#graphql
              mutation TagTieredProduct($id: ID!, $tags: [String!]!) {
                tagsAdd(id: $id, tags: $tags) {
                  userErrors { field message }
                }
              }
            `,
            { variables: { id: gid, tags: ["tiered-discount"] } }
          ).catch((e) => console.warn("TagTieredProduct error:", e.message))
        )
      );
    } else if (promoType === "combined" && validProductGids.length <= 25) {
      await Promise.all(
        validProductGids.map((gid) =>
          admin.graphql(
            `#graphql
              mutation TagCombinedProduct($id: ID!, $tags: [String!]!) {
                tagsAdd(id: $id, tags: $tags) {
                  userErrors { field message }
                }
              }
            `,
            { variables: { id: gid, tags: ["combined-discount", "spend-save"] } }
          ).catch((e) => console.warn("TagCombinedProduct error:", e.message))
        )
      );
    }
  } catch (e) {
    console.error("Metafield sync error:", e);
  }
}

// Helper to sync global storefront discount to Shop Metafields (so PDPs and Cart Drawer inherit it)
export async function syncShopGlobalDiscountMetafield(admin, percent, minSpendStr, promoType, promoTitle, milestonesJson, explicitShopId = null) {
  try {
    let shopId = explicitShopId;
    if (!shopId) {
      const shopRes = await admin.graphql(`{ shop { id } }`);
      const shopData = await shopRes.json();
      shopId = shopData.data?.shop?.id || null;
    }
    if (!shopId) return;

    const safePercent = typeof percent === "number" ? Math.round(percent) : (parseInt(percent, 10) || 0);
    const safePromoType = promoType ? String(promoType).trim() : (safePercent > 0 ? "order" : "none");
    const safeTitle = promoTitle ? String(promoTitle).trim() : "-";
    const safeMinSpend = minSpendStr ? String(minSpendStr).trim() : "-";

    const metafields = [
      {
        ownerId: shopId,
        namespace: "custom",
        key: "global_promo_type",
        type: "single_line_text_field",
        value: safePromoType,
      },
      {
        ownerId: shopId,
        namespace: "custom",
        key: "global_promo_title",
        type: "single_line_text_field",
        value: safeTitle,
      },
      {
        ownerId: shopId,
        namespace: "custom",
        key: "global_discount_percent",
        type: "number_integer",
        value: String(safePercent),
      },
      {
        ownerId: shopId,
        namespace: "custom",
        key: "global_min_spend",
        type: "single_line_text_field",
        value: safeMinSpend,
      },
    ];

    if (milestonesJson && milestonesJson !== "[]" && milestonesJson !== "") {
      metafields.push({
        ownerId: shopId,
        namespace: "custom",
        key: "global_milestones",
        type: "json",
        value: typeof milestonesJson === "string" ? milestonesJson : JSON.stringify(milestonesJson),
      });
    } else {
      metafields.push({
        ownerId: shopId,
        namespace: "custom",
        key: "global_milestones",
        type: "json",
        value: "[]",
      });
    }

    await admin.graphql(
      `#graphql
        mutation SetShopGlobalMetafields($metafields: [MetafieldsSetInput!]!) {
          metafieldsSet(metafields: $metafields) {
            userErrors { field message }
          }
        }
      `,
      { variables: { metafields } }
    );
  } catch (err) {
    console.warn("Shop global metafield error:", err);
  }
}

// Helper to automatically sync all active automatic discounts to product metafields (including discount_list JSON) and theme assets
export function getThemeSyncPaths(path) {
  const cwd = process.cwd();
  const rootDir = cwd.endsWith("at-channel-discounts")
    ? path.resolve(cwd, "..")
    : cwd;
  const themeAssetsDir = path.join(rootDir, "assets");
  const snippetsDir = path.join(rootDir, "snippets");
  const extDir = cwd.endsWith("at-channel-discounts")
    ? path.resolve(cwd, "extensions/omnipromo-discount")
    : path.resolve(rootDir, "at-channel-discounts/extensions/omnipromo-discount");

  return {
    globalConfigPath: path.join(snippetsDir, "omnipromo-global-config.liquid"),
    extConfigPath: path.join(extDir, "snippets/omnipromo-global-config.liquid"),
    jsonPath: path.join(themeAssetsDir, "omnipromo-discounts.json"),
    extAssetsPath: path.join(extDir, "assets/omnipromo-discounts.json"),
  };
}

export async function syncAllDiscountsToStorefront(admin, optimisticDiscount = null, modeOverride = null, statusOverride = null) {
  try {
    // Indexing safety delay only when no explicit override/optimistic state was provided
    if (!optimisticDiscount && !modeOverride && !statusOverride) {
      await new Promise((resolve) => setTimeout(resolve, 800));
    }

    const fs = await import("fs");
    const path = await import("path");

    const query = `#graphql
      query GetActiveDiscountsForStorefront {
        shop {
          id
          currencyCode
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
              }
              ... on DiscountAutomaticBasic {
                title
                status
                customerGets {
                  value {
                    __typename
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
                    __typename
                    ... on DiscountProducts {
                      products(first: 100) {
                        nodes {
                          id
                          title
                          handle
                        }
                      }
                    }
                    ... on AllDiscountItems {
                      allItems
                    }
                  }
                }
                minimumRequirement {
                  __typename
                  ... on DiscountMinimumSubtotal {
                    greaterThanOrEqualToSubtotal {
                      amount
                      currencyCode
                    }
                  }
                  ... on DiscountMinimumQuantity {
                    greaterThanOrEqualToQuantity
                  }
                }
              }
              ... on DiscountAutomaticBxgy {
                title
                status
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
                      products(first: 100) {
                        nodes {
                          id
                          title
                          handle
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
                      }
                    }
                  }
                  items {
                    ... on DiscountProducts {
                      products(first: 100) {
                        nodes {
                          id
                          title
                          handle
                        }
                      }
                    }
                  }
                }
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
            giftAddMeta: metafield(namespace: "custom", key: "gift_add_method") {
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
              ... on DiscountCodeBxgy {
                title
                status
                codes(first: 1) {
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
                          handle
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
                          }
                        }
                      }
                    }
                  }
                  items {
                    ... on DiscountProducts {
                      products(first: 10) {
                        nodes {
                          id
                          title
                          handle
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

    const json = await executeShopifyGraphql(admin, query);
    const shopId = json.data?.shop?.id || null;
    const shopCurrency = json.data?.shop?.currencyCode || "IDR";
    const discounts = (json.data?.automaticDiscountNodes?.nodes || []).map((n) => ({
      ...n,
      automaticDiscount: n.discount || n.automaticDiscount,
    }));
    const codeDiscounts = json.data?.codeDiscountNodes?.nodes || [];

    if (optimisticDiscount && optimisticDiscount.id) {
      const idx = discounts.findIndex((d) => d.id === optimisticDiscount.id);
      if (idx === -1) {
        discounts.unshift(optimisticDiscount);
      } else {
        const currentAuto = discounts[idx]?.automaticDiscount || {};
        const optAuto = optimisticDiscount.automaticDiscount || {};
        discounts[idx] = {
          ...discounts[idx],
          ...optimisticDiscount,
          automaticDiscount: {
            ...currentAuto,
            ...optAuto,
            status:
              optAuto.status ||
              (currentAuto.status === "SCHEDULED" ? "ACTIVE" : currentAuto.status),
          },
        };
      }
    }

    const activeTieredProductGids = new Set();
    const activeCombinedProductGids = new Set();
    const productDiscountMap = {};
    const globalDiscounts = [];
    const globalFreeGifts = [];
    const checkoutGiftOffers = [];
    const storefrontFreeGiftCandidates = [];

    const resolveDiscountChannel = (node, rawTitle = "") => {
      const metaVal = String(node?.channelMeta?.value || "").toLowerCase().trim();
      if (metaVal === "mobile" || metaVal === "web" || metaVal === "all") return metaVal;
      const lowerRaw = String(rawTitle || "").toLowerCase();
      if (/^\[[^\]]*mobile[^\]]*\]/i.test(rawTitle) || lowerRaw.startsWith("mobile app") || lowerRaw.startsWith("mobile only")) {
        return "mobile";
      }
      if (/^\[[^\]]*web[^\]]*\]/i.test(rawTitle) || lowerRaw.startsWith("web only")) {
        return "web";
      }
      return "all";
    };

    const collectCheckoutGiftOffer = (node, bxgyObj, isCodeBased) => {
      if (!bxgyObj) return;
      const effectiveStatus = (statusOverride && statusOverride.id === node.id)
        ? statusOverride.status
        : bxgyObj.status;
      if (effectiveStatus !== "ACTIVE") return;
      const discountMode = (modeOverride && modeOverride.id === node.id)
        ? modeOverride.mode
        : (node.metafield?.value || "live");
      if (discountMode === "test") return;
      if (resolveDiscountChannel(node, bxgyObj.title) === "mobile") return;

      const cleanTitle = (bxgyObj.title || "").replace(/\[.*?\]\s*/g, "").replace(/ - American Tourister/g, "").trim();
      const buyNodes = bxgyObj.customerBuys?.items?.products?.nodes || [];
      const getNodes = bxgyObj.customerGets?.items?.products?.nodes || [];
      const giftProd = getNodes[0];
      if (!giftProd?.id) return;

      const extensionId = String(
        node.checkoutExtMeta?.value ||
        String(node.id || "").split("/").pop().slice(-5)
      ).trim();
      if (!extensionId) return;

      const buyAmt = bxgyObj.customerBuys?.value?.amount;
      const buyQtyVal = bxgyObj.customerBuys?.value?.quantity;
      const getQtyVal = bxgyObj.customerGets?.value?.quantity?.quantity || "1";
      const promoCode = isCodeBased ? (bxgyObj.codes?.nodes?.[0]?.code || "") : "";

      checkoutGiftOffers.push({
        extensionId,
        discountId: node.id,
        title: cleanTitle,
        code: promoCode,
        buyType: buyAmt ? "amount" : "quantity",
        buyValue: Number(buyAmt || buyQtyVal || 1),
        currencyCode: shopCurrency,
        buyProductIds: buyNodes.length >= 20 ? [] : buyNodes.map((n) => n.id),
        getQty: Math.max(1, parseInt(getQtyVal, 10) || 1),
        giftProductId: giftProd.id,
        giftTitle: giftProd.title || cleanTitle,
        giftHandle: giftProd.handle || "",
        autoAddGift: node.giftAddMeta?.value !== "select",
      });
    };

    for (const node of discounts) {
      const auto = node.automaticDiscount;
      if (!auto) continue;
      const effectiveStatus = (statusOverride && statusOverride.id === node.id)
        ? statusOverride.status
        : auto.status;
      if (effectiveStatus !== "ACTIVE") continue;

      // Draft (not ACTIVE), Test Mode (mode === "test"), or Mobile-App-only promos must NEVER appear on live Web storefront!
      const discountMode = (modeOverride && modeOverride.id === node.id)
        ? modeOverride.mode
        : (node.metafield?.value || "live");
      if (discountMode === "test") continue;
      if (resolveDiscountChannel(node, auto.title) === "mobile") continue;

      let percent = 0;
      let appCfg = null;
      if (auto.__typename === "DiscountAutomaticApp" && node.channelConfigMeta?.value) {
        try {
          appCfg = JSON.parse(node.channelConfigMeta.value);
        } catch {
          appCfg = null;
        }
      }
      if (appCfg && typeof appCfg === "object") {
        percent = Math.round(Number(appCfg.value || 0));
      } else if (auto.customerGets?.value?.percentage) {
        percent = Math.round(auto.customerGets.value.percentage * 100);
      } else if (auto.customerGets?.value?.effect?.percentage) {
        percent = Math.round(auto.customerGets.value.effect.percentage * 100);
      } else if (auto.customerGets?.value?.amount) {
        percent = parseInt(auto.customerGets.value.amount.amount, 10);
      }

      const isBxgy = auto.__typename === "DiscountAutomaticBxgy";
      const buyNodes = auto.customerBuys?.items?.products?.nodes || [];
      const buyQty = String(auto.customerBuys?.value?.quantity || "1");
      const getQty = String(auto.customerGets?.value?.quantity?.quantity || "1");
      let minReq = "";
      if (appCfg?.minRequirementType === "subtotal" && Number(appCfg.minRequirementValue) > 0) {
        minReq = "Rp " + Number(appCfg.minRequirementValue).toLocaleString("id-ID");
      } else if (appCfg?.minRequirementType === "quantity" && Number(appCfg.minRequirementValue) > 0) {
        minReq = appCfg.minRequirementValue + " item";
      } else if (auto.minimumRequirement?.greaterThanOrEqualToSubtotal) {
        const num = parseInt(auto.minimumRequirement.greaterThanOrEqualToSubtotal.amount);
        minReq = "Rp " + num.toLocaleString("id-ID");
      } else if (auto.minimumRequirement?.greaterThanOrEqualToQuantity) {
        minReq = auto.minimumRequirement.greaterThanOrEqualToQuantity + " item";
      } else if (auto.customerBuys?.value?.amount) {
        const num = parseFloat(auto.customerBuys.value.amount);
        minReq = "Rp " + num.toLocaleString("id-ID");
      } else if (auto.customerBuys?.value?.quantity) {
        const buyProds = buyNodes.map((n) => n.title).filter(Boolean);
        minReq = buyProds.length > 0 && buyProds.length <= 2
          ? `Beli ${buyQty}x ${buyProds.join(" / ")}`
          : `Beli ${buyQty} produk syarat`;
      }

      const title = auto.title.replace(/\[.*?\]\s*/g, "").replace(/ - American Tourister/g, "").trim();

      const products =
        appCfg?.appliesTo === "specific" && Array.isArray(appCfg?.productIds)
          ? appCfg.productIds.map((id) => ({ id, title: String(id).split("/").pop() || String(id) }))
          : auto.customerGets?.items?.products?.nodes || [];
      const lowerTitle = title.toLowerCase();
      const promoTemplateMetaVal = (node.promoTemplateMeta?.value || "").toLowerCase();
      const isCheckoutGiftOnly =
        isBxgy &&
        (promoTemplateMetaVal === "free_gift_checkout" ||
          (!promoTemplateMetaVal &&
            (Boolean(node.checkoutExtMeta?.value) ||
              lowerTitle.includes("checkout gift") ||
              lowerTitle.includes("gift on checkout"))));

      if (isCheckoutGiftOnly) {
        collectCheckoutGiftOffer(node, auto, false);
        continue;
      }

      const isSameProductBxgy =
        isBxgy &&
        buyNodes.length > 0 &&
        products.length > 0 &&
        buyNodes.length === products.length &&
        buyNodes.every((b) => products.some((g) => g.id === b.id));

      let promoType = "order";
      if (isBxgy) {
        if (promoTemplateMetaVal === "bogo" || promoTemplateMetaVal === "buy_x_get_y" || promoTemplateMetaVal === "free_gift") {
          promoType = promoTemplateMetaVal;
        } else if (lowerTitle.includes("bogo") || lowerTitle.includes("buy 1 get 1") || (isSameProductBxgy && !lowerTitle.includes("gift"))) {
          promoType = "bogo";
        } else if (
          lowerTitle.includes("buy x get y") ||
          /\bget\s+y\b/i.test(lowerTitle) ||
          (percent > 0 && percent < 100) ||
          (lowerTitle.includes("buy ") && lowerTitle.includes(" get ") && !lowerTitle.includes("gift") && !lowerTitle.includes("free"))
        ) {
          promoType = "buy_x_get_y";
        } else {
          promoType = "free_gift";
        }
      } else if (lowerTitle.includes("tiered") || lowerTitle.includes("beli banyak") || auto.minimumRequirement?.greaterThanOrEqualToQuantity) {
        promoType = "tiered";
      } else if (lowerTitle.includes("combined") || lowerTitle.includes("milestone")) {
        promoType = "combined";
      } else if (lowerTitle.includes("shipping") || lowerTitle.includes("ongkir")) {
        promoType = "shipping";
      }

      const isAllItems = auto.customerGets?.items?.allItems === true;

      if (isAllItems) {
        globalDiscounts.push({
          percent,
          title,
          promoType,
          minRequirement: minReq,
        });
      } else {
        if (promoType === "tiered") {
          products.forEach((p) => activeTieredProductGids.add(p.id));
        } else if (promoType === "combined") {
          products.forEach((p) => activeCombinedProductGids.add(p.id));
        }

        const isAmountBuy = Boolean(auto.customerBuys?.value?.amount);
        const isAllBuyScope = buyNodes.length >= 20 || auto.customerBuys?.items?.allItems === true;
        const bxgyMetaFields = isBxgy
          ? {
            buyType: isAmountBuy ? "amount" : "quantity",
            buyAmount: isAmountBuy ? String(auto.customerBuys?.value?.amount || "") : "",
            buyTitle: isAmountBuy || isAllBuyScope ? "" : (buyNodes[0]?.title || ""),
            buyHandle: isAmountBuy || isAllBuyScope ? "" : (buyNodes[0]?.handle || ""),
            buyProducts: isAmountBuy || isAllBuyScope ? [] : buyNodes.slice(0, 5).map((n) => ({ title: n.title, handle: n.handle })),
            buyQty,
            getTitle: products[0]?.title || "",
            getHandle: products[0]?.handle || "",
            getProducts: products.slice(0, 5).map((n) => ({ title: n.title, handle: n.handle })),
            getQty,
          }
          : {};

        const addEntryToMap = (prod, entry) => {
          const numericId = prod.id.split("/").pop();
          if (!productDiscountMap[numericId]) {
            productDiscountMap[numericId] = {
              percent: entry.percent,
              title: entry.title,
              promoType: entry.promoType,
              minRequirement: entry.minRequirement,
              handle: prod.handle,
              productTitle: prod.title,
              discounts: [],
            };
          }
          productDiscountMap[numericId].discounts.push(entry);
          if (entry.promoType === "tiered" || (productDiscountMap[numericId].promoType !== "tiered" && !["free_gift", "bogo", "buy_x_get_y"].includes(productDiscountMap[numericId].promoType))) {
            productDiscountMap[numericId].percent = entry.percent;
            productDiscountMap[numericId].title = entry.title;
            productDiscountMap[numericId].promoType = entry.promoType;
            productDiscountMap[numericId].minRequirement = entry.minRequirement;
          }
        };

        for (const p of products) {
          addEntryToMap(p, {
            percent,
            title,
            promoType,
            minRequirement: minReq,
            role: isBxgy ? "get_y" : undefined,
            ...bxgyMetaFields,
          });
        }

        if (isBxgy && (promoType === "free_gift" || promoType === "bogo" || promoType === "buy_x_get_y")) {
          if ((promoType === "free_gift" || promoType === "bogo") && percent >= 100 && products[0]?.id) {
            const giftAddMethod = (node.giftAddMeta?.value || "auto").toLowerCase();
            if (giftAddMethod !== "manual" && giftAddMethod !== "claim") {
              storefrontFreeGiftCandidates.push({
                id: String(node.id || "").split("/").pop(),
                title,
                isBogo: promoType === "bogo",
                buyType: isAmountBuy ? "amount" : "quantity",
                buyAmount: isAmountBuy ? parseFloat(auto.customerBuys?.value?.amount || "0") : 0,
                buyQty: parseInt(buyQty || "1", 10) || 1,
                isAllBuyScope,
                buyProductIds: isAllBuyScope ? [] : buyNodes.map((n) => String(n.id || "").split("/").pop()).filter(Boolean),
                giftProductId: products[0].id,
                giftNumericProductId: String(products[0].id || "").split("/").pop(),
                giftTitle: products[0].title || title,
                giftHandle: products[0].handle || "",
                giftQty: parseInt(getQty || "1", 10) || 1,
                minRequirement: minReq,
              });
            }
          }
          if (promoType === "free_gift" && isAllBuyScope) {
            globalFreeGifts.push({
              percent,
              title,
              promoType,
              minRequirement: minReq,
              role: "buy_x",
              ...bxgyMetaFields,
            });
          } else {
            const getIdSet = new Set(products.map((p) => p.id));
            for (const bp of buyNodes) {
              if (!getIdSet.has(bp.id)) {
                addEntryToMap(bp, {
                  percent,
                  title,
                  promoType,
                  minRequirement: minReq,
                  role: "buy_x",
                  ...bxgyMetaFields,
                });
              }
            }
          }
        }
      }
    }

    // Collect Code-based BXGY Checkout Free Gift offers (never render on PDP/Cart)
    for (const cNode of codeDiscounts) {
      const cDisc = cNode.codeDiscount;
      if (!cDisc || cDisc.__typename !== "DiscountCodeBxgy") continue;
      const lowerCodeTitle = (cDisc.title || "").toLowerCase();
      const cTemplateVal = (cNode.promoTemplateMeta?.value || "").toLowerCase();
      if (
        cTemplateVal === "free_gift_checkout" ||
        Boolean(cNode.checkoutExtMeta?.value) ||
        lowerCodeTitle.includes("checkout") ||
        lowerCodeTitle.includes("gift on checkout")
      ) {
        collectCheckoutGiftOffer(cNode, cDisc, true);
      }
    }

    // Sync Checkout Free Gift map ($app:checkout_gifts) and Storefront Auto-Add Gifts (omnipromo:storefront_free_gifts)
    if (shopId) {
      const checkoutGiftsMap = {};
      const storefrontFreeGifts = [];
      const giftProductGids = [
        ...new Set([
          ...checkoutGiftOffers.map((o) => o.giftProductId),
          ...storefrontFreeGiftCandidates.map((o) => o.giftProductId),
        ].filter(Boolean)),
      ];
      const giftProductMetaMap = {};
      if (giftProductGids.length > 0) {
        try {
          const gpRes = await admin.graphql(
            `#graphql
            query GetCheckoutGiftProducts($ids: [ID!]!) {
              nodes(ids: $ids) {
                ... on Product {
                  id
                  title
                  featuredImage { url }
                  variants(first: 5) {
                    nodes {
                      id
                      availableForSale
                    }
                  }
                }
              }
            }`,
            { variables: { ids: giftProductGids } }
          );
          const gpJson = await gpRes.json();
          for (const gp of gpJson.data?.nodes || []) {
            if (!gp?.id) continue;
            const availVar = (gp.variants?.nodes || []).find((v) => v.availableForSale) || gp.variants?.nodes?.[0];
            giftProductMetaMap[gp.id] = {
              variantId: availVar?.id || "",
              numericVariantId: String(availVar?.id || "").split("/").pop(),
              imageUrl: gp.featuredImage?.url || "",
              title: gp.title || "",
            };
          }
        } catch (gpErr) {
          console.warn("Failed resolving gift product variants:", gpErr.message);
        }
      }
      for (const offer of checkoutGiftOffers) {
        const resolved = giftProductMetaMap[offer.giftProductId] || {};
        checkoutGiftsMap[offer.extensionId] = {
          ...offer,
          giftVariantId: resolved.variantId || "",
          giftImageUrl: resolved.imageUrl || "",
          giftTitle: resolved.title || offer.giftTitle,
        };
      }
      for (const sf of storefrontFreeGiftCandidates) {
        const resolved = giftProductMetaMap[sf.giftProductId] || {};
        if (!resolved.numericVariantId) continue;
        storefrontFreeGifts.push({
          ...sf,
          giftVariantId: resolved.numericVariantId,
          giftTitle: resolved.title || sf.giftTitle,
        });
      }
      try {
        await admin.graphql(
          `#graphql
          mutation SyncShopCheckoutGifts($metafields: [MetafieldsSetInput!]!) {
            metafieldsSet(metafields: $metafields) {
              userErrors { field message }
            }
          }`,
          {
            variables: {
              metafields: [
                {
                  ownerId: shopId,
                  namespace: "$app",
                  key: "checkout_gifts",
                  type: "json",
                  value: JSON.stringify(checkoutGiftsMap),
                },
                {
                  ownerId: shopId,
                  namespace: "omnipromo",
                  key: "storefront_free_gifts",
                  type: "json",
                  value: JSON.stringify(storefrontFreeGifts),
                },
              ],
            },
          }
        );
      } catch (cgErr) {
        console.warn("SyncShopCheckoutGifts error:", cgErr.message);
      }
    }

    // Sort global discounts descending by percent
    globalDiscounts.sort((a, b) => b.percent - a.percent);
    const primaryGlobal = globalDiscounts[0] || null;

    if (primaryGlobal) {
      productDiscountMap["_global"] = {
        hasGlobalDiscount: true,
        percent: primaryGlobal.percent,
        title: primaryGlobal.title,
        promoType: primaryGlobal.promoType,
        minRequirement: primaryGlobal.minRequirement,
      };
      try {
        const { globalConfigPath, extConfigPath } = getThemeSyncPaths(path);
        const snippetContent = `{%- comment -%}
  OmniPromo • Global Storefront Promotion Configuration
  Auto-synced for Storewide Promotions: ${primaryGlobal.title.replace(/'/g, "\\'")} (${primaryGlobal.percent}%)
{%- endcomment -%}
`;
        if (fs.existsSync(path.dirname(globalConfigPath))) {
          fs.writeFileSync(globalConfigPath, snippetContent);
        }
        if (fs.existsSync(path.dirname(extConfigPath))) {
          fs.writeFileSync(extConfigPath, snippetContent);
        }
      } catch (err) {
        console.warn("Could not write global config liquid:", err.message);
      }

      // Sync shop global metafields (await so storefront reflects immediately)
      await syncShopGlobalDiscountMetafield(
        admin,
        primaryGlobal.percent,
        primaryGlobal.minRequirement,
        primaryGlobal.promoType,
        primaryGlobal.title,
        null,
        shopId
      ).catch((e) => console.warn("syncShopGlobalDiscountMetafield error:", e.message));
    } else {
      productDiscountMap["_global"] = {
        hasGlobalDiscount: false,
        percent: 0,
        title: "",
        promoType: "none",
        minRequirement: "",
      };

      // Explicitly clear shop global metafields so storefront PDP never shows deactivated discounts
      await syncShopGlobalDiscountMetafield(
        admin,
        0,
        "",
        "none",
        "",
        null,
        shopId
      ).catch((e) => console.warn("syncShopGlobalDiscountMetafield clear error:", e.message));

      try {
        const { globalConfigPath, extConfigPath } = getThemeSyncPaths(path);
        const snippetContent = `{%- comment -%}
  OmniPromo • Global Storefront Promotion Configuration
{%- endcomment -%}
`;
        if (fs.existsSync(path.dirname(globalConfigPath))) {
          fs.writeFileSync(globalConfigPath, snippetContent);
        }
        if (fs.existsSync(path.dirname(extConfigPath))) {
          fs.writeFileSync(extConfigPath, snippetContent);
        }
      } catch (err) {
        console.warn("Could not write global config liquid:", err.message);
      }
    }

    try {
      const { jsonPath, extAssetsPath } = getThemeSyncPaths(path);
      if (fs.existsSync(path.dirname(jsonPath))) {
        fs.writeFileSync(jsonPath, JSON.stringify(productDiscountMap, null, 2));
      }
      if (fs.existsSync(path.dirname(extAssetsPath))) {
        fs.writeFileSync(extAssetsPath, JSON.stringify(productDiscountMap, null, 2));
      }
    } catch (err) {
      console.warn("Could not write omnipromo-discounts.json:", err.message);
    }

    // Diff-based per-product tag & metafield reconciliation (awaited so Draft/Deactivate updates immediately)
    try {
      const allProducts = [];
      let hasNextPage = true;
      let cursor = null;
      let pageCount = 0;
      while (hasNextPage && pageCount < 10) {
        pageCount++;
        const prodJson = await executeShopifyGraphql(
          admin,
          `#graphql
            query GetAllProductsForReconcile($cursor: String) {
              products(first: 250, after: $cursor) {
                pageInfo {
                  hasNextPage
                  endCursor
                }
                nodes {
                  id
                  title
                  tags
                  metafields(first: 10, namespace: "custom") {
                    nodes {
                      key
                      value
                    }
                  }
                }
              }
            }
          `,
          { variables: { cursor } },
        );
        const pageNodes = prodJson.data?.products?.nodes || [];
        allProducts.push(...pageNodes);
        hasNextPage = Boolean(prodJson.data?.products?.pageInfo?.hasNextPage);
        cursor = prodJson.data?.products?.pageInfo?.endCursor || null;
      }

      const metafieldsToSet = [];
      const staleTagOps = [];

      for (const p of allProducts) {
        const pGid = p.id;
        const numericId = pGid.split("/").pop();
        const tags = p.tags || [];
        const existingMeta = {};
        for (const m of p.metafields?.nodes || []) {
          if (m?.key) existingMeta[m.key] = String(m.value ?? "");
        }

        // Reconcile tags: Remove stale tiered/combined tags if no active discount applies
        const tagsToRemove = [];
        if (tags.includes("tiered-discount") && !activeTieredProductGids.has(pGid)) {
          tagsToRemove.push("tiered-discount");
        }
        if (tags.includes("combined-discount") && !activeCombinedProductGids.has(pGid)) {
          tagsToRemove.push("combined-discount");
        }
        if (tags.includes("spend-save") && !activeCombinedProductGids.has(pGid)) {
          tagsToRemove.push("spend-save");
        }

        if (tagsToRemove.length > 0) {
          staleTagOps.push(() =>
            executeShopifyGraphql(
              admin,
              `#graphql
                mutation RemoveStaleTags($id: ID!, $tags: [String!]!) {
                  tagsRemove(id: $id, tags: $tags) {
                    userErrors { field message }
                  }
                }
              `,
              { variables: { id: pGid, tags: tagsToRemove } },
            ).catch((e) => console.warn("RemoveStaleTags error:", e.message)),
          );
        }

        let desiredEntries = [];
        const specificData = productDiscountMap[numericId];
        if (specificData) {
          const extraGlobalDiscounts = globalDiscounts.filter(
            (gd) => !specificData.discounts.some((d) => d.title === gd.title && d.promoType === gd.promoType)
          );
          const extraFreeGifts = globalFreeGifts.filter(
            (gf) => gf.getHandle !== specificData.handle && !specificData.discounts.some((d) => d.title === gf.title)
          );
          const mergedDiscounts = [...specificData.discounts, ...extraGlobalDiscounts, ...extraFreeGifts];
          let resolvedType = specificData.promoType;
          if (mergedDiscounts.some((d) => d.promoType === "tiered")) {
            resolvedType = "tiered";
          } else if (mergedDiscounts.some((d) => d.promoType === "combined")) {
            resolvedType = "combined";
          }
          const primaryPercent =
            primaryGlobal &&
            specificData.promoType === "order" &&
            primaryGlobal.percent > specificData.percent
              ? primaryGlobal.percent
              : specificData.percent;
          const primaryTitle =
            primaryGlobal &&
            specificData.promoType === "order" &&
            primaryGlobal.percent > specificData.percent
              ? primaryGlobal.title
              : specificData.title;
          desiredEntries = [
            { ownerId: pGid, namespace: "custom", key: "discount_percent", type: "number_integer", value: String(primaryPercent) },
            { ownerId: pGid, namespace: "custom", key: "discount_min_spend", type: "single_line_text_field", value: specificData.minRequirement || "Tanpa minimal" },
            { ownerId: pGid, namespace: "custom", key: "discount_promo_type", type: "single_line_text_field", value: resolvedType },
            { ownerId: pGid, namespace: "custom", key: "discount_title", type: "single_line_text_field", value: primaryTitle },
            { ownerId: pGid, namespace: "custom", key: "discount_mode", type: "single_line_text_field", value: "live" },
            { ownerId: pGid, namespace: "custom", key: "discount_list", type: "json", value: JSON.stringify(mergedDiscounts) },
          ];
        } else if (primaryGlobal) {
          const mergedGlobalList = [...globalDiscounts, ...globalFreeGifts];
          desiredEntries = [
            { ownerId: pGid, namespace: "custom", key: "discount_percent", type: "number_integer", value: String(primaryGlobal.percent) },
            { ownerId: pGid, namespace: "custom", key: "discount_min_spend", type: "single_line_text_field", value: primaryGlobal.minRequirement || "Tanpa minimal" },
            { ownerId: pGid, namespace: "custom", key: "discount_promo_type", type: "single_line_text_field", value: primaryGlobal.promoType || "order" },
            { ownerId: pGid, namespace: "custom", key: "discount_title", type: "single_line_text_field", value: primaryGlobal.title },
            { ownerId: pGid, namespace: "custom", key: "discount_mode", type: "single_line_text_field", value: "live" },
            { ownerId: pGid, namespace: "custom", key: "discount_list", type: "json", value: JSON.stringify(mergedGlobalList) },
          ];
        } else if (globalFreeGifts.length > 0) {
          const primaryFreeGift = globalFreeGifts[0];
          desiredEntries = [
            { ownerId: pGid, namespace: "custom", key: "discount_percent", type: "number_integer", value: String(primaryFreeGift.percent) },
            { ownerId: pGid, namespace: "custom", key: "discount_min_spend", type: "single_line_text_field", value: primaryFreeGift.minRequirement || "Tanpa minimal" },
            { ownerId: pGid, namespace: "custom", key: "discount_promo_type", type: "single_line_text_field", value: "free_gift" },
            { ownerId: pGid, namespace: "custom", key: "discount_title", type: "single_line_text_field", value: primaryFreeGift.title },
            { ownerId: pGid, namespace: "custom", key: "discount_mode", type: "single_line_text_field", value: "live" },
            { ownerId: pGid, namespace: "custom", key: "discount_list", type: "json", value: JSON.stringify(globalFreeGifts) },
          ];
        } else {
          desiredEntries = [
            { ownerId: pGid, namespace: "custom", key: "discount_percent", type: "number_integer", value: "0" },
            { ownerId: pGid, namespace: "custom", key: "discount_min_spend", type: "single_line_text_field", value: "-" },
            { ownerId: pGid, namespace: "custom", key: "discount_promo_type", type: "single_line_text_field", value: "none" },
            { ownerId: pGid, namespace: "custom", key: "discount_title", type: "single_line_text_field", value: "-" },
            { ownerId: pGid, namespace: "custom", key: "discount_mode", type: "single_line_text_field", value: "disabled" },
            { ownerId: pGid, namespace: "custom", key: "discount_list", type: "json", value: "[]" },
          ];
        }

        for (const entry of desiredEntries) {
          if (existingMeta[entry.key] !== entry.value) {
            metafieldsToSet.push(entry);
          }
        }
      }

      if (staleTagOps.length > 0) {
        await runWithConcurrency(staleTagOps, 4, (task) => task());
      }

      if (metafieldsToSet.length > 0) {
        const setMutation = `#graphql
          mutation SetMetafields($metafields: [MetafieldsSetInput!]!) {
            metafieldsSet(metafields: $metafields) {
              metafields {
                id
                key
                value
              }
              userErrors {
                field
                message
              }
            }
          }
        `;

        const chunks = [];
        for (let i = 0; i < metafieldsToSet.length; i += 25) {
          chunks.push(metafieldsToSet.slice(i, i + 25));
        }
        await runWithConcurrency(chunks, 4, async (chunk) => {
          try {
            const rJson = await executeShopifyGraphql(admin, setMutation, {
              variables: { metafields: chunk },
            });
            if (rJson.errors?.length) {
              console.warn("metafieldsSet graphql errors:", rJson.errors.map((e) => e.message).join("; "));
            }
            if (rJson.data?.metafieldsSet?.userErrors?.length) {
              console.warn("metafieldsSet userErrors:", rJson.data.metafieldsSet.userErrors);
            }
          } catch (e) {
            console.warn("metafieldsSet batch error:", e.message);
          }
        });
      }
    } catch (reconcileErr) {
      console.warn("Product metafield reconcile warning:", reconcileErr.message);
    }
  } catch (syncErr) {
    console.error("syncAllDiscountsToStorefront error:", syncErr);
  }
}

/**
 * Generates unique redeem codes and persists them to a Shopify Code Discount
 * via Shopify Admin GraphQL `discountRedeemCodeBulkAdd` in 250-code chunks.
 */
export async function bulkAddShopifyRedeemCodes(admin, formData) {
  const discountId = formData.get("discountId")?.toString()?.trim() || "";
  if (!discountId || !discountId.startsWith("gid://shopify/DiscountCodeNode/")) {
    return { error: "Pilih dulu target Discount Code yang aktif pada kolom Discount!" };
  }
  const count = Math.max(1, Math.min(parseInt(formData.get("count")?.toString() || "10", 10) || 10, 1000));
  const prefix = formData.get("prefix")?.toString().trim().toUpperCase() || "";
  const suffix = formData.get("suffix")?.toString().trim().toUpperCase() || "";
  const length = Math.max(parseInt(formData.get("length")?.toString() || "8", 10) || 8, 4);
  const charsetName = formData.get("charset")?.toString() || "Alphanumeric (A-Z, 0-9)";
  const discountTitle = formData.get("discountTitle")?.toString() || "Promo Campaign";

  let characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  if (charsetName.includes("Alphabetical")) characters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  else if (charsetName.includes("Numeric")) characters = "0123456789";

  const codeSet = new Set();
  let guard = 0;
  while (codeSet.size < count && guard < count * 10) {
    guard++;
    let randPart = "";
    for (let j = 0; j < length; j++) {
      randPart += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    codeSet.add(`${prefix}${randPart}${suffix}`);
  }
  const generatedCodes = [...codeSet];

  try {
    const bulkCreationIds = [];
    for (let i = 0; i < generatedCodes.length; i += 250) {
      const chunk = generatedCodes.slice(i, i + 250).map((c) => ({ code: c }));
      const bulkRes = await admin.graphql(
        `#graphql
        mutation BulkAddRedeemCodes($discountId: ID!, $codes: [DiscountRedeemCodeInput!]!) {
          discountRedeemCodeBulkAdd(discountId: $discountId, codes: $codes) {
            bulkCreation {
              id
              done
              codesCount
              importedCount
              failedCount
            }
            userErrors {
              field
              message
              code
            }
          }
        }`,
        { variables: { discountId, codes: chunk } }
      );
      const bulkJson = await bulkRes.json();
      const uErrs = bulkJson.errors || bulkJson.data?.discountRedeemCodeBulkAdd?.userErrors || [];
      if (uErrs.length > 0) {
        return { error: "Gagal menyimpan kode ke Shopify: " + uErrs[0].message };
      }
      const jobId = bulkJson.data?.discountRedeemCodeBulkAdd?.bulkCreation?.id;
      if (jobId) bulkCreationIds.push(jobId);
    }

    return {
      success: true,
      actionType: "GENERATE_BULK_CODES",
      discountId,
      discountTitle,
      count: generatedCodes.length,
      codes: generatedCodes,
      bulkCreationIds,
    };
  } catch (bulkErr) {
    return { error: "Gagal memanggil API Bulk Codes Shopify: " + bulkErr.message };
  }
}

const activatedValidationShops = new BoundedTtlCache({
  ttlMs: 6 * 60 * 60 * 1000,
  maxEntries: 500,
});

/**
 * Ensures the app's `channel-validator` Cart & Checkout Validation function
 * is registered and enabled on the merchant's store (`Settings -> Checkout -> Checkout rules`).
 */
export async function ensureChannelValidatorActive(admin, shopKey = "") {
  if (shopKey && activatedValidationShops.has(shopKey)) {
    return { active: true, cached: true };
  }

  try {
    const listJson = await executeShopifyGraphql(
      admin,
      `#graphql
      query AppValidations {
        validations(first: 20) {
          nodes {
            id
            title
            enabled
            blockOnFailure
            shopifyFunction {
              id
              apiType
            }
          }
        }
      }`,
    );
    const nodes = listJson?.data?.validations?.nodes || [];
    const existing = nodes.find(
      (n) =>
        n?.shopifyFunction?.apiType === "cart_checkout_validation" ||
        String(n?.title || "").toLowerCase().includes("omnipromo")
    );

    if (existing) {
      if (existing.enabled) {
        if (shopKey) activatedValidationShops.set(shopKey, true);
        return { active: true, id: existing.id };
      }
      const updJson = await executeShopifyGraphql(
        admin,
        `#graphql
        mutation ValidationUpdate($id: ID!, $validation: ValidationUpdateInput!) {
          validationUpdate(id: $id, validation: $validation) {
            validation {
              id
              enabled
              blockOnFailure
            }
            userErrors {
              field
              message
              code
            }
          }
        }`,
        {
          variables: {
            id: existing.id,
            validation: {
              enable: true,
              blockOnFailure: false,
            },
          },
        },
      );
      const updated = updJson?.data?.validationUpdate?.validation;
      if (updated?.enabled) {
        if (shopKey) activatedValidationShops.set(shopKey, true);
        return { active: true, id: updated.id };
      }
      return {
        active: false,
        error: updJson?.data?.validationUpdate?.userErrors?.[0]?.message || "Failed to enable validation",
      };
    }

    const createJson = await executeShopifyGraphql(
      admin,
      `#graphql
      mutation ValidationCreate($validation: ValidationCreateInput!) {
        validationCreate(validation: $validation) {
          validation {
            id
            title
            enabled
            blockOnFailure
          }
          userErrors {
            field
            message
            code
          }
        }
      }`,
      {
        variables: {
          validation: {
            functionHandle: "channel-validator",
            title: "OmniPromo Channel Validator",
            enable: true,
            blockOnFailure: false,
          },
        },
      },
    );
    const created = createJson?.data?.validationCreate?.validation;
    if (created?.id && created?.enabled) {
      if (shopKey) activatedValidationShops.set(shopKey, true);
      return { active: true, id: created.id };
    }
    return {
      active: false,
      error: createJson?.data?.validationCreate?.userErrors?.[0]?.message || "Failed to create validation",
    };
  } catch (err) {
    console.warn("ensureChannelValidatorActive warning:", err?.message || err);
    return { active: false, error: err?.message || "Unknown validation error" };
  }
}
