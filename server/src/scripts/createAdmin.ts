import { createInterface } from 'node:readline/promises';
import { stdin as inputStream, stdout as outputStream } from 'node:process';
import dotenv from 'dotenv';
import { ZodError } from 'zod';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { ADMIN_ROLES, type AdminRole } from '../models/AdminUser.model.js';
import {
  CREATE_ADMIN_USAGE,
  createAdminInputSchema,
  parseCreateAdminArgs,
  upsertAdminAccount,
} from './adminProvisioning.js';

function resolveMongoUri(): string {
  dotenv.config({ quiet: true });
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error(
      'MONGODB_URI is required. Set it in server/.env or pass MONGODB_URI in the environment.',
    );
  }
  return uri;
}

async function promptMissingFields(
  initial: ReturnType<typeof parseCreateAdminArgs>,
): Promise<{
  email: string;
  password: string;
  fullName: string;
  role: AdminRole;
}> {
  const rl = createInterface({ input: inputStream, output: outputStream });

  try {
    const emailAnswer =
      initial.email || (await rl.question('Admin work email: ')).trim();

    let fullNameAnswer = initial.fullName;
    if (!fullNameAnswer) {
      const enteredName = (
        await rl.question('Full name [SMACKGYM Admin]: ')
      ).trim();
      fullNameAnswer = enteredName || 'SMACKGYM Admin';
    }

    let roleAnswer = initial.role;
    if (!roleAnswer) {
      const enteredRole = (
        await rl.question(`Role (${ADMIN_ROLES.join(' | ')}) [super_admin]: `)
      ).trim();
      roleAnswer = enteredRole || 'super_admin';
    }

    let passwordAnswer = initial.password;
    if (!passwordAnswer) {
      const pass1 = await rl.question('Password (12+ chars): ');
      const pass2 = await rl.question('Confirm password: ');
      if (pass1 !== pass2) {
        throw new Error('Passwords do not match.');
      }
      passwordAnswer = pass1;
    }

    return createAdminInputSchema.parse({
      email: emailAnswer,
      password: passwordAnswer,
      fullName: fullNameAnswer,
      role: roleAnswer,
    });
  } finally {
    rl.close();
  }
}

async function main(): Promise<void> {
  const parsed = parseCreateAdminArgs(process.argv.slice(2));

  if (parsed.help) {
    console.log(CREATE_ADMIN_USAGE);
    return;
  }

  let validated;
  if (parsed.email && parsed.password) {
    validated = createAdminInputSchema.parse({
      email: parsed.email,
      password: parsed.password,
      fullName: parsed.fullName || 'SMACKGYM Admin',
      role: parsed.role || 'super_admin',
    });
  } else if (inputStream.isTTY) {
    validated = await promptMissingFields(parsed);
  } else {
    throw new Error(
      `--email and --password are required in non-interactive mode.\n\n${CREATE_ADMIN_USAGE}`,
    );
  }

  const mongoUri = resolveMongoUri();
  await connectDatabase(mongoUri);

  try {
    const result = await upsertAdminAccount(validated);
    const verb = result.action === 'created' ? 'Created' : 'Updated';
    console.log(
      `${verb} admin account: ${result.email} | role=${result.role} | name="${result.fullName}" (${result.initials})`,
    );
  } finally {
    await disconnectDatabase();
  }
}

main().catch((err: unknown) => {
  if (err instanceof ZodError) {
    console.error(
      'Invalid admin details:',
      err.issues.map((issue) => issue.message).join('; '),
    );
  } else if (err instanceof Error) {
    console.error('Failed to create admin:', err.message);
  } else {
    console.error('Failed to create admin:', err);
  }
  process.exit(1);
});
