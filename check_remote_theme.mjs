import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const session = (await prisma.session.findMany())[0];
  const themesRes = await fetch(`https://${session.shop}/admin/api/2025-01/themes.json`, {
    headers: { 'X-Shopify-Access-Token': session.accessToken }
  });
  const themes = await themesRes.json();
  console.log('Themes:', JSON.stringify(themes, null, 2));

  const mainTheme = themes.themes.find(t => t.role === 'main');
  if (mainTheme) {
    const assetRes = await fetch(`https://${session.shop}/admin/api/2025-01/themes/${mainTheme.id}/assets.json?asset[key]=assets/omnipromo-discounts.json`, {
      headers: { 'X-Shopify-Access-Token': session.accessToken }
    });
    const assetJson = await assetRes.json();
    console.log('Remote assets/omnipromo-discounts.json in main theme:', assetJson.asset?.value?.slice(0, 500));
  }
  await prisma.$disconnect();
}
main();
