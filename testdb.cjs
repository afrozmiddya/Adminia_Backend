const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
prisma.user.findUnique({
  where: { email: "demo4@gmail.com" },
  include: { student: { include: { applications: true } } }
}).then(res => console.log(JSON.stringify(res, null, 2)))
  .catch(console.error)
  .finally(() => prisma.$disconnect());
