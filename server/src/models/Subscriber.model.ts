import mongoose, { Schema, type Model, type Types } from 'mongoose';

export const RECORD_TYPES = ['waitlist', 'partner_pilot'] as const;
export type RecordType = (typeof RECORD_TYPES)[number];

export const SUBSCRIBER_TYPES = [
  'waitlist',
  'coach_pilot',
  'club_pilot',
  'university_pilot',
] as const;
export type SubscriberType = (typeof SUBSCRIBER_TYPES)[number];

export const ACCESS_TARGETS = [
  'android',
  'web',
  'both',
  '1_25',
  '25_100',
  '100_plus',
] as const;
export type AccessTarget = (typeof ACCESS_TARGETS)[number];

export const SUBSCRIBER_STATUSES = ['waiting', 'invited'] as const;
export type SubscriberStatus = (typeof SUBSCRIBER_STATUSES)[number];

export const SOURCE_SECTIONS = ['hero_waitlist', 'partner_pilot'] as const;
export type SourceSection = (typeof SOURCE_SECTIONS)[number];

export interface ISubscriber {
  email: string;
  recordType: RecordType;
  subscriberType: SubscriberType;
  accessTarget: AccessTarget;
  status: SubscriberStatus;
  sourceSection: SourceSection;
  ukAcDomain: boolean;
  inviteCount: number;
  invitedAt: Date | null;
  lastInviteSentAt: Date | null;
  invitedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const subscriberSchema = new Schema<ISubscriber>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 320,
    },
    recordType: {
      type: String,
      required: true,
      enum: RECORD_TYPES,
    },
    subscriberType: {
      type: String,
      required: true,
      enum: SUBSCRIBER_TYPES,
    },
    accessTarget: {
      type: String,
      required: true,
      enum: ACCESS_TARGETS,
    },
    status: {
      type: String,
      required: true,
      enum: SUBSCRIBER_STATUSES,
      default: 'waiting',
    },
    sourceSection: {
      type: String,
      required: true,
      enum: SOURCE_SECTIONS,
    },
    ukAcDomain: {
      type: Boolean,
      required: true,
      default: false,
    },
    inviteCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    invitedAt: {
      type: Date,
      default: null,
    },
    lastInviteSentAt: {
      type: Date,
      default: null,
    },
    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: 'AdminUser',
      default: null,
    },
  },
  {
    collection: 'subscribers',
    timestamps: true,
  },
);

subscriberSchema.pre('validate', function normalizeAndFlagAcUk() {
  if (typeof this.email === 'string') {
    this.email = this.email.trim().toLowerCase();
    this.ukAcDomain = this.email.endsWith('.ac.uk');
  }
});

// ESR compound indexes for P04B dashboard filtering, KPI facets, and pagination
subscriberSchema.index({ recordType: 1, status: 1, createdAt: -1 });
subscriberSchema.index({ accessTarget: 1, createdAt: -1 });
subscriberSchema.index({ createdAt: -1 });

export const SubscriberModel: Model<ISubscriber> =
  (mongoose.models.Subscriber as Model<ISubscriber> | undefined) ??
  mongoose.model<ISubscriber>('Subscriber', subscriberSchema);
