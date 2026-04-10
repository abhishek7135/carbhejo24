# CarBhejo

CarBhejo is a production-minded, multi-tenant vehicle transport brokerage platform for the Indian market, built as a MERN-first monorepo for logistics and car relocation operations.

## Monorepo

- `apps/api`
  Express API, Mongoose domain models, RBAC, tenant isolation, Socket.IO, document generation, uploads, integrations, analytics, audit logging, seed data
- `apps/web`
  React 18 app, SSR marketing site, authenticated dashboard, TanStack Query, React Hook Form, responsive premium UI, route-motion system
- `packages/shared`
  Shared roles, statuses, Zod contracts, pricing engine, utilities

## Product Coverage

- Multi-tenant auth with email/password, OTP verification, invitations, password reset, refresh-token sessions
- Strict backend-enforced RBAC for `super_admin`, `admin`, `company_admin`, `company_employee`
- Quotes with distance-aware pricing, multi-vehicle support, assisted route estimation, status workflows
- Orders with quote snapshot conversion, carrier assignment, schedule handling, status history, messaging
- Carrier directory and lane matching
- File upload, invoice PDF generation, bill of lading generation, document center
- Notifications, realtime socket delivery, audit logs, dashboard analytics
- Mock/dev adapters for maps, VIN decode, payments, storage, and email
- Seeded demo companies, users, quotes, orders, documents, messages, invitations, and analytics-ready history

## Stack

- MongoDB
- Express.js
- React 18
- Node.js
- TypeScript
- Mongoose
- React Router
- TanStack Query
- React Hook Form + Zod
- Socket.IO
- PDFKit
- Vitest + Supertest + Playwright
- Docker Compose

## Quick Start

1. Install dependencies

```bash
npm install
```

2. Optional: copy `.env.example` to `.env`

```bash
copy .env.example .env
```

CarBhejo now boots in local demo mode even without a custom `.env`, using safe development defaults for JWT secrets, INR formatting, India-market demo data, and mock adapters.

3. Start infrastructure

Local services:

```bash
mongod
redis-server
```

Or Docker:

```bash
docker compose up -d mongo redis
```

4. Seed demo data

```bash
npm run seed
```

5. Start both applications

```bash
npm run dev
```

This automatically builds the shared package once and keeps it watching during local development.

6. Open:

- Web: `http://localhost:5173`
- API: `http://localhost:4000`
- Swagger: `http://localhost:4000/api/v1/docs`

## Demo Credentials

- Super Admin: `superadmin@carbhejo.demo` / `Carbhejo!123`
- Admin: `admin@carbhejo.demo` / `Carbhejo!123`
- Company Admins: `company-admin-1@carbhejo.demo` through `company-admin-3@carbhejo.demo` / `Carbhejo!123`
- Company Employees: `company-employee-1@carbhejo.demo` through `company-employee-3@carbhejo.demo` / `Carbhejo!123`

## Manual QA Guide

Use this section when you want to manually understand the whole product, create fresh data yourself, and confirm that the UI, API, files, and MongoDB are all moving together.

### 1. Boot the project

```bash
npm install
npm run seed
npm run dev
```

Open:

- Web: `http://localhost:5173`
- API: `http://localhost:4000`
- Swagger: `http://localhost:4000/api/v1/docs`

### 2. Understand the two halves of the product

- Public marketing site: explains CarBhejo and brings a visitor into contact, sign in, or workspace creation
- Authenticated app: where quotes, orders, carriers, documents, notifications, analytics, and user management are actually operated

### 3. Test sign up and OTP manually

Open `http://localhost:5173/register` and create a fresh company account.

Use sample data:

- Full name: `Rahul Sharma`
- Work email: `rahul+manual@carbhejo.test`
- Company name: `NorthStar Relocations`
- Password: `Carbhejo!123`

Expected result:

- You should see a success message for company creation
- The next step should ask for OTP verification
- In dev mode, the OTP is shown directly in the UI as `Dev code: xxxxxx`
- The same OTP is also logged to `apps/api/tmp/emails.log`

After OTP verification:

- You should be redirected into `/app`
- A new `company` document should exist
- A new `user` document should exist with role `company_admin`
- A verification token / audit trail should be present

### 4. Test sign in manually

Use one of the seeded accounts or your new account at `http://localhost:5173/login`.

Suggested seeded login:

- Email: `company-admin-1@carbhejo.demo`
- Password: `Carbhejo!123`

