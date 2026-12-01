import fs from "fs";

const filePath = "c:/Users/Muhammad Farid Zacky/OneDrive - PT. GTech Digital Asia/Desktop/American Tourister/at-channel-discounts/app/routes/app._index.jsx";
let content = fs.readFileSync(filePath, "utf8");

// 1. UPDATE LOADER TO QUERY BOTH CODE AND AUTOMATIC DISCOUNTS
const oldLoaderStart = `export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);

  const query = \`#graphql
    query GetProductsAndDiscounts {`;

const oldLoaderEnd = `  return { products, discounts, shop };
};`;

const newLoader = `export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);

  const query = \`#graphql
    query GetProductsAndDiscounts {
      shop {
        name
        currencyCode
        myshopifyDomain
      }
      products(first: 50) {
        nodes {
          id
          title
          handle
          featuredImage {
            url
          }
          variants(first: 1) {
            nodes {
              id
              price
            }
          }
        }
      }
      codeDiscountNodes(first: 50, reverse: true) {
        nodes {
          id
          codeDiscount {
            ... on DiscountCodeBasic {
              title
              status
              startsAt
              endsAt
              asyncUsageCount
              codes(first: 1) {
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
                    products(first: 10) {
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
      automaticDiscountNodes(first: 50, reverse: true) {
        nodes {
          id
          automaticDiscount {
            ... on DiscountAutomaticBasic {
              title
              status
              startsAt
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
                    products(first: 10) {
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
  \`;

  let products = [];
  let discounts = [];
  let shop = { name: "American Tourister", currencyCode: "IDR", myshopifyDomain: "" };

  try {
    const response = await admin.graphql(query);
    const data = await response.json();
    if (data.data) {
      shop = data.data.shop || shop;
      products = (data.data.products?.nodes || []).map((p) => ({
        id: p.id,
        title: p.title,
        handle: p.handle,
        imageUrl: p.featuredImage?.url || null,
        price: p.variants?.nodes?.[0]?.price || "0",
      }));

      // Parse Code Discounts
      const codeDiscounts = (data.data.codeDiscountNodes?.nodes || [])
        .filter((node) => node.codeDiscount)
        .map((node) => {
          const disc = node.codeDiscount;
          const codeNode = disc.codes?.nodes?.[0];
          const rawTitle = disc.title || "";

          let channel = "all";
          if (rawTitle.includes("Mobile App") || rawTitle.includes("mobile") || rawTitle.includes("MOBILE")) {
            channel = "mobile";
          } else if (rawTitle.includes("Web Only") || rawTitle.includes("website") || rawTitle.includes("web")) {
            channel = "web";
          }

          let valueText = "Diskon";
          let discountType = "percentage";
          if (disc.customerGets?.value?.percentage) {
            discountType = "percentage";
            valueText = \`\${Math.round(disc.customerGets.value.percentage * 100)}% OFF\`;
          } else if (disc.customerGets?.value?.amount?.amount) {
            discountType = "fixed";
            const amt = parseFloat(disc.customerGets.value.amount.amount).toLocaleString("id-ID");
            valueText = \`Rp \${amt} OFF\`;
          }

          let targetProducts = [];
          let isAllItems = true;
          if (disc.customerGets?.items?.products?.nodes?.length) {
            isAllItems = false;
            targetProducts = disc.customerGets.items.products.nodes.map((p) => p.title);
          }

          return {
            id: node.id,
            isAutomatic: false,
            code: codeNode?.code || "NO_CODE",
            title: rawTitle,
            cleanTitle: rawTitle.replace(/^\\[.*?\\\\\\]\\s*/, "").replace(/^\\\\[.*?\\\\\\]\\s*/, "").replace(/^\[.*?\]\s*/, ""),
            channel: channel,
            value: valueText,
            discountType: discountType,
            isAllItems: isAllItems,
            targetProducts: targetProducts,
            status: disc.status,
            redeemed: disc.asyncUsageCount || 0,
            startsAt: disc.startsAt ? new Date(disc.startsAt).toLocaleDateString("id-ID") : "-",
          };
        });

      // Parse Automatic Discounts
      const autoDiscounts = (data.data.automaticDiscountNodes?.nodes || [])
        .filter((node) => node.automaticDiscount)
        .map((node) => {
          const disc = node.automaticDiscount;
          const rawTitle = disc.title || "";

          let channel = "all";
          if (rawTitle.includes("Mobile App") || rawTitle.includes("mobile") || rawTitle.includes("MOBILE")) {
            channel = "mobile";
          } else if (rawTitle.includes("Web Only") || rawTitle.includes("website") || rawTitle.includes("web")) {
            channel = "web";
          }

          let valueText = "Diskon";
          let discountType = "percentage";
          if (disc.customerGets?.value?.percentage) {
            discountType = "percentage";
            valueText = \`\${Math.round(disc.customerGets.value.percentage * 100)}% OFF\`;
          } else if (disc.customerGets?.value?.amount?.amount) {
            discountType = "fixed";
            const amt = parseFloat(disc.customerGets.value.amount.amount).toLocaleString("id-ID");
            valueText = \`Rp \${amt} OFF\`;
          }

          let targetProducts = [];
          let isAllItems = true;
          if (disc.customerGets?.items?.products?.nodes?.length) {
            isAllItems = false;
            targetProducts = disc.customerGets.items.products.nodes.map((p) => p.title);
          }

          return {
            id: node.id,
            isAutomatic: true,
            code: "⚡ Otomatis",
            title: rawTitle,
            cleanTitle: rawTitle.replace(/^\\[.*?\\\\\\]\\s*/, "").replace(/^\\\\[.*?\\\\\\]\\s*/, "").replace(/^\[.*?\]\s*/, ""),
            channel: channel,
            value: valueText,
            discountType: discountType,
            isAllItems: isAllItems,
            targetProducts: targetProducts,
            status: disc.status,
            redeemed: disc.asyncUsageCount || 0,
            startsAt: disc.startsAt ? new Date(disc.startsAt).toLocaleDateString("id-ID") : "-",
          };
        });

      discounts = [...autoDiscounts, ...codeDiscounts];
    }
  } catch (err) {
    console.error("Failed to load products or discounts:", err);
  }

  return { products, discounts, shop };
};`;

