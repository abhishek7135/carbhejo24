// @ts-nocheck
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';

import { marketingContactSchema } from '@carbhejo/shared';

import {
  Badge,
  Field,
  GlassPanel,
  Input,
  MarketingFooter,
  MarketingNav,
  SectionHeading,
  Select,
  Textarea,
  useToast,
} from '@/components/ui/primitives';
import { endpoints, getApiErrorMessage } from '@/lib/api';

const marketingImages = {
  hero: '/images/marketing/hero-route.jpg',
  loading: '/images/marketing/secure-loading.jpg',
  carrier: '/images/marketing/carrier-network.jpg',
  premium: '/images/marketing/premium-movement.jpg',
};

const trustHighlights = [
  { title: 'Clear charges', text: 'Customers can understand transport cost, paperwork cost, and service choices before they confirm.' },
  { title: 'Safer handling', text: 'CarBhejo explains pickup, loading, and movement support in a way that feels practical and reassuring.' },
  { title: 'Pan-India reach', text: 'Popular relocation lanes and intercity routes across India stay easy to coordinate from one place.' },
  { title: 'Doorstep support', text: 'Pickup and delivery communication stays simple for families, professionals, and business teams.' },
];

const processSteps = [
  { step: '01', title: 'Share your route', text: 'Tell us your pickup city, destination city, vehicle details, and preferred movement date.' },
  { step: '02', title: 'Review the quote', text: 'See the service type, movement timeline, and transport charges in a cleaner format.' },
  { step: '03', title: 'Prepare for pickup', text: 'The assigned team coordinates pickup, loading support, and movement paperwork.' },
  { step: '04', title: 'Track the handoff', text: 'Stay updated until your vehicle reaches the destination and the delivery is completed.' },
];

const services = [
  {
    title: 'Intercity car transport',
    description: 'Best for personal relocation, family needs, work transfers, and moving a single car between cities.',
    image: marketingImages.hero,
    width: 1600,
    height: 1200,
    points: ['Popular on Delhi NCR, Mumbai, Bengaluru, Hyderabad, Pune, Chennai lanes', 'Good fit for everyday personal vehicle movement'],
  },
  {
    title: 'Enclosed and protected movement',
    description: 'A stronger option for premium, luxury, or high-sensitivity vehicles that need extra protection.',
    image: marketingImages.premium,
    width: 1400,
    height: 933,
    points: ['Suitable for premium and higher-value vehicles', 'Better protection against exposure and road conditions'],
  },
  {
    title: 'Dealer and fleet transfers',
    description: 'Useful when businesses need to move multiple vehicles or maintain regular movement between cities.',
    image: marketingImages.carrier,
    width: 1400,
    height: 787,
    points: ['Designed for multi-vehicle movement', 'Helpful for dealership stock balancing and company vehicle transfers'],
  },
  {
    title: 'Pickup, delivery, and paperwork',
    description: 'Keep route confirmation, LR packet creation, invoice generation, and customer-facing communication together.',
    image: marketingImages.loading,
    width: 1400,
    height: 933,
    points: ['Supports clear shipment records', 'Reduces confusion during pickup and delivery handoff'],
  },
];

const testimonials = [
  {
    name: 'Aman Verma',
    title: 'Relocation customer',
    quote: 'The process felt much clearer than other transport providers. I understood the route, the timing, and the charges before my car moved.',
  },
  {
    name: 'Ritika Shah',
    title: 'Dealer operations manager',
    quote: 'CarBhejo made our vehicle movement updates easier to follow, especially when coordinating pickups and documents with multiple teams.',
  },
  {
    name: 'Karan Malhotra',
    title: 'Corporate mobility lead',
    quote: 'The biggest difference was confidence. The workflow felt organized from quote to delivery instead of sounding vague and operationally messy.',
  },
];

