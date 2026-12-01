import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

async function main() {
  const prisma = new PrismaClient();
  const session = (await prisma.session.findMany())[0];

  const query = `
    query GetActiveDiscounts {
      automaticDiscountNodes(first: 50, reverse: true) {
        nodes {
          id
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
                    products(first: 50) {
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
          }
        }
      }
    }
  `;

  const res = await fetch(`https://${session.shop}/admin/api/2025-01/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': session.accessToken
    },
    body: JSON.stringify({ query })
  });
  const json = await res.json();
  const discounts = json.data?.automaticDiscountNodes?.nodes || [];

  const productDiscountMap = {};
  const metafieldsToSet = [];

  for (const node of discounts) {
    const auto = node.automaticDiscount;
    if (!auto || auto.status !== 'ACTIVE') continue;

    let percent = 0;
    if (auto.customerGets?.value?.percentage) {
      percent = Math.round(auto.customerGets.value.percentage * 100);
    }

    let minReq = '';
    if (auto.minimumRequirement?.greaterThanOrEqualToSubtotal) {
      const num = parseInt(auto.minimumRequirement.greaterThanOrEqualToSubtotal.amount);
      minReq = 'Rp ' + num.toLocaleString('id-ID');
    } else if (auto.minimumRequirement?.greaterThanOrEqualToQuantity) {
      minReq = auto.minimumRequirement.greaterThanOrEqualToQuantity + ' item';
    }

    const title = auto.title.replace(/\[.*?\]\s*/g, '').replace(/ - American Tourister/g, '').trim();

    let promoType = 'order';
    const lowerTitle = title.toLowerCase();
    if (lowerTitle.includes('tiered') || lowerTitle.includes('beli banyak') || auto.minimumRequirement?.greaterThanOrEqualToQuantity) {
      promoType = 'tiered';
    } else if (lowerTitle.includes('combined') || lowerTitle.includes('milestone')) {
      promoType = 'combined';
    } else if (lowerTitle.includes('shipping') || lowerTitle.includes('ongkir')) {
      promoType = 'shipping';
    }

    const products = auto.customerGets?.items?.products?.nodes || [];
    if (auto.customerGets?.items?.allItems === true) {
      productDiscountMap["_global"] = {
        hasGlobalDiscount: true,
        percent,
        title,
        promoType,
        minRequirement: minReq
      };
      try {
        const globalConfigPath = path.resolve('../snippets/omnipromo-global-config.liquid');
        const snippetContent = `{%- comment -%}
  OmniPromo • Global Storefront Promotion Configuration
  Auto-synced for Storewide (All Products) Promotions
{%- endcomment -%}
{%- liquid
  assign omnipromo_global_has_promo = true
  assign omnipromo_global_type = '${promoType}'
  assign omnipromo_global_title = '${title.replace(/'/g, "\\'")}'
  assign omnipromo_global_min_spend = '${minReq || "Rp 500.000"}'
  assign omnipromo_global_percent = ${percent || 20}
-%}
`;
        fs.writeFileSync(globalConfigPath, snippetContent);
        console.log('Updated snippets/omnipromo-global-config.liquid with global promo');
      } catch (err) {
        console.warn('Could not write global config liquid:', err.message);
      }
    }

    for (const p of products) {
      const numericId = p.id.split('/').pop();
      if (!productDiscountMap[numericId]) {
        productDiscountMap[numericId] = {
          percent,
          title,
          promoType,
          minRequirement: minReq,
          handle: p.handle,
          productTitle: p.title,
          discounts: []
        };
      }
      productDiscountMap[numericId].discounts.push({
        percent,
        title,
        promoType,
        minRequirement: minReq
      });
      // Tiered discount always takes precedence as the primary promo type
      if (promoType === 'tiered' || productDiscountMap[numericId].promoType !== 'tiered') {
        productDiscountMap[numericId].percent = percent;
        productDiscountMap[numericId].title = title;
        productDiscountMap[numericId].promoType = promoType;
        productDiscountMap[numericId].minRequirement = minReq;
      }
    }
  }

  // Include global discount only for products that do NOT have a specific Tiered or Combined discount
  if (productDiscountMap["_global"]) {
    const g = productDiscountMap["_global"];
    for (const [numericId, pData] of Object.entries(productDiscountMap)) {
      if (numericId === '_global') continue;
      // Do NOT push global order discount into products that already have a specific Tiered or Combined discount
      if (pData.promoType === 'tiered' || pData.promoType === 'combined') {
        continue;
      }
      const exists = pData.discounts.some(d => d.percent === g.percent);
      if (!exists) {
        pData.discounts.push({
          percent: g.percent,
          title: g.title,
          promoType: g.promoType,
          minRequirement: g.minRequirement
        });
      }
    }
  }

  // Now create metafields for each product (including discount_list JSON and combined promo types)
  for (const [numericId, pData] of Object.entries(productDiscountMap)) {
    if (numericId === '_global') continue;
    const pGid = `gid://shopify/Product/${numericId}`;
    
    // Primary promo type is explicitly tiered if any discount is tiered
    let resolvedPromoType = pData.promoType;
    if (pData.discounts.some(d => d.promoType === 'tiered')) {
      resolvedPromoType = 'tiered';
    } else if (pData.discounts.some(d => d.promoType === 'combined')) {
      resolvedPromoType = 'combined';
    }

    metafieldsToSet.push({
      ownerId: pGid,
      namespace: 'custom',
      key: 'discount_percent',
      type: 'number_integer',
      value: String(pData.percent)
    });

    metafieldsToSet.push({
      ownerId: pGid,
      namespace: 'custom',
      key: 'discount_min_spend',
      type: 'single_line_text_field',
      value: pData.minRequirement || 'Tanpa minimal'
    });

    metafieldsToSet.push({
      ownerId: pGid,
      namespace: 'custom',
      key: 'discount_promo_type',
      type: 'single_line_text_field',
      value: resolvedPromoType
    });

    metafieldsToSet.push({
      ownerId: pGid,
      namespace: 'custom',
      key: 'discount_title',
      type: 'single_line_text_field',
      value: pData.title
    });

    metafieldsToSet.push({
      ownerId: pGid,
      namespace: 'custom',
      key: 'discount_mode',
      type: 'single_line_text_field',
      value: 'live'
    });

    if (pData.discounts && pData.discounts.length > 0) {
      metafieldsToSet.push({
        ownerId: pGid,
        namespace: 'custom',
        key: 'discount_list',
        type: 'json',
        value: JSON.stringify(pData.discounts)
      });
    }
  }

  console.log('Product Discount Map:', productDiscountMap);

  // Write to assets/omnipromo-discounts.json in the theme
  const themeAssetsDir = path.resolve('../assets');
  const jsonPath = path.join(themeAssetsDir, 'omnipromo-discounts.json');
  fs.writeFileSync(jsonPath, JSON.stringify(productDiscountMap, null, 2));
  console.log('Saved to', jsonPath);

  // Set metafields on Shopify products
  if (metafieldsToSet.length > 0) {
    const setMutation = `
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

    // Batch into chunks of 20 to avoid Shopify's 25 metafields limit per mutation
    for (let i = 0; i < metafieldsToSet.length; i += 20) {
      const chunk = metafieldsToSet.slice(i, i + 20);
      const setRes = await fetch(`https://${session.shop}/admin/api/2025-01/graphql.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': session.accessToken
        },
        body: JSON.stringify({
          query: setMutation,
          variables: { metafields: chunk }
        })
      });
      const setJson = await setRes.json();
      console.log(`MetafieldsSet chunk ${i / 20 + 1} result:`, JSON.stringify(setJson.data?.metafieldsSet, null, 2));
    }
  }

  // Add tiered-discount tags to tiered products
  for (const [numericId, info] of Object.entries(productDiscountMap)) {
    const gid = `gid://shopify/Product/${numericId}`;
    if (info.promoType === 'tiered') {
      const tagRes = await fetch(`https://${session.shop}/admin/api/2025-01/graphql.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': session.accessToken
        },
        body: JSON.stringify({
          query: `
            mutation TagTieredProduct($id: ID!, $tags: [String!]!) {
              tagsAdd(id: $id, tags: $tags) {
                userErrors { field message }
              }
            }
          `,
          variables: { id: gid, tags: ['tiered-discount'] }
        })
      });
      const tagJson = await tagRes.json();
      console.log(`Tagged ${numericId} with tiered-discount:`, tagJson.data?.tagsAdd);
    } else if (info.promoType === 'combined') {
      const tagRes = await fetch(`https://${session.shop}/admin/api/2025-01/graphql.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': session.accessToken
        },
        body: JSON.stringify({
          query: `
            mutation TagCombinedProduct($id: ID!, $tags: [String!]!) {
              tagsAdd(id: $id, tags: $tags) {
                userErrors { field message }
              }
            }
          `,
          variables: { id: gid, tags: ['combined-discount', 'spend-save'] }
        })
      });
      const tagJson = await tagRes.json();
      console.log(`Tagged ${numericId} with combined-discount:`, tagJson.data?.tagsAdd);
    }
  }

  await prisma.$disconnect();
}

main().catch(console.error);
