import mongoose, { Schema, Types, model } from 'mongoose';

import type { AccessScope, CarrierType, DeliverySpeed, DocumentKind, MessageVisibility, OrderStatus, QuoteStatus, Role, VehicleCondition, VehicleType } from '@carbhejo/shared';

export interface ICounter {
  key: string;
  value: number;
}

export interface ICompany {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  billingEmail?: string;
  primaryContactName?: string;
  phone?: string;
  address?: Record<string, unknown>;
  active: boolean;
  settings: Record<string, unknown>;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IUser {
  _id: Types.ObjectId;
  companyId?: Types.ObjectId | null;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  accessScope: AccessScope;
  phone?: string;
  title?: string;
  avatarUrl?: string;
  isVerified: boolean;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IRefreshSession {
  userId: Types.ObjectId;
  tokenHash: string;
  userAgent?: string;
  ipAddress?: string;
  expiresAt: Date;
}

export interface IVerificationToken {
  userId?: Types.ObjectId;
  email: string;
  type: 'otp' | 'reset_password' | 'invite';
  codeHash?: string;
  tokenHash?: string;
  expiresAt: Date;
  consumedAt?: Date;
}

export interface IInvitation {
  companyId?: Types.ObjectId | null;
  email: string;
  role: Role;
  accessScope: AccessScope;
  invitedBy: Types.ObjectId;
  tokenHash: string;
  message?: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  expiresAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICustomer {
  companyId: Types.ObjectId;
  createdBy: Types.ObjectId;
  name: string;
  email?: string;
  phone?: string;
  companyName?: string;
  notes?: string;
  address?: Record<string, unknown>;
  tags: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICarrier {
  companyId?: Types.ObjectId | null;
  name: string;
  email?: string;
  phone?: string;
  carrierTypes: CarrierType[];
  serviceZones: string[];
  availability: 'available' | 'busy' | 'offline';
  rating: number;
  notes?: string;
  averageResponseHours?: number;
  baseCostPerMile?: number;
  preferredVehicleTypes: VehicleType[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IQuote {
  _id: Types.ObjectId;
  companyId: Types.ObjectId;
  publicId: string;
  customerId?: Types.ObjectId | null;
  customerSnapshot: Record<string, unknown>;
  createdBy: Types.ObjectId;
  assignedTo?: Types.ObjectId | null;
  status: QuoteStatus;
  validUntil: Date;
  pickup: Record<string, unknown>;
  delivery: Record<string, unknown>;
  route: Record<string, unknown>;
  carrierType: CarrierType;
  deliverySpeed: DeliverySpeed;
  vehicles: Record<string, unknown>[];
  pricing: Record<string, unknown>;
  notes?: string;
  clientNotes?: string;
  history: Record<string, unknown>[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IOrder {
  _id: Types.ObjectId;
  companyId: Types.ObjectId;
  publicId: string;
  quoteId?: Types.ObjectId | null;
  customerId?: Types.ObjectId | null;
  customerSnapshot: Record<string, unknown>;
  createdBy: Types.ObjectId;
  assignedTo?: Types.ObjectId | null;
  status: OrderStatus;
  pickup: Record<string, unknown>;
  delivery: Record<string, unknown>;
  route: Record<string, unknown>;
  schedule: Record<string, unknown>;
  vehicles: Record<string, unknown>[];
  pricing: Record<string, unknown>;
  carrierId?: Types.ObjectId | null;
  carrierSnapshot?: Record<string, unknown>;
  driver?: Record<string, unknown>;
  specialInstructions?: string;
  internalNotes?: string;
  clientNotes?: string;
  statusHistory: Record<string, unknown>[];
  deliveredAt?: Date;
  completedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IDocument {
  companyId: Types.ObjectId;
  quoteId?: Types.ObjectId | null;
  orderId?: Types.ObjectId | null;
  kind: DocumentKind;
  title: string;
  fileName: string;
  mimeType: string;
  size: number;
  storageProvider: string;
  storageKey: string;
  publicUrl: string;
  uploadedBy: Types.ObjectId;
  clientVisible: boolean;
  version: number;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IInvoice {
  companyId: Types.ObjectId;
  orderId: Types.ObjectId;
  documentId: Types.ObjectId;
  invoiceNumber: string;
  status: 'draft' | 'issued' | 'paid';
  issuedAt: Date;
  dueAt: Date;
  subtotal: number;
  fees: number;
  total: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IBillOfLading {
  companyId: Types.ObjectId;
  orderId: Types.ObjectId;
  documentId: Types.ObjectId;
  bolNumber: string;
  issuedAt: Date;
  pickupInstructions?: string;
  deliveryInstructions?: string;
  vehicleConditionNotes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface INotification {
  companyId?: Types.ObjectId | null;
  userId?: Types.ObjectId | null;
  roleTargets: Role[];
  type: string;
  title: string;
  message: string;
  entityType?: string;
  entityId?: Types.ObjectId;
  createdBy?: Types.ObjectId;
  actionUrl?: string;
  readAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IMessage {
  companyId: Types.ObjectId;
  entityType: 'quote' | 'order';
  entityId: Types.ObjectId;
  visibility: MessageVisibility;
  body: string;
  mentions: Types.ObjectId[];
  attachments: Array<{ documentId: Types.ObjectId; title: string }>;
  authorId: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IAuditLog {
  companyId?: Types.ObjectId | null;
  actorId?: Types.ObjectId | null;
  action: string;
  entityType: string;
  entityId?: Types.ObjectId | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IIntegrationSetting {
  companyId?: Types.ObjectId | null;
  provider: 'maps' | 'vin' | 'payments' | 'email' | 'storage';
  enabled: boolean;
  config: Record<string, unknown>;
  updatedBy?: Types.ObjectId | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const addressSchema = new Schema(
  {
    label: String,
    addressLine1: String,
    city: String,
    state: String,
    postalCode: String,
    country: String,
    lat: Number,
    lng: Number,
    contactName: String,
    contactPhone: String,
  },
  { _id: false },
);

const vehicleSchema = new Schema(
  {
    vin: String,
    year: Number,
    make: String,
    model: String,
    color: String,
    lotNumber: String,
    vehicleType: String,
    vehicleCondition: String,
    notes: String,
  },
  { _id: false },
);

const pricingBreakdownSchema = new Schema(
  {
    baseTransportCost: Number,
    distanceCost: Number,
    vehicleTypePremium: Number,
    deliverySpeedPremium: Number,
    carrierTypePremium: Number,
    conditionSurcharge: Number,
    optionalSurchargesTotal: Number,
    brokerFee: Number,
    totalCarrierPrice: Number,
    totalClientPrice: Number,
    vehicleCount: Number,
    carrierPrice: Number,
    clientPrice: Number,
  },
  { _id: false },
);

const routeSchema = new Schema(
  {
    distanceMiles: Number,
    estimatedDurationHours: Number,
    polyline: [
      {
        lat: Number,
        lng: Number,
      },
    ],
  },
  { _id: false },
);

const statusHistorySchema = new Schema(
  {
    status: String,
    note: String,
    actorId: { type: Schema.Types.ObjectId, ref: 'User' },
    actorName: String,
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const companySchema = new Schema<ICompany>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    billingEmail: String,
    primaryContactName: String,
    phone: String,
    address: { type: Schema.Types.Mixed },
    active: { type: Boolean, default: true },
    settings: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

const userSchema = new Schema<IUser>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', default: null },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, required: true, index: true },
    accessScope: { type: String, default: 'assigned' },
    phone: String,
    title: String,
    avatarUrl: String,
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    lastLoginAt: Date,
  },
  { timestamps: true },
);

const refreshSessionSchema = new Schema<IRefreshSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true, unique: true },
    userAgent: String,
    ipAddress: String,
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true },
);

const verificationTokenSchema = new Schema<IVerificationToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    email: { type: String, required: true, index: true },
    type: { type: String, required: true },
    codeHash: String,
    tokenHash: String,
    expiresAt: { type: Date, required: true, index: true },
    consumedAt: Date,
  },
  { timestamps: true },
);

const invitationSchema = new Schema<IInvitation>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', default: null },
    email: { type: String, required: true },
    role: { type: String, required: true },
    accessScope: { type: String, default: 'assigned' },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true },
    message: String,
    status: { type: String, default: 'pending' },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);
invitationSchema.index({ email: 1, status: 1 });

const customerSchema = new Schema<ICustomer>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, index: 'text' },
    email: String,
    phone: String,
    companyName: String,
    notes: String,
    address: { type: Schema.Types.Mixed },
    tags: { type: [String], default: [] },
  },
  { timestamps: true },
);

const carrierSchema = new Schema<ICarrier>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', default: null },
    name: { type: String, required: true, index: 'text' },
    email: String,
    phone: String,
    carrierTypes: { type: [String], default: [] },
    serviceZones: { type: [String], default: [] },
    availability: { type: String, default: 'available' },
    rating: { type: Number, default: 4.5 },
    notes: String,
    averageResponseHours: Number,
    baseCostPerMile: Number,
    preferredVehicleTypes: { type: [String], default: [] },
  },
  { timestamps: true },
);

const quoteSchema = new Schema<IQuote>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    publicId: { type: String, required: true, unique: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', default: null },
    customerSnapshot: { type: Schema.Types.Mixed, default: {} },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, required: true, index: true },
    validUntil: { type: Date, required: true },
    pickup: { type: addressSchema, required: true },
    delivery: { type: addressSchema, required: true },
    route: { type: routeSchema, default: {} },
    carrierType: { type: String, required: true },
    deliverySpeed: { type: String, required: true },
    vehicles: { type: [vehicleSchema], required: true },
    pricing: { type: pricingBreakdownSchema, required: true },
    notes: String,
    clientNotes: String,
    history: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true },
);
quoteSchema.index({ companyId: 1, status: 1, createdAt: -1 });
quoteSchema.index({ publicId: 'text', 'customerSnapshot.name': 'text' });

const orderSchema = new Schema<IOrder>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    publicId: { type: String, required: true, unique: true, index: true },
    quoteId: { type: Schema.Types.ObjectId, ref: 'Quote', default: null },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', default: null },
    customerSnapshot: { type: Schema.Types.Mixed, default: {} },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, required: true, index: true },
    pickup: { type: addressSchema, required: true },
    delivery: { type: addressSchema, required: true },
    route: { type: routeSchema, default: {} },
    schedule: { type: Schema.Types.Mixed, default: {} },
    vehicles: { type: [vehicleSchema], required: true },
    pricing: { type: pricingBreakdownSchema, required: true },
    carrierId: { type: Schema.Types.ObjectId, ref: 'Carrier', default: null },
    carrierSnapshot: { type: Schema.Types.Mixed },
    driver: { type: Schema.Types.Mixed },
    specialInstructions: String,
    internalNotes: String,
    clientNotes: String,
    statusHistory: { type: [statusHistorySchema], default: [] },
    deliveredAt: Date,
    completedAt: Date,
  },
  { timestamps: true },
);
orderSchema.index({ companyId: 1, status: 1, createdAt: -1 });
orderSchema.index({ publicId: 'text', 'customerSnapshot.name': 'text' });

