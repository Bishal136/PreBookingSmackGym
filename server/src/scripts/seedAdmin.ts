import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { getEnv } from '../config/env.js';
import { ADMIN_ROLES, type AdminRole } from '../models/AdminUser.model.js';
import { upsertAdminAccount } from './adminProvisioning.js';

async function seedAdmin(): Promise<void> {
  const cfg = getEnv();
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const fullName = process.env.SEED_ADMIN_NAME?.trim() || 'SMACKGYM Admin';
  const rawRole = process.env.SEED_ADMIN_ROLE?.trim() as AdminRole | undefined;
  const role: AdminRole =
    rawRole && ADMIN_ROLES.includes(rawRole) ? rawRole : 'super_admin';

  if (!email || !password || password.length < 12) {
    throw new Error(
      'SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (12+ chars) are required to seed an admin user.',
    );
  }

  await connectDatabase(cfg.mongodbUri);

  try {
    const result = await upsertAdminAccount({
      email,
      password,
      fullName,
      role,
    });
    const verb = result.action === 'created' ? 'Created' : 'Updated';
    console.log(`${verb} admin account: ${result.email} (${result.role})`);
  } finally {
    await disconnectDatabase();
  }
}

seedAdmin().catch((err: unknown) => {
  console.error('Admin seeding failed:', err);
  process.exit(1);
});
