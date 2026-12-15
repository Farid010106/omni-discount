import { authenticate } from "../shopify.server";

export const action = async ({ request }) => {
  const { shop, topic } = await authenticate.webhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);

  // This app does not store personal customer records locally; order discount analytics are aggregated without PII.
  return new Response(null, { status: 200 });
};
