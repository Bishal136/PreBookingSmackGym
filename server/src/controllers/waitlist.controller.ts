import type { Request, Response } from 'express';
import {
  getPublicWaitlistStats,
  submitPartnerPilot,
  subscribeWaitlist,
} from '../services/waitlist.service.js';
import { catchAsync } from '../utils/catchAsync.js';
import type { PartnerPilotDto, SubscribeDto } from '../validators/waitlist.schema.js';

export const getStats = catchAsync(async (_req: Request, res: Response) => {
  const data = await getPublicWaitlistStats();
  res.status(200).json({
    success: true,
    data,
  });
});

export const subscribe = catchAsync(async (req: Request, res: Response) => {
  const dto = (res.locals.validated?.body ?? req.body) as SubscribeDto;
  const result = await subscribeWaitlist(dto);

  res.status(result.created ? 201 : 200).json({
    success: true,
    message: "You're on the SMACKGYM early access waitlist.",
  });
});

export const partnerPilot = catchAsync(async (req: Request, res: Response) => {
  const dto = (res.locals.validated?.body ?? req.body) as PartnerPilotDto;
  const result = await submitPartnerPilot(dto);

  res.status(result.created ? 201 : 200).json({
    success: true,
    message: 'Partner onboarding request received.',
  });
});
