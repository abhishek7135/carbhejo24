// @ts-nocheck
import { Router } from 'express';
import { orderCreateSchema, orderStatusUpdateSchema, paginationSchema } from '@carbhejo/shared';

import { authenticate, AuthenticatedRequest } from '../../common/auth.js';
import { AppError, asyncHandler, buildListResponse, parsePagination, validateBody, validateQuery } from '../../common/http.js';
import { assertOrderTransition, buildTenantFilter, canViewInternalFields } from '../../common/policies/access.js';
import { mapsService } from '../../common/maps/maps.service.js';
import { auditService } from '../../common/services/audit.service.js';
import { notificationService } from '../../common/services/notification.service.js';
import { createPublicId } from '../../common/utils/id.js';
import { CarrierModel, CustomerModel, OrderModel, QuoteModel } from '../../db/models.js';

const sanitizeOrder = (order: any, role: string) => {
  const data = order.toObject ? order.toObject() : order;
  if (!canViewInternalFields(role)) {
    delete data.internalNotes;
  }
  return data;
};

export const orderRouter = Router();
orderRouter.use(authenticate);

orderRouter.get(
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
      OrderModel.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip((page - 1) * pageSize)
        .limit(pageSize),
      OrderModel.countDocuments(filter),
    ]);
    res.json(
      buildListResponse(
        items.map((item) => sanitizeOrder(item, req.user!.role)),
        total,
        page,
        pageSize,
      ),
    );
  }),
);

orderRouter.post(
  '/',
  validateBody(orderCreateSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const companyId = req.body.companyId || req.user!.companyId;
    if (!companyId) throw new AppError(400, 'companyId is required');

    let customerSnapshot = { name: 'Direct Order', email: '', phone: '' } as Record<string, any>;
    if (req.body.customerId) {
      const customer = await CustomerModel.findById(req.body.customerId);
      if (!customer) throw new AppError(404, 'Customer not found');
      customerSnapshot = {
        customerId: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
      };
    }

    const route = await mapsService.estimateRoute(req.body.pickup, req.body.delivery);
    const order = await OrderModel.create({
      companyId,
      publicId: await createPublicId('OR'),
      quoteId: req.body.quoteId || null,
      customerId: req.body.customerId || null,
      customerSnapshot,
      createdBy: req.user!.id,
      assignedTo: req.body.assignedTo || null,
      status: 'pending',
      pickup: await mapsService.validateAddress(req.body.pickup),
      delivery: await mapsService.validateAddress(req.body.delivery),
      route,
      schedule: req.body.schedule,
      vehicles: req.body.vehicles,
      pricing: req.body.pricing,
      carrierId: req.body.carrierId || null,
      driver: req.body.driver,
      specialInstructions: req.body.specialInstructions,
      clientNotes: req.body.specialInstructions,
      statusHistory: [
        {
          status: 'pending',
          note: 'Order created',
          actorId: req.user!.id,
          actorName: req.user!.name,
          changedAt: new Date(),
        },
      ],
    });

    await notificationService.create({
      companyId,
      roles: ['super_admin', 'admin', 'company_admin'],
      type: 'order_status_changed',
      title: `${order.publicId} created`,
      message: 'A new shipment order was opened.',
      entityType: 'order',
      entityId: String(order._id),
      createdBy: req.user!.id,
      actionUrl: `/app/orders/${order._id}`,
    });
    await auditService.record(req, 'order.created', 'order', String(order._id));
    res.status(201).json({ order: sanitizeOrder(order, req.user!.role) });
  }),
);

orderRouter.get(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const order = await OrderModel.findById(req.params.id);
    if (!order) throw new AppError(404, 'Order not found');
    if (!(await OrderModel.exists(buildTenantFilter(req, { extra: { _id: order._id } })))) {
      throw new AppError(403, 'Tenant scope violation');
    }
    res.json({ order: sanitizeOrder(order, req.user!.role) });
  }),
);

orderRouter.patch(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const order = await OrderModel.findById(req.params.id);
    if (!order) throw new AppError(404, 'Order not found');
    if (!(await OrderModel.exists(buildTenantFilter(req, { extra: { _id: order._id } })))) {
      throw new AppError(403, 'Tenant scope violation');
    }
    Object.assign(order, req.body);
    await order.save();
    await auditService.record(req, 'order.updated', 'order', String(order._id), req.body);
    res.json({ order: sanitizeOrder(order, req.user!.role) });
  }),
);

orderRouter.post(
  '/:id/status',
  validateBody(orderStatusUpdateSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const order = await OrderModel.findById(req.params.id);
    if (!order) throw new AppError(404, 'Order not found');
    if (!(await OrderModel.exists(buildTenantFilter(req, { extra: { _id: order._id } })))) {
      throw new AppError(403, 'Tenant scope violation');
    }
    assertOrderTransition(order.status, req.body.status);
    order.status = req.body.status;
    if (req.body.status === 'delivered') order.deliveredAt = new Date();
    if (req.body.status === 'completed') order.completedAt = new Date();
    order.statusHistory.push({
      status: req.body.status,
      note: req.body.note,
      actorId: req.user!.id,
      actorName: req.user!.name,
      changedAt: new Date(),
    });
    await order.save();

    await notificationService.create({
      companyId: String(order.companyId),
      roles: ['super_admin', 'admin', 'company_admin'],
      type: 'order_status_changed',
      title: `${order.publicId} updated`,
      message: `Order moved to ${req.body.status.replace(/_/g, ' ')}.`,
      entityType: 'order',
      entityId: String(order._id),
      createdBy: req.user!.id,
      actionUrl: `/app/orders/${order._id}`,
    });
    await auditService.record(req, 'order.status_changed', 'order', String(order._id), req.body);
    res.json({ order: sanitizeOrder(order, req.user!.role) });
  }),
);

orderRouter.post(
  '/:id/assign-carrier',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const order = await OrderModel.findById(req.params.id);
    if (!order) throw new AppError(404, 'Order not found');
    if (!(await OrderModel.exists(buildTenantFilter(req, { extra: { _id: order._id } })))) {
      throw new AppError(403, 'Tenant scope violation');
    }
    const carrier = await CarrierModel.findById(req.body.carrierId);
    if (!carrier) throw new AppError(404, 'Carrier not found');
    order.carrierId = carrier._id;
    order.carrierSnapshot = {
      id: carrier._id,
      name: carrier.name,
      phone: carrier.phone,
      email: carrier.email,
      rating: carrier.rating,
    };
    order.status = 'assigned';
    order.statusHistory.push({
      status: 'assigned',
      note: req.body.note || 'Carrier assigned',
      actorId: req.user!.id,
      actorName: req.user!.name,
      changedAt: new Date(),
    });
    await order.save();
    await auditService.record(req, 'order.carrier_assigned', 'order', String(order._id), {
      carrierId: req.body.carrierId,
    });
    res.json({ order: sanitizeOrder(order, req.user!.role) });
  }),
);

