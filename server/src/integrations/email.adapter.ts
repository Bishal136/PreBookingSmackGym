import { randomUUID } from 'node:crypto';
import { getEnv, type EnvConfig } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface SendEmailResult {
  messageId: string;
}

export interface EmailAdapter {
  sendEmail(input: SendEmailInput): Promise<SendEmailResult>;
}

/**
 * Builds the transactional email adapter (Resend HTTPS API when configured, local no-op otherwise).
 */
export function createEmailAdapter(envConfig?: EnvConfig): EmailAdapter {
  const cfg = envConfig ?? getEnv();

  return {
    async sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
      if (!cfg.resendApiKey) {
        if (cfg.nodeEnv !== 'test') {
          console.log(
            JSON.stringify({
              level: 'info',
              message: 'Email adapter running in local no-op mode (RESEND_API_KEY unset)',
              subject: input.subject,
            }),
          );
        }
        return { messageId: `local-${randomUUID()}` };
      }

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: cfg.emailFrom,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          ...(input.text !== undefined && { text: input.text }),
        }),
      });

      if (!response.ok) {
        throw new AppError(
          'Failed to dispatch transactional email',
          502,
          'EMAIL_DISPATCH_FAILED',
        );
      }

      const json = (await response.json()) as { id?: string };
      return { messageId: json.id ?? randomUUID() };
    },
  };
}
