// @ts-check

/**
 * @typedef {import("../generated/api").CartValidationsGenerateRunInput} CartValidationsGenerateRunInput
 * @typedef {import("../generated/api").CartValidationsGenerateRunResult} CartValidationsGenerateRunResult
 */

/**
 * @param {CartValidationsGenerateRunInput} input
 * @returns {any}
 */
export function cartValidationsGenerateRun(input) {
  const channelValue = (input.cart.attribute?.value || "").toLowerCase().trim();
  const isMobileChannel = channelValue === "mobile_app" || channelValue === "mobile";
  const isMobileUser = input.cart.buyerIdentity?.customer?.hasAnyTag === true;
  
  // Deteksi lingkungan belanja: Mobile App vs Browser Web / Desktop
  const isMobileShopper = isMobileChannel || isMobileUser;
  const isWebShopper = !isMobileShopper;

  const errors = [];
  const discountApps = input.cart.discountApplications || [];

  for (const disc of discountApps) {
    const channel = (disc.metafield?.value || "").toLowerCase().trim();

    // 1. Voucher khusus MOBILE dipakai di DESKTOP / WEB BROWSER
    if (channel === "mobile" && isWebShopper) {
      errors.push({
        message: "⚠️ Voucher diskon ini eksklusif untuk pembelian melalui Aplikasi Mobile American Tourister di Android / iOS (Play Store / App Store)! Silakan selesaikan pesanan Anda di aplikasi mobile.",
        target: "$.cart",
      });
      break;
    }

    // 2. Voucher khusus WEB ONLY dipakai di APLIKASI MOBILE
    if (channel === "web" && isMobileShopper) {
      errors.push({
        message: "⚠️ Voucher diskon ini hanya berlaku untuk transaksi melalui Website Resmi American Tourister (americantourister.com)! Silakan selesaikan pesanan Anda di browser website.",
        target: "$.cart",
      });
      break;
    }
  }

  const operations = [
    {
      validationAdd: {
        errors,
      },
    },
  ];

  return { operations };
}