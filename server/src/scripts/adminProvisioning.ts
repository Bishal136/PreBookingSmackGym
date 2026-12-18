import { z } from 'zod';
import {
  ADMIN_ROLES,
  AdminUserModel,
  deriveInitials,
  type AdminRole,
} from '../models/AdminUser.model.js';

export const CREATE_ADMIN_USAGE = `Usage:
  npm run create:admin -- [options]

Options:
  -e, --email <email>       Staff work email (required in non-interactive mode)
  -p, --password <pass>     Password, minimum 12 characters (required non-interactive)
  -n, --name <fullName>     Display name (default: "SMACKGYM Admin")
  -r, --role <role>         super_admin | ops_admin (default: "super_admin")
  -h, --help                Show this help message

Environment fallbacks:
  ADMIN_EMAIL / SEED_ADMIN_EMAIL
  ADMIN_PASSWORD / SEED_ADMIN_PASSWORD
  ADMIN_NAME / SEED_ADMIN_NAME
  ADMIN_ROLE / SEED_ADMIN_ROLE
  MONGODB_URI               MongoDB connection string`;

export const createAdminInputSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, 'Work email is required')
    .max(320, 'Work email must not exceed 320 characters')
    .email('Please provide a valid admin email address')
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(12, 'Admin password must be at least 12 characters long')
    .max(200, 'Admin password must not exceed 200 characters'),
  fullName: z
    .string()
    .trim()
    .min(1, 'Full name cannot be empty')
    .max(120, 'Full name must not exceed 120 characters')
    .default('SMACKGYM Admin'),
  role: z.enum(ADMIN_ROLES).default('super_admin'),
});

export type CreateAdminInput = z.input<typeof createAdminInputSchema>;

export interface UpsertAdminResult {
  action: 'created' | 'updated';
  id: string;
  email: string;
  fullName: string;
  initials: string;
  role: AdminRole;
}

export interface ParsedCreateAdminArgs {
  help: boolean;
  email?: string;
  password?: string;
  fullName?: string;
  role?: string;
}

function readNextArg(argv: readonly string[], index: number, flag: string): string {
  const value = argv[index];
  if (value === undefined || value.startsWith('-')) {
    throw new Error(`Missing value for CLI option ${flag}`);
  }
  return value;
}

/**
 * Parses CLI flags and environment fallbacks for createAdmin / seedAdmin scripts.
 */
export function parseCreateAdminArgs(
  argv: readonly string[],
  env: NodeJS.ProcessEnv = process.env,
): ParsedCreateAdminArgs {
  const parsed: ParsedCreateAdminArgs = {
    help: false,
    email: env.ADMIN_EMAIL?.trim() || env.SEED_ADMIN_EMAIL?.trim() || undefined,
    password: env.ADMIN_PASSWORD ?? env.SEED_ADMIN_PASSWORD ?? undefined,
    fullName: env.ADMIN_NAME?.trim() || env.SEED_ADMIN_NAME?.trim() || undefined,
    role: env.ADMIN_ROLE?.trim() || env.SEED_ADMIN_ROLE?.trim() || undefined,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === undefined) {
      continue;
    }

    if (token === '--help' || token === '-h') {
      parsed.help = true;
      continue;
    }

    const eqIndex = token.indexOf('=');
    const flag = eqIndex >= 0 ? token.slice(0, eqIndex) : token;
    const inlineValue = eqIndex >= 0 ? token.slice(eqIndex + 1) : undefined;

    switch (flag) {
      case '--email':
      case '-e': {
        parsed.email = (
          inlineValue ?? readNextArg(argv, i + 1, flag)
        ).trim();
        if (inlineValue === undefined) i += 1;
        break;
      }
      case '--password':
      case '-p': {
        parsed.password = inlineValue ?? readNextArg(argv, i + 1, flag);
        if (inlineValue === undefined) i += 1;
        break;
      }
      case '--name':
      case '--full-name':
      case '-n': {
        parsed.fullName = (
          inlineValue ?? readNextArg(argv, i + 1, flag)
        ).trim();
        if (inlineValue === undefined) i += 1;
        break;
      }
      case '--role':
      case '-r': {
        parsed.role = (
          inlineValue ?? readNextArg(argv, i + 1, flag)
        ).trim();
        if (inlineValue === undefined) i += 1;
        break;
      }
      default:
        throw new Error(`Unknown option: ${flag}\n\n${CREATE_ADMIN_USAGE}`);
    }
  }

  return parsed;
}

/**
 * Validates admin details and creates or updates an active staff AdminUser record.
 * Relies on AdminUser pre-save middleware for bcrypt password hashing.
 */
export async function upsertAdminAccount(
  rawInput: CreateAdminInput,
): Promise<UpsertAdminResult> {
  const input = createAdminInputSchema.parse(rawInput);
  const initials = deriveInitials(input.fullName, input.email);

  const existing = await AdminUserModel.findOne({ email: input.email });
  if (existing) {
    existing.fullName = input.fullName;
    existing.initials = initials;
    existing.passwordHash = input.password;
    existing.role = input.role;
    existing.isActive = true;
    await existing.save();

    return {
      action: 'updated',
      id: existing._id.toString(),
      email: existing.email,
      fullName: existing.fullName,
      initials: existing.initials,
      role: existing.role,
    };
  }

  const created = await AdminUserModel.create({
    email: input.email,
    fullName: input.fullName,
    initials,
    passwordHash: input.password,
    role: input.role,
    isActive: true,
  });

  return {
    action: 'created',
    id: created._id.toString(),
    email: created.email,
    fullName: created.fullName,
    initials: created.initials,
    role: created.role,
  };
}
