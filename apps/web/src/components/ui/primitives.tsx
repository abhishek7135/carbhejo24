// @ts-nocheck
import { Component, createContext, forwardRef, useContext, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

import { cn, formatCurrency, formatDate, roleLabels } from '@carbhejo/shared';

import { useAuth } from '@/lib/auth';

export class ErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="page-center">
          <GlassPanel className="error-surface">
            <p className="eyebrow">Something slipped off route</p>
            <h2>We hit an unexpected UI error.</h2>
            <p>Reloading the page usually restores the current session safely.</p>
          </GlassPanel>
        </div>
      );
    }
    return this.props.children;
  }
}

interface ToastItem {
  id: number;
  title: string;
  message?: string;
}

const ToastContext = createContext<{ push: (toast: Omit<ToastItem, 'id'>) => void } | undefined>(undefined);

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [items, setItems] = useState<ToastItem[]>([]);
  const value = useMemo(
    () => ({
      push: (toast: Omit<ToastItem, 'id'>) => {
        const id = Date.now();
        setItems((current) => [...current, { id, ...toast }]);
        window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 3600);
      },
    }),
    [],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        <AnimatePresence>
          {items.map((item) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              className="toast-card"
            >
              <strong>{item.title}</strong>
              {item.message ? <span>{item.message}</span> : null}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
};

export const Button = ({ className, variant = 'primary', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'secondary' }) => (
  <button className={cn('button', `button-${variant}`, className)} {...props} />
);

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn('input', className)} {...props} />
));
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn('textarea', className)} {...props} />
));
Textarea.displayName = 'Textarea';

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className, children, ...props }, ref) => (
  <select ref={ref} className={cn('input', className)} {...props}>
    {children}
  </select>
));
Select.displayName = 'Select';

export const GlassPanel = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={cn('glass-panel', className)}>{children}</div>
);

export const Badge = ({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'success' | 'warn' | 'accent' }) => (
  <span className={`badge badge-${tone}`}>{children}</span>
);