const documentSchema = new Schema<IDocument>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    quoteId: { type: Schema.Types.ObjectId, ref: 'Quote', default: null },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', default: null },
    kind: { type: String, required: true, index: true },
    title: { type: String, required: true },
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    storageProvider: { type: String, required: true },
    storageKey: { type: String, required: true },
    publicUrl: { type: String, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    clientVisible: { type: Boolean, default: false },
    version: { type: Number, default: 1 },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

documentSchema.index({ companyId: 1, orderId: 1, kind: 1 });

const invoiceSchema = new Schema<IInvoice>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    documentId: { type: Schema.Types.ObjectId, ref: 'Document', required: true },
    invoiceNumber: { type: String, required: true, unique: true },
    status: { type: String, default: 'issued' },
    issuedAt: { type: Date, required: true },
    dueAt: { type: Date, required: true },
    subtotal: { type: Number, required: true },
    fees: { type: Number, required: true },
    total: { type: Number, required: true },
  },
  { timestamps: true },
);

const billOfLadingSchema = new Schema<IBillOfLading>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    documentId: { type: Schema.Types.ObjectId, ref: 'Document', required: true },
    bolNumber: { type: String, required: true, unique: true },
    issuedAt: { type: Date, required: true },
    pickupInstructions: String,
    deliveryInstructions: String,
    vehicleConditionNotes: String,
  },
  { timestamps: true },
);

