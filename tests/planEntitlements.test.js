import test from "node:test";
import assert from "node:assert/strict";
import {
  PLAN_HANDLES,
  canActivateMorePromos,
  canUseChannelRestriction,
  canUseTemplate,
  requiredPlanForTemplate,
  resolvePlanEntitlements,
} from "../app/utils/planEntitlements.js";

test("resolvePlanEntitlements maps Free, Growth, Pro, and disabled mode cleanly", () => {
  const free = resolvePlanEntitlements("free-plan", true);
  assert.equal(free.handle, PLAN_HANDLES.FREE);
  assert.equal(free.maxActiveDiscounts, 2);
  assert.equal(free.features.channelRestriction, false);
  assert.equal(free.features.bulkCodes, false);
  assert.equal(free.features.analytics, false);

  const growth = resolvePlanEntitlements("growth-plan", true);
  assert.equal(growth.handle, PLAN_HANDLES.GROWTH);
  assert.equal(growth.maxActiveDiscounts, 15);
  assert.equal(growth.features.channelRestriction, true);
  assert.equal(growth.features.bulkCodes, false);
  assert.equal(growth.features.analytics, false);

  const pro = resolvePlanEntitlements("pro-plan", true);
  assert.equal(pro.handle, PLAN_HANDLES.PRO);
  assert.equal(pro.maxActiveDiscounts, null);
  assert.equal(pro.features.channelRestriction, true);
  assert.equal(pro.features.bulkCodes, true);
  assert.equal(pro.features.analytics, true);

  // Billing disabled defaults to full Pro access
  const local = resolvePlanEntitlements("free-plan", false);
  assert.equal(local.handle, PLAN_HANDLES.PRO);

  // Alias support for starter-plan
  assert.equal(resolvePlanEntitlements("starter-plan", true).handle, PLAN_HANDLES.GROWTH);

  // Private/custom VIP plan handles keep full Pro access
  assert.equal(resolvePlanEntitlements("vip-enterprise", true).handle, PLAN_HANDLES.PRO);
});

test("template gating enforces exact tier boundaries", () => {
  const free = resolvePlanEntitlements("free-plan", true);
  const growth = resolvePlanEntitlements("growth-plan", true);
  const pro = resolvePlanEntitlements("pro-plan", true);

  assert.equal(requiredPlanForTemplate("order_discount"), PLAN_HANDLES.FREE);
  assert.equal(requiredPlanForTemplate("shipping_discount"), PLAN_HANDLES.FREE);
  assert.equal(requiredPlanForTemplate("tiered_discount"), PLAN_HANDLES.GROWTH);
  assert.equal(requiredPlanForTemplate("combined_discount"), PLAN_HANDLES.GROWTH);
  assert.equal(requiredPlanForTemplate("free_gift"), PLAN_HANDLES.PRO);
  assert.equal(requiredPlanForTemplate("bogo"), PLAN_HANDLES.PRO);
  assert.equal(requiredPlanForTemplate("buy_x_get_y"), PLAN_HANDLES.PRO);
  assert.equal(requiredPlanForTemplate("free_gift_checkout"), PLAN_HANDLES.PRO);

  assert.equal(canUseTemplate(free, "order_discount"), true);
  assert.equal(canUseTemplate(free, "tiered_discount"), false);
  assert.equal(canUseTemplate(growth, "tiered_discount"), true);
  assert.equal(canUseTemplate(growth, "free_gift"), false);
  assert.equal(canUseTemplate(pro, "free_gift_checkout"), true);
});

test("channel restriction and active promo limits enforce plan quotas", () => {
  const free = resolvePlanEntitlements("free-plan", true);
  const growth = resolvePlanEntitlements("growth-plan", true);
  const pro = resolvePlanEntitlements("pro-plan", true);

  assert.equal(canUseChannelRestriction(free, "all"), true);
  assert.equal(canUseChannelRestriction(free, "mobile"), false);
  assert.equal(canUseChannelRestriction(free, "web"), false);
  assert.equal(canUseChannelRestriction(growth, "mobile"), true);
  assert.equal(canUseChannelRestriction(pro, "web"), true);

  assert.equal(canActivateMorePromos(free, 1, 1), true);
  assert.equal(canActivateMorePromos(free, 2, 1), false);
  assert.equal(canActivateMorePromos(growth, 14, 1), true);
  assert.equal(canActivateMorePromos(growth, 15, 1), false);
  assert.equal(canActivateMorePromos(pro, 999, 10), true);
});
