import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const s = await prisma.session.findFirst();
console.log(JSON.stringify(s, null, 2));
await prisma.$disconnect();