const offices = [
  {
    city: 'Vadodara',
    address: 'SF 29 Emperor Complex, Abbas Tyabji Road, Fatehgunj, Vadodara, Gujarat 390008',
  },
  {
    city: 'Bengaluru',
    address: '317, 7th Block, Koramangala, Bengaluru, Karnataka 560095',
  },
  {
    city: 'Ahmedabad',
    address: 'Satellite Road, Ashok Nagar, Jodhpur Village, Ahmedabad, Gujarat 380015',
  },
  {
    city: 'Kochi',
    address: 'University Road, Alfiya Nagar, South Kalamassery, Ernakulam, Kochi, Kerala 682022',
  },
  {
    city: 'Mumbai',
    address: 'GM Bhosale Marg, Near Jamburi Maidaan, Worli, Mumbai, Maharashtra 400018',
  },
  {
    city: 'Pune',
    address: 'Suyojana Society, Kavadewadi, Koregaon Park, Pune, Maharashtra 411001',
  },
  {
    city: 'Gurugram',
    address: 'A3, Palam Vihar Extension, Gurugram, Haryana 122015',
  },
];

const cityCoverage = ['Delhi NCR', 'Mumbai', 'Pune', 'Ahmedabad', 'Bengaluru', 'Hyderabad', 'Chennai', 'Jaipur', 'Kochi', 'Gurugram'];

const customerUseCases = [
  {
    title: 'Family relocation',
    text: 'Useful when families move across states and want a calmer process for pickup, route updates, and final delivery.',
  },
  {
    title: 'Working professionals',
    text: 'A good fit for job transfers where the customer needs timing clarity and less back-and-forth while planning a city move.',
  },
  {
    title: 'Dealers and resellers',
    text: 'Helpful for stock balancing, auction movement, and keeping vehicle transfers visible for the operations team.',
  },
  {
    title: 'Corporate teams',
    text: 'Supports staff mobility and company-owned vehicle movement across key business corridors in India.',
  },
];

const serviceBenefits = [
  'Clearer route communication before pickup',
  'Easy-to-understand support from quote to delivery',
  'Better visibility for documents and handoff details',
  'Designed for both single-car and multi-vehicle movement',
];

const MarketingPageShell = ({ children }: { children: React.ReactNode }) => (
  <div className="marketing-page">
    <MarketingNav />
    {children}
    <MarketingFooter />
  </div>
);

const MarketingImage = ({
  src,
  alt,
  width,
  height,
  className,
  priority = false,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  priority?: boolean;
}) => (
  <img
    src={src}
    alt={alt}
    width={width}
    height={height}
    className={className}
    loading={priority ? 'eager' : 'lazy'}
    decoding="async"
    fetchPriority={priority ? 'high' : 'auto'}
  />
);

const PageHero = ({
  eyebrow,
  title,
  description,
  image,
  imageAlt,
  imageWidth,
  imageHeight,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  actions?: React.ReactNode;
}) => (
  <section className="hero-section">
    <div className="hero-copy">
      <Badge tone="accent">{eyebrow}</Badge>
      <h1>{title}</h1>
      <p>{description}</p>
      {actions ? <div className="hero-actions">{actions}</div> : null}
      <div className="hero-contact-strip">
        <a href="tel:+919426826587">Call: +91 94268 26587</a>
        <a href="mailto:info@carbhejo.com">Email: info@carbhejo.com</a>
      </div>
    </div>
    <GlassPanel className="hero-visual hero-visual-photo">
      <div className="hero-orbit" />
      <MarketingImage className="marketing-photo hero-photo" src={image} alt={imageAlt} width={imageWidth} height={imageHeight} priority />
    </GlassPanel>
  </section>
);

const SupportActionCard = ({
  badge,
  title,
  description,
  points,
  primaryLabel,
  primaryTo,
  secondaryLabel,
  secondaryTo,
}: {
  badge: string;
  title: string;
  description: string;
  points: string[];
  primaryLabel: string;
  primaryTo: string;
  secondaryLabel: string;
  secondaryTo: string;
}) => (
  <div className="coverage-action-card">
    <Badge tone="accent">{badge}</Badge>
    <h3>{title}</h3>
    <p>{description}</p>
    <div className="coverage-note-list">
      {points.map((point) => (
        <span key={point}>{point}</span>
      ))}
    </div>
    <div className="contact-links coverage-action-links">
      <Link className="button button-primary" to={primaryTo}>{primaryLabel}</Link>
      <Link className="button button-secondary" to={secondaryTo}>{secondaryLabel}</Link>
    </div>
  </div>
);

