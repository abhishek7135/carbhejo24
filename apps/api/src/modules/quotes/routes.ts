// @ts-nocheck
import mongoose from 'mongoose';
import { Router } from 'express';
import {
  calculateQuotePricing,
  paginationSchema,
  quoteCreateSchema,
  quotePricingInputSchema,
  quoteStatusUpdateSchema,
} from '@carbhejo/shared';

import { authenticate, AuthenticatedRequest } from '../../common/auth.js';
import { AppError, asyncHandler, buildListResponse, parsePagination, validateBody, validateQuery } from '../../common/http.js';
import { assertQuoteTransition, buildTenantFilter, canViewInternalFields } from '../../common/policies/access.js';
import { mapsService } from '../../common/maps/maps.service.js';
import { auditService } from '../../common/services/audit.service.js';
import { notificationService } from '../../common/services/notification.service.js';
import { createPublicId } from '../../common/utils/id.js';
import { CustomerModel, OrderModel, QuoteModel } from '../../db/models.js';

const sanitizeQuote = (quote: any, role: string) => {
  const data = quote.toObject ? quote.toObject() : quote;
  if (!canViewInternalFields(role)) {
    delete data.notes;
  }
  return data;
};

const buildCustomerSnapshot = async (body: any, companyId: string) => {
  if (body.customerId) {
    const customer = await CustomerModel.findById(body.customerId);
    if (!customer) throw new AppError(404, 'Customer not found');
    return {
      customerId: customer._id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      companyName: customer.companyName,
    };
  }
  if (body.customer) return body.customer;
  return { name: 'Direct Request', email: '', phone: '' };
};

const resolveVehicleCondition = (vehicles: Array<{ vehicleCondition?: string }> = []) =>
  vehicles.some((vehicle) => vehicle.vehicleCondition === 'inoperable') ? 'inoperable' : 'running';

const quoteEstimateSchema = quotePricingInputSchema
  .omit({ vehicleCondition: true })
  .extend({ pickup: quoteCreateSchema.shape.pickup, delivery: quoteCreateSchema.shape.delivery });

export const quoteRouter = Router();
quoteRouter.use(authenticate);

quoteRouter.post(
  '/estimate',
  validateBody(quoteEstimateSchema),
  asyncHandler(async (req, res) => {
    const route = await mapsService.estimateRoute(req.body.pickup, req.body.delivery);
    const pricing = calculateQuotePricing({
      ...req.body,
      distanceMiles: route.distanceMiles,
      vehicleCondition: resolveVehicleCondition(req.body.vehicles),
    });
    res.json({ route, pricing });
  }),
);

quoteRouter.get(
  '/',
  validateQuery(paginationSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { page, pageSize, sortBy, sortOrder } = parsePagination(req.query);
    const search = req.query.search
      ? {
          $or: [
            { publicId: { $regex: req.query.search, $options: 'i' } },
            { 'customerSnapshot.name': { $regex: req.query.search, $options: 'i' } },
          ],
        }
      : {};
    const status = req.query.status ? { status: req.query.status } : {};
    const filter = buildTenantFilter(req, { extra: { ...search, ...status } });
    const [items, total] = await Promise.all([
      QuoteModel.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip((page - 1) * pageSize)
        .limit(pageSize),
      QuoteModel.countDocuments(filter),
    ]);

    res.json(
      buildListResponse(
        items.map((item) => sanitizeQuote(item, req.user!.role)),
        total,
        page,
        pageSize,
      ),
    );
  }),
);

quoteRouter.post(
  '/',
  validateBody(quoteCreateSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const companyId = req.body.companyId || req.user!.companyId;
    if (!companyId) throw new AppError(400, 'companyId is required');
    const route = await mapsService.estimateRoute(req.body.pickup, req.body.delivery);
    const pricing = calculateQuotePricing({
      distanceMiles: route.distanceMiles,
      carrierType: req.body.carrierType,
      deliverySpeed: req.body.deliverySpeed,
      vehicleCondition: resolveVehicleCondition(req.body.vehicles),
      brokerFee: req.body.brokerFee,
      optionalSurcharges: req.body.optionalSurcharges,
      vehicles: req.body.vehicles,
    });
    const quote = await QuoteModel.create({
      companyId,
      publicId: await createPublicId('QT'),
      customerId: req.body.customerId || null,
      customerSnapshot: await buildCustomerSnapshot(req.body, companyId),
      createdBy: req.user!.id,
      assignedTo: req.body.assignedTo || null,
      status: req.body.status,
      validUntil: req.body.validUntil,
      pickup: await mapsService.validateAddress(req.body.pickup),
      delivery: await mapsService.validateAddress(req.body.delivery),
      route,
      carrierType: req.body.carrierType,
      deliverySpeed: req.body.deliverySpeed,
      vehicles: req.body.vehicles,
      pricing,
      notes: req.body.notes,
      clientNotes: req.body.clientNotes,
      history: [
        {
          status: req.body.status,
          note: 'Quote created',
          actorId: req.user!.id,
          actorName: req.user!.name,
        },
      ],
    });

    await notificationService.create({
      companyId,
      roles: ['super_admin', 'admin', 'company_admin'],
      type: 'quote_status_changed',
      title: `${quote.publicId} created`,
      message: `A new quote was created for ${quote.customerSnapshot?.name || 'customer'}.`,
      entityType: 'quote',
      entityId: String(quote._id),
      createdBy: req.user!.id,
      actionUrl: `/app/quotes/${quote._id}`,
    });
    await auditService.record(req, 'quote.created', 'quote', String(quote._id));

    res.status(201).json({ quote: sanitizeQuote(quote, req.user!.role) });
  }),
);

