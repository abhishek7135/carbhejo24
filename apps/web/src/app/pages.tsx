// @ts-nocheck
import { useEffect, useMemo, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Area, AreaChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';

import {
  acceptInviteSchema,
  carrierTypes,
  deliverySpeeds,
  formatCurrency,
  formatDate,
  formatDistanceKm,
  integrationSettingSchema,
  inviteSchema,
  loginSchema,
  orderCreateSchema,
  profileSchema,
  quoteCreateSchema,
  registerSchema,
  roles,
  vehicleTypes,
} from '@carbhejo/shared';

import {
  AppShell,
  Badge,
  Button,
  DataTable,
  DocumentLink,
  EmptyState,
  Field,
  GlassPanel,
  InfoList,
  Input,
  LoadingScreen,
  MarketingFooter,
  MarketingNav,
  MetricCard,
  SectionHeading,
  Select,
  Skeleton,
  StatusPill,
  Textarea,
  Timeline,
  useToast,
} from '@/components/ui/primitives';
import {
  MarketingAboutPage,
  MarketingContactPage,
  MarketingGalleryPage,
  MarketingHomePage,
  MarketingServicesPage,
} from '@/app/marketing';
import { useAuth } from '@/lib/auth';
import { endpoints, getApiErrorMessage } from '@/lib/api';
import { useRealtimeNotifications } from '@/lib/socket';

const chartColors = ['#E98A2B', '#F7C58B', '#C96A12', '#10233E'];

const useOverview = () => useQuery({ queryKey: ['analytics-overview'], queryFn: endpoints.analytics.overview });
const useQuotes = (params?: Record<string, unknown>) => useQuery({ queryKey: ['quotes', params], queryFn: () => endpoints.quotes.list(params) });
const useOrders = (params?: Record<string, unknown>) => useQuery({ queryKey: ['orders', params], queryFn: () => endpoints.orders.list(params) });
const useNotifications = () => useQuery({ queryKey: ['notifications'], queryFn: () => endpoints.notifications.list({ pageSize: 20 }) });
const useDocuments = (params?: Record<string, unknown>) => useQuery({ queryKey: ['documents', params], queryFn: () => endpoints.documents.list(params) });
const useMessages = (entityType?: string, entityId?: string) => useQuery({ queryKey: ['messages', entityType, entityId], queryFn: () => endpoints.messages.list({ entityType, entityId, pageSize: 50 }), enabled: !!entityType && !!entityId });

const getFieldError = (error: any) => (typeof error?.message === 'string' ? error.message : undefined);
const getErrorMessage = (error: unknown, fallback: string) => getApiErrorMessage(error, fallback);

const AuthCard = ({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) => (
  <div className="auth-page">
    <MarketingNav />
    <div className="auth-shell">
      <GlassPanel className="auth-card">
        <p className="eyebrow">CarBhejo</p>
        <h1>{title}</h1>
        <p>{subtitle}</p>
        {children}
      </GlassPanel>
      <section className="auth-promo">
        <div className="auth-promo-copy">
          <Badge tone="accent">Saffron Route Glass</Badge>
          <h2>All-India vehicle transport control with calm premium clarity.</h2>
          <p>Run all-India relocation quotes, dispatch, documents, notifications, and company operations from one responsive cockpit.</p>
        </div>
        <GlassPanel className="preview-panel">
          <div className="preview-strip"><span /><span /><span /></div>
          <div className="preview-grid">
            <MetricCard label="Pan-India lanes" value="42" detail="Handled across major intercity routes" />
            <MetricCard label="Clear billing" value={formatCurrency(8400000)} detail="Visible broker and carrier charges" />
            <MetricCard label="Documents" value="512" detail="Invoices and LR packets" />
            <MetricCard label="Delivery support" value="24/7" detail="Updates from pickup to handoff" />
          </div>
        </GlassPanel>
      </section>
    </div>
    <MarketingFooter />
  </div>
);

const LoginPage = () => {
  const navigate = useNavigate();
  const { login, verifyOtp } = useAuth();
  const { push } = useToast();
  const [otpContext, setOtpContext] = useState<{ email: string; devOtpCode?: string } | null>(null);
  const form = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });
  const otpForm = useForm({ defaultValues: { code: '' } });

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to manage intercity lanes, margins, documents, and customer communication.">
      {!otpContext ? (
        <form className="stack-lg" onSubmit={form.handleSubmit(async (values) => {
          try {
            const response = await login(values);
            if (response.requiresOtp) {
              setOtpContext({ email: response.email, devOtpCode: response.devOtpCode });
              push({ title: 'Verification required', message: 'Enter the one-time code to finish sign in.' });
              return;
            }
            if (response.accessToken) {
              push({ title: 'Signed in', message: 'Redirecting to your transport control tower.' });
              navigate('/app', { replace: true });
              return;
            }
            push({ title: 'Sign in incomplete', message: 'We could not start your session. Please try again.' });
          } catch (error) {
            push({ title: 'Sign in failed', message: getErrorMessage(error, 'We could not sign you in with those credentials.') });
          }
        })}>
          <Field label="Email" error={getFieldError(form.formState.errors.email)}><Input type="email" {...form.register('email')} /></Field>
          <Field label="Password" error={getFieldError(form.formState.errors.password)}><Input type="password" {...form.register('password')} /></Field>
          <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? 'Signing in...' : 'Sign in'}</Button>
          <div className="auth-links"><Link to="/register">Create company account</Link></div>
        </form>
      ) : (
        <form className="stack-lg" onSubmit={otpForm.handleSubmit(async (values) => {
          try {
            await verifyOtp({ email: otpContext.email, code: values.code });
            push({ title: 'Verification complete', message: 'Opening your workspace now.' });
            navigate('/app', { replace: true });
          } catch (error) {
            push({ title: 'Code rejected', message: getErrorMessage(error, 'The verification code was not accepted.') });
          }
        })}>
          <p className="form-feedback form-feedback-success">Your account passed the first step. Enter the OTP below to finish sign in.</p>
          <Field label="One-time code" error={getFieldError(otpForm.formState.errors.code)} hint={otpContext.devOtpCode ? `Dev code: ${otpContext.devOtpCode}` : undefined}><Input {...otpForm.register('code')} maxLength={6} /></Field>
          <Button type="submit" disabled={otpForm.formState.isSubmitting}>{otpForm.formState.isSubmitting ? 'Verifying...' : 'Verify and continue'}</Button>
        </form>
      )}
    </AuthCard>
  );
};

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register, verifyOtp } = useAuth();
  const { push } = useToast();
  const [otpContext, setOtpContext] = useState<{ email: string; devOtpCode?: string } | null>(null);
  const form = useForm({ resolver: zodResolver(registerSchema), defaultValues: { name: '', email: '', password: '', companyName: '' } });
  const otpForm = useForm({ defaultValues: { code: '' } });

  return (
    <AuthCard title="Create your company" subtitle="Launch an all-India vehicle transport workspace with company isolation and document workflows.">
      {!otpContext ? (
        <form className="stack-lg" onSubmit={form.handleSubmit(async (values) => {
          try {
            const response = await register(values as any);
            setOtpContext({ email: response.email, devOtpCode: response.devOtpCode });
            push({ title: 'Company created', message: 'We sent a verification code. Complete setup to enter CarBhejo.' });
          } catch (error) {
            push({ title: 'Registration failed', message: getErrorMessage(error, 'We could not create the company right now.') });
          }
        })}>
          <Field label="Full name" error={getFieldError(form.formState.errors.name)}><Input {...form.register('name')} /></Field>
          <Field label="Work email" error={getFieldError(form.formState.errors.email)}><Input type="email" {...form.register('email')} /></Field>
          <Field label="Company name" error={getFieldError(form.formState.errors.companyName)}><Input {...form.register('companyName')} /></Field>
          <Field label="Password" error={getFieldError(form.formState.errors.password)}><Input type="password" {...form.register('password')} /></Field>
          <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? 'Creating company...' : 'Create company'}</Button>
        </form>
      ) : (
        <form className="stack-lg" onSubmit={otpForm.handleSubmit(async (values) => {
          try {
            await verifyOtp({ email: otpContext.email, code: values.code });
            push({ title: 'Company verified', message: 'You are being redirected into CarBhejo.' });
            navigate('/app', { replace: true });
          } catch (error) {
            push({ title: 'Verification failed', message: getErrorMessage(error, 'The company verification code was not accepted.') });
          }
        })}>
          <p className="form-feedback form-feedback-success">Enter the verification code to activate the new company workspace.</p>
          <Field label="Verification code" error={getFieldError(otpForm.formState.errors.code)} hint={otpContext.devOtpCode ? `Dev code: ${otpContext.devOtpCode}` : undefined}><Input {...otpForm.register('code')} maxLength={6} /></Field>
          <Button type="submit" disabled={otpForm.formState.isSubmitting}>{otpForm.formState.isSubmitting ? 'Verifying...' : 'Verify company owner'}</Button>
        </form>
      )}
    </AuthCard>
  );
};

