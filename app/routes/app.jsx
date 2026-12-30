import { Outlet, useLoaderData, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";
import { authenticate } from "../shopify.server";
import {
  buildPlanSelectionUrl,
  fetchActiveSubscription,
  isBillingEnforcementEnabled,
} from "../utils/partnerBilling.server";
import { resolvePlanEntitlements } from "../utils/planEntitlements";

export const loader = async ({ request }) => {
  const { admin, redirect, session } = await authenticate.admin(request);
  const billingEnabled = isBillingEnforcementEnabled();
  const planSelectionUrl = buildPlanSelectionUrl(session.shop);
  let planHandle = "pro-plan";

  if (billingEnabled) {
    const url = new URL(request.url);
    const forceRefresh =
      url.searchParams.has("plan_handle") || url.searchParams.has("charge_id");

    let subscription = null;
    try {
      subscription = await fetchActiveSubscription({
        shopDomain: session.shop,
        admin,
        forceRefresh,
      });
    } catch (err) {
      if (err instanceof Response) {
        throw err;
      }
      console.error("[billing] activeSubscription check failed:", err?.message || err);
      throw new Response(
        "Unable to verify subscription status right now. Please refresh in a moment.",
        { status: 503 },
      );
    }

    if (!subscription) {
      return redirect(planSelectionUrl, {
        target: "_top",
      });
    }

    planHandle = subscription?.items?.[0]?.handle || "free-plan";
  }

  const plan = resolvePlanEntitlements(planHandle, billingEnabled);

  // eslint-disable-next-line no-undef
  return {
    apiKey: process.env.SHOPIFY_API_KEY || "",
    billingEnabled,
    planHandle: plan.handle,
    plan,
    planSelectionUrl,
  };
};

export default function App() {
  const { apiKey, billingEnabled, planHandle, plan, planSelectionUrl } = useLoaderData();

  return (
    <AppProvider embedded apiKey={apiKey}>
      <s-app-nav>
        <s-link href="/app">Home</s-link>
      </s-app-nav>
      <Outlet context={{ billingEnabled, planHandle, plan, planSelectionUrl }} />
    </AppProvider>
  );
}

// Shopify needs React Router to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