quoteRouter.get(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const quote = await QuoteModel.findById(req.params.id);
    if (!quote) throw new AppError(404, 'Quote not found');
    const scoped = buildTenantFilter(req, { extra: { _id: quote._id } });
    if (!(await QuoteModel.exists(scoped))) throw new AppError(403, 'Tenant scope violation');
    res.json({ quote: sanitizeQuote(quote, req.user!.role) });
  }),
);

quoteRouter.patch(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const quote = await QuoteModel.findById(req.params.id);
    if (!quote) throw new AppError(404, 'Quote not found');
    const scoped = buildTenantFilter(req, { extra: { _id: quote._id } });
    if (!(await QuoteModel.exists(scoped))) throw new AppError(403, 'Tenant scope violation');

    Object.assign(quote, req.body);
    if (req.body.pickup || req.body.delivery || req.body.vehicles || req.body.brokerFee || req.body.optionalSurcharges) {
      const route = await mapsService.estimateRoute(quote.pickup as any, quote.delivery as any);
      quote.route = route;
      quote.pricing = calculateQuotePricing({
        distanceMiles: route.distanceMiles,
        carrierType: quote.carrierType,
        deliverySpeed: quote.deliverySpeed,
        vehicleCondition: (quote.vehicles as any[]).some((vehicle) => vehicle.vehicleCondition === 'inoperable') ? 'inoperable' : 'running',
        brokerFee: Number((quote.pricing as any)?.brokerFee || 0),
        optionalSurcharges: ((req.body.optionalSurcharges || []) as any[]),
        vehicles: quote.vehicles as any,
      }) as any;
    }
    await quote.save();
    await auditService.record(req, 'quote.updated', 'quote', String(quote._id), req.body);
    res.json({ quote: sanitizeQuote(quote, req.user!.role) });
  }),
);

quoteRouter.post(
  '/:id/status',
  validateBody(quoteStatusUpdateSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const quote = await QuoteModel.findById(req.params.id);
    if (!quote) throw new AppError(404, 'Quote not found');
    if (!(await QuoteModel.exists(buildTenantFilter(req, { extra: { _id: quote._id } })))) {
      throw new AppError(403, 'Tenant scope violation');
    }
    assertQuoteTransition(quote.status, req.body.status);
    quote.status = req.body.status;
    quote.history.push({
      status: req.body.status,
      note: req.body.note,
      actorId: req.user!.id,
      actorName: req.user!.name,
      changedAt: new Date(),
    });
    await quote.save();

    await notificationService.create({
      companyId: String(quote.companyId),
      roles: ['super_admin', 'admin', 'company_admin'],
      type: 'quote_status_changed',
      title: `${quote.publicId} updated`,
      message: `Quote moved to ${req.body.status.replace(/_/g, ' ')}.`,
      entityType: 'quote',
      entityId: String(quote._id),
      createdBy: req.user!.id,
      actionUrl: `/app/quotes/${quote._id}`,
    });
    await auditService.record(req, 'quote.status_changed', 'quote', String(quote._id), req.body);
    res.json({ quote: sanitizeQuote(quote, req.user!.role) });
  }),
);

quoteRouter.post(
  '/:id/convert',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const quote = await QuoteModel.findById(req.params.id);
    if (!quote) throw new AppError(404, 'Quote not found');
    if (!(await QuoteModel.exists(buildTenantFilter(req, { extra: { _id: quote._id } })))) {
      throw new AppError(403, 'Tenant scope violation');
    }
    if (quote.status !== 'approved') {
      throw new AppError(400, 'Only approved quotes can be converted');
    }

    const order = await OrderModel.create({
      companyId: quote.companyId,
      publicId: await createPublicId('OR'),
      quoteId: quote._id,
      customerId: quote.customerId,
      customerSnapshot: quote.customerSnapshot,
      createdBy: req.user!.id,
      assignedTo: quote.assignedTo,
      status: 'pending',
      pickup: quote.pickup,
      delivery: quote.delivery,
      route: quote.route,
      schedule: {
        earliestPickup: new Date(),
        estimatedDelivery: new Date(Date.now() + Number((quote.route as any)?.estimatedDurationHours || 48) * 3600 * 1000),
      },
      vehicles: quote.vehicles,
      pricing: {
        ...(quote.pricing as any),
        carrierPrice: (quote.pricing as any)?.totalCarrierPrice,
        clientPrice: (quote.pricing as any)?.totalClientPrice,
      },
      specialInstructions: quote.clientNotes,
      clientNotes: quote.clientNotes,
      statusHistory: [
        {
          status: 'pending',
          note: 'Created from approved quote',
          actorId: req.user!.id,
          actorName: req.user!.name,
          changedAt: new Date(),
        },
      ],
    });

    quote.status = 'converted_to_order';
    quote.history.push({
      status: 'converted_to_order',
      note: 'Converted to order',
      actorId: req.user!.id,
      actorName: req.user!.name,
      changedAt: new Date(),
    });
    await quote.save();

    await notificationService.create({
      companyId: String(quote.companyId),
      roles: ['super_admin', 'admin', 'company_admin'],
      type: 'order_status_changed',
      title: `${quote.publicId} converted`,
      message: 'Approved quote converted into a live order.',
      entityType: 'order',
      entityId: String(order._id),
      createdBy: req.user!.id,
      actionUrl: `/app/orders/${order._id}`,
    });
    await auditService.record(req, 'quote.converted', 'quote', String(quote._id), {
      orderId: String(order._id),
    });

    res.status(201).json({ order });
  }),
);


