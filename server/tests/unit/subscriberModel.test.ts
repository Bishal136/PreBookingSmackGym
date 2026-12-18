import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SubscriberModel } from '../../src/models/Subscriber.model.js';

let mongoServer: MongoMemoryServer;

describe('SubscriberModel', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await SubscriberModel.syncIndexes();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await SubscriberModel.deleteMany({});
  });

  it('normalizes email (trim + lowercase) and enforces unique email index', async () => {
    const first = await SubscriberModel.create({
      email: '  Daniel.Harris@GMAIL.com ',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'both',
      sourceSection: 'hero_waitlist',
    });

    expect(first.email).toBe('daniel.harris@gmail.com');
    expect(first.status).toBe('waiting');
    expect(first.inviteCount).toBe(0);
    expect(first.invitedAt).toBeNull();
    expect(first.lastInviteSentAt).toBeNull();
    expect(first.invitedBy).toBeNull();

    await expect(
      SubscriberModel.create({
        email: 'daniel.harris@gmail.com',
        recordType: 'waitlist',
        subscriberType: 'waitlist',
        accessTarget: 'android',
        sourceSection: 'hero_waitlist',
      }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it('automatically computes ukAcDomain from normalized email', async () => {
    const lboro = await SubscriberModel.create({
      email: 'H.Patel@LBORO.AC.UK',
      recordType: 'partner_pilot',
      subscriberType: 'university_pilot',
      accessTarget: '100_plus',
      sourceSection: 'partner_pilot',
    });
    const kcl = await SubscriberModel.create({
      email: 'a.rahman@kcl.ac.uk',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'both',
      sourceSection: 'hero_waitlist',
    });
    const gmail = await SubscriberModel.create({
      email: 'sophie@gmail.com',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'android',
      sourceSection: 'hero_waitlist',
    });

    expect(lboro.ukAcDomain).toBe(true);
    expect(kcl.ukAcDomain).toBe(true);
    expect(gmail.ukAcDomain).toBe(false);
  });

  it('rejects invalid enum values for recordType, subscriberType, accessTarget, and status', async () => {
    await expect(
      SubscriberModel.create({
        email: 'bad-record@example.com',
        recordType: 'invalid_record',
        subscriberType: 'waitlist',
        accessTarget: 'both',
        sourceSection: 'hero_waitlist',
      }),
    ).rejects.toThrow(/ValidationError|is not a valid enum value/);

    await expect(
      SubscriberModel.create({
        email: 'bad-sub@example.com',
        recordType: 'waitlist',
        subscriberType: 'invalid_sub',
        accessTarget: 'both',
        sourceSection: 'hero_waitlist',
      }),
    ).rejects.toThrow(/ValidationError|is not a valid enum value/);

    await expect(
      SubscriberModel.create({
        email: 'bad-access@example.com',
        recordType: 'waitlist',
        subscriberType: 'waitlist',
        accessTarget: 'ios',
        sourceSection: 'hero_waitlist',
      }),
    ).rejects.toThrow(/ValidationError|is not a valid enum value/);

    await expect(
      SubscriberModel.create({
        email: 'bad-status@example.com',
        recordType: 'waitlist',
        subscriberType: 'waitlist',
        accessTarget: 'both',
        sourceSection: 'hero_waitlist',
        status: 'archived',
      }),
    ).rejects.toThrow(/ValidationError|is not a valid enum value/);
  });

  it('creates the 4 expected ESR compound indexes', async () => {
    const indexes = await SubscriberModel.collection.indexes();
    const indexNames = indexes.map((idx) => idx.name);

    expect(indexNames).toEqual(
      expect.arrayContaining([
        'email_1',
        'recordType_1_status_1_createdAt_-1',
        'accessTarget_1_createdAt_-1',
        'createdAt_-1',
      ]),
    );
  });
});
