import { authenticate } from "../shopify.server";
import db from "../db.server";
import { purgeShopTenantData } from "../utils/webhookOrderAnalytics.server";

export const action = async ({ request }) => {
  const { shop, topic } = await authenticate.webhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);

  await db.session.deleteMany({ where: { shop } });
  await purgeShopTenantData(db, shop);

  return new Response(null, { status: 200 });
};