const notificationSchema = new Schema<INotification>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', default: null },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    roleTargets: { type: [String], default: [] },
    type: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    entityType: String,
    entityId: { type: Schema.Types.ObjectId },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    actionUrl: String,
    readAt: Date,
  },
  { timestamps: true },
);
notificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 });

const messageSchema = new Schema<IMessage>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    entityType: { type: String, required: true },
    entityId: { type: Schema.Types.ObjectId, required: true, index: true },
    visibility: { type: String, required: true },
    body: { type: String, required: true },
    mentions: { type: [Schema.Types.ObjectId], default: [] },
    attachments: {
      type: [
        {
          documentId: { type: Schema.Types.ObjectId, ref: 'Document' },
          title: String,
        },
      ],
      default: [],
    },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
messageSchema.index({ companyId: 1, entityType: 1, entityId: 1, createdAt: -1 });

const auditLogSchema = new Schema<IAuditLog>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', default: null },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: Schema.Types.ObjectId, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
    ipAddress: String,
    userAgent: String,
  },
  { timestamps: true },
);
auditLogSchema.index({ companyId: 1, createdAt: -1 });

const integrationSettingSchema = new Schema<IIntegrationSetting>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', default: null },
    provider: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    config: { type: Schema.Types.Mixed, default: {} },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);
