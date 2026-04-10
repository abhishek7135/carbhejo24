// @ts-nocheck
import { Router } from 'express';

import { authenticate, AuthenticatedRequest } from '../../common/auth.js';
import { asyncHandler } from '../../common/http.js';
import { buildTenantFilter } from '../../common/policies/access.js';
import { AuditLogModel, OrderModel, QuoteModel } from '../../db/models.js';

export const analyticsRouter = Router();
analyticsRouter.use(authenticate);

analyticsRouter.get(
  '/overview',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const quoteFilter = buildTenantFilter(req);
    const orderFilter = buildTenantFilter(req);
    const deliveredFilter = { ...orderFilter, status: 'delivered' };
    const [quotes, activeOrders, deliveredOrders, orderRevenue, brokerFees, recentActivity, quoteStatusBreakdown, orderStatusBreakdown] = await Promise.all([
      QuoteModel.countDocuments(quoteFilter),
      OrderModel.countDocuments({ ...orderFilter, status: { $in: ['pending', 'under_review', 'carrier_assignment', 'assigned', 'shipping'] } }),
      OrderModel.countDocuments(deliveredFilter),
      OrderModel.aggregate([
        { $match: orderFilter },
        { $group: { _id: null, total: { $sum: '$pricing.clientPrice' } } },
      ]),
      OrderModel.aggregate([
        { $match: orderFilter },
        { $group: { _id: null, total: { $sum: '$pricing.brokerFee' } } },
      ]),
      AuditLogModel.find(req.user!.role === 'super_admin' || req.user!.role === 'admin' ? {} : { companyId: req.user!.companyId }).sort({ createdAt: -1 }).limit(12),
      QuoteModel.aggregate([
        { $match: quoteFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      OrderModel.aggregate([
        { $match: orderFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const trends = await OrderModel.aggregate([
      { $match: orderFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$pricing.clientPrice' },
          fees: { $sum: '$pricing.brokerFee' },
          delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      metrics: {
        activeQuotes: quotes,
        activeOrders,
        deliveredCars: deliveredOrders,
        totalCharges: orderRevenue[0]?.total || 0,
        totalBrokerFees: brokerFees[0]?.total || 0,
      },
      trends,
      quoteStatusBreakdown,
      orderStatusBreakdown,
      recentActivity,
    });
  }),
);

