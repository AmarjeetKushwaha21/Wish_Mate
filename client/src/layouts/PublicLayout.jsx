import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo } from '../components/common/Logo.jsx';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
import { Button } from '../components/common/Button.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/features', label: 'Features' },
  { to: '/how-it-works', label: 'How It Works' },
];

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-slate-900 dark:bg-canvas-dark dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-[#eceae4] bg-canvas/95 backdrop-blur-sm dark:border-slate-800 dark:bg-canvas-dark/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="shrink-0">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium transition ${
                    isActive
                      ? 'text-brand-600 dark:text-brand-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <ThemeToggle />
            {user ? (
              <Link to="/dashboard">
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-[#eceae4] bg-white px-4 py-4 dark:border-slate-800 dark:bg-[#181a24] md:hidden">
            <nav className="flex flex-col gap-2">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-2 flex gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                {user ? (
                  <Link to="/dashboard" className="w-full" onClick={() => setMenuOpen(false)}>
                    <Button className="w-full">Open Dashboard</Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/login" className="flex-1" onClick={() => setMenuOpen(false)}>
                      <Button variant="secondary" className="w-full">
                        Login
                      </Button>
                    </Link>
                    <Link to="/register" className="flex-1" onClick={() => setMenuOpen(false)}>
                      <Button className="w-full">Get Started</Button>
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#eceae4] bg-white py-10 dark:border-slate-800 dark:bg-[#13151e]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <Logo />
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Private birthday reminders via Email and personal WhatsApp alerts.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
            <Link to="/about" className="hover:text-brand-600 dark:hover:text-brand-400">About</Link>
            <Link to="/privacy" className="hover:text-brand-600 dark:hover:text-brand-400">Privacy</Link>
            <Link to="/terms" className="hover:text-brand-600 dark:hover:text-brand-400">Terms</Link>
            <Link to="/contact" className="hover:text-brand-600 dark:hover:text-brand-400">Contact</Link>
            <Link to="/login" className="hover:text-brand-600 dark:hover:text-brand-400">Login</Link>
          </div>
        </div>
        <div className="mx-auto mt-6 max-w-6xl border-t border-slate-100 px-4 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-500 sm:px-6">
          © {new Date().getFullYear()} WishMate. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
