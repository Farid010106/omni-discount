import { stripPromoChannelPrefix } from "./promoHelpers";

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

let cachedGlobalShopId = null;

// Helper to sync global storefront discount to Shop Metafields (so PDPs and Cart Drawer inherit it)
export async function syncShopGlobalDiscountMetafield(admin, percent, minSpendStr, promoType, promoTitle, milestonesJson) {
  try {
    let shopId = cachedGlobalShopId;
    if (!shopId) {
      const shopRes = await admin.graphql(`{ shop { id } }`);
      const shopData = await shopRes.json();
      shopId = shopData.data?.shop?.id;
      if (shopId) cachedGlobalShopId = shopId;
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

// Helper to sync discount to all eligible products in the store when "All Products" is chosen
async function syncAllProductsDiscountMetafield(admin, percent, minSpendStr, promoType, promoTitle, milestonesJson) {
  try {
    const res = await admin.graphql(
      `#graphql
        query GetAllProductsForDiscount {
          products(first: 250) {
            nodes {
              id
            }
          }
        }
      `
    );
    const data = await res.json();
    const allProducts = data.data?.products?.nodes || [];
    const targetGids = allProducts.map((p) => p.id);

    if (targetGids.length > 0) {
      // Chunk into batches of 25 to respect Shopify limits
      for (let i = 0; i < targetGids.length; i += 25) {
        const batch = targetGids.slice(i, i + 25);
        await syncProductDiscountMetafield(admin, batch, percent, minSpendStr, promoType, promoTitle, milestonesJson);
      }
    }
  } catch (err) {
    console.warn("Sync all products discount error:", err);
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
        automaticDiscountNodes(first: 50, reverse: true) {
          nodes {
            id
            metafield(namespace: "custom", key: "discount_mode") {
              value
            }
            channelMeta: metafield(namespace: "custom", key: "channel") {
              value
            }
            automaticDiscount {
              __typename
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
      }
    `;

    const res = await admin.graphql(query);
    const json = await res.json();
    const discounts = json.data?.automaticDiscountNodes?.nodes || [];

    if (optimisticDiscount && optimisticDiscount.id) {
      const exists = discounts.some((d) => d.id === optimisticDiscount.id);
      if (!exists) {
        discounts.unshift(optimisticDiscount);
      }
    }

    const activeTieredProductGids = new Set();
    const activeCombinedProductGids = new Set();
    const productDiscountMap = {};
    const globalDiscounts = [];

    for (const node of discounts) {
      const auto = node.automaticDiscount;
      if (!auto) continue;
      const effectiveStatus = (statusOverride && statusOverride.id === node.id)
        ? statusOverride.status
        : auto.status;
      if (effectiveStatus !== "ACTIVE") continue;

      // Draft (not ACTIVE) or Test Mode (mode === "test") must NEVER appear on live storefront!
      const discountMode = (modeOverride && modeOverride.id === node.id)
        ? modeOverride.mode
        : (node.metafield?.value || "live");
      if (discountMode === "test") continue;

      let percent = 0;
      if (auto.customerGets?.value?.percentage) {
        percent = Math.round(auto.customerGets.value.percentage * 100);
      } else if (auto.customerGets?.value?.effect?.percentage) {
        percent = Math.round(auto.customerGets.value.effect.percentage * 100);
      } else if (auto.customerGets?.value?.amount) {
        percent = parseInt(auto.customerGets.value.amount.amount, 10);
      }

      let minReq = "";
      if (auto.minimumRequirement?.greaterThanOrEqualToSubtotal) {
        const num = parseInt(auto.minimumRequirement.greaterThanOrEqualToSubtotal.amount);
        minReq = "Rp " + num.toLocaleString("id-ID");
      } else if (auto.minimumRequirement?.greaterThanOrEqualToQuantity) {
        minReq = auto.minimumRequirement.greaterThanOrEqualToQuantity + " item";
      } else if (auto.customerBuys?.value?.amount) {
        const num = parseFloat(auto.customerBuys.value.amount);
        minReq = "$" + num.toLocaleString("en-US");
      } else if (auto.customerBuys?.value?.quantity) {
        minReq = auto.customerBuys.value.quantity + " item";
      }

      const title = auto.title.replace(/\[.*?\]\s*/g, "").replace(/ - American Tourister/g, "").trim();

      let promoType = "order";
      const lowerTitle = title.toLowerCase();
      if (lowerTitle.includes("tiered") || lowerTitle.includes("beli banyak") || auto.minimumRequirement?.greaterThanOrEqualToQuantity) {
        promoType = "tiered";
      } else if (lowerTitle.includes("combined") || lowerTitle.includes("milestone")) {
        promoType = "combined";
      } else if (lowerTitle.includes("shipping") || lowerTitle.includes("ongkir")) {
        promoType = "shipping";
      }

      const isAllItems = auto.customerGets?.items?.allItems === true;
      const products = auto.customerGets?.items?.products?.nodes || [];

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

        for (const p of products) {
          const numericId = p.id.split("/").pop();
          if (!productDiscountMap[numericId]) {
            productDiscountMap[numericId] = {
              percent,
              title,
              promoType,
              minRequirement: minReq,
              handle: p.handle,
              productTitle: p.title,
              discounts: [],
            };
          }
          productDiscountMap[numericId].discounts.push({
            percent,
            title,
            promoType,
            minRequirement: minReq,
          });
          if (promoType === "tiered" || productDiscountMap[numericId].promoType !== "tiered") {
            productDiscountMap[numericId].percent = percent;
            productDiscountMap[numericId].title = title;
            productDiscountMap[numericId].promoType = promoType;
            productDiscountMap[numericId].minRequirement = minReq;
          }
        }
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
        primaryGlobal.title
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
        ""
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

    // Run heavy per-product tag & metafield reconciliation in background so UI responds in <1s
    // (Shop global metafields & local theme assets/snippets above are already updated synchronously)
    (async () => {
      try {
        const allProducts = [];
        let hasNextPage = true;
        let cursor = null;
        let pageCount = 0;
        while (hasNextPage && pageCount < 10) {
          pageCount++;
          const prodRes = await admin.graphql(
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
                  }
                }
              }
            `,
            { variables: { cursor } }
          );
          const prodJson = await prodRes.json();
          const pageNodes = prodJson.data?.products?.nodes || [];
          allProducts.push(...pageNodes);
          hasNextPage = Boolean(prodJson.data?.products?.pageInfo?.hasNextPage);
          cursor = prodJson.data?.products?.pageInfo?.endCursor || null;
        }

        const metafieldsToSet = [];

        for (const p of allProducts) {
          const pGid = p.id;
          const numericId = pGid.split("/").pop();
          const tags = p.tags || [];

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
            admin.graphql(
              `#graphql
                mutation RemoveStaleTags($id: ID!, $tags: [String!]!) {
                  tagsRemove(id: $id, tags: $tags) {
                    userErrors { field message }
                  }
                }
              `,
              { variables: { id: pGid, tags: tagsToRemove } }
            ).catch((e) => console.warn("RemoveStaleTags error:", e.message));
          }

          // Reconcile metafields
          const specificData = productDiscountMap[numericId];
          if (specificData) {
            let resolvedType = specificData.promoType;
            if (specificData.discounts.some((d) => d.promoType === "tiered")) {
              resolvedType = "tiered";
            } else if (specificData.discounts.some((d) => d.promoType === "combined")) {
              resolvedType = "combined";
            }
            metafieldsToSet.push(
              { ownerId: pGid, namespace: "custom", key: "discount_percent", type: "number_integer", value: String(specificData.percent) },
              { ownerId: pGid, namespace: "custom", key: "discount_min_spend", type: "single_line_text_field", value: specificData.minRequirement || "Tanpa minimal" },
              { ownerId: pGid, namespace: "custom", key: "discount_promo_type", type: "single_line_text_field", value: resolvedType },
              { ownerId: pGid, namespace: "custom", key: "discount_title", type: "single_line_text_field", value: specificData.title },
              { ownerId: pGid, namespace: "custom", key: "discount_mode", type: "single_line_text_field", value: "live" },
              { ownerId: pGid, namespace: "custom", key: "discount_list", type: "json", value: JSON.stringify(specificData.discounts) }
            );
          } else if (primaryGlobal) {
            metafieldsToSet.push(
              { ownerId: pGid, namespace: "custom", key: "discount_percent", type: "number_integer", value: String(primaryGlobal.percent) },
              { ownerId: pGid, namespace: "custom", key: "discount_min_spend", type: "single_line_text_field", value: primaryGlobal.minRequirement || "Tanpa minimal" },
              { ownerId: pGid, namespace: "custom", key: "discount_promo_type", type: "single_line_text_field", value: primaryGlobal.promoType || "order" },
              { ownerId: pGid, namespace: "custom", key: "discount_title", type: "single_line_text_field", value: primaryGlobal.title },
              { ownerId: pGid, namespace: "custom", key: "discount_mode", type: "single_line_text_field", value: "live" },
              { ownerId: pGid, namespace: "custom", key: "discount_list", type: "json", value: JSON.stringify(globalDiscounts) }
            );
          } else {
            // No discounts active
            metafieldsToSet.push(
              { ownerId: pGid, namespace: "custom", key: "discount_percent", type: "number_integer", value: "0" },
              { ownerId: pGid, namespace: "custom", key: "discount_min_spend", type: "single_line_text_field", value: "-" },
              { ownerId: pGid, namespace: "custom", key: "discount_promo_type", type: "single_line_text_field", value: "none" },
              { ownerId: pGid, namespace: "custom", key: "discount_title", type: "single_line_text_field", value: "-" },
              { ownerId: pGid, namespace: "custom", key: "discount_mode", type: "single_line_text_field", value: "disabled" },
              { ownerId: pGid, namespace: "custom", key: "discount_list", type: "json", value: "[]" }
            );
          }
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
          const runChunkWithRetry = async (chunk, attempt = 1) => {
            try {
              const r = await admin.graphql(setMutation, { variables: { metafields: chunk } });
              const rJson = await r.json();
              const throttled = (rJson.errors || []).some((err) => err?.extensions?.code === "THROTTLED");
              if (throttled && attempt < 4) {
                await new Promise((res) => setTimeout(res, 600 * attempt));
                return runChunkWithRetry(chunk, attempt + 1);
              }
              if (rJson.errors?.length) {
                console.warn("metafieldsSet graphql errors:", rJson.errors.map((e) => e.message).join("; "));
              }
              if (rJson.data?.metafieldsSet?.userErrors?.length) {
                console.warn("metafieldsSet userErrors:", rJson.data.metafieldsSet.userErrors);
              }
            } catch (e) {
              if (attempt < 3) {
                await new Promise((res) => setTimeout(res, 500 * attempt));
                return runChunkWithRetry(chunk, attempt + 1);
              }
              console.warn("metafieldsSet batch error:", e.message);
            }
          };
          for (let i = 0; i < chunks.length; i += 4) {
            const parallelBatch = chunks.slice(i, i + 4);
            await Promise.all(parallelBatch.map((chunk) => runChunkWithRetry(chunk)));
          }
        }
      } catch (bgReconcileErr) {
        console.warn("Background product metafield reconcile warning:", bgReconcileErr.message);
      }
    })();
  } catch (syncErr) {
    console.error("syncAllDiscountsToStorefront error:", syncErr);
  }
}
