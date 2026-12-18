import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
for (const name of ['Work', 'Personal', 'Meetings', 'Projects', 'Learning', 'Administration']) {
  await prisma.category.upsert({ where: { name }, update: {}, create: { name, isCustom: false } });
}
await prisma.$disconnect();
console.log('Default NEXUS categories are ready.');
