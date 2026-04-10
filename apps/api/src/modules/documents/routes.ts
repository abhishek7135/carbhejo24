// @ts-nocheck
import multer from 'multer';
import { Router } from 'express';
import { paginationSchema } from '@carbhejo/shared';

import { authenticate, AuthenticatedRequest } from '../../common/auth.js';
import { AppError, asyncHandler, buildListResponse, parsePagination, validateQuery } from '../../common/http.js';
import { canViewInternalFields } from '../../common/policies/access.js';
import { pdfService } from '../../common/pdf/pdf.service.js';
import { auditService } from '../../common/services/audit.service.js';
import { notificationService } from '../../common/services/notification.service.js';
import { storageService } from '../../common/storage/storage.service.js';
import { createPublicId } from '../../common/utils/id.js';
import { BillOfLadingModel, CompanyModel, DocumentModel, InvoiceModel, OrderModel } from '../../db/models.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

export const documentRouter = Router();
documentRouter.use(authenticate);

documentRouter.get(
  '/',
  validateQuery(paginationSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { page, pageSize } = parsePagination(req.query);
    const filter: Record<string, unknown> = {};
    if (req.query.orderId) filter.orderId = req.query.orderId;
    if (req.query.quoteId) filter.quoteId = req.query.quoteId;
    if (!canViewInternalFields(req.user!.role)) {
      filter.clientVisible = true;
    }
    const [items, total] = await Promise.all([
      DocumentModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize),
      DocumentModel.countDocuments(filter),
    ]);
    res.json(buildListResponse(items, total, page, pageSize));
  }),
);

documentRouter.post(
  '/upload',
  upload.single('file'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    if (!req.file) throw new AppError(400, 'No file uploaded');
    const stored = await storageService.saveBuffer({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
    });
    const document = await DocumentModel.create({
      companyId: req.body.companyId || req.user!.companyId,
      quoteId: req.body.quoteId || null,
      orderId: req.body.orderId || null,
      kind: req.body.kind || 'attachment',
      title: req.body.title || req.file.originalname,
      fileName: stored.fileName,
      mimeType: req.file.mimetype,
      size: stored.size,
      storageProvider: stored.storageProvider,
      storageKey: stored.storageKey,
      publicUrl: stored.publicUrl,
      uploadedBy: req.user!.id,
      clientVisible: req.body.clientVisible === 'true' || req.body.clientVisible === true,
      version: 1,
      metadata: {
        originalName: req.file.originalname,
      },
    });
    await notificationService.create({
      companyId: String(document.companyId),
      roles: ['super_admin', 'admin', 'company_admin'],
      type: 'document_uploaded',
      title: 'Document uploaded',
      message: `${document.title} is available.`,
      entityType: 'document',
      entityId: String(document._id),
      createdBy: req.user!.id,
      actionUrl: '/app/documents',
    });
    await auditService.record(req, 'document.uploaded', 'document', String(document._id));
    res.status(201).json({ document });
  }),
);

documentRouter.post(
  '/generate/invoice/:orderId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const order = await OrderModel.findById(req.params.orderId);
    if (!order) throw new AppError(404, 'Order not found');
    const company = await CompanyModel.findById(order.companyId);
    if (!company) throw new AppError(404, 'Company not found');
    const invoiceNumber = await createPublicId('INV');
    const buffer = await pdfService.buildInvoicePdf({ order, company, invoiceNumber });
    const stored = await storageService.saveBuffer({
      buffer,
      originalName: `${invoiceNumber}.pdf`,
      mimeType: 'application/pdf',
    });
    const document = await DocumentModel.create({
      companyId: order.companyId,
      orderId: order._id,
      kind: 'invoice',
      title: `Invoice ${invoiceNumber}`,
      fileName: stored.fileName,
      mimeType: 'application/pdf',
      size: stored.size,
      storageProvider: stored.storageProvider,
      storageKey: stored.storageKey,
      publicUrl: stored.publicUrl,
      uploadedBy: req.user!.id,
      clientVisible: true,
      version: 1,
      metadata: { invoiceNumber },
    });
    const invoice = await InvoiceModel.create({
      companyId: order.companyId,
      orderId: order._id,
      documentId: document._id,
      invoiceNumber,
      status: 'issued',
      issuedAt: new Date(),
      dueAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
      subtotal: Number((order.pricing as any)?.carrierPrice || (order.pricing as any)?.totalCarrierPrice || 0),
      fees: Number((order.pricing as any)?.brokerFee || 0),
      total: Number((order.pricing as any)?.clientPrice || (order.pricing as any)?.totalClientPrice || 0),
    });
    await auditService.record(req, 'invoice.generated', 'invoice', String(invoice._id), { orderId: order._id });
    res.status(201).json({ invoice, document });
  }),
);

documentRouter.post(
  '/generate/bol/:orderId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const order = await OrderModel.findById(req.params.orderId);
    if (!order) throw new AppError(404, 'Order not found');
    const company = await CompanyModel.findById(order.companyId);
    if (!company) throw new AppError(404, 'Company not found');
    const bolNumber = await createPublicId('LR');
    const buffer = await pdfService.buildBolPdf({ order, company, bolNumber });
    const stored = await storageService.saveBuffer({
      buffer,
      originalName: `${bolNumber}.pdf`,
      mimeType: 'application/pdf',
    });
    const document = await DocumentModel.create({
      companyId: order.companyId,
      orderId: order._id,
      kind: 'bol',
      title: `Consignment Note ${bolNumber}`,
      fileName: stored.fileName,
      mimeType: 'application/pdf',
      size: stored.size,
      storageProvider: stored.storageProvider,
      storageKey: stored.storageKey,
      publicUrl: stored.publicUrl,
      uploadedBy: req.user!.id,
      clientVisible: true,
      version: 1,
      metadata: { bolNumber },
    });
    const bol = await BillOfLadingModel.create({
      companyId: order.companyId,
      orderId: order._id,
      documentId: document._id,
      bolNumber,
      issuedAt: new Date(),
      pickupInstructions: String(order.pickup?.contactName || ''),
      deliveryInstructions: String(order.delivery?.contactName || ''),
      vehicleConditionNotes: order.specialInstructions,
    });
    await auditService.record(req, 'bol.generated', 'bol', String(bol._id), { orderId: order._id });
    res.status(201).json({ bol, document });
  }),
);

documentRouter.delete(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const document = await DocumentModel.findById(req.params.id);
    if (!document) throw new AppError(404, 'Document not found');
    await storageService.deleteFile(document.storageKey);
    await document.deleteOne();
    await auditService.record(req, 'document.deleted', 'document', req.params.id);
    res.status(204).send();
  }),
);

