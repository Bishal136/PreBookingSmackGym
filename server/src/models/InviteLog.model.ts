import mongoose, { Schema, type Model, type Types } from 'mongoose';

export const INVITE_ACTIONS = ['invite', 'resend'] as const;
export type InviteAction = (typeof INVITE_ACTIONS)[number];

export const INVITE_LOG_STATUSES = ['sent', 'failed'] as const;
export type InviteLogStatus = (typeof INVITE_LOG_STATUSES)[number];

export interface IInviteLog {
  subscriberId: Types.ObjectId;
  adminUserId: Types.ObjectId;
  action: InviteAction;
  providerMessageId: string | null;
  status: InviteLogStatus;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const inviteLogSchema = new Schema<IInviteLog>(
  {
    subscriberId: {
      type: Schema.Types.ObjectId,
      ref: 'Subscriber',
      required: true,
    },
    adminUserId: {
      type: Schema.Types.ObjectId,
      ref: 'AdminUser',
      required: true,
    },
    action: {
      type: String,
      required: true,
      enum: INVITE_ACTIONS,
    },
    providerMessageId: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: INVITE_LOG_STATUSES,
    },
    errorMessage: {
      type: String,
      default: null,
    },
  },
  {
    collection: 'invite_logs',
    timestamps: true,
  },
);

inviteLogSchema.index({ subscriberId: 1, createdAt: -1 });

export const InviteLogModel: Model<IInviteLog> =
  (mongoose.models.InviteLog as Model<IInviteLog> | undefined) ??
  mongoose.model<IInviteLog>('InviteLog', inviteLogSchema);
