import { PrismaClient } from '@prisma/client';

async function run() {
  const prisma = new PrismaClient();
  const session = (await prisma.session.findMany())[0];
  const query = `
    mutation CreateAutoFreeShipping($freeShippingAutomaticDiscount: DiscountAutomaticFreeShippingInput!) {
      discountAutomaticFreeShippingCreate(freeShippingAutomaticDiscount: $freeShippingAutomaticDiscount) {
        automaticDiscountNode {
          id
          automaticDiscount {
            ... on DiscountAutomaticFreeShipping {
              title
              status
            }
          }
        }
        userErrors {
          field
          message
          code
        }
      }
    }
  `;

  const variables = {
    freeShippingAutomaticDiscount: {
      title: "[🌐 All Channels] Automatic Free Shipping American Tourister",
      startsAt: new Date().toISOString(),
      minimumRequirement: {
        subtotal: {
          greaterThanOrEqualToSubtotal: 500000
        }
      },
      destination: {
        all: true
      },
      combinesWith: {
        orderDiscounts: true,
        productDiscounts: true
      }
    }
  };

  const res = await fetch(`https://${session.shop}/admin/api/2025-01/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': session.accessToken,
    },
    body: JSON.stringify({ query, variables })
  });

  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
}

run();