const AcceptInvitePage = () => {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { acceptInvitation } = useAuth();
  const { push } = useToast();
  const preview = useQuery({ queryKey: ['invite', token], queryFn: () => endpoints.auth.invitation(token), enabled: !!token });
  const form = useForm({ resolver: zodResolver(acceptInviteSchema), defaultValues: { token, name: '', password: '' } });

  return (
    <AuthCard title="Accept invitation" subtitle="Join your company workspace with the role and scope set by your admin.">
      {preview.isLoading ? <Skeleton className="h-48" /> : null}
      {preview.isError ? <p className="form-feedback form-feedback-error">{getErrorMessage(preview.error, 'We could not load this invitation preview.')}</p> : null}
      {preview.data ? <GlassPanel className="inline-panel"><InfoList items={[{ label: 'Company', value: preview.data.invitation.companyName || 'Internal staff' }, { label: 'Email', value: preview.data.invitation.email }, { label: 'Role', value: preview.data.invitation.role.replace(/_/g, ' ') }]} /></GlassPanel> : null}
      <form className="stack-lg" onSubmit={form.handleSubmit(async (values) => {
        try {
          await acceptInvitation(values as any);
          push({ title: 'Invitation accepted', message: 'Your workspace is ready.' });
          navigate('/app', { replace: true });
        } catch (error) {
          push({ title: 'Invitation failed', message: getErrorMessage(error, 'We could not accept this invitation.') });
        }
      })}>
        <Field label="Your name" error={getFieldError(form.formState.errors.name)}><Input {...form.register('name')} /></Field>
        <Field label="Password" error={getFieldError(form.formState.errors.password)}><Input type="password" {...form.register('password')} /></Field>
        <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? 'Joining workspace...' : 'Join workspace'}</Button>
      </form>
    </AuthCard>
  );
};
const Protected = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <LoadingScreen
        title="Preparing your workspace"
        message="Syncing your profile, company permissions, recent transport activity, and dashboard state."
      />
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const DashboardPage = () => {
  const overview = useOverview();
  const quotes = useQuotes({ pageSize: 5 });
  const orders = useOrders({ pageSize: 5 });
  if (overview.isLoading) return <div className="page-grid"><Skeleton className="h-40" /><Skeleton className="h-64" /></div>;

  const metrics = overview.data?.metrics || {};
  const recentActivity = (overview.data?.recentActivity || []).map((item: any) => ({ title: item.action, note: item.entityType, date: item.createdAt }));
  return (
    <div className="page-grid">
      <div className="grid-four">
        <MetricCard label="Delivered cars" value={`${metrics.deliveredCars || 0}`} detail="Completed shipment milestones" />
        <MetricCard label="Charges to clients" value={formatCurrency(metrics.totalCharges || 0)} detail="Recognized order value" />
        <MetricCard label="Broker fees" value={formatCurrency(metrics.totalBrokerFees || 0)} detail="Margin tracked across companies" />
        <MetricCard label="Active orders" value={`${metrics.activeOrders || 0}`} detail={`${metrics.activeQuotes || 0} active quotes in pipeline`} />
      </div>
      <div className="two-column-layout">
        <GlassPanel className="tall-card">
          <SectionHeading eyebrow="Performance" title="Revenue and activity curves" description="See how client charges, broker fees, and delivered orders trend over time." />
          <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={overview.data?.trends || []}><CartesianGrid vertical={false} stroke="#F1DDCB" /><XAxis dataKey="_id" tickLine={false} axisLine={false} /><YAxis tickLine={false} axisLine={false} /><Tooltip /><Area type="monotone" dataKey="revenue" stroke="#E98A2B" fill="#F7C58B" fillOpacity={0.35} /><Area type="monotone" dataKey="fees" stroke="#10233E" fill="#10233E" fillOpacity={0.12} /></AreaChart></ResponsiveContainer></div>
        </GlassPanel>
        <GlassPanel>
          <SectionHeading eyebrow="Recent activity" title="What changed most recently" description="Audit-linked events keep dispatch, finance, and account activity in one stream." />
          <Timeline items={recentActivity.length ? recentActivity : [{ title: 'No recent activity', note: 'Seed data or usage activity will appear here.' }]} />
        </GlassPanel>
      </div>
      <div className="two-column-layout">
        <GlassPanel>
          <SectionHeading eyebrow="Quote pipeline" title="Status distribution" description="Track how quotes are moving from draft to conversion." />
          <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={overview.data?.quoteStatusBreakdown || []} dataKey="count" nameKey="_id" outerRadius={90}>{(overview.data?.quoteStatusBreakdown || []).map((entry: any, index: number) => <Cell key={entry._id || index} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
        </GlassPanel>
        <GlassPanel>
          <SectionHeading eyebrow="Today" title="Operational queue" description="Recent quotes and orders stay one tap away from the dashboard." />
          <div className="stack-md">{(quotes.data?.items || []).slice(0, 3).map((quote: any) => <div key={quote._id} className="list-row"><div><strong>{quote.publicId}</strong><p>{quote.customerSnapshot?.name}</p></div><StatusPill value={quote.status} /></div>)}{(orders.data?.items || []).slice(0, 3).map((order: any) => <div key={order._id} className="list-row"><div><strong>{order.publicId}</strong><p>{order.pickup?.city} to {order.delivery?.city}</p></div><StatusPill value={order.status} /></div>)}</div>
        </GlassPanel>
      </div>
    </div>
  );
};

const UsersPage = () => {
  const queryClient = useQueryClient();
  const { push } = useToast();
  const users = useQuery({ queryKey: ['users'], queryFn: () => endpoints.users.list({ pageSize: 50 }) });
  const invitations = useQuery({ queryKey: ['invitations'], queryFn: () => endpoints.users.invitations({ pageSize: 20 }) });
  const form = useForm({ resolver: zodResolver(inviteSchema), defaultValues: { email: '', role: 'company_employee', accessScope: 'assigned', message: '' } });
  const invite = useMutation({ mutationFn: (payload: unknown) => endpoints.users.invite(payload), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['invitations'] }); form.reset({ email: '', role: 'company_employee', accessScope: 'assigned', message: '' }); push({ title: 'Invitation sent', message: 'The teammate can now join from the invite flow.' }); }, onError: (error) => { push({ title: 'Invite failed', message: getErrorMessage(error, 'We could not send that invitation.') }); } });

  return (
    <div className="page-grid two-column-layout">
      <GlassPanel>
        <SectionHeading eyebrow="Team" title="Workspace users" description="Manage role scope, visibility, and activation state by company." />
        {(users.data?.items || []).length ? <DataTable columns={['Name', 'Email', 'Role', 'Status']} rows={(users.data?.items || []).map((item: any) => [item.name, item.email, item.role.replace(/_/g, ' '), item.isActive ? 'active' : 'inactive'])} /> : <EmptyState title="No users loaded" message="Teammates will appear here once invited or provisioned." />}
      </GlassPanel>
      <GlassPanel>
        <SectionHeading eyebrow="Invitations" title="Invite teammates" description="Bring admins or company staff into the platform with scoped access." />
        <form className="stack-md" onSubmit={form.handleSubmit((values) => invite.mutate(values))}>
          <Field label="Email" error={getFieldError(form.formState.errors.email)}><Input type="email" {...form.register('email')} /></Field>
          <Field label="Role" error={getFieldError(form.formState.errors.role)}><Select {...form.register('role')}>{roles.map((role) => <option key={role} value={role}>{role}</option>)}</Select></Field>
          <Field label="Access scope" error={getFieldError(form.formState.errors.accessScope)}><Select {...form.register('accessScope')}><option value="company">company</option><option value="assigned">assigned</option><option value="own">own</option></Select></Field>
          <Field label="Message"><Textarea rows={3} {...form.register('message')} /></Field>
          <Button type="submit" disabled={invite.isPending}>{invite.isPending ? 'Sending...' : 'Send invitation'}</Button>
        </form>
        <div className="stack-md top-gap">{(invitations.data?.items || []).map((item: any) => <div key={item._id} className="list-row"><div><strong>{item.email}</strong><p>{item.role.replace(/_/g, ' ')} | {item.status}</p></div><Badge tone={item.status === 'pending' ? 'accent' : 'success'}>{item.status}</Badge></div>)}</div>
      </GlassPanel>
    </div>
  );
};

