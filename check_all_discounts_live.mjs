import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const s = await prisma.session.findFirst();

const query = `query {
  automaticDiscountNodes(first: 20) {
    nodes {
      id
      automaticDiscount {
        __typename
        ... on DiscountAutomaticBasic {
          title
          status
          customerGets {
            value {
              ... on DiscountPercentage { percentage }
              ... on DiscountAmount { amount { amount } }
            }
            items {
              ... on AllDiscountItems { allItems }
              ... on DiscountProducts { products(first: 5) { nodes { id title } } }
            }
          }
          minimumRequirement {
            ... on DiscountMinimumSubtotal { greaterThanOrEqualToSubtotal { amount } }
            ... on DiscountMinimumQuantity { greaterThanOrEqualToQuantity }
          }
        }
      }
    }
  }
}`;

const res = await fetch(`https://${s.shop}/admin/api/2025-01/graphql.json`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': s.accessToken },
  body: JSON.stringify({ query })
});
const d = await res.json();
console.log(JSON.stringify(d.data.automaticDiscountNodes.nodes, null, 2));

