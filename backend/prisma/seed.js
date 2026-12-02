const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const permissionDefinitions = [
  ['dashboard:view', 'View dashboard analytics'],
  ['members:view', 'View member records'],
  ['members:create', 'Create member records'],
  ['members:edit', 'Edit member records'],
  ['visitors:view', 'View visitor records'],
  ['visitors:create', 'Create visitor records'],
  ['groups:view', 'View member groups'],
  ['attendance:view', 'View attendance records'],
  ['attendance:create', 'Create attendance records'],
  ['contributions:view', 'View contributions'],
  ['contributions:create', 'Create contributions'],
  ['expenses:view', 'View expenses'],
  ['expenses:create', 'Create expenses'],
  ['messages:send', 'Send messages'],
  ['reports:export', 'Export reports'],
  ['users:manage', 'Manage users and roles']
];

const roleDefinitions = {
  admin: permissionDefinitions.map(([key]) => key),
  pastor: [
    'dashboard:view',
    'members:view',
    'visitors:view',
    'groups:view',
    'attendance:view',
    'reports:export'
  ],
  finance_officer: [
    'dashboard:view',
    'members:view',
    'contributions:view',
    'contributions:create',
    'expenses:view',
    'expenses:create',
    'reports:export'
  ],
  secretary: [
    'dashboard:view',
    'members:view',
    'members:create',
    'visitors:view',
    'visitors:create',
    'groups:view',
    'attendance:view'
  ],
  group_leader: ['members:view', 'groups:view', 'attendance:view', 'attendance:create'],
  attendance_officer: ['members:view', 'visitors:view', 'attendance:view', 'attendance:create'],
  content_manager: ['dashboard:view', 'messages:send'],
  viewer: ['dashboard:view']
};

async function main() {
  for (const [key, description] of permissionDefinitions) {
    await prisma.permission.upsert({
      where: { key },
      update: { description },
      create: { key, description }
    });
  }

  for (const [name, permissionKeys] of Object.entries(roleDefinitions)) {
    const role = await prisma.role.upsert({
      where: { name },
      update: { description: `${name.replace(/_/g, ' ')} role` },
      create: { name, description: `${name.replace(/_/g, ' ')} role` }
    });

    for (const key of permissionKeys) {
      const permission = await prisma.permission.findUniqueOrThrow({ where: { key } });
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id
          }
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id
        }
      });
    }
  }

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'admin' } });
  const passwordHash = await bcrypt.hash('AdminPassword123', 12);

  await prisma.user.upsert({
    where: { email: 'admin@church.local' },
    update: {
      firstName: 'System',
      lastName: 'Admin',
      roleId: adminRole.id,
      isActive: true
    },
    create: {
      email: 'admin@church.local',
      passwordHash,
      firstName: 'System',
      lastName: 'Admin',
      roleId: adminRole.id
    }
  });

  await prisma.smsCreditTransaction.create({
    data: {
      amount: 0,
      description: 'Initial SMS credit balance'
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
