import { Router } from 'express';

import { marketingContactSchema } from '@carbhejo/shared';

import { emailService } from '../../common/email/email.service.js';
import { asyncHandler, validateBody } from '../../common/http.js';
import { createPublicId } from '../../common/utils/id.js';
import { env } from '../../config/env.js';

export const publicRouter = Router();

const moveWindowLabels: Record<string, string> = {
  within_48_hours: 'Within 1 or 2 days',
  within_week: 'Within a week',
  within_month: 'Within a month',
};

publicRouter.post(
  '/contact',
  validateBody(marketingContactSchema),
  asyncHandler(async (req, res) => {
    const inquiryId = await createPublicId('INQ');
    const { name, phone, email, movingFrom, movingTo, vehicle, moveWindow, message } = req.body;
    const moveWindowLabel = moveWindowLabels[moveWindow] || moveWindow;

    await emailService.sendMail({
      to: env.MARKETING_CONTACT_EMAIL,
      subject: `CarBhejo inquiry ${inquiryId}`,
      html: `
        <h2>New CarBhejo transport inquiry</h2>
        <p><strong>Inquiry ID:</strong> ${inquiryId}</p>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Phone:</strong> ${phone}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Moving from:</strong> ${movingFrom}</p>
        <p><strong>Moving to:</strong> ${movingTo}</p>
        <p><strong>Vehicle:</strong> ${vehicle}</p>
        <p><strong>Preferred window:</strong> ${moveWindowLabel}</p>
        <p><strong>Message:</strong> ${message || 'No extra message provided.'}</p>
      `,
      text: [
        `Inquiry ID: ${inquiryId}`,
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Email: ${email}`,
        `Moving from: ${movingFrom}`,
        `Moving to: ${movingTo}`,
        `Vehicle: ${vehicle}`,
        `Preferred window: ${moveWindowLabel}`,
        `Message: ${message || 'No extra message provided.'}`,
      ].join('\n'),
    });

    res.status(201).json({
      success: true,
      inquiryId,
      message: 'Your request has been received.',
    });
  }),
);
