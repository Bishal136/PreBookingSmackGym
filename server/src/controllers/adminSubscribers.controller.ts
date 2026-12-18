import type { Request, Response } from 'express';
import { getEnv, type EnvConfig } from '../config/env.js';
import type { EmailAdapter } from '../integrations/email.adapter.js';
import {
  buildSubscribersCsv,
  getSubscriberEmails,
  listSubscribers,
} from '../services/adminSubscribers.service.js';
import { resendInvite, sendInitialInvite } from '../services/invite.service.js';
import { AppError } from '../utils/AppError.js';
import { catchAsync } from '../utils/catchAsync.js';
import type {
  BulkSelectionQuery,
  ListSubscribersQuery,
  SubscriberIdParam,
} from '../validators/adminSubscribers.schema.js';

export const getSubscribers = catchAsync(async (_req: Request, res: Response) => {
  const query = res.locals.validated?.query as ListSubscribersQuery;
  const data = await listSubscribers(query);

  res.status(200).json({
    success: true,
    data,
  });
});

export const copyEmails = catchAsync(async (_req: Request, res: Response) => {
  const query = res.locals.validated?.query as BulkSelectionQuery;
  const emails = await getSubscriberEmails(query);

  res.status(200).json({
    success: true,
    data: {
      emails,
      count: emails.length,
    },
  });
});

export const exportCsv = catchAsync(async (_req: Request, res: Response) => {
  const query = res.locals.validated?.query as BulkSelectionQuery;
  const csv = await buildSubscribersCsv(query);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="smackgym-subscribers.csv"',
  );
  res.status(200).send(csv);
});

function resolveInviteContext(req: Request) {
  if (!req.adminUser) {
    throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
  }
  const cfg = (req.app.locals.envConfig as EnvConfig | undefined) ?? getEnv();
  const adapter = req.app.locals.emailAdapter as EmailAdapter | undefined;
  return { adminUserId: req.adminUser.id, cfg, adapter };
}

export const inviteSubscriber = catchAsync(async (req: Request, res: Response) => {
  const { id } = (res.locals.validated?.params ?? req.params) as SubscriberIdParam;
  const { adminUserId, cfg, adapter } = resolveInviteContext(req);
  const data = await sendInitialInvite(id, adminUserId, adapter, cfg);

  res.status(200).json({
    success: true,
    data,
  });
});

export const resendSubscriberInvite = catchAsync(
  async (req: Request, res: Response) => {
    const { id } = (res.locals.validated?.params ?? req.params) as SubscriberIdParam;
    const { adminUserId, cfg, adapter } = resolveInviteContext(req);
    const data = await resendInvite(id, adminUserId, adapter, cfg);

    res.status(200).json({
      success: true,
      data,
    });
  },
);