const CompaniesPage = () => {
  const queryClient = useQueryClient();
  const { push } = useToast();
  const companies = useQuery({ queryKey: ['companies'], queryFn: () => endpoints.companies.list({ pageSize: 20 }) });
  const customers = useQuery({ queryKey: ['customers'], queryFn: () => endpoints.customers.list({ pageSize: 20 }) });
  const customerForm = useForm({ defaultValues: { name: '', email: '', phone: '', companyName: '', notes: '' } });
  const createCustomer = useMutation({ mutationFn: (payload: unknown) => endpoints.customers.create(payload), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['customers'] }); customerForm.reset(); push({ title: 'Customer added', message: 'The contact is now available for quotes and orders.' }); }, onError: (error) => { push({ title: 'Customer not saved', message: getErrorMessage(error, 'We could not add this customer.') }); } });

  return (
    <div className="page-grid two-column-layout">
      <GlassPanel>
        <SectionHeading eyebrow="Companies" title="Company roster" description="View company workspaces and billing identity across the platform." />
        {(companies.data?.items || []).length ? companies.data.items.map((company: any) => <div key={company._id} className="list-row"><div><strong>{company.name}</strong><p>{company.billingEmail || 'No billing email'}</p></div><Badge tone={company.active ? 'success' : 'warn'}>{company.active ? 'Active' : 'Inactive'}</Badge></div>) : <EmptyState title="No companies loaded" message="Company records will appear here for internal operators." />}
      </GlassPanel>
      <GlassPanel>
        <SectionHeading eyebrow="Customers" title="Client directory" description="Quotes and orders can snap customer details from this reusable contact layer." />
        <form className="stack-md" onSubmit={customerForm.handleSubmit((values) => createCustomer.mutate(values))}>
          <Field label="Name"><Input {...customerForm.register('name')} /></Field>
          <Field label="Company"><Input {...customerForm.register('companyName')} /></Field>
          <Field label="Email"><Input type="email" {...customerForm.register('email')} /></Field>
          <Field label="Phone"><Input {...customerForm.register('phone')} /></Field>
          <Field label="Notes"><Textarea rows={3} {...customerForm.register('notes')} /></Field>
          <Button type="submit" disabled={createCustomer.isPending}>{createCustomer.isPending ? 'Saving...' : 'Add customer'}</Button>
        </form>
        <div className="stack-md top-gap">{(customers.data?.items || []).map((customer: any) => <div className="list-row" key={customer._id}><div><strong>{customer.name}</strong><p>{customer.companyName || customer.email}</p></div><Badge>{customer.tags?.[0] || 'contact'}</Badge></div>)}</div>
      </GlassPanel>
    </div>
  );
};

