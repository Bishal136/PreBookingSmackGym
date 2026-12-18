import bcrypt from 'bcryptjs';
import mongoose, { Schema, type Model } from 'mongoose';

export const ADMIN_ROLES = ['super_admin', 'ops_admin'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export interface IAdminUser {
  email: string;
  fullName: string;
  initials: string;
  passwordHash: string | null;
  googleSubjectId: string | null;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$/;
const BCRYPT_COST = 12;

export function deriveInitials(fullName: string, email: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  if (parts.length >= 2) {
    const first = parts[0]?.[0] ?? '';
    const last = parts[parts.length - 1]?.[0] ?? '';
    return (first + last).toUpperCase();
  }
  const source = parts[0] || email;
  return source.slice(0, 2).toUpperCase();
}

const adminUserSchema = new Schema<IAdminUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 320,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    initials: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 1,
      maxlength: 3,
    },
    passwordHash: {
      type: String,
      default: null,
      select: false,
    },
    googleSubjectId: {
      type: String,
      default: null,
      sparse: true,
    },
    role: {
      type: String,
      required: true,
      enum: ADMIN_ROLES,
      default: 'ops_admin',
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'admin_users',
    timestamps: true,
  },
);

adminUserSchema.pre('validate', function normalizeAdminProfile() {
  if (typeof this.email === 'string') {
    this.email = this.email.trim().toLowerCase();
  }
  if (!this.initials && (this.fullName || this.email)) {
    this.initials = deriveInitials(this.fullName ?? '', this.email ?? '');
  }
});

adminUserSchema.pre('save', async function hashModifiedPassword() {
  if (
    this.isModified('passwordHash') &&
    typeof this.passwordHash === 'string' &&
    this.passwordHash.length > 0 &&
    !BCRYPT_HASH_PATTERN.test(this.passwordHash)
  ) {
    this.passwordHash = await bcrypt.hash(this.passwordHash, BCRYPT_COST);
  }
});

export const AdminUserModel: Model<IAdminUser> =
  (mongoose.models.AdminUser as Model<IAdminUser> | undefined) ??
  mongoose.model<IAdminUser>('AdminUser', adminUserSchema);
