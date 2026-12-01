import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const session = (await prisma.session.findMany())[0];
  const query = `
    query GetYoodleVariants {
      product(id: "gid://shopify/Product/8569469763756") {
        id
        title
        variants(first: 5) {
          nodes {
            id
            title
            price
            compareAtPrice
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
  console.log(JSON.stringify(json.data?.product?.variants?.nodes, null, 2));
  await prisma.$disconnect();
}
main();
