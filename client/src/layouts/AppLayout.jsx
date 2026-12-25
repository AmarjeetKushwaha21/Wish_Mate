import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Home,
  Users,
  Plus,
  CalendarDays,
  Bell,
  FileText,
  Settings,
  Mail,
  MessageCircle,
  LogOut,
  UserCircle2,
  PlusCircle,
} from 'lucide-react';
import { Logo } from '../components/common/Logo.jsx';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

const sidebarMain = [
  { to: '/dashboard', label: 'Dashboard', icon: Home },
  { to: '/birthdays', label: 'Birthdays', icon: Users },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/templates', label: 'Wish Templates', icon: FileText },
  { to: '/notifications', label: 'History', icon: Bell },
];

const sidebarSettings = [
  { to: '/settings', label: 'Profile & General', icon: Settings, end: true },
  { to: '/settings/email', label: 'Email Notifications', icon: Mail },
  { to: '/settings/whatsapp', label: 'WhatsApp Notifications', icon: MessageCircle },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="flex min-h-screen bg-canvas text-slate-900 dark:bg-canvas-dark dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[#eceae4] bg-white px-4 py-5 dark:border-slate-800 dark:bg-[#141620] lg:flex">
        <div className="mb-6 flex items-center justify-between px-2">
          <Link to="/dashboard">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>

        <Link
          to="/birthdays/new"
          className="mb-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-medium text-white shadow-xs transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add Birthday
        </Link>

        <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
          {sidebarMain.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {label}
            </NavLink>
          ))}

          <div className="pt-4 pb-1 pl-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
            Settings
          </div>

          {sidebarSettings.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="mb-3 flex items-center gap-2.5 px-2">
            {user?.photo ? (
              <img
                src={user.photo}
                alt={user.fullName}
                className="h-9 w-9 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                {(user?.fullName || 'U').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                {user?.fullName}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile/Tablet Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#eceae4] bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-[#141620]/95 lg:hidden">
          <Link to="/dashboard">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to="/notifications"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              aria-label="Notification history"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation (Home, Birthdays, Add, Calendar, Profile) */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[#eceae4] bg-white/98 backdrop-blur-sm dark:border-slate-800 dark:bg-[#141620]/98 lg:hidden"
      >
        <div className="grid grid-cols-5">
          {[
            { to: '/dashboard', label: 'Home', icon: Home },
            { to: '/birthdays', label: 'Birthdays', icon: Users },
            { to: '/birthdays/new', label: 'Add', icon: PlusCircle, accent: true },
            { to: '/calendar', label: 'Calendar', icon: CalendarDays },
            { to: '/settings', label: 'Profile', icon: UserCircle2 },
          ].map(({ to, label, icon: Icon, accent }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition ${
                  accent
                    ? 'text-brand-600 dark:text-brand-400'
                    : isActive
                      ? 'text-brand-600 dark:text-brand-400'
                      : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <Icon className={accent ? 'h-6 w-6' : 'h-5 w-5'} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
