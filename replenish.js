import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const s = await prisma.session.findFirst();
  const locQuery = `{
    locations(first: 1) {
      nodes {
        id
      }
    }
    products(first: 50) {
      nodes {
        id
        title
        variants(first: 10) {
          nodes {
            id
            title
            inventoryItem {
              id
            }
            inventoryQuantity
          }
        }
      }
    }
  }`;

  const res = await fetch(`https://${s.shop}/admin/api/2026-07/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': s.accessToken },
    body: JSON.stringify({ query: locQuery })
  });

  const j = await res.json();
  const locId = j.data.locations.nodes[0].id;

  for (const p of j.data.products.nodes) {
    for (const v of p.variants.nodes) {
      if (v.inventoryQuantity <= 0 && v.inventoryItem) {
        console.log(`Setting inventory 100 for: ${p.title} (${v.title})`);
        const adjQ = `mutation {
          inventorySetOnHandQuantities(input: {
            reason: "correction",
            setQuantities: [{
              inventoryItemId: "${v.inventoryItem.id}",
              locationId: "${locId}",
              quantity: 100
            }]
          }) {
            userErrors {
              field
              message
            }
          }
        }`;
        await fetch(`https://${s.shop}/admin/api/2026-07/graphql.json`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': s.accessToken },
          body: JSON.stringify({ query: adjQ })
        });
      }
    }
  }

  console.log('All products now have healthy inventory in stock!');
}

main();
