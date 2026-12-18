import mongoose from 'mongoose';
import { getEnv, type EnvConfig } from '../config/env.js';
import { createEmailAdapter, type EmailAdapter } from '../integrations/email.adapter.js';
import { InviteLogModel, type InviteAction } from '../models/InviteLog.model.js';
import {
  SubscriberModel,
  type SubscriberStatus,
  type SubscriberType,
} from '../models/Subscriber.model.js';
import { AppError } from '../utils/AppError.js';

export interface InviteDispatchResult {
  subscriberId: string;
  email: string;
  status: SubscriberStatus;
  inviteCount: number;
  invitedAt: Date;
  lastInviteSentAt: Date;
  messageId: string;
}

function buildInviteEmail(
  email: string,
  subscriberType: SubscriberType,
  action: InviteAction,
  cfg: EnvConfig,
) {
  const origin = cfg.clientOriginList[0] ?? 'http://localhost:5173';
  const isPartner = subscriberType !== 'waitlist';
  const subjectPrefix = action === 'resend' ? 'Reminder: ' : '';
  const subject = isPartner
    ? `${subjectPrefix}Your SMACKGYM Partner Pilot Access Is Ready`
    : `${subjectPrefix}Your SMACKGYM Batch #01 Early Access Invite`;

  const html = isPartner
    ? `<p>Your SMACKGYM Studio &amp; Campus Pilot invitation is ready.</p><p>Visit <a href="${origin}">${origin}</a> to activate onboarding.</p>`
    : `<p>Welcome to SMACKGYM Batch #01 early access.</p><p>Open <a href="${origin}">${origin}</a> to claim your Android &amp; Web access.</p>`;

  const text = isPartner
    ? `Your SMACKGYM Studio & Campus Pilot invitation is ready: ${origin}`
    : `Welcome to SMACKGYM Batch #01 early access: ${origin}`;

  return { to: email, subject, html, text };
}

async function deliverAndLog(options: {
  subscriberId: string;
  adminUserId: string;
  email: string;
  subscriberType: SubscriberType;
  action: InviteAction;
  adapter: EmailAdapter;
  cfg: EnvConfig;
  onFailureRollback: () => Promise<void>;
}): Promise<string> {
  try {
    const emailPayload = buildInviteEmail(
      options.email,
      options.subscriberType,
      options.action,
      options.cfg,
    );
    const { messageId } = await options.adapter.sendEmail(emailPayload);

    await InviteLogModel.create({
      subscriberId: options.subscriberId,
      adminUserId: options.adminUserId,
      action: options.action,
      status: 'sent',
      providerMessageId: messageId,
      errorMessage: null,
    });

    return messageId;
  } catch (err) {
    await options.onFailureRollback();
    await InviteLogModel.create({
      subscriberId: options.subscriberId,
      adminUserId: options.adminUserId,
      action: options.action,
      status: 'failed',
      providerMessageId: null,
      errorMessage: err instanceof Error ? err.message : 'Email dispatch failed',
    });

    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(
      'Failed to dispatch invitation email',
      502,
      'EMAIL_DISPATCH_FAILED',
    );
  }
}

/**
 * Atomically promotes a `waiting` subscriber to `invited`, dispatches email, and records InviteLog.
 */
export async function sendInitialInvite(
  subscriberId: string,
  adminUserId: string,
  emailAdapter?: EmailAdapter,
  envConfig?: EnvConfig,
): Promise<InviteDispatchResult> {
  const cfg = envConfig ?? getEnv();
  const adapter = emailAdapter ?? createEmailAdapter(cfg);
  const now = new Date();

  const claimed = await SubscriberModel.findOneAndUpdate(
    { _id: subscriberId, status: 'waiting' },
    {
      $set: {
        status: 'invited',
        invitedAt: now,
        lastInviteSentAt: now,
        invitedBy: new mongoose.Types.ObjectId(adminUserId),
      },
      $inc: { inviteCount: 1 },
    },
    { returnDocument: 'after' },
  );

  if (!claimed) {
    const existing = await SubscriberModel.findById(subscriberId)
      .select('status')
      .lean();
    if (!existing) {
      throw new AppError('Subscriber not found', 404, 'SUBSCRIBER_NOT_FOUND');
    }
    throw new AppError(
      'Subscriber has already been invited',
      409,
      'ALREADY_INVITED',
    );
  }

  const messageId = await deliverAndLog({
    subscriberId,
    adminUserId,
    email: claimed.email,
    subscriberType: claimed.subscriberType,
    action: 'invite',
    adapter,
    cfg,
    onFailureRollback: async () => {
      await SubscriberModel.findByIdAndUpdate(subscriberId, {
        $set: {
          status: 'waiting',
          invitedAt: null,
          lastInviteSentAt: null,
          invitedBy: null,
        },
        $inc: { inviteCount: -1 },
      });
    },
  });

  return {
    subscriberId: claimed._id.toString(),
    email: claimed.email,
    status: claimed.status,
    inviteCount: claimed.inviteCount,
    invitedAt: claimed.invitedAt ?? now,
    lastInviteSentAt: claimed.lastInviteSentAt ?? now,
    messageId,
  };
}

/**
 * Re-dispatches an invite for an already-invited subscriber once cooldown expires.
 */
export async function resendInvite(
  subscriberId: string,
  adminUserId: string,
  emailAdapter?: EmailAdapter,
  envConfig?: EnvConfig,
): Promise<InviteDispatchResult> {
  const cfg = envConfig ?? getEnv();
  const adapter = emailAdapter ?? createEmailAdapter(cfg);
  const now = new Date();
  const cooldownMs = cfg.inviteResendCooldownMinutes * 60_000;
  const cooldownCutoff = new Date(now.getTime() - cooldownMs);

  const previous = await SubscriberModel.findOneAndUpdate(
    {
      _id: subscriberId,
      status: 'invited',
      $or: [
        { lastInviteSentAt: null },
        { lastInviteSentAt: { $lte: cooldownCutoff } },
      ],
    },
    {
      $set: {
        lastInviteSentAt: now,
        invitedBy: new mongoose.Types.ObjectId(adminUserId),
      },
      $inc: { inviteCount: 1 },
    },
    { returnDocument: 'before' },
  );

  if (!previous) {
    const existing = await SubscriberModel.findById(subscriberId)
      .select('status')
      .lean();
    if (!existing) {
      throw new AppError('Subscriber not found', 404, 'SUBSCRIBER_NOT_FOUND');
    }
    if (existing.status !== 'invited') {
      throw new AppError(
        'Subscriber must be invited before resending',
        409,
        'NOT_YET_INVITED',
      );
    }
    throw new AppError(
      `Please wait ${cfg.inviteResendCooldownMinutes} minutes before resending an invite`,
      429,
      'RESEND_COOLDOWN',
    );
  }

  const messageId = await deliverAndLog({
    subscriberId,
    adminUserId,
    email: previous.email,
    subscriberType: previous.subscriberType,
    action: 'resend',
    adapter,
    cfg,
    onFailureRollback: async () => {
      await SubscriberModel.findByIdAndUpdate(subscriberId, {
        $set: {
          lastInviteSentAt: previous.lastInviteSentAt,
          invitedBy: previous.invitedBy,
        },
        $inc: { inviteCount: -1 },
      });
    },
  });

  return {
    subscriberId: previous._id.toString(),
    email: previous.email,
    status: previous.status,
    inviteCount: previous.inviteCount + 1,
    invitedAt: previous.invitedAt ?? now,
    lastInviteSentAt: now,
    messageId,
  };
}