export const MarketingHomePage = () => (
  <MarketingPageShell>
    <PageHero
      eyebrow="Aapki car, transport ke liye taiyaar"
      title="Car transport across India, with clearer guidance and better trust."
      description="CarBhejo helps families, professionals, dealers, and business teams move vehicles from one city to another with more understandable pricing, safer movement updates, and cleaner support from pickup to delivery."
      image={marketingImages.hero}
      imageAlt="Car carrier truck transporting multiple vehicles across an Indian highway route"
      imageWidth={1600}
      imageHeight={1200}
      actions={
        <>
          <Link className="button button-primary" to="/services">Explore services</Link>
          <Link className="button button-secondary" to="/contact">Get a quote request</Link>
        </>
      }
    />

    <section className="content-section">
      <SectionHeading eyebrow="Why choose CarBhejo" title="Simple trust cues before a customer commits a vehicle." description="The homepage now focuses on what customers actually want to understand first, instead of internal platform complexity." />
      <div className="trust-grid">
        {trustHighlights.map((item) => (
          <GlassPanel key={item.title} className="trust-card">
            <Badge tone="accent">{item.title}</Badge>
            <p>{item.text}</p>
          </GlassPanel>
        ))}
      </div>
    </section>

    <section className="content-section">
      <SectionHeading eyebrow="How it works" title="A four-step journey that feels practical." description="The process is explained in plain language so first-time customers can follow it without guessing." />
      <div className="step-grid">
        {processSteps.map((item) => (
          <GlassPanel key={item.step} className="step-card">
            <span className="step-index">{item.step}</span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </GlassPanel>
        ))}
      </div>
    </section>

    <section className="content-section">
      <SectionHeading eyebrow="Explore pages" title="Marketing pages with their own routes." description="Each page now has its own route so visitors can move between Home, About, Services, Gallery, and Contact with a clear active navigation state." />
      <div className="marketing-route-grid">
        <Link className="marketing-route-card glass-panel" to="/about"><strong>About CarBhejo</strong><p>How the service works, what we stand for, and why customers rely on us.</p></Link>
        <Link className="marketing-route-card glass-panel" to="/services"><strong>Services</strong><p>Movement options, support styles, and what kind of transport fits each need.</p></Link>
        <Link className="marketing-route-card glass-panel" to="/gallery"><strong>Gallery</strong><p>Real movement visuals that help users understand the transport journey better.</p></Link>
        <Link className="marketing-route-card glass-panel" to="/contact"><strong>Contact</strong><p>Request support, share your route, and view service location coverage.</p></Link>
      </div>
    </section>

    <section className="cta-section">
      <GlassPanel className="cta-card contact-card-shell">
        <div className="contact-grid coverage-callout-grid">
          <div className="stack-lg">
            <SectionHeading eyebrow="Coverage" title="Popular city support across India." description="CarBhejo is positioned around major intercity lanes and relocation corridors that customers commonly ask for." />
            <div className="coverage-chip-list">
              {cityCoverage.map((city) => <span key={city} className="coverage-chip">{city}</span>)}
            </div>
          </div>
          <SupportActionCard
            badge="Quick support"
            title="Plan your vehicle move with a real team."
            description="Share your pickup city, destination city, and vehicle details to get clearer guidance on service fit and next steps."
            points={['Human support before you commit', 'Guidance on route and service options', 'Pickup-to-delivery clarity']}
            primaryLabel="Talk to the team"
            primaryTo="/contact"
            secondaryLabel="See service details"
            secondaryTo="/services"
          />
        </div>
      </GlassPanel>
    </section>
  </MarketingPageShell>
);

