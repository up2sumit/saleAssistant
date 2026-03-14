import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
  const admins = await prisma.adminUser.findMany();
  console.log('Admins in DB:');
  admins.forEach(a => {
    console.log(`- ${a.name} (${a.email}): ${a.role} [${a.active ? 'ACTIVE' : 'INACTIVE'}]`);
  });
  
  // Make the demo admin a SUPER_ADMIN for testing if needed
  const demoEmail = 'admin@salesagent.demo';
  const demoAdmin = admins.find(a => a.email === demoEmail);
  if (demoAdmin && demoAdmin.role !== 'SUPER_ADMIN') {
    console.log(`Updating ${demoEmail} to SUPER_ADMIN...`);
    await prisma.adminUser.update({
      where: { id: demoAdmin.id },
      data: { role: 'SUPER_ADMIN' }
    });
    console.log('Update complete.');
  }
}

check().catch(console.error).finally(() => prisma.$disconnect());
