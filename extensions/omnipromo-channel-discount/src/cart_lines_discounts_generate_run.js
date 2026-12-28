// @ts-check

/**
 * Channel-scoped Automatic Discount Function (`cart.lines.discounts.generate.run`).
 * Unlike Shopify's built-in Basic Automatic Discount (which applies globally and forces
 * Cart Validation to block mismatched Web/Mobile carts), this Function evaluates `_channel`
 * and `mobile_app_user` internally and returns zero operations when the channel does not match.
 *
 * @param {any} input
 * @returns {{ operations: any[] }}
 */
export function cartLinesDiscountsGenerateRun(input) {
  const rawConfig = input?.discount?.metafield?.value;
  if (!rawConfig) return { operations: [] };

  let cfg;
  try {
    cfg = JSON.parse(rawConfig);
  } catch {
    return { operations: [] };
  }

  if (!cfg || typeof cfg !== "object") return { operations: [] };
  const mode = String(input?.discount?.modeMeta?.value || cfg.mode || "live").toLowerCase().trim();
  if (mode === "disabled" || mode === "test") return { operations: [] };

  const targetChannel = String(cfg.channel || "all").toLowerCase().trim();
  const channelAttr = String(input?.cart?.attribute?.value || "").toLowerCase().trim();
  const isMobileAttr = channelAttr === "mobile_app" || channelAttr === "mobile";
  const isMobileTag = input?.cart?.buyerIdentity?.customer?.hasAnyTag === true;
  const isMobileShopper = isMobileAttr || isMobileTag;

  if (targetChannel === "mobile" && !isMobileShopper) {
    return { operations: [] };
  }
  if (targetChannel === "web" && isMobileShopper) {
    return { operations: [] };
  }

  const lines = Array.isArray(input?.cart?.lines) ? input.cart.lines : [];
  if (lines.length === 0) return { operations: [] };

  const appliesTo = String(cfg.appliesTo || "all").toLowerCase().trim();
  const targetProductIds = Array.isArray(cfg.productIds) ? cfg.productIds : [];
  const matchingLines =
    appliesTo === "specific" && targetProductIds.length > 0
      ? lines.filter((line) => targetProductIds.includes(line?.merchandise?.product?.id))
      : lines;

  if (matchingLines.length === 0) return { operations: [] };

  const totalQty = matchingLines.reduce((sum, line) => sum + Number(line?.quantity || 0), 0);
  const totalSubtotal = matchingLines.reduce(
    (sum, line) => sum + (parseFloat(String(line?.cost?.subtotalAmount?.amount ?? "0")) || 0),
    0,
  );

  const minType = String(cfg.minRequirementType || "none").toLowerCase().trim();
  const minVal = Number(cfg.minRequirementValue || 0);
  if (minType === "quantity" && totalQty < minVal) return { operations: [] };
  if (minType === "subtotal" && totalSubtotal < minVal) return { operations: [] };

  const discountType = String(cfg.discountType || "percentage").toLowerCase().trim();
  const discountVal = Number(cfg.value || 0);
  if (!Number.isFinite(discountVal) || discountVal <= 0) return { operations: [] };

  const message = String(cfg.title || "OmniPromo Automatic Discount").trim();
  const discountClasses = Array.isArray(input?.discount?.discountClasses)
    ? input.discount.discountClasses
    : [];
  const hasOrderClass = discountClasses.includes("ORDER");
  const hasProductClass = discountClasses.includes("PRODUCT");

  const valueObj =
    discountType === "fixed"
      ? { fixedAmount: { amount: discountVal.toFixed(2) } }
      : { percentage: { value: String(discountVal) } };

  if (appliesTo !== "specific" && hasOrderClass) {
    return {
      operations: [
        {
          orderDiscountsAdd: {
            selectionStrategy: "FIRST",
            candidates: [
              {
                message,
                targets: [{ orderSubtotal: { excludedCartLineIds: [] } }],
                value: valueObj,
              },
            ],
          },
        },
      ],
    };
  }

  if (hasProductClass) {
    return {
      operations: [
        {
          productDiscountsAdd: {
            selectionStrategy: "FIRST",
            candidates: [
              {
                message,
                targets: matchingLines.map((line) => ({
                  cartLine: {
                    id: line.id,
                    quantity: line.quantity,
                  },
                })),
                value:
                  discountType === "fixed"
                    ? {
                        fixedAmount: {
                          amount: discountVal.toFixed(2),
                          appliesToEachItem: false,
                        },
                      }
                    : { percentage: { value: String(discountVal) } },
              },
            ],
          },
        },
      ],
    };
  }

  return { operations: [] };
}
