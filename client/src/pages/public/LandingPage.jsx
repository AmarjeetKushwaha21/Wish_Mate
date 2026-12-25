import { Link } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  Clock,
  FileText,
  Lock,
  Mail,
  MessageCircle,
  Users,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../../components/common/Button.jsx';

const features = [
  {
    icon: Bell,
    title: 'Personal Reminders',
    description: 'Receive timely alerts on your own Email or WhatsApp before and on each special day.',
  },
  {
    icon: Users,
    title: 'Relationship Schedules',
    description: 'Smart defaults for Parents, Siblings, Best Friends, Relatives, Colleagues, and more.',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp Alerts',
    description: 'Official Meta WhatsApp Cloud API reminders sent only to your opted-in personal number.',
  },
  {
    icon: Mail,
    title: 'Email Reminders',
    description: 'Clean HTML and plain-text reminders sent via Gmail SMTP, completely separate from WhatsApp.',
  },
  {
    icon: CalendarDays,
    title: 'Calendar Views',
    description: 'Browse month, week, and year lists, filter by relationship, and export CSV or ICS files.',
  },
  {
    icon: FileText,
    title: 'Editable Wish Templates',
    description: 'Handcrafted English, Hindi, and Hinglish templates you can customize—no AI APIs used.',
  },
  {
    icon: Lock,
    title: 'Private Contacts',
    description: 'Every birthday, note, and phone number is strictly isolated to your authenticated account.',
  },
  {
    icon: Clock,
    title: 'Countdown & Leap Days',
    description: 'Exact countdowns across timezones, year boundaries, and 29 February preferences.',
  },
];

const steps = [
  { num: '1', title: 'Create your account', desc: 'Sign up securely with email verification and timezone preferences.' },
  { num: '2', title: 'Add birthdays', desc: 'Save family, friends, and colleagues—or import up to 500 contacts via CSV.' },
  { num: '3', title: 'Pick schedules', desc: 'Use relationship-based defaults or customize days before and reminder times.' },
  { num: '4', title: 'Get notified', desc: 'Receive automated reminders via Email and your opted-in personal WhatsApp number.' },
  { num: '5', title: 'Celebrate thoughtfully', desc: 'Pick an editable wish template, track gifts, and record memories every year.' },
];

export function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 md:pt-20 md:pb-24">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 dark:border-brand-900 dark:bg-brand-950/60 dark:text-brand-300">
              Private Birthday Reminder Platform
            </span>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              Never Miss a Birthday Again.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Remember the people who matter. Organize birthdays, get timely reminders, and make every special day count.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/register">
                <Button size="lg">
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/features">
                <Button variant="secondary" size="lg">
                  Explore Features
                </Button>
              </Link>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" />
                Private by default
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" />
                Email & personal WhatsApp alerts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" />
                Asia/Kolkata & custom timezones
              </span>
            </div>
          </div>

          {/* Minimal Inline SVG Illustration */}
          <div className="mx-auto w-full max-w-md lg:max-w-none">
            <div className="card-soft p-6 sm:p-8">
              <svg
                viewBox="0 0 420 290"
                className="h-auto w-full"
                role="img"
                aria-label="WishMate calendar and birthday reminder preview illustration"
              >
                <rect x="8" y="8" width="404" height="274" rx="20" className="fill-[#faf9f6] stroke-[#eceae4] dark:fill-[#12141c] dark:stroke-[#272a3a]" strokeWidth="2" />
                <rect x="28" y="30" width="160" height="14" rx="7" className="fill-brand-600/20" />
                <rect x="28" y="54" width="108" height="9" rx="4.5" className="fill-slate-300/70 dark:fill-slate-700" />
                <rect x="330" y="30" width="60" height="26" rx="13" className="fill-brand-600" />
                <text x="360" y="47" textAnchor="middle" className="fill-white" fontSize="11" fontWeight="600">Jan</text>

                {/* Upcoming cards */}
                <rect x="28" y="82" width="364" height="54" rx="14" className="fill-white stroke-[#eceae4] dark:fill-[#1b1e2b] dark:stroke-[#2a2e40]" strokeWidth="1.5" />
                <circle cx="58" cy="109" r="16" className="fill-brand-100 dark:fill-brand-950" />
                <text x="58" y="114" textAnchor="middle" fontSize="14">🎂</text>
                <rect x="86" y="96" width="120" height="10" rx="5" className="fill-slate-800/80 dark:fill-slate-200/80" />
                <rect x="86" y="113" width="84" height="8" rx="4" className="fill-slate-300 dark:fill-slate-600" />
                <rect x="292" y="97" width="82" height="24" rx="12" className="fill-brand-50 stroke-brand-200 dark:fill-brand-950 dark:stroke-brand-800" strokeWidth="1" />
                <text x="333" y="113" textAnchor="middle" className="fill-brand-700 dark:fill-brand-300" fontSize="10" fontWeight="600">Tomorrow</text>

                <rect x="28" y="148" width="364" height="54" rx="14" className="fill-white stroke-[#eceae4] dark:fill-[#1b1e2b] dark:stroke-[#2a2e40]" strokeWidth="1.5" />
                <circle cx="58" cy="175" r="16" className="fill-emerald-50 dark:fill-emerald-950" />
                <text x="58" y="180" textAnchor="middle" fontSize="14">🎁</text>
                <rect x="86" y="162" width="145" height="10" rx="5" className="fill-slate-800/80 dark:fill-slate-200/80" />
                <rect x="86" y="179" width="96" height="8" rx="4" className="fill-slate-300 dark:fill-slate-600" />
                <rect x="292" y="163" width="82" height="24" rx="12" className="fill-slate-100 dark:fill-slate-800" />
                <text x="333" y="179" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300" fontSize="10" fontWeight="600">In 5 days</text>

                <rect x="28" y="214" width="364" height="48" rx="14" className="fill-brand-600" />
                <text x="48" y="236" className="fill-white" fontSize="11" fontWeight="600">Reminder scheduled · 09:00 IST</text>
                <text x="48" y="251" className="fill-brand-100" fontSize="10">Sent to your personal Email &amp; WhatsApp</text>
                <circle cx="364" cy="238" r="12" className="fill-white/20" />
                <path d="M359 238l3.5 3.5 6.5-7" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-y border-[#eceae4] bg-white py-16 dark:border-slate-800 dark:bg-[#13151e]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Everything you need to stay thoughtful
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
              Built for real families and friendships—quiet, reliable, and respectful of your privacy.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, description }) => (
              <div key={title} className="card-soft p-5">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-300">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5 Steps */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-10 max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            How WishMate works
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
            Set up once, and let WishMate remind you before important birthdays arrive.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((step) => (
            <div key={step.num} className="card-soft p-5">
              <div className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                {step.num}
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{step.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-10 card-soft flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              Ready to organize your birthday list?
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Create your private workspace in under a minute.
            </p>
          </div>
          <Link to="/register">
            <Button>Get Started Free</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
