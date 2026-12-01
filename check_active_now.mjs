import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const session = (await prisma.session.findMany())[0];

const query = `query {
  automaticDiscountNodes(first: 20) {
    nodes {
      id
      metafield(namespace: "custom", key: "discount_mode") { value }
      automaticDiscount {
        __typename
        ... on DiscountAutomaticBasic {
          title
          status
          customerGets {
            value {
              __typename
              ... on DiscountPercentage { percentage }
            }
          }
        }
      }
    }
  }
}`;

const res = await fetch(`https://${session.shop}/admin/api/2025-01/graphql.json`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': session.accessToken },
  body: JSON.stringify({ query })
});
const d = await res.json();
console.log(JSON.stringify(d, null, 2));

