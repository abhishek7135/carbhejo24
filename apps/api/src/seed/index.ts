// @ts-nocheck
import { Buffer } from 'node:buffer';

import { calculateQuotePricing, createSlug } from '@carbhejo/shared';

import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { hashPassword } from '../common/auth.js';
import { mapsService } from '../common/maps/maps.service.js';
import { pdfService } from '../common/pdf/pdf.service.js';
import { storageService } from '../common/storage/storage.service.js';
import { createPublicId } from '../common/utils/id.js';
import {
  AuditLogModel,
  BillOfLadingModel,
  CarrierModel,
  CompanyModel,
  CounterModel,
  CustomerModel,
  DocumentModel,
  IntegrationSettingModel,
  InvitationModel,
  InvoiceModel,
  MessageModel,
  NotificationModel,
  OrderModel,
  QuoteModel,
  RefreshSessionModel,
  UserModel,
  VerificationTokenModel,
} from '../db/models.js';

const demoCompanies = [
  { name: 'Aarav Vehicle Movers', billingEmail: 'ops@aaravmovers.demo', phone: '+91 98765 10001' },
  { name: 'Dakshin Auto Carriers', billingEmail: 'dispatch@dakshin.demo', phone: '+91 98765 10002' },
  { name: 'Western Fleet Relocations', billingEmail: 'transport@westernfleet.demo', phone: '+91 98765 10003' },
];

const quoteBlueprints = [
  { status: 'draft', customer: 'Sharma EV Retail', pickup: 'Delhi', delivery: 'Mumbai', speed: 'standard', carrierType: 'open' },
  { status: 'pending_review', customer: 'Royal Classic Wheels', pickup: 'Bengaluru', delivery: 'Chennai', speed: 'priority', carrierType: 'enclosed' },
  { status: 'approved', customer: 'Northline Dealers', pickup: 'Pune', delivery: 'Hyderabad', speed: 'expedited', carrierType: 'open' },
  { status: 'awaiting_confirmation', customer: 'Metro Fleet Leasing', pickup: 'Ahmedabad', delivery: 'Jaipur', speed: 'priority', carrierType: 'open' },
];

const orderStatuses = ['pending', 'under_review', 'carrier_assignment', 'assigned', 'shipping', 'delivered', 'completed'];

const makeVehicle = (index: number) => ({
  vin: `MA3FHEB1S00${100 + index}`,
  year: 2021 + (index % 3),
  make: ['Maruti Suzuki', 'Hyundai', 'Mahindra', 'Toyota'][index % 4],
  model: ['Baleno', 'Creta', 'XUV700', 'Innova Crysta'][index % 4],
  color: ['Pearl White', 'Steel Grey', 'Navy Blue', 'Sand Beige'][index % 4],
  vehicleType: ['sedan', 'suv', 'truck', 'luxury'][index % 4],
  vehicleCondition: index % 3 === 0 ? 'inoperable' : 'running',
});

const cityAddressMap: Record<string, { state: string; postalCode: string; yard: string }> = {
  Delhi: { state: 'DL', postalCode: '110020', yard: 'Okhla Vehicle Yard' },
  Mumbai: { state: 'MH', postalCode: '421302', yard: 'Bhiwandi Carrier Yard' },
  Bengaluru: { state: 'KA', postalCode: '560022', yard: 'Yeshwanthpur Vehicle Yard' },
  Chennai: { state: 'TN', postalCode: '600060', yard: 'Madhavaram Carrier Yard' },
  Hyderabad: { state: 'TG', postalCode: '500014', yard: 'Kompally Carrier Yard' },
  Pune: { state: 'MH', postalCode: '412105', yard: 'Chakan Auto Yard' },
  Ahmedabad: { state: 'GJ', postalCode: '382210', yard: 'Sanand Vehicle Yard' },
  Jaipur: { state: 'RJ', postalCode: '302012', yard: 'Vishwakarma Logistics Yard' },
};

