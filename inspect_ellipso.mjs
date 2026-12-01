import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const session = (await prisma.session.findMany())[0];
  const query = `
    query GetProduct {
      product(id: "gid://shopify/Product/8573373218988") {
        id
        title
        handle
        tags
        metafields(first: 20) {
          nodes {
            namespace
            key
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
  console.log(JSON.stringify(json.data?.product, null, 2));
  await prisma.$disconnect();
}
main();
