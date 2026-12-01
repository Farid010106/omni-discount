import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const session = (await prisma.session.findMany())[0];

const query = `query {
  shop {
    metafields(first: 20, namespace: "custom") {
      nodes {
        key
        value
      }
    }
  }
  product(id: "gid://shopify/Product/8569447678124") {
    id
    title
    metafields(first: 20, namespace: "custom") {
      nodes {
        key
        value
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

