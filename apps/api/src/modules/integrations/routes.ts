// @ts-nocheck
import { Router } from 'express';

import { authenticate, AuthenticatedRequest } from '../../common/auth.js';
import { asyncHandler } from '../../common/http.js';
import { mapsService } from '../../common/maps/maps.service.js';
import { paymentsService } from '../../common/payments/payments.service.js';
import { vinService } from '../../common/vin/vin.service.js';

export const integrationRouter = Router();
integrationRouter.use(authenticate);

integrationRouter.get(
  '/vin/:vin',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const data = await vinService.decode(req.params.vin);
    res.json({ data });
  }),
);

integrationRouter.get(
  '/address-suggestions',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const items = await mapsService.addressSuggestions(String(req.query.q || ''));
    res.json({ items });
  }),
);

integrationRouter.post(
  '/route-estimate',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const route = await mapsService.estimateRoute(req.body.pickup, req.body.delivery);
    res.json({ route });
  }),
);

integrationRouter.post(
  '/payments/intent',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const paymentIntent = await paymentsService.createPaymentIntent(req.body);
    res.json({ paymentIntent });
  }),
);