const loaderStartIdx = content.indexOf(oldLoaderStart);
const loaderEndIdx = content.indexOf(oldLoaderEnd);

if (loaderStartIdx !== -1 && loaderEndIdx !== -1) {
  content = content.slice(0, loaderStartIdx) + newLoader + content.slice(loaderEndIdx + oldLoaderEnd.length);
  console.log("Loader replaced successfully with both code & auto discounts!");
} else {
  console.error("Could not find loader boundaries!");
}

// 2. UPDATE ACTION TO HANDLE DELETE, TOGGLE, AND CREATE FOR BOTH AUTO & CODE DISCOUNTS
const oldActionStart = `export const action = async ({ request }) => {`;
const oldActionEnd = `    return {
      success: true,
      actionType: "CREATE_DISCOUNT",
      createdCode: code,
      result: resJson,
    };
  } catch (err) {
    return { error: "Gagal membuat diskon di Shopify: " + err.message };
  }
};`;

const newAction = `export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const actionType = formData.get("actionType")?.toString() || "CREATE_DISCOUNT";

  // 1. DELETE DISCOUNT (HANDLES BOTH CODE & AUTOMATIC DISCOUNTS)
  if (actionType === "DELETE_DISCOUNT") {
    const id = formData.get("id")?.toString();
    if (!id) return { error: "ID diskon tidak valid" };

    const isAuto = id.includes("DiscountAutomaticNode");
    const deleteMutation = isAuto
      ? \`#graphql
        mutation DeleteAutoDiscount($id: ID!) {
          discountAutomaticDelete(id: $id) {
            deletedAutomaticDiscountId
            userErrors {
              field
              message
            }
          }
        }
      \`
      : \`#graphql
        mutation DeleteDiscount($id: ID!) {
          discountCodeDelete(id: $id) {
            deletedCodeDiscountId
            userErrors {
              field
              message
            }
          }
        }
      \`;

    const res = await admin.graphql(deleteMutation, { variables: { id } });
    const json = await res.json();
    return { success: true, actionType, result: json };
  }

  // 2. TOGGLE STATUS (ACTIVATE / DEACTIVATE)
  if (actionType === "TOGGLE_STATUS") {
    const id = formData.get("id")?.toString();
    const currentStatus = formData.get("currentStatus")?.toString();
    if (!id) return { error: "ID diskon tidak valid" };

    const isAuto = id.includes("DiscountAutomaticNode");
    const isCurrentlyActive = currentStatus === "ACTIVE";

    let toggleMutation;
    if (isAuto) {
      toggleMutation = isCurrentlyActive
        ? \`#graphql
          mutation DeactivateAutoDiscount($id: ID!) {
            discountAutomaticDeactivate(id: $id) {
              automaticDiscountNode { id }
              userErrors { field message }
            }
          }
        \`
        : \`#graphql
          mutation ActivateAutoDiscount($id: ID!) {
            discountAutomaticActivate(id: $id) {
              automaticDiscountNode { id }
              userErrors { field message }
            }
          }
        \`;
    } else {
      toggleMutation = isCurrentlyActive
        ? \`#graphql
          mutation DeactivateDiscount($id: ID!) {
            discountCodeDeactivate(id: $id) {
              codeDiscountNode { id }
              userErrors { field message }
            }
          }
        \`
        : \`#graphql
          mutation ActivateDiscount($id: ID!) {
            discountCodeActivate(id: $id) {
              codeDiscountNode { id }
              userErrors { field message }
            }
          }
        \`;
    }

    const res = await admin.graphql(toggleMutation, { variables: { id } });
    const json = await res.json();
    return { success: true, actionType, newStatus: isCurrentlyActive ? "EXPIRED" : "ACTIVE", result: json };
  }

  // 3. GENERATE BULK CODES (MATCHING KITE MODAL)
  if (actionType === "GENERATE_BULK_CODES") {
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
      generatedCodes.push(\`\${prefix}\${randPart}\${suffix}\`);
    }

    return {
      success: true,
      actionType: "GENERATE_BULK_CODES",
      discountTitle,
      count: generatedCodes.length,
      codes: generatedCodes,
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
  const productGidsRaw = formData.get("productGids")?.toString() || "[]";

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

  // Combinations
  const combinesWithOrder = formData.get("combinesWithOrder") === "true";
  const combinesWithProduct = formData.get("combinesWithProduct") === "true";
  const combinesWithShipping = formData.get("combinesWithShipping") === "true";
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

  const finalTitle = \`\${channelPrefix} \${title || code}\`;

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
    appliesTo === "specific" && productGids.length > 0
      ? {
          products: {
            productsToAdd: productGids,
          },
        }
      : {
          all: true,
        };

  // IF AUTOMATIC DISCOUNT (NO CODE NEEDED - TIERED, COMBINED, SHIPPING, ETC.)
  if (discountMethod === "automatic") {
    const createAutoMutation = \`#graphql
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
    \`;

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

      return {
        success: true,
        actionType: "CREATE_DISCOUNT",
        createdTitle: title || "Diskon Otomatis",
        isAutomatic: true,
        result: resJson,
      };
    } catch (err) {
      return { error: "Gagal membuat diskon otomatis di Shopify: " + err.message };
    }
  }

  // IF CODE DISCOUNT (KUPON / VOUCHER)
  const createMutation = \`#graphql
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
  \`;

  try {
    const basicCodeDiscountInput = {
      title: finalTitle,
      code: code,
      startsAt: new Date().toISOString(),
      customerGets: {
        value: customerGetsValue,
        items: customerGetsItems,
      },
      appliesOncePerCustomer: false,
      customerSelection: {
        all: true,
      },
      combinesWith,
    };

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

    return {
      success: true,
      actionType: "CREATE_DISCOUNT",
      createdCode: code,
      isAutomatic: false,
      result: resJson,
    };
  } catch (err) {
    return { error: "Gagal membuat diskon di Shopify: " + err.message };
  }
};`;

const actionStartIdx = content.indexOf(oldActionStart);
const actionEndIdx = content.indexOf(oldActionEnd);

if (actionStartIdx !== -1 && actionEndIdx !== -1) {
  content = content.slice(0, actionStartIdx) + newAction + content.slice(actionEndIdx + oldActionEnd.length);
  console.log("Action replaced successfully!");
} else {
  console.error("Could not find action boundaries!");
}

fs.writeFileSync(filePath, content, "utf8");
console.log("Loader & Action updated successfully!");
