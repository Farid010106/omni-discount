import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const session = (await prisma.session.findMany())[0];
  const query = `
    query GetAllDiscounts {
      codeDiscountNodes(first: 50, reverse: true) {
        nodes {
          id
          codeDiscount {
            __typename
            ... on DiscountCodeBasic {
              title
              status
            }
            ... on DiscountCodeBxgy {
              title
              status
            }
            ... on DiscountCodeFreeShipping {
              title
              status
            }
            ... on DiscountCodeApp {
              title
              status
            }
          }
        }
      }
      automaticDiscountNodes(first: 50, reverse: true) {
        nodes {
          id
          automaticDiscount {
            __typename
            ... on DiscountAutomaticBasic {
              title
              status
            }
            ... on DiscountAutomaticBxgy {
              title
              status
            }
            ... on DiscountAutomaticFreeShipping {
              title
              status
            }
            ... on DiscountAutomaticApp {
              title
              status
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
  console.log('Code Discounts Count:', json.data?.codeDiscountNodes?.nodes?.length);
  console.log('Code Discounts:', JSON.stringify(json.data?.codeDiscountNodes?.nodes, null, 2));
  console.log('Auto Discounts Count:', json.data?.automaticDiscountNodes?.nodes?.length);
  console.log('Auto Discounts:', JSON.stringify(json.data?.automaticDiscountNodes?.nodes, null, 2));
  if (json.errors) {
    console.error('GraphQL Errors:', JSON.stringify(json.errors, null, 2));
  }
  await prisma.$disconnect();
}
main();