const makeAddress = (city: string) => ({
  label: `${city} Vehicle Hub`,
  addressLine1: cityAddressMap[city]?.yard || `${city} Auto Logistics Yard`,
  city,
  state: cityAddressMap[city]?.state || 'MH',
  postalCode: cityAddressMap[city]?.postalCode || '440001',
  country: 'India',
  contactName: `${city} Dispatch`,
  contactPhone: '+91 91234 56789',
});
const run = async () => {
  await connectDatabase();
  await Promise.all([
    AuditLogModel.deleteMany({}),
    BillOfLadingModel.deleteMany({}),
    CarrierModel.deleteMany({}),
    CompanyModel.deleteMany({}),
    CounterModel.deleteMany({}),
    CustomerModel.deleteMany({}),
    DocumentModel.deleteMany({}),
    IntegrationSettingModel.deleteMany({}),
    InvitationModel.deleteMany({}),
    InvoiceModel.deleteMany({}),
    MessageModel.deleteMany({}),
    NotificationModel.deleteMany({}),
    OrderModel.deleteMany({}),
    QuoteModel.deleteMany({}),
    RefreshSessionModel.deleteMany({}),
    UserModel.deleteMany({}),
    VerificationTokenModel.deleteMany({}),
  ]);

  const [superAdmin, admin] = await UserModel.create([
    {
      name: 'CarBhejo Super Admin',
      email: env.SEED_SUPER_ADMIN_EMAIL,
      passwordHash: await hashPassword(env.SEED_SUPER_ADMIN_PASSWORD),
      role: 'super_admin',
      accessScope: 'company',
      isVerified: true,
      isActive: true,
      title: 'Platform Owner',
    },
    {
      name: 'Nisha Operations',
      email: 'admin@carbhejo.demo',
      passwordHash: await hashPassword('Carbhejo!123'),
      role: 'admin',
      accessScope: 'company',
      isVerified: true,
      isActive: true,
      title: 'Operations Director',
    },
  ]);

  const companies = [] as any[];
  for (const companySeed of demoCompanies) {
    companies.push(
      await CompanyModel.create({
        ...companySeed,
        slug: createSlug(companySeed.name),
        primaryContactName: companySeed.name.split(' ')[0],
        settings: { theme: 'Saffron Route Glass', enableClientMessaging: true },
      }),
    );
  }

  const companyUsers = [] as any[];
  for (const [index, company] of companies.entries()) {
    const companyAdmin = await UserModel.create({
      companyId: company._id,
      name: `${company.name.split(' ')[0]} Admin`,
      email: `company-admin-${index + 1}@carbhejo.demo`,
      passwordHash: await hashPassword('Carbhejo!123'),
      role: 'company_admin',
      accessScope: 'company',
      isVerified: true,
      isActive: true,
      title: 'Logistics Lead',
    });
    const employee = await UserModel.create({
      companyId: company._id,
      name: `${company.name.split(' ')[0]} Coordinator`,
      email: `company-employee-${index + 1}@carbhejo.demo`,
      passwordHash: await hashPassword('Carbhejo!123'),
      role: 'company_employee',
      accessScope: 'assigned',
      isVerified: true,
      isActive: true,
      title: 'Shipment Coordinator',
    });
    companyUsers.push(companyAdmin, employee);

    await InvitationModel.create({
      companyId: company._id,
      email: `pending-invite-${index + 1}@carbhejo.demo`,
      role: 'company_employee',
      accessScope: 'assigned',
      invitedBy: companyAdmin._id,
      tokenHash: `seed-token-${index}`,
      message: 'Join our CarBhejo operations workspace',
      status: 'pending',
      expiresAt: new Date(Date.now() + 5 * 24 * 3600 * 1000),
    });
  }

  const carriers = await CarrierModel.create([
    {
      name: 'North Corridor Car Carriers',
      email: 'dispatch@northcorridor.demo',
      phone: '+91 98111 20000',
      carrierTypes: ['open'],
      serviceZones: ['DL', 'MH', 'RJ', 'UP'],
      availability: 'available',
      rating: 4.8,
      baseCostPerMile: 0.92,
      preferredVehicleTypes: ['sedan', 'suv', 'truck'],
    },
    {
      name: 'Royal Enclosed Mobility',
      email: 'hello@royalenclosed.demo',
      phone: '+91 98111 30000',
      carrierTypes: ['enclosed', 'expedited_enclosed'],
      serviceZones: ['KA', 'TN', 'TG', 'AP'],
      availability: 'available',
      rating: 4.9,
      baseCostPerMile: 1.34,
      preferredVehicleTypes: ['luxury', 'classic'],
    },
    {
      name: 'Deccan Fleet Movers',
      email: 'ops@deccanfleet.demo',
      phone: '+91 98111 40000',
      carrierTypes: ['open'],
      serviceZones: ['MH', 'GJ', 'MP', 'DL'],
      availability: 'busy',
      rating: 4.4,
      baseCostPerMile: 0.88,
      preferredVehicleTypes: ['sedan', 'suv'],
    },
  ]);

  for (const [index, company] of companies.entries()) {
    const companyAdmin = companyUsers[index * 2];
    const employee = companyUsers[index * 2 + 1];

    const customerRecords = await CustomerModel.create([
      {
        companyId: company._id,
        createdBy: companyAdmin._id,
        name: `${company.name.split(' ')[0]} Dealer Relations`,
        email: `dealer-${index + 1}@example.com`,
        phone: '+91 90000 10010',
        companyName: `Dealer Group ${index + 1}`,
        notes: 'Prefers enclosed carriers for premium inventory.',
        tags: ['dealer', 'priority'],
      },
      {
        companyId: company._id,
        createdBy: companyAdmin._id,
        name: `${company.name.split(' ')[0]} Consumer Sales`,
        email: `consumer-${index + 1}@example.com`,
        phone: '+91 90000 10019',
        companyName: `Retail Client ${index + 1}`,
        notes: 'Needs weekend delivery windows for customer convenience.',
        tags: ['retail'],
      },
    ]);

    for (const [quoteIndex, blueprint] of quoteBlueprints.entries()) {
      const pickup = makeAddress(blueprint.pickup);
      const delivery = makeAddress(blueprint.delivery);
      const route = await mapsService.estimateRoute(pickup, delivery);
      const vehicles = [makeVehicle(index + quoteIndex), makeVehicle(index + quoteIndex + 3)];
      const pricing = calculateQuotePricing({
        distanceMiles: route.distanceMiles,
        carrierType: blueprint.carrierType as any,
        deliverySpeed: blueprint.speed as any,
        vehicleCondition: vehicles.some((vehicle) => vehicle.vehicleCondition === 'inoperable') ? 'inoperable' : 'running',
        brokerFee: 2500 + quoteIndex * 500,
        optionalSurcharges: [{ label: 'Door pickup', amount: 1500 }],
        vehicles: vehicles as any,
      });
      const quote = await QuoteModel.create({
        companyId: company._id,
        publicId: await createPublicId('QT'),
        customerId: customerRecords[quoteIndex % 2]._id,
        customerSnapshot: {
          name: blueprint.customer,
          email: customerRecords[quoteIndex % 2].email,
          phone: customerRecords[quoteIndex % 2].phone,
        },
        createdBy: companyAdmin._id,
        assignedTo: employee._id,
        status: blueprint.status,
        validUntil: new Date(Date.now() + 10 * 24 * 3600 * 1000),
        pickup,
        delivery,
        route,
        carrierType: blueprint.carrierType,
        deliverySpeed: blueprint.speed,
        vehicles,
        pricing,
        notes: 'Internal broker note: watch enclosed capacity in the premium corridor.',
        clientNotes: 'Customer requested call confirmation before pickup.',
        history: [
          { status: blueprint.status, note: 'Seeded quote', actorId: companyAdmin._id, actorName: companyAdmin.name, changedAt: new Date() },
        ],
        createdAt: new Date(Date.now() - quoteIndex * 86400000),
      });

      await MessageModel.create({
        companyId: company._id,
        entityType: 'quote',
        entityId: quote._id,
        visibility: 'internal',
        body: 'Reviewing corridor demand and transporter margin before confirmation.',
        mentions: [employee._id],
        attachments: [],
        authorId: companyAdmin._id,
      });
      await MessageModel.create({
        companyId: company._id,
        entityType: 'quote',
        entityId: quote._id,
        visibility: 'client',
        body: 'We have received your shipment request and are validating transporter capacity.',
        mentions: [],
        attachments: [],
        authorId: companyAdmin._id,
      });
    }

    const approvedQuote = await QuoteModel.findOne({ companyId: company._id, status: 'approved' });
    for (const [orderIndex, status] of orderStatuses.entries()) {
      const pickup = makeAddress(['Delhi', 'Bengaluru', 'Pune'][orderIndex % 3]);
      const delivery = makeAddress(['Mumbai', 'Chennai', 'Hyderabad'][orderIndex % 3]);
      const route = await mapsService.estimateRoute(pickup, delivery);
      const vehicles = [makeVehicle(orderIndex + index + 5)];
      const pricing = calculateQuotePricing({
        distanceMiles: route.distanceMiles,
        carrierType: orderIndex % 2 === 0 ? 'open' : 'enclosed',
        deliverySpeed: orderIndex % 2 === 0 ? 'standard' : 'priority',
        vehicleCondition: 'running',
        brokerFee: 3500,
        optionalSurcharges: [],
        vehicles: vehicles as any,
      });
      const order = await OrderModel.create({
        companyId: company._id,
        publicId: await createPublicId('OR'),
        quoteId: approvedQuote?._id,
        customerId: customerRecords[0]._id,
        customerSnapshot: { name: customerRecords[0].name, email: customerRecords[0].email, phone: customerRecords[0].phone },
        createdBy: companyAdmin._id,
        assignedTo: employee._id,
        status,
        pickup,
        delivery,
        route,
        schedule: {
          earliestPickup: new Date(Date.now() + orderIndex * 86400000),
          latestPickup: new Date(Date.now() + (orderIndex + 1) * 86400000),
          estimatedDelivery: new Date(Date.now() + (orderIndex + 4) * 86400000),
          notes: 'Customer requested call and WhatsApp updates before arrival.',
        },
        vehicles,
        pricing: {
          ...pricing,
          carrierPrice: pricing.totalCarrierPrice,
          clientPrice: pricing.totalClientPrice,
        },
        carrierId: carriers[orderIndex % carriers.length]._id,
        carrierSnapshot: {
          id: carriers[orderIndex % carriers.length]._id,
          name: carriers[orderIndex % carriers.length].name,
          rating: carriers[orderIndex % carriers.length].rating,
          phone: carriers[orderIndex % carriers.length].phone,
        },
        driver: { name: 'M. Driver', phone: '(888) 555-0102', truckNumber: `TRK-${index}${orderIndex}` },
        specialInstructions: 'Inspect for existing dents and verify FASTag before loading.',
        internalNotes: 'Margin healthy on this interstate lane. Monitor pickup timing.',
        clientNotes: 'We will share driver details once the transporter is assigned.',
        statusHistory: [
          { status, note: 'Seeded order state', actorId: companyAdmin._id, actorName: companyAdmin.name, changedAt: new Date() },
        ],
      });

      const fileBuffer = Buffer.from(`Seed attachment for ${order.publicId}`, 'utf8');
      const stored = await storageService.saveBuffer({
        buffer: fileBuffer,
        originalName: `${order.publicId}-inspection.txt`,
        mimeType: 'text/plain',
      });
      await DocumentModel.create({
        companyId: company._id,
        orderId: order._id,
        kind: 'attachment',
        title: `${order.publicId} inspection notes`,
        fileName: stored.fileName,
        mimeType: 'text/plain',
        size: stored.size,
        storageProvider: stored.storageProvider,
        storageKey: stored.storageKey,
        publicUrl: stored.publicUrl,
        uploadedBy: companyAdmin._id,
        clientVisible: orderIndex % 2 === 0,
        version: 1,
      });

      await MessageModel.create({
        companyId: company._id,
        entityType: 'order',
        entityId: order._id,
        visibility: 'internal',
        body: 'Transporter contacted and pre-dispatch packet has been sent.',
        mentions: [employee._id],
        attachments: [],
        authorId: companyAdmin._id,
      });
      await MessageModel.create({
        companyId: company._id,
        entityType: 'order',
        entityId: order._id,
        visibility: 'client',
        body: 'Your shipment remains on schedule. We will post the next milestone shortly.',
        mentions: [],
        attachments: [],
        authorId: employee._id,
      });

      if (orderIndex < 2) {
        const invoiceNumber = await createPublicId('INV');
        const invoicePdf = await pdfService.buildInvoicePdf({ order, company, invoiceNumber });
        const invoiceStored = await storageService.saveBuffer({
          buffer: invoicePdf,
          originalName: `${invoiceNumber}.pdf`,
          mimeType: 'application/pdf',
        });
        const invoiceDoc = await DocumentModel.create({
          companyId: company._id,
          orderId: order._id,
          kind: 'invoice',
          title: `Invoice ${invoiceNumber}`,
          fileName: invoiceStored.fileName,
          mimeType: 'application/pdf',
          size: invoiceStored.size,
          storageProvider: invoiceStored.storageProvider,
          storageKey: invoiceStored.storageKey,
          publicUrl: invoiceStored.publicUrl,
          uploadedBy: companyAdmin._id,
          clientVisible: true,
          version: 1,
        });
        await InvoiceModel.create({
          companyId: company._id,
          orderId: order._id,
          documentId: invoiceDoc._id,
          invoiceNumber,
          status: 'issued',
          issuedAt: new Date(),
          dueAt: new Date(Date.now() + 7 * 86400000),
          subtotal: pricing.totalCarrierPrice,
          fees: pricing.brokerFee,
          total: pricing.totalClientPrice,
        });
      }

      if (orderIndex === 0) {
        const bolNumber = await createPublicId('LR');
        const bolPdf = await pdfService.buildBolPdf({ order, company, bolNumber });
        const bolStored = await storageService.saveBuffer({
          buffer: bolPdf,
          originalName: `${bolNumber}.pdf`,
          mimeType: 'application/pdf',
        });
        const bolDoc = await DocumentModel.create({
          companyId: company._id,
          orderId: order._id,
          kind: 'bol',
          title: `LR ${bolNumber}`,
          fileName: bolStored.fileName,
          mimeType: 'application/pdf',
          size: bolStored.size,
          storageProvider: bolStored.storageProvider,
          storageKey: bolStored.storageKey,
          publicUrl: bolStored.publicUrl,
          uploadedBy: companyAdmin._id,
          clientVisible: true,
          version: 1,
        });
        await BillOfLadingModel.create({
          companyId: company._id,
          orderId: order._id,
          documentId: bolDoc._id,
          bolNumber,
          issuedAt: new Date(),
          pickupInstructions: 'Confirm odometer reading before loading',
          deliveryInstructions: 'Collect signed delivery proof from receiver',
          vehicleConditionNotes: 'Existing front bumper scuff documented at pickup',
        });
      }
    }

    await NotificationModel.create([
      {
        companyId: company._id,
        roleTargets: ['company_admin'],
        type: 'assignment_updated',
        title: 'Coordinator assigned',
        message: `${employee.name} was assigned to your newest shipment lane.`,
        createdBy: companyAdmin._id,
        actionUrl: '/app/orders',
      },
      {
        companyId: company._id,
        userId: employee._id,
        roleTargets: [],
        type: 'document_generated',
        title: 'Fresh paperwork ready',
        message: 'Invoice and LR packets are ready for client review.',
        createdBy: companyAdmin._id,
        actionUrl: '/app/documents',
      },
    ]);

    await IntegrationSettingModel.create([
      { companyId: company._id, provider: 'maps', enabled: true, config: { provider: 'mock' }, updatedBy: companyAdmin._id },
      { companyId: company._id, provider: 'vin', enabled: true, config: { provider: 'mock' }, updatedBy: companyAdmin._id },
      { companyId: company._id, provider: 'payments', enabled: true, config: { provider: 'mock' }, updatedBy: companyAdmin._id },
    ]);

    await AuditLogModel.create([
      { companyId: company._id, actorId: companyAdmin._id, action: 'seed.company_initialized', entityType: 'company', entityId: company._id, metadata: { users: 2 } },
      { companyId: company._id, actorId: employee._id, action: 'seed.workflow_created', entityType: 'order', metadata: { lanes: 7 } },
    ]);
  }

  console.log('Seed complete. Demo credentials:');
  console.log(`Super Admin: ${env.SEED_SUPER_ADMIN_EMAIL} / ${env.SEED_SUPER_ADMIN_PASSWORD}`);
  console.log('Admin: admin@carbhejo.demo / Carbhejo!123');
  console.log('Company Admins: company-admin-1@carbhejo.demo .. company-admin-3@carbhejo.demo / Carbhejo!123');
  console.log('Company Employees: company-employee-1@carbhejo.demo .. company-employee-3@carbhejo.demo / Carbhejo!123');

  await disconnectDatabase();
};

run().catch(async (error) => {
  console.error(error);
  await disconnectDatabase();
  process.exit(1);
});

