/* eslint-env node */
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
  
  console.log('Found session with token:', session.accessToken ? 'YES' : 'NO');
  
  const valQuery = `
    query {
      __type(name: "Mutation") {
        fields {
          name
        }
      }
    }
  `;
  const valRes = await fetch(`https://${session.shop}/admin/api/2026-07/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': session.accessToken },
    body: JSON.stringify({ query: valQuery })
  });
  const valJson = await valRes.json();
  console.log('valJson:', JSON.stringify(valJson, null, 2));
  if (process.env.RUN_MUTATIONS !== '1') return;
  const query = `
    query {
      codeDiscountNodes(first: 10) {
        nodes {
          id
          codeDiscount {
            ... on DiscountCodeBasic {
              title
              codes(first: 5) {
                nodes {
                  code
                }
              }
            }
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
  
  const json = await res.json();
  console.log('Existing discounts:', JSON.stringify(json, null, 2));

  // 2. Try creating WEBFLASH10
  const mutation = `
    mutation CreateWebDiscount($basicCodeDiscount: DiscountCodeBasicInput!) {
      discountCodeBasicCreate(basicCodeDiscount: $basicCodeDiscount) {
        codeDiscountNode {
          id
          codeDiscount {
            ... on DiscountCodeBasic {
              title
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
    basicCodeDiscount: {
      title: "American Tourister Web Flash Sale 10%",
      code: "WEBFLASH10",
      startsAt: new Date().toISOString(),
      customerGets: {
        value: {
          percentage: 0.10
        },
        items: {
          all: true
        }
      },
      appliesOncePerCustomer: false,
      customerSelection: {
        all: true
      }
    }
  };
  
  const mutRes = await fetch(`https://${session.shop}/admin/api/2026-07/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': session.accessToken
    },
    body: JSON.stringify({ query: mutation, variables })
  });
  
  const mutJson = await mutRes.json();
  console.log('Mutation result for WEBFLASH10:', JSON.stringify(mutJson, null, 2));

  // 3. Create ATMOBILE20
  const mobileVars = {
    basicCodeDiscount: {
      title: "American Tourister Mobile App Exclusive 20%",
      code: "ATMOBILE20",
      startsAt: new Date().toISOString(),
      customerGets: {
        value: {
          percentage: 0.20
        },
        items: {
          all: true
        }
      },
      appliesOncePerCustomer: false,
      customerSelection: {
        all: true
      }
    }
  };

  const mobileRes = await fetch(`https://${session.shop}/admin/api/2026-07/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': session.accessToken
    },
    body: JSON.stringify({ query: mutation, variables: mobileVars })
  });

  const mobileJson = await mobileRes.json();
  console.log('Mutation result for ATMOBILE20:', JSON.stringify(mobileJson, null, 2));

  // 4. Create APPFIRST15
  const appFirstVars = {
    basicCodeDiscount: {
      title: "American Tourister App First Order 15%",
      code: "APPFIRST15",
      startsAt: new Date().toISOString(),
      customerGets: {
        value: {
          percentage: 0.15
        },
        items: {
          all: true
        }
      },
      appliesOncePerCustomer: false,
      customerSelection: {
        all: true
      }
    }
  };

  const appFirstRes = await fetch(`https://${session.shop}/admin/api/2026-07/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': session.accessToken
    },
    body: JSON.stringify({ query: mutation, variables: appFirstVars })
  });

  const appFirstJson = await appFirstRes.json();
  console.log('Mutation result for APPFIRST15:', JSON.stringify(appFirstJson, null, 2));
}

main().catch(console.error);
