import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const s = await prisma.session.findFirst();
  const q = `{
    products(first: 30) {
      nodes {
        id
        title
        handle
        totalInventory
        variants(first: 3) {
          nodes {
            id
            title
            inventoryQuantity
          }
        }
      }
    }
  }`;
  const res = await fetch(`https://${s.shop}/admin/api/2026-07/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': s.accessToken },
    body: JSON.stringify({ query: q })
  });
  const j = await res.json();
  if (j.data?.products?.nodes) {
    j.data.products.nodes.forEach(p => {
      console.log(`${p.title} -> avail: ${p.availableForSale}, totalInv: ${p.totalInventory}`);
      p.variants.nodes.forEach(v => {
        console.log(`   var [${v.title}]: avail: ${v.availableForSale}, inv: ${v.inventoryQuantity}`);
      });
    });
  } else {
    console.log('Error/No data:', JSON.stringify(j));
  }
}
main();