integrationSettingSchema.index({ companyId: 1, provider: 1 }, { unique: true });

const counterSchema = new Schema<ICounter>({
  key: { type: String, required: true, unique: true },
  value: { type: Number, default: 0 },
});

export const CounterModel = mongoose.models.Counter || model<ICounter>('Counter', counterSchema);
export const CompanyModel = mongoose.models.Company || model<ICompany>('Company', companySchema);
export const UserModel = mongoose.models.User || model<IUser>('User', userSchema);
export const RefreshSessionModel =
  mongoose.models.RefreshSession || model<IRefreshSession>('RefreshSession', refreshSessionSchema);
export const VerificationTokenModel =
  mongoose.models.VerificationToken || model<IVerificationToken>('VerificationToken', verificationTokenSchema);
export const InvitationModel = mongoose.models.Invitation || model<IInvitation>('Invitation', invitationSchema);
export const CustomerModel = mongoose.models.Customer || model<ICustomer>('Customer', customerSchema);
export const CarrierModel = mongoose.models.Carrier || model<ICarrier>('Carrier', carrierSchema);
export const QuoteModel = mongoose.models.Quote || model<IQuote>('Quote', quoteSchema);
export const OrderModel = mongoose.models.Order || model<IOrder>('Order', orderSchema);
export const DocumentModel = mongoose.models.Document || model<IDocument>('Document', documentSchema);
export const InvoiceModel = mongoose.models.Invoice || model<IInvoice>('Invoice', invoiceSchema);
export const BillOfLadingModel =
  mongoose.models.BillOfLading || model<IBillOfLading>('BillOfLading', billOfLadingSchema);
export const NotificationModel =
  mongoose.models.Notification || model<INotification>('Notification', notificationSchema);
export const MessageModel = mongoose.models.Message || model<IMessage>('Message', messageSchema);
export const AuditLogModel = mongoose.models.AuditLog || model<IAuditLog>('AuditLog', auditLogSchema);
export const IntegrationSettingModel =
  mongoose.models.IntegrationSetting || model<IIntegrationSetting>('IntegrationSetting', integrationSettingSchema);

