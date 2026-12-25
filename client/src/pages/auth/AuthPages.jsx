import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Mail, AlertCircle } from 'lucide-react';
import { Logo } from '../../components/common/Logo.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Field, Input } from '../../components/common/FormControls.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { api } from '../../services/api.js';

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas px-4 py-8 dark:bg-canvas-dark">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link to="/">
          <Logo />
        </Link>
        <ThemeToggle />
      </div>
      <div className="mx-auto my-auto w-full max-w-md py-8">
        <div className="card-soft p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">{footer}</div>}
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '', rememberMe: true });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your private birthday list and reminders."
      footer={
        <>
          New to WishMate?{' '}
          <Link to="/register" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        <Field label="Email address" htmlFor="login-email" required>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <Field label="Password" htmlFor="login-password" required>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Enter your password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </Field>
        <div className="flex items-center justify-between text-sm">
          <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.rememberMe}
              onChange={(e) => setForm({ ...form, rememberMe: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            Remember me
          </label>
          <Link to="/forgot-password" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" loading={loading} className="w-full">
          Sign In
        </Button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!form.acceptTerms) {
      setError('Please accept the Terms and Privacy Policy to continue.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create your account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start organizing birthdays and timely personal reminders."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        <Field label="Full name" htmlFor="reg-name" required>
          <Input
            id="reg-name"
            type="text"
            autoComplete="name"
            required
            placeholder="Aarav Sharma"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
        </Field>
        <Field label="Email address" htmlFor="reg-email" required>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <Field label="Password" htmlFor="reg-password" required hint="Minimum 8 characters.">
          <Input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            placeholder="Create a strong password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </Field>
        <Field label="Confirm password" htmlFor="reg-confirm" required>
          <Input
            id="reg-confirm"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            placeholder="Re-enter your password"
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          />
        </Field>
        <label className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={form.acceptTerms}
            onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <span>
            I agree to the{' '}
            <Link to="/terms" className="text-brand-600 hover:underline dark:text-brand-400">Terms</Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-brand-600 hover:underline dark:text-brand-400">Privacy Policy</Link>.
          </span>
        </label>
        <Button type="submit" loading={loading} className="w-full">
          Create Free Account
        </Button>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/api/auth/forgot-password', { email });
      setSent(true);
    } catch (err) {
      setError(err.message || 'Could not process request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Forgot password"
      subtitle="Enter your email and we will send a password reset link if an account exists."
      footer={
        <Link to="/login" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
          Back to Sign In
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
          <div className="flex items-center gap-2 font-medium">
            <Mail className="h-4 w-4" />
            Check your inbox
          </div>
          <p>
            If an account matches that email, a single-use reset link has been sent. In development console mode, check the server logs for the SIMULATED link.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          <Field label="Email address" htmlFor="fp-email" required>
            <Input
              id="fp-email"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Button type="submit" loading={loading} className="w-full">
            Send Reset Link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post('/api/auth/reset-password', { token, password: form.password });
      setDone(true);
    } catch (err) {
      setError(err.message || 'Reset link is invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Reset your password" subtitle="Choose a new password for your WishMate account.">
      {done ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Your password has been updated. You can now sign in.</span>
          </div>
          <Link to="/login" className="block">
            <Button className="w-full">Go to Sign In</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          <Field label="New password" htmlFor="rp-pw" required hint="Minimum 8 characters.">
            <Input
              id="rp-pw"
              type="password"
              minLength={8}
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="rp-confirm" required>
            <Input
              id="rp-confirm"
              type="password"
              minLength={8}
              required
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            />
          </Field>
          <Button type="submit" loading={loading} disabled={!token} className="w-full">
            Update Password
          </Button>
          {!token && <p className="text-xs text-rose-600">Missing reset token in URL.</p>}
        </form>
      )}
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState(token ? 'idle' : 'missing');
  const [message, setMessage] = useState('');

  const handleVerify = async () => {
    setStatus('loading');
    try {
      const res = await api.post('/api/auth/verify-email', { token });
      setStatus('success');
      setMessage(res.message || 'Your email address is verified.');
      await refreshUser();
    } catch (err) {
      setStatus('error');
      setMessage(err.message || 'Verification link is invalid or expired.');
    }
  };

  return (
    <AuthShell title="Verify your email" subtitle="Confirm your email address so WishMate can send you birthday reminders.">
      {status === 'missing' && (
        <p className="text-sm text-slate-600 dark:text-slate-400">
          No verification token was found in this link. Request a fresh verification link from Settings → Email Notifications.
        </p>
      )}
      {status === 'idle' && (
        <Button onClick={handleVerify} className="w-full">
          Verify Email Address
        </Button>
      )}
      {status === 'loading' && <Button loading className="w-full">Verifying...</Button>}
      {status === 'success' && (
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{message}</span>
          </div>
          <Link to="/settings/email" className="block">
            <Button className="w-full">Open Email Notifications</Button>
          </Link>
        </div>
      )}
      {status === 'error' && (
        <div className="space-y-4">
          <p className="text-sm text-rose-600 dark:text-rose-400">{message}</p>
          <Link to="/settings/email" className="block">
            <Button variant="secondary" className="w-full">Go to Email Settings</Button>
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