const VehicleFields = ({ control, register, prefix = 'vehicles' }: any) => {
  const { fields, append, remove } = useFieldArray({ control, name: prefix });
  return (
    <div className="stack-md">{fields.map((field, index) => <GlassPanel key={field.id} className="embedded-card"><div className="split-inline"><strong>Vehicle {index + 1}</strong>{fields.length > 1 ? <Button type="button" variant="ghost" onClick={() => remove(index)}>Remove</Button> : null}</div><div className="form-grid-3"><Field label="VIN"><Input {...register(`${prefix}.${index}.vin`)} /></Field><Field label="Year"><Input type="number" {...register(`${prefix}.${index}.year`, { valueAsNumber: true })} /></Field><Field label="Make"><Input {...register(`${prefix}.${index}.make`)} /></Field><Field label="Model"><Input {...register(`${prefix}.${index}.model`)} /></Field><Field label="Type"><Select {...register(`${prefix}.${index}.vehicleType`)}>{vehicleTypes.map((type) => <option key={type} value={type}>{type}</option>)}</Select></Field><Field label="Condition"><Select {...register(`${prefix}.${index}.vehicleCondition`)}><option value="running">running</option><option value="inoperable">inoperable</option></Select></Field></div></GlassPanel>)}<Button type="button" variant="secondary" onClick={() => append({ year: 2024, make: '', model: '', vehicleType: 'sedan', vehicleCondition: 'running' })}>Add vehicle</Button></div>
  );
};
const QuoteCreatePage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { push } = useToast();
  const form = useForm({
    resolver: zodResolver(quoteCreateSchema),
    defaultValues: {
      status: 'draft',
      pickup: { label: 'Delhi NCR Hub', addressLine1: 'Okhla Vehicle Yard', city: 'Delhi', state: 'DL', postalCode: '110020', country: 'India' },
      delivery: { label: 'Mumbai Auto Hub', addressLine1: 'Bhiwandi Carrier Yard', city: 'Mumbai', state: 'MH', postalCode: '421302', country: 'India' },
      carrierType: 'open',
      deliverySpeed: 'standard',
      vehicles: [{ year: 2024, make: 'Hyundai', model: 'Creta', vehicleType: 'suv', vehicleCondition: 'running' }],
      brokerFee: 2500,
      optionalSurcharges: [{ label: 'Door pickup', amount: 1500 }],
      validUntil: new Date(Date.now() + 7 * 86400000),
      customer: { name: 'New Relocation Lead', email: 'lead@example.com', phone: '+91 98765 43210' },
      notes: 'Internal note: align transporter availability before committing pickup slot.',
      clientNotes: 'Customer prefers call confirmation before pickup arrival.',
    },
  });
  const estimate = useMutation({ mutationFn: (payload: unknown) => endpoints.quotes.estimate(payload), onSuccess: (response) => { push({ title: 'Estimate ready', message: `${formatDistanceKm(response.route.distanceMiles)} routed at ${formatCurrency(response.pricing.totalClientPrice)} client total.` }); }, onError: (error) => { push({ title: 'Estimate failed', message: getErrorMessage(error, 'We could not estimate that quote right now.') }); } });
  const create = useMutation({ mutationFn: (payload: unknown) => endpoints.quotes.create(payload), onSuccess: (response) => { queryClient.invalidateQueries({ queryKey: ['quotes'] }); push({ title: 'Quote saved', message: 'Opening the quote detail view now.' }); navigate(`/app/quotes/${response.quote._id}`); }, onError: (error) => { push({ title: 'Quote not saved', message: getErrorMessage(error, 'We could not create this quote.') }); } });

  return (
    <div className="page-grid">
      <div className="page-header"><div><p className="eyebrow">Smart quote system</p><h2>Create quote</h2></div></div>
      <form className="two-column-layout" onSubmit={form.handleSubmit((values) => create.mutate(values))}>
        <GlassPanel className="stack-lg">
          <SectionHeading eyebrow="Route" title="Pickup and delivery lane" description="Manual entry with route estimation and assisted integration hooks." />
          <div className="form-grid-2">
            <Field label="Pickup label" error={getFieldError(form.formState.errors.pickup?.label)}><Input {...form.register('pickup.label')} /></Field>
            <Field label="Delivery label" error={getFieldError(form.formState.errors.delivery?.label)}><Input {...form.register('delivery.label')} /></Field>
            <Field label="Pickup address" error={getFieldError(form.formState.errors.pickup?.addressLine1)}><Input {...form.register('pickup.addressLine1')} /></Field>
            <Field label="Delivery address" error={getFieldError(form.formState.errors.delivery?.addressLine1)}><Input {...form.register('delivery.addressLine1')} /></Field>
            <Field label="Pickup city" error={getFieldError(form.formState.errors.pickup?.city)}><Input {...form.register('pickup.city')} /></Field>
            <Field label="Delivery city" error={getFieldError(form.formState.errors.delivery?.city)}><Input {...form.register('delivery.city')} /></Field>
            <Field label="Pickup state" error={getFieldError(form.formState.errors.pickup?.state)}><Input {...form.register('pickup.state')} /></Field>
            <Field label="Delivery state" error={getFieldError(form.formState.errors.delivery?.state)}><Input {...form.register('delivery.state')} /></Field>
            <Field label="Pickup PIN" error={getFieldError(form.formState.errors.pickup?.postalCode)}><Input {...form.register('pickup.postalCode')} /></Field>
            <Field label="Delivery PIN" error={getFieldError(form.formState.errors.delivery?.postalCode)}><Input {...form.register('delivery.postalCode')} /></Field>
          </div>
          <div className="form-grid-3">
            <Field label="Carrier type" error={getFieldError(form.formState.errors.carrierType)}><Select {...form.register('carrierType')}>{carrierTypes.map((type) => <option key={type} value={type}>{type}</option>)}</Select></Field>
            <Field label="Delivery speed" error={getFieldError(form.formState.errors.deliverySpeed)}><Select {...form.register('deliverySpeed')}>{deliverySpeeds.map((speed) => <option key={speed} value={speed}>{speed}</option>)}</Select></Field>
            <Field label="Broker fee" error={getFieldError(form.formState.errors.brokerFee)}><Input type="number" {...form.register('brokerFee', { valueAsNumber: true })} /></Field>
          </div>
          <VehicleFields control={form.control} register={form.register} />
        </GlassPanel>
        <GlassPanel className="stack-lg">
          <SectionHeading eyebrow="Customer & pricing" title="Customer contact and margin" description="Quotes preserve customer snapshots and pricing even if linked records later change." />
          <div className="form-grid-2">
            <Field label="Customer name" error={getFieldError(form.formState.errors.customer?.name)}><Input {...form.register('customer.name')} /></Field>
            <Field label="Customer email" error={getFieldError(form.formState.errors.customer?.email)}><Input type="email" {...form.register('customer.email')} /></Field>
            <Field label="Customer phone" error={getFieldError(form.formState.errors.customer?.phone)}><Input {...form.register('customer.phone')} /></Field>
            <Field label="Valid until" error={getFieldError(form.formState.errors.validUntil)}><Input type="date" {...form.register('validUntil', { valueAsDate: true })} /></Field>
          </div>
          <Field label="Internal notes" error={getFieldError(form.formState.errors.notes)}><Textarea rows={4} {...form.register('notes')} /></Field>
          <Field label="Client notes" error={getFieldError(form.formState.errors.clientNotes)}><Textarea rows={4} {...form.register('clientNotes')} /></Field>
          {estimate.error ? <p className="form-feedback form-feedback-error">{getErrorMessage(estimate.error, 'We could not estimate this quote.')}</p> : null}
          <div className="inline-actions"><Button type="button" variant="secondary" onClick={form.handleSubmit((values) => estimate.mutate(values))} disabled={estimate.isPending}>{estimate.isPending ? 'Estimating...' : 'Estimate route & cost'}</Button><Button type="submit" disabled={create.isPending}>{create.isPending ? 'Saving quote...' : 'Save quote'}</Button></div>
          {estimate.data ? <GlassPanel className="embedded-card pricing-preview"><InfoList items={[{ label: 'Distance', value: formatDistanceKm(estimate.data.route.distanceMiles) }, { label: 'Carrier price', value: formatCurrency(estimate.data.pricing.totalCarrierPrice) }, { label: 'Client price', value: formatCurrency(estimate.data.pricing.totalClientPrice) }]} /></GlassPanel> : null}
        </GlassPanel>
      </form>
    </div>
  );
};

const QuotesPage = () => {
  const [search, setSearch] = useState('');
  const quotes = useQuotes({ pageSize: 20, search });
  return <div className="page-grid"><div className="page-header between"><div><p className="eyebrow">Pipeline</p><h2>Quotes</h2></div><div className="inline-actions"><Input placeholder="Search quote or customer" value={search} onChange={(event) => setSearch(event.target.value)} /><Link className="button button-primary" to="/app/quotes/new">New quote</Link></div></div><GlassPanel>{(quotes.data?.items || []).length ? <DataTable columns={['Quote', 'Customer', 'Status', 'Valid until', 'Client total']} rows={quotes.data.items.map((quote: any) => [<Link key={quote._id} to={`/app/quotes/${quote._id}`}>{quote.publicId}</Link>, quote.customerSnapshot?.name, <StatusPill key={`${quote._id}-status`} value={quote.status} />, formatDate(quote.validUntil), formatCurrency(quote.pricing?.totalClientPrice || 0)])} /> : <EmptyState title="No quotes match this view" message="Create a new quote or widen the current filter." action={<Link className="button button-primary" to="/app/quotes/new">Create quote</Link>} />}</GlassPanel></div>;
};

const QuoteDetailPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { push } = useToast();
  const detail = useQuery({ queryKey: ['quote', id], queryFn: () => endpoints.quotes.detail(id) });
  const documents = useDocuments({ quoteId: id });
  const messages = useMessages('quote', id);
  const [visibility, setVisibility] = useState<'internal' | 'client'>('internal');
  const messageForm = useForm({ defaultValues: { body: '' } });
  const messageMutation = useMutation({ mutationFn: (payload: any) => endpoints.messages.create(payload), onSuccess: () => { messageForm.reset(); queryClient.invalidateQueries({ queryKey: ['messages', 'quote', id] }); push({ title: 'Message posted', message: 'The quote conversation was updated.' }); }, onError: (error) => { push({ title: 'Message failed', message: getErrorMessage(error, 'We could not post that quote message.') }); } });
  const statusMutation = useMutation({ mutationFn: (payload: unknown) => endpoints.quotes.status(id, payload), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['quote', id] }); push({ title: 'Quote updated', message: 'The quote status changed successfully.' }); }, onError: (error) => { push({ title: 'Status update failed', message: getErrorMessage(error, 'We could not update the quote status.') }); } });
  const convertMutation = useMutation({ mutationFn: () => endpoints.quotes.convert(id), onSuccess: (response) => { queryClient.invalidateQueries({ queryKey: ['quote', id] }); push({ title: 'Quote converted', message: 'Opening the new order record.' }); navigate(`/app/orders/${response.order._id}`); }, onError: (error) => { push({ title: 'Conversion failed', message: getErrorMessage(error, 'We could not convert that quote into an order.') }); } });

  if (detail.isLoading) return <Skeleton className="h-96" />;
  const quote = detail.data?.quote;
  if (!quote) return <EmptyState title="Quote not found" message="This lane may have been removed or you may not have access." />;

  return (
    <div className="page-grid">
      <div className="page-header between"><div><p className="eyebrow">Quote detail</p><h2>{quote.publicId}</h2></div><div className="inline-actions"><StatusPill value={quote.status} />{quote.status === 'approved' ? <Button onClick={() => convertMutation.mutate()} disabled={convertMutation.isPending}>{convertMutation.isPending ? 'Converting...' : 'Convert to order'}</Button> : null}</div></div>
      <div className="two-column-layout">
        <GlassPanel><InfoList items={[{ label: 'Customer', value: quote.customerSnapshot?.name }, { label: 'Pickup', value: quote.pickup?.label }, { label: 'Delivery', value: quote.delivery?.label }, { label: 'Client total', value: formatCurrency(quote.pricing?.totalClientPrice || 0) }]} /><div className="inline-actions top-gap">{quote.status === 'draft' ? <Button variant="secondary" onClick={() => statusMutation.mutate({ status: 'pending_review' })} disabled={statusMutation.isPending}>Submit for review</Button> : null}{quote.status === 'pending_review' ? <Button onClick={() => statusMutation.mutate({ status: 'approved' })} disabled={statusMutation.isPending}>Approve quote</Button> : null}{quote.status === 'awaiting_confirmation' ? <Button onClick={() => statusMutation.mutate({ status: 'approved' })} disabled={statusMutation.isPending}>Confirm and approve</Button> : null}</div><Timeline items={(quote.history || []).map((item: any) => ({ title: item.status.replace(/_/g, ' '), note: item.note, date: item.changedAt }))} /></GlassPanel>
        <GlassPanel><SectionHeading eyebrow="Vehicles" title="Vehicle manifest" description="Support for multi-vehicle quotes with historical snapshots." /><div className="stack-md">{(quote.vehicles || []).map((vehicle: any, index: number) => <div className="list-row" key={index}><div><strong>{vehicle.year} {vehicle.make} {vehicle.model}</strong><p>{vehicle.vehicleType} | {vehicle.vehicleCondition}</p></div><Badge>{vehicle.vin || 'VIN pending'}</Badge></div>)}</div></GlassPanel>
      </div>
      <div className="two-column-layout">
        <GlassPanel><SectionHeading eyebrow="Documents" title="Attachments" description="Quote-specific files and generated assets." /><div className="stack-md">{(documents.data?.items || []).length ? documents.data.items.map((document: any) => <DocumentLink key={document._id} document={document} />) : <EmptyState title="No quote documents" message="Upload or generate files from the order stage." />}</div></GlassPanel>
        <GlassPanel><div className="tab-row"><Button variant={visibility === 'internal' ? 'primary' : 'ghost'} onClick={() => setVisibility('internal')}>Internal</Button><Button variant={visibility === 'client' ? 'primary' : 'ghost'} onClick={() => setVisibility('client')}>With client</Button></div><div className="stack-md top-gap">{(messages.data?.items || []).filter((message: any) => message.visibility === visibility).map((message: any) => <div key={message._id} className="message-bubble"><p>{message.body}</p><small>{formatDate(message.createdAt)}</small></div>)}</div><form className="stack-md top-gap" onSubmit={messageForm.handleSubmit((values) => messageMutation.mutate({ entityType: 'quote', entityId: id, visibility, body: values.body, mentions: [] }))}><Field label="Add message"><Textarea rows={3} {...messageForm.register('body')} /></Field><Button type="submit" disabled={messageMutation.isPending}>{messageMutation.isPending ? 'Posting...' : 'Post message'}</Button></form></GlassPanel>
      </div>
    </div>
  );
};
const OrdersPage = () => {
  const [search, setSearch] = useState('');
  const orders = useOrders({ pageSize: 20, search });
  return <div className="page-grid"><div className="page-header between"><div><p className="eyebrow">Execution</p><h2>Orders</h2></div><div className="inline-actions"><Input placeholder="Search order or customer" value={search} onChange={(event) => setSearch(event.target.value)} /><Link className="button button-primary" to="/app/orders/new">New order</Link></div></div><GlassPanel>{(orders.data?.items || []).length ? <DataTable columns={['Order', 'Customer', 'Status', 'Pickup', 'Client total']} rows={orders.data.items.map((order: any) => [<Link key={order._id} to={`/app/orders/${order._id}`}>{order.publicId}</Link>, order.customerSnapshot?.name, <StatusPill key={`${order._id}-status`} value={order.status} />, order.pickup?.city, formatCurrency(order.pricing?.clientPrice || order.pricing?.totalClientPrice || 0)])} /> : <EmptyState title="No orders yet" message="Convert approved quotes or create manual shipment orders." action={<Link className="button button-primary" to="/app/orders/new">Create order</Link>} />}</GlassPanel></div>;
};

const OrderCreatePage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { push } = useToast();
  const form = useForm({
    resolver: zodResolver(orderCreateSchema),
    defaultValues: {
      pickup: { label: 'Bengaluru Dispatch Hub', addressLine1: 'Yeshwanthpur Vehicle Yard', city: 'Bengaluru', state: 'KA', postalCode: '560022', country: 'India' },
      delivery: { label: 'Hyderabad Delivery Hub', addressLine1: 'Kompally Carrier Yard', city: 'Hyderabad', state: 'TG', postalCode: '500014', country: 'India' },
      schedule: { notes: 'Morning dispatch window preferred for interstate loading' },
      vehicles: [{ year: 2024, make: 'Mahindra', model: 'XUV700', vehicleType: 'suv', vehicleCondition: 'running' }],
      pricing: { carrierPrice: 22000, brokerFee: 3500, clientPrice: 25500 },
      specialInstructions: 'Inspect for existing scratches and confirm FASTag with the owner before loading',
    },
  });
  const create = useMutation({ mutationFn: (payload: unknown) => endpoints.orders.create(payload), onSuccess: (response) => { queryClient.invalidateQueries({ queryKey: ['orders'] }); push({ title: 'Order created', message: 'Opening the shipment detail page.' }); navigate(`/app/orders/${response.order._id}`); }, onError: (error) => { push({ title: 'Order not saved', message: getErrorMessage(error, 'We could not create this order.') }); } });

  return <form className="page-grid two-column-layout" onSubmit={form.handleSubmit((values) => create.mutate(values))}><GlassPanel className="stack-lg"><SectionHeading eyebrow="Shipment" title="Create manual order" description="Useful for direct operational entry or orders that originate outside the quote pipeline." /><div className="form-grid-2"><Field label="Pickup label" error={getFieldError(form.formState.errors.pickup?.label)}><Input {...form.register('pickup.label')} /></Field><Field label="Delivery label" error={getFieldError(form.formState.errors.delivery?.label)}><Input {...form.register('delivery.label')} /></Field><Field label="Pickup address" error={getFieldError(form.formState.errors.pickup?.addressLine1)}><Input {...form.register('pickup.addressLine1')} /></Field><Field label="Delivery address" error={getFieldError(form.formState.errors.delivery?.addressLine1)}><Input {...form.register('delivery.addressLine1')} /></Field><Field label="Pickup city" error={getFieldError(form.formState.errors.pickup?.city)}><Input {...form.register('pickup.city')} /></Field><Field label="Delivery city" error={getFieldError(form.formState.errors.delivery?.city)}><Input {...form.register('delivery.city')} /></Field><Field label="Pickup state" error={getFieldError(form.formState.errors.pickup?.state)}><Input {...form.register('pickup.state')} /></Field><Field label="Delivery state" error={getFieldError(form.formState.errors.delivery?.state)}><Input {...form.register('delivery.state')} /></Field><Field label="Pickup PIN" error={getFieldError(form.formState.errors.pickup?.postalCode)}><Input {...form.register('pickup.postalCode')} /></Field><Field label="Delivery PIN" error={getFieldError(form.formState.errors.delivery?.postalCode)}><Input {...form.register('delivery.postalCode')} /></Field></div><Field label="Schedule note"><Textarea rows={3} {...form.register('schedule.notes')} /></Field><VehicleFields control={form.control} register={form.register} /></GlassPanel><GlassPanel className="stack-lg"><SectionHeading eyebrow="Financials" title="Price and schedule" description="Capture transporter cost, broker fee, client bill, and dispatch windows." /><div className="form-grid-3"><Field label="Carrier price" error={getFieldError(form.formState.errors.pricing?.carrierPrice)}><Input type="number" {...form.register('pricing.carrierPrice', { valueAsNumber: true })} /></Field><Field label="Broker fee" error={getFieldError(form.formState.errors.pricing?.brokerFee)}><Input type="number" {...form.register('pricing.brokerFee', { valueAsNumber: true })} /></Field><Field label="Client price" error={getFieldError(form.formState.errors.pricing?.clientPrice)}><Input type="number" {...form.register('pricing.clientPrice', { valueAsNumber: true })} /></Field></div><Field label="Special instructions" error={getFieldError(form.formState.errors.specialInstructions)}><Textarea rows={5} {...form.register('specialInstructions')} /></Field><Button type="submit" disabled={create.isPending}>{create.isPending ? 'Creating order...' : 'Create order'}</Button></GlassPanel></form>;
};

