import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const session = (await prisma.session.findMany())[0];
  const res = await fetch(`https://${session.shop}/admin/api/2025-01/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': session.accessToken,
    },
    body: JSON.stringify({
      query: `
        query {
          products(first: 10, query: "title:Jean") {
            nodes {
              id
              title
              handle
              tags
              metafields(first: 10, namespace: "custom") {
                nodes {
                  key
                  value
                }
              }
            }
          }
        }
      `
    })
  });
  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
}

main().catch(console.error);
