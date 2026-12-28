import { describe, expect, it } from "vitest";
import { cartLinesDiscountsGenerateRun } from "../src/cart_lines_discounts_generate_run.js";

function makeInput({ channelAttr = "", hasMobileTag = false, config = {}, discountClasses = ["ORDER", "PRODUCT"] } = {}) {
  return {
    cart: {
      attribute: channelAttr ? { value: channelAttr } : null,
      buyerIdentity: {
        customer: {
          hasAnyTag: hasMobileTag,
        },
      },
      lines: [
        {
          id: "gid://shopify/CartLine/1",
          quantity: 2,
          cost: { subtotalAmount: { amount: "200.00" } },
          merchandise: {
            __typename: "ProductVariant",
            id: "gid://shopify/ProductVariant/10",
            product: { id: "gid://shopify/Product/100" },
          },
        },
      ],
    },
    discount: {
      discountClasses,
      metafield: {
        value: JSON.stringify({
          channel: "mobile",
          mode: "live",
          title: "10% OFF Mobile App",
          discountType: "percentage",
          value: 10,
          appliesTo: "all",
          ...config,
        }),
      },
    },
  };
}

describe("omnipromo-channel-discount", () => {
  it("returns no operations on Web cart for mobile-only automatic promo (never blocks Web)", () => {
    const result = cartLinesDiscountsGenerateRun(makeInput({ channelAttr: "" }));
    expect(result.operations).toEqual([]);
  });

  it("applies order discount on Mobile App cart attribute", () => {
    const result = cartLinesDiscountsGenerateRun(makeInput({ channelAttr: "mobile_app" }));
    expect(result.operations).toHaveLength(1);
    expect(result.operations[0].orderDiscountsAdd.candidates[0].value).toEqual({
      percentage: { value: "10" },
    });
  });

  it("applies product discount when customer has mobile_app_user tag and specific product matches", () => {
    const result = cartLinesDiscountsGenerateRun(
      makeInput({
        hasMobileTag: true,
        config: {
          appliesTo: "specific",
          productIds: ["gid://shopify/Product/100"],
        },
      }),
    );
    expect(result.operations).toHaveLength(1);
    expect(result.operations[0].productDiscountsAdd.candidates[0].targets).toEqual([
      { cartLine: { id: "gid://shopify/CartLine/1", quantity: 2 } },
    ]);
  });

  it("enforces minimum subtotal requirement before granting discount", () => {
    const unmet = cartLinesDiscountsGenerateRun(
      makeInput({
        channelAttr: "mobile_app",
        config: { minRequirementType: "subtotal", minRequirementValue: 300 },
      }),
    );
    expect(unmet.operations).toEqual([]);

    const met = cartLinesDiscountsGenerateRun(
      makeInput({
        channelAttr: "mobile_app",
        config: { minRequirementType: "subtotal", minRequirementValue: 150 },
      }),
    );
    expect(met.operations).toHaveLength(1);
  });
});
