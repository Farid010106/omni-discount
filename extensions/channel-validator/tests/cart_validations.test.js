import { describe, it, expect } from "vitest";
import { cartValidationsGenerateRun } from "../src/cart_validations_generate_run.js";

/** @type {import("../generated/api").DiscountApplicationTarget} */
const LINE_ITEM_TARGET = /** @type {any} */ ("LINE_ITEM");

describe("Channel Validator Cart Validation Tests", () => {
  it("blocks mobile voucher when shopper is on web/desktop", () => {
    const input = {
      cart: {
        attribute: { value: "web" },
        buyerIdentity: { customer: { hasAnyTag: false } },
        discountApplications: [
          {
            targetType: LINE_ITEM_TARGET,
            metafield: { value: "mobile" },
          },
        ],
      },
    };

    const result = cartValidationsGenerateRun(input);
    expect(result.operations[0].validationAdd.errors).toHaveLength(1);
    expect(result.operations[0].validationAdd.errors[0].message).toContain("Aplikasi Mobile");
  });

  it("blocks web voucher when shopper is on mobile app", () => {
    const input = {
      cart: {
        attribute: { value: "mobile_app" },
        buyerIdentity: { customer: { hasAnyTag: true } },
        discountApplications: [
          {
            targetType: LINE_ITEM_TARGET,
            metafield: { value: "web" },
          },
        ],
      },
    };

    const result = cartValidationsGenerateRun(input);
    expect(result.operations[0].validationAdd.errors).toHaveLength(1);
    expect(result.operations[0].validationAdd.errors[0].message).toContain("Website Resmi");
  });

  it("allows mobile voucher when shopper is on mobile app", () => {
    const input = {
      cart: {
        attribute: { value: "mobile_app" },
        buyerIdentity: { customer: { hasAnyTag: true } },
        discountApplications: [
          {
            targetType: LINE_ITEM_TARGET,
            metafield: { value: "mobile" },
          },
        ],
      },
    };

    const result = cartValidationsGenerateRun(input);
    expect(result.operations[0].validationAdd.errors).toHaveLength(0);
  });

  it("allows web voucher when shopper is on web/desktop", () => {
    const input = {
      cart: {
        attribute: { value: "web" },
        buyerIdentity: { customer: { hasAnyTag: false } },
        discountApplications: [
          {
            targetType: LINE_ITEM_TARGET,
            metafield: { value: "web" },
          },
        ],
      },
    };

    const result = cartValidationsGenerateRun(input);
    expect(result.operations[0].validationAdd.errors).toHaveLength(0);
  });

  it("allows all-channel vouchers anywhere", () => {
    const inputWeb = {
      cart: {
        attribute: null,
        buyerIdentity: null,
        discountApplications: [
          {
            targetType: LINE_ITEM_TARGET,
            metafield: { value: "all" },
          },
        ],
      },
    };
    expect(cartValidationsGenerateRun(inputWeb).operations[0].validationAdd.errors).toHaveLength(0);

    const inputMobile = {
      cart: {
        attribute: { value: "mobile_app" },
        buyerIdentity: { customer: { hasAnyTag: true } },
        discountApplications: [
          {
            targetType: LINE_ITEM_TARGET,
            metafield: { value: "all" },
          },
        ],
      },
    };
    expect(cartValidationsGenerateRun(inputMobile).operations[0].validationAdd.errors).toHaveLength(0);
  });
});
