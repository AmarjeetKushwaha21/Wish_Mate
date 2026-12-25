import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send, ShieldCheck, ArrowLeft, AlertCircle } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { formatShortDateTime } from '../utils/dates.js';
import { Button } from '../components/common/Button.jsx';
import { LoadingSpinner } from '../components/common/Feedback.jsx';
import { StatusBadge } from '../components/notifications/StatusBadge.jsx';

export function EmailSettingsPage() {
  const { setUser } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sendingTest, setSendingTest] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/notifications/email/status');
      setData(res);
    } catch (err) {
      toast(err.message || 'Unable to load email settings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async (enabled) => {
    try {
      const res = await api.patch('/api/notifications/email/preferences', { enabled });
      setUser(res.user);
      setData((prev) => ({ ...prev, settings: res.user.emailSettings }));
      toast(enabled ? 'Email reminders enabled.' : 'Email reminders paused.', 'success');
    } catch (err) {
      toast(err.message || 'Failed to update preference.', 'error');
    }
  };

  const handleRequestVerify = async () => {
    setSendingVerify(true);
    try {
      const res = await api.post('/api/notifications/email/verify-request');
      toast(res.message, res.simulated ? 'info' : 'success');
      load();
    } catch (err) {
      toast(err.message || 'Could not send verification email.', 'error');
    } finally {
      setSendingVerify(false);
    }
  };

  const handleTest = async () => {
    setSendingTest(true);
    try {
      const res = await api.post('/api/notifications/email/test');
      toast(res.message, 'success');
      load();
    } catch (err) {
      toast(err.message || 'Test email failed.', 'error');
      load();
    } finally {
      setSendingTest(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const ch = data?.channel || {};
  const settings = data?.settings || {};

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/settings" className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Email Notifications</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Independent Gmail SMTP channel. Separate from WhatsApp.
          </p>
        </div>
      </div>

      {/* Status Card */}
      <div className="card-soft space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-300">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Gmail SMTP Status</p>
              <p className="text-xs text-slate-500">Provider: {ch.provider || 'console'}</p>
            </div>
          </div>
          <StatusBadge status={ch.state} />
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300">{ch.message}</p>

        {ch.lastError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{ch.lastError}</span>
          </div>
        )}

        <div className="grid gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3 dark:border-slate-800">
          <div>
            <p className="text-slate-500">Account email</p>
            <p className="mt-0.5 font-medium text-slate-900 dark:text-white">{data?.email}</p>
          </div>
          <div>
            <p className="text-slate-500">Verification</p>
            <p className="mt-0.5">
              <StatusBadge status={data?.emailVerified ? 'verified' : 'unverified'} />
            </p>
          </div>
          <div>
            <p className="text-slate-500">Daily quota used</p>
            <p className="mt-0.5 font-medium text-slate-900 dark:text-white">
              {ch.sentToday ?? 0} / {ch.dailyLimit ?? 450}
            </p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="card-soft space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Preferences & Testing</h2>
            <p className="text-xs text-slate-500">Only verified email addresses receive automated reminders.</p>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={settings.enabled !== false}
              onChange={(e) => handleToggle(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-600"
            />
            Enable email reminders
          </label>
        </div>

        <div className="flex flex-wrap gap-3">
          {!data?.emailVerified && (
            <Button variant="secondary" loading={sendingVerify} onClick={handleRequestVerify}>
              <ShieldCheck className="h-4 w-4" />
              Send Verification Link
            </Button>
          )}
          <Button
            loading={sendingTest}
            disabled={!data?.emailVerified || !ch.configured}
            onClick={handleTest}
          >
            <Send className="h-4 w-4" />
            Send Test Email
          </Button>
        </div>

        {!ch.configured && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            To send real emails, set <code>EMAIL_PROVIDER=gmail</code>, <code>GMAIL_USER</code>, and a 16-character Google App Password in <code>GMAIL_APP_PASSWORD</code> inside <code>server/.env</code>.
          </div>
        )}
      </div>

      {/* Recent Logs */}
      <div className="card-soft space-y-3 p-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recent Email Activity</h2>
        {(data?.recentLogs || []).length === 0 ? (
          <p className="text-xs text-slate-500">No email notifications recorded yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.recentLogs.map((log) => (
              <li key={log._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    {log.birthdayName || (log.type === 'test' ? 'Test email' : 'Verification / Auth email')}
                  </p>
                  <p className="text-slate-500">{formatShortDateTime(log.createdAt)}</p>
                </div>
                <StatusBadge status={log.status} simulated={log.simulated} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