const UploadWidget = ({ orderId, quoteId }: { orderId?: string; quoteId?: string }) => {
  const queryClient = useQueryClient();
  const { push } = useToast();
  const [progress, setProgress] = useState(0);
  return <GlassPanel className="embedded-card"><label className="upload-zone"><input type="file" onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; try { const formData = new FormData(); formData.append('file', file); formData.append('title', file.name); formData.append('kind', file.type.startsWith('image/') ? 'photo' : 'attachment'); if (orderId) formData.append('orderId', orderId); if (quoteId) formData.append('quoteId', quoteId); await endpoints.documents.upload(formData, setProgress); queryClient.invalidateQueries({ queryKey: ['documents'] }); push({ title: 'Upload complete', message: `${file.name} is now attached to the shipment record.` }); } catch (error) { push({ title: 'Upload failed', message: getErrorMessage(error, 'We could not upload that document.') }); } finally { setProgress(0); event.target.value = ''; } }} /><strong>Drop files or choose upload</strong><p>Attachments, photos, inspection notes, signed packets.</p>{progress ? <span>{progress}%</span> : null}</label></GlassPanel>;
};

const OrderDetailPage = () => {
  const { id = '' } = useParams();
  const queryClient = useQueryClient();
  const { push } = useToast();
  const detail = useQuery({ queryKey: ['order', id], queryFn: () => endpoints.orders.detail(id) });
  const documents = useDocuments({ orderId: id });
  const carriers = useQuery({ queryKey: ['carriers'], queryFn: () => endpoints.carriers.list({ pageSize: 20 }) });
  const messages = useMessages('order', id);
  const [visibility, setVisibility] = useState<'internal' | 'client'>('internal');
  const messageForm = useForm({ defaultValues: { body: '' } });
  const messageMutation = useMutation({ mutationFn: (payload: any) => endpoints.messages.create(payload), onSuccess: () => { messageForm.reset(); queryClient.invalidateQueries({ queryKey: ['messages', 'order', id] }); push({ title: 'Message posted', message: 'The shipment conversation was updated.' }); }, onError: (error) => { push({ title: 'Message failed', message: getErrorMessage(error, 'We could not post that shipment message.') }); } });
  const statusMutation = useMutation({ mutationFn: (payload: unknown) => endpoints.orders.status(id, payload), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['order', id] }); push({ title: 'Order updated', message: 'The shipment status changed successfully.' }); }, onError: (error) => { push({ title: 'Status update failed', message: getErrorMessage(error, 'We could not update the shipment status.') }); } });
  const assignCarrier = useMutation({ mutationFn: (payload: unknown) => endpoints.orders.assignCarrier(id, payload), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['order', id] }); push({ title: 'Carrier assigned', message: 'Dispatch details have been updated.' }); }, onError: (error) => { push({ title: 'Assignment failed', message: getErrorMessage(error, 'We could not assign that carrier.') }); } });
  const documentAction = useMutation({ mutationFn: async (kind: 'invoice' | 'bol') => kind === 'invoice' ? endpoints.documents.generateInvoice(id) : endpoints.documents.generateBol(id), onSuccess: (_response, kind) => { queryClient.invalidateQueries({ queryKey: ['documents'] }); push({ title: kind === 'invoice' ? 'Invoice generated' : 'LR generated', message: 'The document is now available in the packet center.' }); }, onError: (error) => { push({ title: 'Document generation failed', message: getErrorMessage(error, 'We could not generate that document.') }); } });

  if (detail.isLoading) return <Skeleton className="h-96" />;
  const order = detail.data?.order;
  if (!order) return <EmptyState title="Order not found" message="This shipment is unavailable or outside your scope." />;

  return (
    <div className="page-grid">
      <div className="page-header between"><div><p className="eyebrow">Order detail</p><h2>{order.publicId}</h2></div><div className="inline-actions"><StatusPill value={order.status} /><Button variant="secondary" onClick={() => documentAction.mutate('invoice')} disabled={documentAction.isPending}>{documentAction.isPending ? 'Generating...' : 'Generate invoice'}</Button><Button onClick={() => documentAction.mutate('bol')} disabled={documentAction.isPending}>{documentAction.isPending ? 'Generating...' : 'Generate LR'}</Button></div></div>
      <div className="two-column-layout">
        <GlassPanel><InfoList items={[{ label: 'Customer', value: order.customerSnapshot?.name }, { label: 'Pickup', value: order.pickup?.label }, { label: 'Delivery', value: order.delivery?.label }, { label: 'Carrier', value: order.carrierSnapshot?.name || 'Unassigned' }, { label: 'Client total', value: formatCurrency(order.pricing?.clientPrice || order.pricing?.totalClientPrice || 0) }]} /><div className="inline-actions wrap top-gap">{order.status === 'pending' ? <Button variant="secondary" onClick={() => statusMutation.mutate({ status: 'under_review' })} disabled={statusMutation.isPending}>Move to review</Button> : null}{order.status === 'under_review' ? <Button variant="secondary" onClick={() => statusMutation.mutate({ status: 'carrier_assignment' })} disabled={statusMutation.isPending}>Start carrier assignment</Button> : null}{order.status === 'assigned' ? <Button onClick={() => statusMutation.mutate({ status: 'shipping' })} disabled={statusMutation.isPending}>Mark in transit</Button> : null}{order.status === 'shipping' ? <Button onClick={() => statusMutation.mutate({ status: 'delivered' })} disabled={statusMutation.isPending}>Mark delivered</Button> : null}{order.status === 'delivered' ? <Button onClick={() => statusMutation.mutate({ status: 'completed' })} disabled={statusMutation.isPending}>Complete order</Button> : null}</div><Timeline items={(order.statusHistory || []).map((item: any) => ({ title: item.status.replace(/_/g, ' '), note: item.note, date: item.changedAt }))} /></GlassPanel>
        <GlassPanel><SectionHeading eyebrow="Carrier assignment" title="Dispatch options" description="Manual override sits alongside transporter shortlist logic." /><div className="stack-md">{(carriers.data?.items || []).slice(0, 5).map((carrier: any) => <div key={carrier._id} className="list-row"><div><strong>{carrier.name}</strong><p>{carrier.serviceZones?.join(', ')} | rating {carrier.rating}</p></div><Button variant="ghost" onClick={() => assignCarrier.mutate({ carrierId: carrier._id })} disabled={assignCarrier.isPending}>Assign</Button></div>)}</div><UploadWidget orderId={id} /></GlassPanel>
      </div>
      <div className="two-column-layout">
        <GlassPanel><SectionHeading eyebrow="Documents" title="Packet center" description="Drag-and-drop uploads plus generated client paperwork." /><div className="stack-md">{(documents.data?.items || []).map((document: any) => <DocumentLink key={document._id} document={document} />)}</div></GlassPanel>
        <GlassPanel><div className="tab-row"><Button variant={visibility === 'internal' ? 'primary' : 'ghost'} onClick={() => setVisibility('internal')}>Internal</Button><Button variant={visibility === 'client' ? 'primary' : 'ghost'} onClick={() => setVisibility('client')}>With client</Button></div><div className="stack-md top-gap">{(messages.data?.items || []).filter((message: any) => message.visibility === visibility).map((message: any) => <div key={message._id} className="message-bubble"><p>{message.body}</p><small>{formatDate(message.createdAt)}</small></div>)}</div><form className="stack-md top-gap" onSubmit={messageForm.handleSubmit((values) => messageMutation.mutate({ entityType: 'order', entityId: id, visibility, body: values.body, mentions: [] }))}><Field label="Add message"><Textarea rows={3} {...messageForm.register('body')} /></Field><Button type="submit" disabled={messageMutation.isPending}>{messageMutation.isPending ? 'Posting...' : 'Post message'}</Button></form></GlassPanel>
      </div>
    </div>
  );
};
const CarriersPage = () => {
  const queryClient = useQueryClient();
  const { push } = useToast();
  const carriers = useQuery({ queryKey: ['carriers'], queryFn: () => endpoints.carriers.list({ pageSize: 50 }) });
  const [matchInput, setMatchInput] = useState({ pickupState: 'DL', deliveryState: 'MH', vehicleTypes: ['sedan'] });
  const match = useMutation({ mutationFn: (payload: unknown) => endpoints.carriers.match(payload), onSuccess: (response) => { push({ title: 'Carrier match ready', message: `${response.items?.length || 0} ranked dispatch options returned.` }); }, onError: (error) => { push({ title: 'Match failed', message: getErrorMessage(error, 'We could not rank carriers for that lane.') }); } });
  const form = useForm({ defaultValues: { name: '', email: '', phone: '', serviceZones: 'DL,MH', carrierTypes: 'open', rating: 4.7, baseCostPerMile: 0.92 } });
  const create = useMutation({ mutationFn: (payload: any) => endpoints.carriers.create({ ...payload, serviceZones: String(payload.serviceZones).split(',').map((part) => part.trim()), carrierTypes: [payload.carrierTypes], preferredVehicleTypes: ['sedan', 'suv'], availability: 'available' }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['carriers'] }); form.reset({ name: '', email: '', phone: '', serviceZones: 'DL,MH', carrierTypes: 'open', rating: 4.7, baseCostPerMile: 0.92 }); push({ title: 'Carrier added', message: 'The carrier is now available for matching and assignment.' }); }, onError: (error) => { push({ title: 'Carrier not saved', message: getErrorMessage(error, 'We could not add that carrier.') }); } });

  return <div className="page-grid two-column-layout"><GlassPanel><SectionHeading eyebrow="Carrier directory" title="Transporter network" description="Availability, service zones, cost profile, and interstate lane-fit matching all live here." /><div className="stack-md">{(carriers.data?.items || []).map((carrier: any) => <div key={carrier._id} className="list-row"><div><strong>{carrier.name}</strong><p>{carrier.serviceZones?.join(', ')} | {carrier.carrierTypes?.join(', ')}</p></div><Badge tone="success">{carrier.rating}</Badge></div>)}</div></GlassPanel><GlassPanel><SectionHeading eyebrow="Matching" title="Rank transporters for a lane" description="Scores consider zone coverage, vehicle fit, cost profile, responsiveness, and rating." /><div className="form-grid-3"><Field label="Pickup state"><Input value={matchInput.pickupState} onChange={(event) => setMatchInput((current) => ({ ...current, pickupState: event.target.value }))} /></Field><Field label="Delivery state"><Input value={matchInput.deliveryState} onChange={(event) => setMatchInput((current) => ({ ...current, deliveryState: event.target.value }))} /></Field><Field label="Vehicle type"><Select value={matchInput.vehicleTypes[0]} onChange={(event) => setMatchInput((current) => ({ ...current, vehicleTypes: [event.target.value] }))}>{vehicleTypes.map((type) => <option key={type}>{type}</option>)}</Select></Field></div><div className="inline-actions"><Button onClick={() => match.mutate(matchInput)} disabled={match.isPending}>{match.isPending ? 'Ranking...' : 'Run match'}</Button></div><div className="stack-md top-gap">{(match.data?.items || []).map((item: any) => <div className="list-row" key={item.carrier._id}><div><strong>{item.carrier.name}</strong><p>Score {item.score}</p></div><Badge tone="accent">ranked</Badge></div>)}</div><form className="stack-md top-gap" onSubmit={form.handleSubmit((values) => create.mutate(values))}><Field label="Carrier name"><Input {...form.register('name')} /></Field><Field label="Email"><Input {...form.register('email')} /></Field><Field label="Phone"><Input {...form.register('phone')} /></Field><Button type="submit" disabled={create.isPending}>{create.isPending ? 'Adding carrier...' : 'Add carrier'}</Button></form></GlassPanel></div>;
};

