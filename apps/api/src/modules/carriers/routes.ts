// @ts-nocheck
import { Router } from 'express';
import { paginationSchema } from '@carbhejo/shared';

import { authenticate, AuthenticatedRequest } from '../../common/auth.js';
import { AppError, asyncHandler, buildListResponse, parsePagination, validateBody, validateQuery } from '../../common/http.js';
import { auditService } from '../../common/services/audit.service.js';
import { CarrierModel } from '../../db/models.js';

export const carrierRouter = Router();
carrierRouter.use(authenticate);

carrierRouter.get(
  '/',
  validateQuery(paginationSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { page, pageSize, sortBy, sortOrder } = parsePagination(req.query);
    const search = req.query.search ? { $text: { $search: String(req.query.search) } } : {};
    const [items, total] = await Promise.all([
      CarrierModel.find(search)
        .sort({ [sortBy]: sortOrder })
        .skip((page - 1) * pageSize)
        .limit(pageSize),
      CarrierModel.countDocuments(search),
    ]);
    res.json(buildListResponse(items, total, page, pageSize));
  }),
);

carrierRouter.post(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const carrier = await CarrierModel.create({
      ...req.body,
      preferredVehicleTypes: req.body.preferredVehicleTypes || [],
      carrierTypes: req.body.carrierTypes || [],
      serviceZones: req.body.serviceZones || [],
    });
    await auditService.record(req, 'carrier.created', 'carrier', String(carrier._id), req.body);
    res.status(201).json({ carrier });
  }),
);

carrierRouter.patch(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const carrier = await CarrierModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!carrier) throw new AppError(404, 'Carrier not found');
    await auditService.record(req, 'carrier.updated', 'carrier', String(carrier._id), req.body);
    res.json({ carrier });
  }),
);

carrierRouter.post(
  '/match',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const candidates = await CarrierModel.find({ availability: { $ne: 'offline' } }).lean();
    const pickupState = req.body.pickupState;
    const deliveryState = req.body.deliveryState;
    const vehicleTypes = req.body.vehicleTypes || [];
    const ranked = candidates
      .map((carrier) => {
        const zoneScore = carrier.serviceZones.some((zone) => zone === pickupState || zone === deliveryState) ? 25 : 10;
        const vehicleScore = carrier.preferredVehicleTypes.some((type) => vehicleTypes.includes(type)) ? 20 : 6;
        const costScore = carrier.baseCostPerMile ? Math.max(0, 25 - carrier.baseCostPerMile * 10) : 12;
        const timingScore = carrier.averageResponseHours ? Math.max(0, 20 - carrier.averageResponseHours) : 8;
        const ratingScore = carrier.rating * 6;
        return {
          carrier,
          score: Number((zoneScore + vehicleScore + costScore + timingScore + ratingScore).toFixed(2)),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    res.json({ items: ranked });
  }),
);

