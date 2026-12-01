import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const session = (await prisma.session.findMany())[0];
  const query = `
    query {
      products(first: 5, query: "Velox") {
        nodes {
          id
          title
          tags
          metafields(first: 30) {
            nodes {
              namespace
              key
              value
            }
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
  console.log(JSON.stringify(json.data, null, 2));
  await prisma.$disconnect();
}
main();
