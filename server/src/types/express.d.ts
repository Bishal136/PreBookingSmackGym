import type { EnvConfig } from '../config/env.js';
import type { EmailAdapter } from '../integrations/email.adapter.js';
import type { ValidatedRequestData } from '../middleware/validateRequest.js';
import type { AdminRole } from '../models/AdminUser.model.js';

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  fullName: string;
  initials: string;
  role: AdminRole;
}

declare global {
  namespace Express {
    interface Request {
      adminUser?: AuthenticatedAdmin;
    }

    interface Locals {
      validated?: ValidatedRequestData;
      envConfig?: EnvConfig;
      emailAdapter?: EmailAdapter;
    }
  }
}

export {};