const DocumentsPage = () => {
  const documents = useDocuments({ pageSize: 50 });
  return <div className="page-grid two-column-layout"><GlassPanel><SectionHeading eyebrow="Document center" title="All shipment paperwork" description="Invoices, LR packets, photos, and supporting attachments with client visibility controls." /><UploadWidget /></GlassPanel><GlassPanel><div className="stack-md">{(documents.data?.items || []).length ? documents.data.items.map((document: any) => <DocumentLink key={document._id} document={document} />) : <EmptyState title="No documents yet" message="Upload or generate documents to populate this center." />}</div></GlassPanel></div>;
};

const NotificationsPage = () => {
  const queryClient = useQueryClient();
  const { push } = useToast();
  const notifications = useNotifications();
  return <div className="page-grid"><div className="page-header between"><div><p className="eyebrow">Realtime center</p><h2>Notifications</h2></div><Button variant="secondary" onClick={async () => { try { await endpoints.notifications.readAll(); queryClient.invalidateQueries({ queryKey: ['notifications'] }); push({ title: 'Notifications cleared', message: 'All current alerts are marked as read.' }); } catch (error) { push({ title: 'Action failed', message: getErrorMessage(error, 'We could not mark notifications as read.') }); } }}>Mark all read</Button></div><GlassPanel><div className="stack-md">{(notifications.data?.items || []).map((notification: any) => <div key={notification._id} className="list-row"><div><strong>{notification.title}</strong><p>{notification.message}</p></div><Badge tone={notification.readAt ? 'neutral' : 'accent'}>{notification.readAt ? 'Read' : 'New'}</Badge></div>)}</div></GlassPanel></div>;
};