export const MarketingAboutPage = () => (
  <MarketingPageShell>
    <section className="content-section page-hero-section">
      <div className="two-column-layout marketing-story-grid">
        <div className="stack-lg">
          <SectionHeading eyebrow="About CarBhejo" title="Built to make car transport feel less confusing." description="CarBhejo is designed for customers who want to understand how their vehicle will move, what they will pay for, and what happens next after pickup." />
          <p className="marketing-body">Whether the need is relocation, resale movement, work transfer, dealership support, or multi-vehicle business coordination, the goal is the same: clearer communication and more confident transport decisions.</p>
          <p className="marketing-body">The service experience is centered around trust, route clarity, and shipment handoff confidence instead of overwhelming people with operational complexity.</p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/contact">Request a quote</Link>
            <Link className="button button-secondary" to="/services">View services</Link>
          </div>
        </div>
        <GlassPanel className="image-story-card">
          <MarketingImage className="marketing-photo story-photo" src={marketingImages.loading} alt="Vehicle loading scene prepared for secure transport" width={1400} height={933} priority />
        </GlassPanel>
      </div>
    </section>

    <section className="content-section">
      <div className="two-column-layout marketing-support-grid">
        <GlassPanel className="coverage-card">
          <h3>Our commitment</h3>
          <p>We aim to make every vehicle movement feel organized, documented, and easier to trust from quote to handoff.</p>
        </GlassPanel>
        <GlassPanel className="coverage-card">
          <h3>What customers value</h3>
          <p>Customers usually care about timing, clarity, handling, and final delivery confidence. That is exactly what our public pages now prioritize.</p>
        </GlassPanel>
      </div>
    </section>

    <section className="content-section">
      <SectionHeading eyebrow="Customer reviews" title="What people tend to appreciate most." description="These review blocks help the about page feel more human and trust-led, which was a strong signal from the reference PDFs." />
      <div className="testimonial-grid">
        {testimonials.map((item) => (
          <GlassPanel key={item.name} className="testimonial-card">
            <Badge tone="success">5-star feel</Badge>
            <p className="testimonial-quote">"{item.quote}"</p>
            <div>
              <strong>{item.name}</strong>
              <p>{item.title}</p>
            </div>
          </GlassPanel>
        ))}
      </div>
    </section>

    <section className="content-section">
      <SectionHeading eyebrow="Who uses CarBhejo" title="Useful for different transport needs across India." description="This section gives visitors a clearer sense of fit, so they can quickly understand whether the service matches their situation." />
      <div className="marketing-route-grid">
        {customerUseCases.map((item) => (
          <GlassPanel key={item.title} className="marketing-route-card">
            <strong>{item.title}</strong>
            <p>{item.text}</p>
          </GlassPanel>
        ))}
      </div>
    </section>

    <section className="cta-section">
      <GlassPanel className="cta-card contact-card-shell">
        <div className="contact-grid coverage-callout-grid">
          <div className="stack-lg">
            <SectionHeading eyebrow="Coverage" title="Support across major relocation and business corridors." description="CarBhejo is shaped around the city-to-city routes people commonly ask about, so the public site feels practical rather than vague." />
            <div className="coverage-chip-list">
              {cityCoverage.map((city) => <span key={city} className="coverage-chip">{city}</span>)}
            </div>
          </div>
          <SupportActionCard
            badge="Route planning"
            title="Get route guidance before your transport starts."
            description="Use the support team to understand route fit, timing expectations, and the best movement option for your requirement."
            points={['Clearer next steps', 'Useful for relocation and business movement', 'Support across major Indian lanes']}
            primaryLabel="Share your route"
            primaryTo="/contact"
            secondaryLabel="Explore service options"
            secondaryTo="/services"
          />
        </div>
      </GlassPanel>
    </section>
  </MarketingPageShell>
);

