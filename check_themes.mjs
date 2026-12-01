import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const session = (await prisma.session.findMany())[0];
  const res = await fetch(`https://${session.shop}/admin/api/2025-01/themes.json`, {
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': session.accessToken
    }
  });
  console.log('Status:', res.status);
  const text = await res.text();
  console.log('Response:', text);
  await prisma.$disconnect();
}
main();
