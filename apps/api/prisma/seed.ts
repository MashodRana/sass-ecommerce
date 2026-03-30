import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pkg from 'pg';
const { Pool } = pkg;
import * as dotenv from 'dotenv';
import * as bcrypt from 'bcrypt';
dotenv.config();

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  console.log('Seeding...');

  const superAdminPassword = await bcrypt.hash('Admin@123', 10);
  const tenantAdminPassword = await bcrypt.hash('Tenant@123', 10);

  await prisma.subscription.deleteMany();
  await prisma.user.deleteMany();
  await prisma.plan.deleteMany();
  await prisma.tenant.deleteMany();

  const basicPlan = await prisma.plan.create({
    data: {
      id: 'plan-basic',
      name: 'Basic',
      price_monthly: 999,
      price_yearly: 9999,
      product_limit: 100,
      is_active: true,
    },
  });

  const growthPlan = await prisma.plan.create({
    data: {
      id: 'plan-growth',
      name: 'Growth',
      price_monthly: 1999,
      price_yearly: 19999,
      product_limit: 500,
      is_active: true,
    },
  });

  const legacyPlan = await prisma.plan.create({
    data: {
      id: 'plan-legacy-inactive',
      name: 'Legacy',
      price_monthly: 799,
      price_yearly: 7999,
      product_limit: 50,
      is_active: false,
    },
  });

  const deletedPlan = await prisma.plan.create({
    data: {
      id: 'plan-retired-deleted',
      name: 'Retired',
      price_monthly: 699,
      price_yearly: 6999,
      product_limit: 30,
      is_active: false,
      deleted_at: new Date('2026-01-01T00:00:00.000Z'),
    },
  });

  const activeTenant = await prisma.tenant.create({
    data: {
      id: 'tenant-active-alpha',
      name: 'Alpha Store',
      subdomain: 'alpha',
      status: 'ACTIVE',
      setup_completed: false,
    },
  });

  const suspendedTenant = await prisma.tenant.create({
    data: {
      id: 'tenant-suspended-zeta',
      name: 'Zeta Store',
      subdomain: 'zeta',
      status: 'SUSPENDED',
      setup_completed: false,
    },
  });

  const activeNoSubTenant = await prisma.tenant.create({
    data: {
      id: 'tenant-active-beta',
      name: 'Beta Store',
      subdomain: 'beta',
      status: 'ACTIVE',
      setup_completed: true,
    },
  });

  await prisma.user.createMany({
    data: [
      {
        id: 'user-super-admin',
        email: 'superadmin@platform.com',
        password: superAdminPassword,
        role: 'SUPER_ADMIN',
        auth_version: 0,
        tenant_id: null,
      },
      {
        id: 'user-alpha-admin',
        email: 'alpha-admin@platform.com',
        password: tenantAdminPassword,
        role: 'TENANT_ADMIN',
        auth_version: 0,
        tenant_id: activeTenant.id,
      },
      {
        id: 'user-zeta-admin',
        email: 'zeta-admin@platform.com',
        password: tenantAdminPassword,
        role: 'TENANT_ADMIN',
        auth_version: 0,
        tenant_id: suspendedTenant.id,
      },
      {
        id: 'user-beta-admin',
        email: 'beta-admin@platform.com',
        password: tenantAdminPassword,
        role: 'TENANT_ADMIN',
        auth_version: 0,
        tenant_id: activeNoSubTenant.id,
      },
    ],
  });

  await prisma.subscription.createMany({
    data: [
      {
        id: 'sub-active-alpha-basic',
        tenant_id: activeTenant.id,
        plan_id: basicPlan.id,
        status: 'ACTIVE',
        starts_at: new Date('2026-03-01T00:00:00.000Z'),
        expires_at: new Date('2026-04-01T00:00:00.000Z'),
      },
      {
        id: 'sub-expired-zeta-growth',
        tenant_id: suspendedTenant.id,
        plan_id: growthPlan.id,
        status: 'EXPIRED',
        starts_at: new Date('2025-11-01T00:00:00.000Z'),
        expires_at: new Date('2025-12-01T00:00:00.000Z'),
      },
    ],
  });

  console.log({
    superAdmin: 'superadmin@platform.com / Admin@123',
    tenantAdmins: [
      'alpha-admin@platform.com / Tenant@123 -> alpha.platform.test',
      'zeta-admin@platform.com / Tenant@123 -> zeta.platform.test',
      'beta-admin@platform.com / Tenant@123 -> beta.platform.test',
    ],
    plans: [basicPlan.id, growthPlan.id, legacyPlan.id, deletedPlan.id],
    tenants: [activeTenant.subdomain, suspendedTenant.subdomain, activeNoSubTenant.subdomain],
  });

  await prisma.$disconnect();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
