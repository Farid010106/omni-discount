import { authenticate } from "../shopify.server";
import db from "../db.server";
import { recordOrderCancelledAnalytics } from "../utils/webhookOrderAnalytics.server";

export const action = async ({ request }) => {
  const { shop, topic, payload } = await authenticate.webhook(request);

  try {
    await recordOrderCancelledAnalytics(db, shop, payload);
  } catch (err) {
    console.error(`[${topic}] analytics error for ${shop}:`, err?.message || err);
  }

  return new Response(null, { status: 200 });
};