export const Field = ({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) => (
  <label className={cn('field', error && 'field-error')}>
    <span className="field-label">{label}</span>
    {children}
    {error ? <span className="field-error-text">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
  </label>
);

export const MetricCard = ({ label, value, detail }: { label: string; value: string; detail: string }) => (
  <GlassPanel className="metric-card">
    <p className="metric-label">{label}</p>
    <h3>{value}</h3>
    <p className="metric-detail">{detail}</p>
  </GlassPanel>
);

export const EmptyState = ({ title, message, action }: { title: string; message: string; action?: React.ReactNode }) => (
  <GlassPanel className="empty-state">
    <p className="eyebrow">No records yet</p>
    <h3>{title}</h3>
    <p>{message}</p>
    {action}
  </GlassPanel>
);

export const Skeleton = ({ className }: { className?: string }) => <div className={cn('skeleton', className)} />;

export const LoadingScreen = ({
  title = 'Preparing your route',
  message = 'Loading CarBhejo with polished transport details and trusted movement updates.',
}: {
  title?: string;
  message?: string;
}) => (
  <div className="page-center">
    <GlassPanel className="loading-screen">
      <div className="loading-screen-head">
        <Badge tone="accent">CarBhejo</Badge>
        <span className="small-label">Transit flow is getting ready</span>
      </div>
      <div className="loading-screen-route" aria-hidden="true">
        <span className="loading-screen-stop" />
        <span className="loading-screen-stop loading-screen-stop-mid" />
        <span className="loading-screen-stop loading-screen-stop-end" />
        <span className="loading-screen-pulse" />
      </div>
      <div className="stack-md">
        <h2>{title}</h2>
        <p>{message}</p>
      </div>
    </GlassPanel>
  </div>
);

export const StatusPill = ({ value }: { value: string }) => {
  const tone =
    value.includes('approved') || value.includes('completed') || value.includes('delivered')
      ? 'success'
      : value.includes('pending') || value.includes('review') || value.includes('assignment')
        ? 'accent'
        : value.includes('cancel') || value.includes('reject')
          ? 'warn'
          : 'neutral';
  return <Badge tone={tone as any}>{value.replace(/_/g, ' ')}</Badge>;
};

export const SectionHeading = ({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) => (
  <div className="section-heading">
    <p className="eyebrow">{eyebrow}</p>
    <h2>{title}</h2>
    <p>{description}</p>
  </div>
);

export const DataTable = ({ columns, rows }: { columns: string[]; rows: React.ReactNode[][] }) => (
  <div className="table-shell">
    <table className="data-table">
      <thead>
        <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={rowIndex}>
            {row.map((cell, cellIndex) => (
              <td key={`${rowIndex}-${cellIndex}`} data-label={columns[cellIndex] || ''}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const RouteMotionLayer = () => {
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        className="route-motion-layer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="route-motion-wash"
          initial={{ x: '-18%', opacity: 0.18 }}
          animate={{ x: '16%', opacity: 0 }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.div
          className="route-motion-manifest"
          initial={{ opacity: 0.16, scale: 1, y: 0 }}
          animate={{ opacity: 0, scale: 0.96, y: 18 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.svg viewBox="0 0 100 100" className="route-motion-svg" initial={{ pathLength: 0, opacity: 0.42 }} animate={{ pathLength: 1, opacity: 0 }} transition={{ duration: 0.95, ease: [0.2, 0.7, 0.2, 1] }}>
          <motion.path d="M6 78 C 24 28, 44 28, 62 56 S 88 82, 94 24" fill="none" stroke="url(#routeGradient)" strokeWidth="2" strokeLinecap="round" />
          <motion.circle
            r="2.4"
            fill="#E98A2B"
            initial={{ cx: 6, cy: 78, opacity: 0 }}
            animate={{ cx: [6, 24, 44, 62, 88, 94], cy: [78, 28, 28, 56, 82, 24], opacity: [0, 1, 1, 1, 0.4, 0] }}
            transition={{ duration: 0.95, ease: [0.2, 0.7, 0.2, 1] }}
          />
          <defs>
            <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F7C58B" />
              <stop offset="100%" stopColor="#E98A2B" />
            </linearGradient>
          </defs>
        </motion.svg>
      </motion.div>
    </AnimatePresence>
  );
};

const navItems = [
  { to: '/app', label: 'Dashboard' },
  { to: '/app/quotes', label: 'Quotes' },
  { to: '/app/orders', label: 'Orders' },
  { to: '/app/carriers', label: 'Carriers' },
  { to: '/app/documents', label: 'Documents' },
  { to: '/app/notifications', label: 'Notifications' },
  { to: '/app/analytics', label: 'Analytics' },
  { to: '/app/users', label: 'Users' },
  { to: '/app/companies', label: 'Companies' },
  { to: '/app/settings', label: 'Settings' },
  { to: '/app/profile', label: 'Profile' },
];

export const AppShell = ({ children }: { children: React.ReactNode }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand-mark">
          <span className="brand-orb" />
          <div>
            <strong>CarBhejo</strong>
            <small>Saffron Route Glass</small>
          </div>
        </Link>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/app'} className={({ isActive }) => cn('sidebar-link', isActive && 'sidebar-link-active')}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <GlassPanel className="sidebar-profile">
          <p>{user?.name}</p>
          <span>{user ? roleLabels[user.role] : ''}</span>
          <Button
            variant="ghost"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
          >
            Sign out
          </Button>
        </GlassPanel>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <div>
            <p className="eyebrow">Transit Flow Motion</p>
            <h1>Transport control tower</h1>
          </div>
          <div className="topbar-meta">
            {user ? <Badge tone="accent">{roleLabels[user.role]}</Badge> : null}
            <span>{user?.email}</span>
          </div>
        </header>
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
};

export const MarketingNav = () => (
  <div className="marketing-nav-shell">
    <div className="marketing-utility-bar">
      <p>Welcome to CarBhejo. Contact us now at +91 94268 26587 | +91 90338 52751 | +91 87808 67994, email info@carbhejo.com</p>
    </div>
    <header className="marketing-nav">
      <Link to="/" className="brand-mark">
        <span className="brand-orb" />
        <div>
          <strong>CarBhejo</strong>
          <small>All-India vehicle transport</small>
        </div>
      </Link>
      <nav>
        <NavLink to="/" end className={({ isActive }) => cn('marketing-nav-link', isActive && 'marketing-nav-link-active')}>Home</NavLink>
        <NavLink to="/about" className={({ isActive }) => cn('marketing-nav-link', isActive && 'marketing-nav-link-active')}>About</NavLink>
        <NavLink to="/services" className={({ isActive }) => cn('marketing-nav-link', isActive && 'marketing-nav-link-active')}>Services</NavLink>
        <NavLink to="/gallery" className={({ isActive }) => cn('marketing-nav-link', isActive && 'marketing-nav-link-active')}>Gallery</NavLink>
        <NavLink to="/contact" className={({ isActive }) => cn('marketing-nav-link', isActive && 'marketing-nav-link-active')}>Contact</NavLink>
        <NavLink to="/login" className={({ isActive }) => cn('marketing-nav-link', isActive && 'marketing-nav-link-active')}>Sign in</NavLink>
        <NavLink to="/register" className={({ isActive }) => cn('nav-cta', isActive && 'marketing-nav-link-active')}>Start now</NavLink>
      </nav>
    </header>
  </div>
);

export const MarketingFooter = () => (
  <footer className="marketing-footer-shell">
    <GlassPanel className="marketing-footer-card">
      <div className="marketing-footer-top">
        <div className="marketing-footer-brand">
          <Link to="/" className="brand-mark">
            <span className="brand-orb" />
            <div>
              <strong>CarBhejo</strong>
              <small>All-India vehicle transport</small>
            </div>
          </Link>
          <p>CarBhejo helps customers, families, dealers, and business teams move vehicles across India with clearer communication from quote to delivery.</p>
          <div className="footer-city-list">
            <span className="footer-city-pill">Delhi NCR</span>
            <span className="footer-city-pill">Mumbai</span>
            <span className="footer-city-pill">Bengaluru</span>
            <span className="footer-city-pill">Ahmedabad</span>
          </div>
        </div>

        <div className="marketing-footer-contact-card">
          <span className="small-label">Talk to our team</span>
          <h3>Need help planning your vehicle movement?</h3>
          <p>Share your route, pickup city, and delivery city. We will guide you with service options and next steps.</p>
          <div className="footer-contact-list">
            <a href="tel:+919426826587">+91 94268 26587</a>
            <a href="tel:+919033852751">+91 90338 52751</a>
            <a href="mailto:info@carbhejo.com">info@carbhejo.com</a>
          </div>
          <div className="footer-action-row">
            <Link to="/contact" className="button button-primary">Get a quote</Link>
            <Link to="/services" className="button button-secondary">View services</Link>
          </div>
        </div>
      </div>

      <div className="marketing-footer-grid">
        <div className="marketing-footer-links">
          <h3>Quick links</h3>
          <div className="footer-link-list">
            <Link to="/">Home</Link>
            <Link to="/about">About</Link>
            <Link to="/services">Services</Link>
            <Link to="/gallery">Gallery</Link>
            <Link to="/contact">Contact</Link>
          </div>
        </div>

        <div className="marketing-footer-links">
          <h3>Services</h3>
          <div className="footer-link-list footer-text-list">
            <span>Intercity car transport</span>
            <span>Protected movement options</span>
            <span>Dealer and fleet transfers</span>
            <span>Pickup and document support</span>
          </div>
        </div>

        <div className="marketing-footer-links">
          <h3>Availability</h3>
          <div className="footer-link-list footer-text-list">
            <span>Support hours: Mon-Sat, 9am-9pm</span>
            <span>Major city routes across India</span>
            <Link to="/login">Sign in</Link>
            <Link to="/register">Create workspace</Link>
          </div>
        </div>
      </div>

      <div className="marketing-footer-bottom">
        <span>CarBhejo vehicle transport support across major Indian city routes.</span>
        <div className="footer-bottom-links">
          <a href="mailto:info@carbhejo.com">info@carbhejo.com</a>
          <a href="tel:+919426826587">+91 94268 26587</a>
        </div>
      </div>
    </GlassPanel>
  </footer>
);

export const InfoList = ({ items }: { items: Array<{ label: string; value: React.ReactNode }> }) => (
  <dl className="info-list">
    {items.map((item) => (
      <div key={item.label}>
        <dt>{item.label}</dt>
        <dd>{item.value}</dd>
      </div>
    ))}
  </dl>
);

export const Timeline = ({ items }: { items: Array<{ title: string; note?: string; date?: string }> }) => (
  <div className="timeline">
    {items.map((item, index) => (
      <div key={`${item.title}-${index}`} className="timeline-item">
        <span className="timeline-dot" />
        <div>
          <strong>{item.title}</strong>
          {item.note ? <p>{item.note}</p> : null}
          {item.date ? <small>{formatDate(item.date)}</small> : null}
        </div>
      </div>
    ))}
  </div>
);

export const StatStrip = ({ items }: { items: Array<{ label: string; value: string }> }) => (
  <div className="stat-strip">
    {items.map((item) => (
      <div key={item.label}>
        <span>{item.label}</span>
        <strong>{item.value}</strong>
      </div>
    ))}
  </div>
);

export const DocumentLink = ({ document }: { document: any }) => (
  <a className="document-link" href={document.publicUrl} target="_blank" rel="noreferrer">
    <strong>{document.title}</strong>
    <span>{document.kind} | {formatDate(document.createdAt || new Date())}</span>
  </a>
);

export { formatCurrency, formatDate };
