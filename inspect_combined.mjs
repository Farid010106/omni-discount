import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const sessions = await prisma.session.findMany();
  console.log('Sessions count:', sessions.length);
  for (const s of sessions) {
    console.log({ id: s.id, shop: s.shop, isOnline: s.isOnline, expires: s.expires });
  }
}

main().catch(console.error);
