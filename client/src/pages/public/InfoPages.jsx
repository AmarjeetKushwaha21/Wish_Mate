import { Link } from 'react-router-dom';
import { Bell, CalendarDays, Mail, MessageCircle, ShieldCheck, FileText, Upload, Clock } from 'lucide-react';
import { Button } from '../../components/common/Button.jsx';

export function FeaturesPage() {
  const groups = [
    {
      icon: Bell,
      title: 'Relationship-aware reminder schedules',
      body: 'Parents, Siblings, and Partners default to 7, 3, 1, and 0 days before. Best Friends get 5, 1, and 0 days. Close Friends and Relatives get 3, 1, and 0 days. College and School Friends get 1 and 0 days. Every rule is editable per birthday.',
    },
    {
      icon: MessageCircle,
      title: 'Personal WhatsApp Cloud API reminders',
      body: 'Automated birthday reminders are sent exclusively to your own verified, explicitly opted-in WhatsApp number using approved Meta message templates. WishMate never auto-messages people in your birthday list.',
    },
    {
      icon: Mail,
      title: 'Independent Gmail SMTP reminders',
      body: 'Email notifications run as a completely separate channel from WhatsApp. If one channel is unconfigured or fails, the other continues working normally.',
    },
    {
      icon: CalendarDays,
      title: 'Calendar, countdowns & exports',
      body: 'Switch between month, week, and year views, browse the next 7, 30, or 90 days, and export your own contacts as formula-safe CSV or recurring ICS calendar files.',
    },
    {
      icon: FileText,
      title: 'Editable predefined wish templates',
      body: 'Choose from curated English, Hindi, and Hinglish templates grouped by relationship and tone. Edit them freely, copy with one click, or open WhatsApp manually via wa.me.',
    },
    {
      icon: Upload,
      title: 'CSV import with preview',
      body: 'Import up to 500 contacts (1 MB max) with downloadable sample CSV, row-level validation, and duplicate warnings without ever overwriting existing contacts.',
    },
    {
      icon: Clock,
      title: 'Timezone, quiet hours & leap days',
      body: 'Defaults to Asia/Kolkata with full timezone support. Choose 28 Feb or 1 Mar for 29 February birthdays, and defer reminders outside quiet hours.',
    },
    {
      icon: ShieldCheck,
      title: 'Strict account privacy',
      body: 'Every database record is scoped to your authenticated user ID. Passwords are hashed with bcrypt, sessions use HTTP-only cookies, and you can export or permanently delete your data anytime.',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-10 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Features</h1>
        <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
          Thoughtfully engineered to help you remember every birthday without clutter or intrusive automation.
        </p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {groups.map(({ icon: Icon, title, body }) => (
          <div key={title} className="card-soft p-6">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-300">
              <Icon className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{body}</p>
          </div>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link to="/register">
          <Button size="lg">Create your WishMate account</Button>
        </Link>
      </div>
    </div>
  );
}

export function HowItWorksPage() {
  const steps = [
    {
      n: '01',
      title: 'Register & verify your email',
      text: 'Create an account with a strong password, select your timezone (default Asia/Kolkata), and verify your email address before receiving email reminders.',
    },
    {
      n: '02',
      title: 'Add birthdays & personal details',
      text: 'Save names, dates (birth year optional), relationships, favorite cake, gift ideas, and memories from previous years—or upload a CSV file.',
    },
    {
      n: '03',
      title: 'Configure Email & WhatsApp independently',
      text: 'Manage Email Notifications and WhatsApp Notifications on separate settings pages. WhatsApp requires explicit opt-in consent and only alerts your own number.',
    },
    {
      n: '04',
      title: 'Automated scheduling with duplicate protection',
      text: 'WishMate checks upcoming reminders using a MongoDB-backed job queue with atomic claiming and unique idempotency keys so you never get duplicate alerts.',
    },
    {
      n: '05',
      title: 'Send heartfelt wishes manually',
      text: 'Pick a predefined English, Hindi, or Hinglish template, customize it in your own words, copy it, or open WhatsApp manually to press Send yourself.',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">How It Works</h1>
        <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
          Five simple steps from setup to timely birthday reminders.
        </p>
      </div>
      <div className="space-y-4">
        {steps.map((s) => (
          <div key={s.n} className="card-soft flex gap-5 p-6">
            <span className="shrink-0 text-xl font-bold text-brand-600 dark:text-brand-400">{s.n}</span>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">{s.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{s.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">About WishMate</h1>
      <div className="card-soft space-y-4 p-6 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <p>
          WishMate is a calm, privacy-focused birthday reminder workspace built to help you stay connected with family, relatives, friends, and colleagues.
        </p>
        <p>
          Instead of noisy social feeds or automated spam messages sent to your contacts, WishMate focuses on private reminders delivered strictly to you—by Email and optionally to your own verified WhatsApp number.
        </p>
        <p>
          Birthday wishes are written from predefined, editable templates in English, Hindi, and Hinglish. WishMate does not use AI text generation APIs.
        </p>
      </div>
    </div>
  );
}

export function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Contact</h1>
      <div className="card-soft space-y-4 p-6 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <p>
          Have a question about WishMate, privacy controls, or reminder configuration? Update this page with your official support contact details before going live.
        </p>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          Template notice: Replace this placeholder email (e.g., <code>support@yourdomain.com</code>) with your real support address prior to public launch.
        </div>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Privacy Policy</h1>
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
        Template Legal Text: This policy is a starter template and must be reviewed and customized by you before launching publicly.
      </div>
      <div className="card-soft space-y-4 p-6 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <section>
          <h2 className="font-semibold text-slate-900 dark:text-white">1. Data we store</h2>
          <p className="mt-1">Account details (name, email, hashed password, timezone, notification preferences), the birthday contacts you add, reminder jobs, and delivery logs.</p>
        </section>
        <section>
          <h2 className="font-semibold text-slate-900 dark:text-white">2. WhatsApp reminders & consent</h2>
          <p className="mt-1">Automated WhatsApp reminders are disabled by default and require explicit opt-in consent. Reminders are sent only to your own configured WhatsApp number—never to contacts in your birthday list. You may revoke consent in Settings or by replying STOP.</p>
        </section>
        <section>
          <h2 className="font-semibold text-slate-900 dark:text-white">3. User isolation & controls</h2>
          <p className="mt-1">Every private record is strictly scoped to your account ID. You can export your data or permanently delete your account and associated records at any time from Settings.</p>
        </section>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Terms & Conditions</h1>
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
        Template Legal Text: These terms are a starter template and must be reviewed and customized by you before launching publicly.
      </div>
      <div className="card-soft space-y-4 p-6 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <section>
          <h2 className="font-semibold text-slate-900 dark:text-white">1. Account responsibility</h2>
          <p className="mt-1">Keep your login credentials secure and only enter phone numbers you own when enabling personal WhatsApp reminders.</p>
        </section>
        <section>
          <h2 className="font-semibold text-slate-900 dark:text-white">2. Notification delivery</h2>
          <p className="mt-1">Email and WhatsApp notifications depend on third-party providers (Gmail SMTP and Meta WhatsApp Cloud API). Delivery timing and availability may vary based on provider limits and configuration.</p>
        </section>
        <section>
          <h2 className="font-semibold text-slate-900 dark:text-white">3. Acceptable use</h2>
          <p className="mt-1">Do not abuse rate limits, attempt to access other users' data, or use WishMate for unsolicited messaging.</p>
        </section>
      </div>
    </div>
  );
}