Expected result:

- Login success toast
- OTP step if verification is required
- Redirect into the dashboard after OTP
- Session cookies should be set in the browser

### 5. Test invitation flow

Sign in as a company admin or admin, then open `/app/users`.

Create an invitation:

- Email: `ops-user@carbhejo.test`
- Role: `company_employee`
- Access scope: `assigned`
- Message: `Please manage west corridor orders`

Expected result:

- Invitation should appear in the list
- A new invitation record should exist in MongoDB
- Invite acceptance can be tested through the generated invite link if exposed in the UI or API response

### 6. Test customer creation

Open `/app/companies`.

Create a customer/contact:

- Name: `Amit Verma`
- Company: `Verma Auto Logistics`
- Email: `amit@vermalogistics.test`
- Phone: `+91 98765 43210`
- Notes: `Prefers evening pickup coordination`

Expected result:

- Success toast
- Customer appears in the customer list
- A `customers` document is created

### 7. Test quote creation manually

Open `/app/quotes/new`.

Use a realistic route:

- Pickup label: `Delhi NCR Pickup`
- Pickup address: `Sector 18`
- Pickup city: `Noida`
- Pickup state: `Uttar Pradesh`
- Pickup PIN: `201301`
- Delivery label: `Bengaluru Delivery`
- Delivery address: `Whitefield`
- Delivery city: `Bengaluru`
- Delivery state: `Karnataka`
- Delivery PIN: `560066`
- Carrier type: `open`
- Delivery speed: `standard`
- Broker fee: `4500`
- Customer name: `Amit Verma`
- Customer email: `amit@vermalogistics.test`
- Customer phone: `+91 98765 43210`
- Valid until: any future date
- Vehicle 1:
- VIN: `MA1TB2ABCKL123456`
- Year: `2024`
- Make: `Mahindra`
- Model: `XUV700`
- Type: `suv`
- Condition: `running`

Manual checks:

- Click `Estimate route & cost`
- Confirm pricing preview appears
- Click `Save quote`

Expected result:

- Redirect to the quote detail page
- Quote status starts as `draft`
- Quote pricing is stored
- Quote history gets an initial entry
- A `quotes` document appears in MongoDB

### 8. Test quote workflow and conversion

Open the new quote detail page.

Try this sequence:

- `Submit for review`
- `Approve quote`

Then convert it into an order if that flow is available in your current UI/API version, or create an order manually in the next step.

Expected result:

- Status pill changes each time
- Timeline/history updates
- Notifications and audit logs are written

### 9. Test manual order creation

Open `/app/orders/new`.

Use sample values:

- Pickup label: `Mumbai Pickup Yard`
- Pickup address: `Andheri East`
- Pickup city: `Mumbai`
- Pickup state: `Maharashtra`
- Pickup PIN: `400069`
- Delivery label: `Ahmedabad Delivery Hub`
- Delivery address: `SG Highway`
- Delivery city: `Ahmedabad`
- Delivery state: `Gujarat`
- Delivery PIN: `380015`
- Schedule note: `Customer requests morning pickup`
- Carrier price: `18000`
- Broker fee: `3500`
- Client price: `21500`
- Special instructions: `Inspect for existing scratches and confirm FASTag before loading`
- Vehicle 1:
- VIN: `MA3FJEB1S00123456`
- Year: `2024`
- Make: `Maruti Suzuki`
- Model: `Baleno`
- Type: `hatchback`
- Condition: `running`

Expected result:

- Redirect to the order detail page
- Status starts as `pending`
- `orders` collection gets a new document
- Embedded snapshots for route, customer, pricing, and vehicles are stored

### 10. Test carrier assignment

Open `/app/carriers`.

First create a carrier if needed:

- Carrier name: `Western Haul Movers`
- Email: `dispatch@westernhaul.test`
- Phone: `+91 99887 77665`

Then open an order detail page and assign a carrier from the right-side list.

Expected result:

- Order detail should show the assigned carrier
- Status can move toward dispatch workflow
- `orders` document updates with `carrierSnapshot`
- Audit log should record the assignment

### 11. Test order status transitions

On the order detail page, move the order through the allowed flow:

- `pending` -> `under_review`
- `under_review` -> `carrier_assignment`
- assign a carrier
- `assigned` -> `shipping`
- `shipping` -> `delivered`
- `delivered` -> `completed`

Expected result:

- Invalid jumps should not be allowed
- Valid transitions should append entries to `statusHistory`
- Notifications should appear in `/app/notifications`
- Analytics should reflect the delivered/completed changes

### 12. Test documents and uploads

On the order detail page:

- Click `Generate invoice`
- Click `Generate LR`
- Upload one image or PDF through the upload zone

Expected result:

- New document cards appear in the packet center
- Files are saved to `apps/api/uploads`
- New rows/documents appear in:
- `documents`
- `invoices` after invoice generation
- `billofladings` after LR generation

### 13. Test messaging and notifications

On quote or order detail:

- Post one `Internal` message
- Post one `With client` message

Expected result:

- Messages appear in the right tab only
- `messages` collection stores visibility correctly
- Notification center should refresh with new events for relevant users

### 14. Test analytics, settings, and profile

Open:

- `/app/analytics`
- `/app/settings`
- `/app/profile`

Checks:

- Analytics should render KPI cards and charts from seeded plus newly created data
- Settings changes should save integration config documents
- Profile updates should persist to the logged-in user record

### 15. Inspect MongoDB directly

Database name:

- `carbhejo`

Open Mongo shell:

```bash
mongosh "mongodb://localhost:27017/carbhejo"
```

Useful commands:

```javascript
show collections
db.users.find({}, { name: 1, email: 1, role: 1, companyId: 1 }).pretty()
db.companies.find({}, { name: 1, slug: 1 }).pretty()
db.customers.find({}, { name: 1, email: 1, companyId: 1 }).pretty()
db.quotes.find({}, { publicId: 1, status: 1, companyId: 1, createdAt: 1 }).pretty()
db.orders.find({}, { publicId: 1, status: 1, companyId: 1, createdAt: 1 }).pretty()
db.documents.find({}, { title: 1, kind: 1, orderId: 1, quoteId: 1 }).pretty()
db.notifications.find().sort({ createdAt: -1 }).limit(10).pretty()
db.messages.find().sort({ createdAt: -1 }).limit(10).pretty()
db.auditlogs.find().sort({ createdAt: -1 }).limit(20).pretty()
db.invitations.find().sort({ createdAt: -1 }).limit(10).pretty()
```

If you prefer GUI inspection, use MongoDB Compass and connect to:

```bash
mongodb://localhost:27017/carbhejo
```

### 16. Inspect non-database side effects

- Uploaded files: `apps/api/uploads`
- Mock emails and OTP logs: `apps/api/tmp/emails.log`
- API contract and request testing: `http://localhost:4000/api/v1/docs`

### 17. What to verify after every action

For any feature you test, confirm these four things:

- UI changed correctly
- Success or error toast appeared correctly
- MongoDB document changed correctly
- Related side effects happened if expected, such as notifications, audit logs, generated files, or messages

### 18. Best manual testing order

If you want to understand the product in the cleanest order, use this sequence:

1. Public website
2. Register
3. OTP verify
4. Login
5. Users and invitations
6. Customers
7. Quotes
8. Orders
9. Carrier assignment
10. Documents
11. Notifications and messages
12. Analytics
13. Settings
14. Profile

## Commands

```bash
npm run dev
npm run build
npm run test
npm run seed
npm run lint
```

Package-specific:

```bash
npm run dev --workspace apps/api
npm run dev --workspace apps/web
npm run test --workspace apps/api
npm run test --workspace apps/web
```

## Environment Notes

- External providers are adapter-driven and default to local/mock mode
- File storage defaults to local disk under `apps/api/uploads`
- Email defaults to mock logging under `apps/api/tmp/emails.log`
- Maps and VIN flows work without paid keys in dev mode
- Payment flows use a mock intent provider unless switched to a real provider

## Architecture Notes

- Quotes and orders preserve embedded snapshots so historical records stay stable when upstream entities change
- Tenant isolation is enforced in route handlers, query filters, message visibility, and notifications
- Internal versus client-visible messages and documents are filtered by role
- Socket rooms are scoped by user, company, and role
- Seed data intentionally includes multiple statuses and cross-role demo flows

## Tests Included

- Shared utility tests for pricing and distance math
- API tests for auth, quote conversion, order workflow validation, and tenant boundaries
- Web component tests for key UI primitives
- Playwright coverage scaffold for sign up, invite acceptance, quote/order flows, documents, and permission boundaries

## Docker

Run the full stack with:

```bash
docker compose up --build
```

This starts MongoDB, Redis, the API, and the SSR web server.
