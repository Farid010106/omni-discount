import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const session = (await prisma.session.findMany())[0];
  const query = `
    query {
      metafieldDefinitions(first: 50, ownerType: PRODUCT) {
        nodes {
          name
          namespace
          key
          type {
            name
          }
        }
      }
    }
  `;
  const res = await fetch(`https://${session.shop}/admin/api/2025-01/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': session.accessToken
    },
    body: JSON.stringify({ query })
  });
  const json = await res.json();
  console.log('Product Metafield Definitions:', JSON.stringify(json.data?.metafieldDefinitions?.nodes, null, 2));
  await prisma.$disconnect();
}
main();