const AnalyticsPage = () => {
  const overview = useOverview();
  const audit = useQuery({ queryKey: ['audit'], queryFn: () => endpoints.audit.list({ pageSize: 20 }) });
  if (overview.isLoading) return <Skeleton className="h-96" />;
  return <div className="page-grid"><div className="two-column-layout"><GlassPanel className="tall-card"><SectionHeading eyebrow="Financial KPIs" title="Revenue and fee curves" description="Track client charges, delivered units, and broker fees by month." /><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><LineChart data={overview.data?.trends || []}><CartesianGrid vertical={false} stroke="#F1DDCB" /><XAxis dataKey="_id" tickLine={false} axisLine={false} /><YAxis tickLine={false} axisLine={false} /><Tooltip /><Line dataKey="revenue" stroke="#E98A2B" strokeWidth={3} dot={false} /><Line dataKey="fees" stroke="#10233E" strokeWidth={2} dot={false} /><Line dataKey="delivered" stroke="#3EA76A" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></GlassPanel><GlassPanel><SectionHeading eyebrow="Audit lens" title="Recent governance events" description="Track sensitive actions across auth, user management, orders, and documents." /><Timeline items={(audit.data?.items || []).map((item: any) => ({ title: item.action, note: item.entityType, date: item.createdAt }))} /></GlassPanel></div></div>;
};

const SettingsPage = () => {
  const queryClient = useQueryClient();
  const { push } = useToast();
  const settings = useQuery({ queryKey: ['settings'], queryFn: () => endpoints.settings.list() });
  const form = useForm({ resolver: zodResolver(integrationSettingSchema), defaultValues: { provider: 'maps', enabled: true, config: { provider: 'mock' } } });
  const save = useMutation({ mutationFn: (payload: unknown) => endpoints.settings.save(payload), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['settings'] }); push({ title: 'Settings saved', message: 'Integration preferences were updated successfully.' }); }, onError: (error) => { push({ title: 'Settings failed', message: getErrorMessage(error, 'We could not save those integration settings.') }); } });
  return <div className="page-grid two-column-layout"><GlassPanel><SectionHeading eyebrow="Integrations" title="Provider adapters" description="Every external dependency has a clean adapter and a local fallback for demo or non-key environments." /><div className="stack-md">{(settings.data?.settings || []).map((setting: any) => <div key={setting._id} className="list-row"><div><strong>{setting.provider}</strong><p>{JSON.stringify(setting.config)}</p></div><Badge tone={setting.enabled ? 'success' : 'warn'}>{setting.enabled ? 'Enabled' : 'Disabled'}</Badge></div>)}</div></GlassPanel><GlassPanel><form className="stack-md" onSubmit={form.handleSubmit((values) => save.mutate(values))}><Field label="Provider"><Select {...form.register('provider')}><option value="maps">maps</option><option value="vin">vin</option><option value="payments">payments</option><option value="email">email</option><option value="storage">storage</option></Select></Field><Field label="Enabled"><Select value={String(form.watch('enabled'))} onChange={(event) => form.setValue('enabled', event.target.value === 'true')}><option value="true">true</option><option value="false">false</option></Select></Field><Field label="Config JSON"><Textarea rows={6} value={JSON.stringify(form.watch('config'), null, 2)} onChange={(event) => { try { form.setValue('config', JSON.parse(event.target.value)); } catch (_error) {} }} /></Field><Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving...' : 'Save setting'}</Button></form></GlassPanel></div>;
};

const ProfilePage = () => {
  const { user, refreshProfile } = useAuth();
  const { push } = useToast();
  const form = useForm({ resolver: zodResolver(profileSchema), defaultValues: { name: user?.name || '', phone: '', title: '' } });
  const save = useMutation({ mutationFn: (payload: unknown) => endpoints.users.profile(payload), onSuccess: async () => { await refreshProfile(); push({ title: 'Profile saved', message: 'Your account details are updated.' }); }, onError: (error) => { push({ title: 'Profile failed', message: getErrorMessage(error, 'We could not save your profile.') }); } });
  useEffect(() => { form.reset({ name: user?.name || '', phone: (user as any)?.phone || '', title: (user as any)?.title || '' }); }, [form, user]);
  return <div className="page-grid two-column-layout"><GlassPanel><SectionHeading eyebrow="Profile" title="Account settings" description="Update your personal details without leaving the transport cockpit." /><form className="stack-md" onSubmit={form.handleSubmit((values) => save.mutate(values))}><Field label="Name" error={getFieldError(form.formState.errors.name)}><Input {...form.register('name')} /></Field><Field label="Phone" error={getFieldError(form.formState.errors.phone)}><Input {...form.register('phone')} /></Field><Field label="Title" error={getFieldError(form.formState.errors.title)}><Input {...form.register('title')} /></Field><Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving...' : 'Save profile'}</Button></form></GlassPanel><GlassPanel><InfoList items={[{ label: 'Role', value: user?.role?.replace(/_/g, ' ') || 'n/a' }, { label: 'Email', value: user?.email || 'n/a' }, { label: 'Company', value: user?.companyId || 'platform' }]} /></GlassPanel></div>;
};

const RealtimeBridge = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { push } = useToast();
  useRealtimeNotifications(!!user, (payload) => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    queryClient.invalidateQueries({ queryKey: ['analytics-overview'] });
    push({ title: payload.title, message: payload.message });
    if ('Notification' in window && import.meta.env.VITE_ENABLE_BROWSER_NOTIFICATIONS === 'true') {
      if (Notification.permission === 'default') void Notification.requestPermission();
      if (Notification.permission === 'granted') new Notification(payload.title, { body: payload.message });
    }
  });
  return null;
};

const AppLayout = () => <Protected><RealtimeBridge /><AppShell><Routes><Route index element={<DashboardPage />} /><Route path="quotes" element={<QuotesPage />} /><Route path="quotes/new" element={<QuoteCreatePage />} /><Route path="quotes/:id" element={<QuoteDetailPage />} /><Route path="orders" element={<OrdersPage />} /><Route path="orders/new" element={<OrderCreatePage />} /><Route path="orders/:id" element={<OrderDetailPage />} /><Route path="carriers" element={<CarriersPage />} /><Route path="documents" element={<DocumentsPage />} /><Route path="notifications" element={<NotificationsPage />} /><Route path="analytics" element={<AnalyticsPage />} /><Route path="users" element={<UsersPage />} /><Route path="companies" element={<CompaniesPage />} /><Route path="settings" element={<SettingsPage />} /><Route path="profile" element={<ProfilePage />} /></Routes></AppShell></Protected>;

export const AppRoutes = () => {
  const location = useLocation();
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const routeTheme = useMemo(() => (location.pathname.startsWith('/app') ? 'app' : 'marketing'), [location.pathname]);
  return (
    <div className={`route-theme route-theme-${routeTheme}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          className="page-transition-stage"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.986, filter: 'blur(10px)' }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.992, filter: 'blur(8px)' }}
          transition={{ duration: reduceMotion ? 0.18 : 0.52, ease: [0.22, 1, 0.36, 1] }}
        >
          <Routes location={location}>
            <Route path="/" element={<MarketingHomePage />} />
            <Route path="/about" element={<MarketingAboutPage />} />
            <Route path="/about-carbhejo-car-transport-vehicle-shipping" element={<MarketingAboutPage />} />
            <Route path="/services" element={<MarketingServicesPage />} />
            <Route path="/car-transport-services" element={<MarketingServicesPage />} />
            <Route path="/gallery" element={<MarketingGalleryPage />} />
            <Route path="/contact" element={<MarketingContactPage />} />
            <Route path="/contact-us" element={<Navigate to="/contact" replace />} />
            <Route path="/car-transport-contact-us" element={<MarketingContactPage />} />
            <Route path="/carbhejo-car-transport-contact-us" element={<MarketingContactPage />} />
            <Route path="/login" element={user ? <Navigate to="/app" replace /> : <LoginPage />} />
            <Route path="/register" element={user ? <Navigate to="/app" replace /> : <RegisterPage />} />
            <Route path="/invite/:token" element={<AcceptInvitePage />} />
            <Route path="/app/*" element={<AppLayout />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
