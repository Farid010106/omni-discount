export const PLAN_HANDLES = {
  FREE: "free-plan",
  GROWTH: "growth-plan",
  PRO: "pro-plan",
};

const ALL_TEMPLATES = [
  "order_discount",
  "shipping_discount",
  "tiered_discount",
  "combined_discount",
  "free_gift",
  "bogo",
  "buy_x_get_y",
  "free_gift_checkout",
];

export const PLAN_ENTITLEMENTS = {
  [PLAN_HANDLES.FREE]: {
    handle: PLAN_HANDLES.FREE,
    name: "Free",
    badge: "FREE",
    priceMonthlyUsd: 0,
    maxActiveDiscounts: 2,
    allowedTemplates: ["order_discount", "shipping_discount"],
    features: {
      channelRestriction: false,
      bulkCodes: false,
      analytics: false,
    },
  },
  [PLAN_HANDLES.GROWTH]: {
    handle: PLAN_HANDLES.GROWTH,
    name: "Growth",
    badge: "GROWTH",
    priceMonthlyUsd: 9.99,
    maxActiveDiscounts: 15,
    allowedTemplates: [
      "order_discount",
      "shipping_discount",
      "tiered_discount",
      "combined_discount",
    ],
    features: {
      channelRestriction: true,
      bulkCodes: false,
      analytics: false,
    },
  },
  [PLAN_HANDLES.PRO]: {
    handle: PLAN_HANDLES.PRO,
    name: "Pro",
    badge: "PRO",
    priceMonthlyUsd: 24.99,
    maxActiveDiscounts: null,
    allowedTemplates: ALL_TEMPLATES,
    features: {
      channelRestriction: true,
      bulkCodes: true,
      analytics: true,
    },
  },
};

/**
 * Resolves feature entitlements for a shop based on its Shopify App Pricing plan handle.
 * When billing enforcement is disabled (e.g. local dev) or a merchant holds a custom/private
 * VIP plan handle not matching a lower tier, full Pro entitlements are returned.
 *
 * @param {string | null | undefined} planHandle
 * @param {boolean} [billingEnabled]
 */
export function resolvePlanEntitlements(planHandle, billingEnabled = true) {
  if (!billingEnabled) {
    return PLAN_ENTITLEMENTS[PLAN_HANDLES.PRO];
  }
  const normalized = String(planHandle || "").trim().toLowerCase();
  if (!normalized) {
    return PLAN_ENTITLEMENTS[PLAN_HANDLES.FREE];
  }
  if (normalized === PLAN_HANDLES.FREE || normalized === "free") {
    return PLAN_ENTITLEMENTS[PLAN_HANDLES.FREE];
  }
  if (
    normalized === PLAN_HANDLES.GROWTH ||
    normalized === "growth" ||
    normalized === "starter-plan" ||
    normalized === "starter"
  ) {
    return PLAN_ENTITLEMENTS[PLAN_HANDLES.GROWTH];
  }
  return PLAN_ENTITLEMENTS[PLAN_HANDLES.PRO];
}

/**
 * Returns the minimum plan handle required to use a given promo template.
 * @param {string} templateKey
 * @returns {"free-plan" | "growth-plan" | "pro-plan"}
 */
export function requiredPlanForTemplate(templateKey) {
  const key = String(templateKey || "").trim().toLowerCase();
  if (!key || PLAN_ENTITLEMENTS[PLAN_HANDLES.FREE].allowedTemplates.includes(key)) {
    return PLAN_HANDLES.FREE;
  }
  if (PLAN_ENTITLEMENTS[PLAN_HANDLES.GROWTH].allowedTemplates.includes(key)) {
    return PLAN_HANDLES.GROWTH;
  }
  return PLAN_HANDLES.PRO;
}

/**
 * @param {{ allowedTemplates: string[] }} plan
 * @param {string} templateKey
 * @returns {boolean}
 */
export function canUseTemplate(plan, templateKey) {
  const key = String(templateKey || "").trim().toLowerCase();
  if (!key) return true;
  if (!plan?.allowedTemplates) return true;
  return plan.allowedTemplates.includes(key);
}

/**
 * @param {{ features?: { channelRestriction?: boolean } }} plan
 * @param {string} channel
 * @returns {boolean}
 */
export function canUseChannelRestriction(plan, channel) {
  const ch = String(channel || "all").trim().toLowerCase();
  if (ch !== "mobile" && ch !== "web") return true;
  return Boolean(plan?.features?.channelRestriction);
}

/**
 * @param {{ maxActiveDiscounts: number | null }} plan
 * @param {number} currentActiveCount
 * @param {number} [addingCount]
 * @returns {boolean}
 */
export function canActivateMorePromos(plan, currentActiveCount, addingCount = 1) {
  if (plan?.maxActiveDiscounts === null || plan?.maxActiveDiscounts === undefined) {
    return true;
  }
  const current = Math.max(0, Number(currentActiveCount) || 0);
  const adding = Math.max(0, Number(addingCount) || 0);
  return current + adding <= plan.maxActiveDiscounts;
}
