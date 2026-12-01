import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const session = await prisma.session.findFirst({
    where: { shop: 'americantouristerdemo.myshopify.com' }
  });
  if (!session) {
    console.log('No session found');
    return;
  }
  console.log('Session token found!');

  // Query shopify functions and validation rules
  const query = `
    query {
      shopifyFunctions(first: 20) {
        nodes {
          id
          title
          apiType
          app {
            title
          }
        }
      }
    }
  `;
  const res = await fetch(`https://${session.shop}/admin/api/2026-07/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': session.accessToken
    },
    body: JSON.stringify({ query })
  });
  const data = await res.json();
  console.log('Shopify Functions:', JSON.stringify(data, null, 2));
}

main().catch(console.error);
