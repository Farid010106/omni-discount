import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const session = (await prisma.session.findMany())[0];
  const mutation = `
    mutation CreateMetafieldDef($definition: MetafieldDefinitionInput!) {
      metafieldDefinitionCreate(definition: $definition) {
        createdDefinition {
          id
          name
          namespace
          key
          type {
            name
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

  const defs = [
    {
      name: "Discount List",
      namespace: "custom",
      key: "discount_list",
      type: "json",
      ownerType: "PRODUCT",
      access: {
        storefront: "PUBLIC_READ"
      }
    },
    {
      name: "Discount Percent",
      namespace: "custom",
      key: "discount_percent",
      type: "number_integer",
      ownerType: "PRODUCT",
      access: {
        storefront: "PUBLIC_READ"
      }
    },
    {
      name: "Discount Title",
      namespace: "custom",
      key: "discount_title",
      type: "single_line_text_field",
      ownerType: "PRODUCT",
      access: {
        storefront: "PUBLIC_READ"
      }
    },
    {
      name: "Discount Promo Type",
      namespace: "custom",
      key: "discount_promo_type",
      type: "single_line_text_field",
      ownerType: "PRODUCT",
      access: {
        storefront: "PUBLIC_READ"
      }
    },
    {
      name: "Discount Min Spend",
      namespace: "custom",
      key: "discount_min_spend",
      type: "single_line_text_field",
      ownerType: "PRODUCT",
      access: {
        storefront: "PUBLIC_READ"
      }
    },
    {
      name: "Discount Mode",
      namespace: "custom",
      key: "discount_mode",
      type: "single_line_text_field",
      ownerType: "PRODUCT",
      access: {
        storefront: "PUBLIC_READ"
      }
    }
  ];

  for (const def of defs) {
    const res = await fetch(`https://${session.shop}/admin/api/2025-01/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': session.accessToken
      },
      body: JSON.stringify({
        query: mutation,
        variables: { definition: def }
      })
    });
    const json = await res.json();
    console.log(`Create ${def.key}:`, JSON.stringify(json.data?.metafieldDefinitionCreate, null, 2));
  }

  await prisma.$disconnect();
}
main();