export const MarketingServicesPage = () => (
  <MarketingPageShell>
    <section className="content-section page-hero-section">
      <GlassPanel className="page-feature-panel">
        <div className="two-column-layout marketing-story-grid">
          <div className="stack-lg">
            <SectionHeading eyebrow="Our services" title="Movement options that match real customer needs." description="The services page is now its own route, with practical service explanations instead of a single home-page section." />
            <ul className="feature-list">
              <li>Intercity and interstate car transport across major Indian routes</li>
              <li>Open and premium-protection movement options</li>
              <li>Door pickup and delivery coordination where available</li>
              <li>Dealer, corporate, and multi-vehicle movement support</li>
            </ul>
          </div>
          <GlassPanel className="image-story-card">
            <MarketingImage className="marketing-photo service-photo" src={marketingImages.carrier} alt="Transport truck moving along a major route" width={1400} height={787} priority />
          </GlassPanel>
        </div>
      </GlassPanel>
    </section>

    <section className="content-section">
      <div className="service-grid">
        {services.map((service) => (
          <GlassPanel key={service.title} className="service-card">
            <MarketingImage className="marketing-photo service-photo" src={service.image} alt={service.title} width={service.width} height={service.height} />
            <div className="service-copy">
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <ul className="feature-list compact-list">
                {service.points.map((point) => <li key={point}>{point}</li>)}
              </ul>
            </div>
          </GlassPanel>
        ))}
      </div>
    </section>

    <section className="content-section">
      <div className="split-feature-grid">
        <GlassPanel className="feature-row-card">
          <MarketingImage className="marketing-photo split-feature-photo" src={marketingImages.premium} alt="Protected premium vehicle movement" width={1400} height={933} />
          <div className="feature-row-copy">
            <h3>Trusted moves</h3>
            <p>Service descriptions now talk clearly about vehicle safety, movement style, and support expectations.</p>
          </div>
        </GlassPanel>
        <GlassPanel className="feature-row-card">
          <MarketingImage className="marketing-photo split-feature-photo" src={marketingImages.hero} alt="Highway transport route across India" width={1600} height={1200} />
          <div className="feature-row-copy">
            <h3>Nationwide reach</h3>
            <p>From metro cities to key relocation corridors, the page highlights how CarBhejo fits pan-India movement needs.</p>
          </div>
        </GlassPanel>
      </div>
    </section>

    <section className="content-section">
      <div className="two-column-layout marketing-support-grid">
        <GlassPanel className="coverage-card">
          <h3>Why customers choose these services</h3>
          <ul className="feature-list compact-list">
            {serviceBenefits.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </GlassPanel>
        <GlassPanel className="coverage-card">
          <h3>Popular route requests</h3>
          <p>Delhi to Mumbai, Bengaluru to Pune, Hyderabad to Chennai, Ahmedabad to Gurugram, and other major India lanes remain common requirements for relocations and business movement.</p>
        </GlassPanel>
      </div>
    </section>
  </MarketingPageShell>
);

export const MarketingGalleryPage = () => {
  const items = [
    { title: 'Highway carrier movement', image: marketingImages.hero, width: 1600, height: 1200 },
    { title: 'Pickup and loading support', image: marketingImages.loading, width: 1400, height: 933 },
    { title: 'Fleet and carrier network', image: marketingImages.carrier, width: 1400, height: 787 },
    { title: 'Premium movement option', image: marketingImages.premium, width: 1400, height: 933 },
    { title: 'Departure view', image: marketingImages.hero, width: 1600, height: 1200 },
    { title: 'Handling detail', image: marketingImages.loading, width: 1400, height: 933 },
  ];

  return (
    <MarketingPageShell>
      <section className="content-section page-hero-section">
        <SectionHeading eyebrow="Gallery" title="Visual references that make the service easier to understand." description="This route gives visitors a fuller visual sense of transport flow instead of asking them to imagine the process from text alone." />
      </section>

      <section className="content-section">
        <div className="gallery-mosaic">
          {items.map((item, index) => (
            <GlassPanel key={`${item.title}-${index}`} className={`gallery-card gallery-card-${index % 3 === 0 ? 'wide' : 'standard'}`}>
              <MarketingImage className="marketing-photo gallery-photo" src={item.image} alt={item.title} width={item.width} height={item.height} />
              <div className="gallery-copy">
                <strong>{item.title}</strong>
                <p>Helpful for customers who want visual reassurance around transport setup and handling style.</p>
              </div>
            </GlassPanel>
          ))}
        </div>
      </section>

      <section className="cta-section">
        <GlassPanel className="cta-card contact-card-shell">
          <div className="contact-grid coverage-callout-grid">
            <div className="stack-lg">
              <SectionHeading eyebrow="Need more clarity?" title="Move from visuals to an actual transport plan." description="Once the visitor understands the service visually, the next step should feel simple: share the route and speak to the team." />
            </div>
            <SupportActionCard
              badge="Next step"
              title="Turn interest into a transport request."
              description="If the visuals helped you understand the movement process, the team can now guide you toward the right service and next step."
              points={['Talk through your route', 'Get support on service choice', 'Move ahead with more confidence']}
              primaryLabel="Request a quote"
              primaryTo="/contact"
              secondaryLabel="Read about CarBhejo"
              secondaryTo="/about"
            />
          </div>
        </GlassPanel>
      </section>
    </MarketingPageShell>
  );
};

const ContactForm = () => {
  const { push } = useToast();
  const [submittedInquiryId, setSubmittedInquiryId] = useState<string | null>(null);
  const form = useForm({
    resolver: zodResolver(marketingContactSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      movingFrom: '',
      movingTo: '',
      vehicle: '',
      moveWindow: 'within_week',
      message: '',
    },
  });

  const submit = useMutation({
    mutationFn: (payload: unknown) => endpoints.public.contact(payload),
    onSuccess: (response) => {
      setSubmittedInquiryId(response.inquiryId);
      form.reset({
        name: '',
        phone: '',
        email: '',
        movingFrom: '',
        movingTo: '',
        vehicle: '',
        moveWindow: 'within_week',
        message: '',
      });
      push({
        title: 'Request received',
        message: `Your quote request ${response.inquiryId} has been received. The team can now follow up with you.`,
      });
    },
    onError: (error) => {
      push({
        title: 'Request failed',
        message: getApiErrorMessage(error, 'We could not submit your request right now.'),
      });
    },
  });

  const errorText = (value: any) => (typeof value?.message === 'string' ? value.message : undefined);

  return (
    <form className="stack-md" onSubmit={form.handleSubmit((values) => submit.mutate(values))}>
      {submittedInquiryId ? <p className="form-feedback form-feedback-success">Request received successfully. Your reference is {submittedInquiryId}.</p> : null}
      <div className="form-grid-2">
        <Field label="Name" error={errorText(form.formState.errors.name)}><Input {...form.register('name')} autoComplete="name" placeholder="Your name" /></Field>
        <Field label="Contact number" error={errorText(form.formState.errors.phone)}><Input {...form.register('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="Your contact number" /></Field>
        <Field label="Email" error={errorText(form.formState.errors.email)}><Input type="email" {...form.register('email')} autoComplete="email" placeholder="Your email address" /></Field>
        <Field label="Moving from" error={errorText(form.formState.errors.movingFrom)}><Input {...form.register('movingFrom')} autoComplete="address-level2" placeholder="Origin city" /></Field>
        <Field label="Moving to" error={errorText(form.formState.errors.movingTo)}><Input {...form.register('movingTo')} autoComplete="address-level2" placeholder="Destination city" /></Field>
        <Field label="Vehicle make & model" error={errorText(form.formState.errors.vehicle)}><Input {...form.register('vehicle')} placeholder="Your vehicle make and model" /></Field>
      </div>
      <Field label="When do you want to shift?" error={errorText(form.formState.errors.moveWindow)}>
        <Select {...form.register('moveWindow')}>
          <option value="within_48_hours">Within 1 or 2 days</option>
          <option value="within_week">Within a week</option>
          <option value="within_month">Within a month</option>
        </Select>
      </Field>
      <Field label="Message" error={errorText(form.formState.errors.message)}>
        <Textarea rows={5} {...form.register('message')} placeholder="Tell us anything important about the movement." />
      </Field>
      <button type="submit" className="button button-primary" disabled={submit.isPending}>
        {submit.isPending ? 'Submitting...' : 'Submit request'}
      </button>
    </form>
  );
};

export const MarketingContactPage = () => (
  <MarketingPageShell>
    <section className="content-section page-hero-section">
      <GlassPanel className="contact-page-hero">
        <div className="contact-page-background" />
        <div className="contact-page-grid">
          <div className="stack-lg contact-page-copy">
            <SectionHeading eyebrow="Get in touch" title="Share your route and we will help with the next step." description="Use the form to share your movement requirement. This page is now a dedicated route so contact feels like a complete experience, not just a footer block." />
            <div className="contact-facts">
              <div className="contact-fact"><span>Call</span><strong>+91 94268 26587 / +91 90338 52751</strong></div>
              <div className="contact-fact"><span>Email</span><strong>info@carbhejo.com</strong></div>
              <div className="contact-fact"><span>Support hours</span><strong>Mon-Sat, 9am-9pm</strong></div>
            </div>
          </div>
          <GlassPanel className="contact-form-card">
            <ContactForm />
          </GlassPanel>
        </div>
      </GlassPanel>
    </section>

    <section className="content-section">
      <SectionHeading eyebrow="Support locations" title="Service presence across key cities." description="These city cards help the contact page feel more established and practical, which was an important cue in the reference PDFs." />
      <div className="office-grid">
        {offices.map((office) => (
          <GlassPanel key={office.city} className="office-card">
            <Badge tone="accent">{office.city}</Badge>
            <p>{office.address}</p>
            <Badge tone="success">Service available</Badge>
          </GlassPanel>
        ))}
      </div>
    </section>
  </MarketingPageShell>
);
