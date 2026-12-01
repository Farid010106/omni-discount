import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const session = (await prisma.session.findMany())[0];
  const query = `
    query {
      product(id: "gid://shopify/Product/8625805230252") {
        id
        title
        metafields(first: 20, namespace: "custom") {
          nodes {
            key
            type
            value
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
  console.log('Product custom metafields:', JSON.stringify(json.data?.product?.metafields?.nodes, null, 2));
  await prisma.$disconnect();
}
main();
