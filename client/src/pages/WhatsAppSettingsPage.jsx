import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageCircle,
  ArrowLeft,
  Send,
  ShieldAlert,
  AlertCircle,
  CheckCircle2,
  PowerOff,
  Info,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { COUNTRY_CODES } from '../utils/constants.js';
import { formatShortDateTime } from '../utils/dates.js';
import { Button } from '../components/common/Button.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Field, Input, Select } from '../components/common/FormControls.jsx';
import { LoadingSpinner } from '../components/common/Feedback.jsx';
import { StatusBadge } from '../components/notifications/StatusBadge.jsx';

export function WhatsAppSettingsPage() {
  const { setUser } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [revoking, setRevoking] = useState(false);

  const [form, setForm] = useState({
    enabled: false,
    countryCode: '+91',
    phone: '',
    consentGranted: false,
    includeRelationship: true,
    defaultTime: '09:00',
  });

  const hydrate = useCallback((res) => {
    setData(res);
    const s = res?.settings || {};
    setForm({
      enabled: Boolean(s.enabled),
      countryCode: s.countryCode || '+91',
      phone: s.phoneE164 || '',
      consentGranted: Boolean(s.consent?.granted),
      includeRelationship: s.preferences?.includeRelationship ?? true,
      defaultTime: s.preferences?.defaultTime || '09:00',
    });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/notifications/whatsapp/status');
      hydrate(res);
    } catch (err) {
      toast(err.message || 'Unable to load WhatsApp settings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [hydrate, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch('/api/notifications/whatsapp/settings', form);
      setUser(res.user);
      toast('WhatsApp reminder settings saved.', 'success');
      await load();
    } catch (err) {
      toast(err.message || 'Unable to save WhatsApp settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDisable = async () => {
    setSaving(true);
    try {
      const res = await api.patch('/api/notifications/whatsapp/settings', {
        ...form,
        enabled: false,
      });
      setUser(res.user);
      toast('WhatsApp reminders disabled.', 'info');
      await load();
    } catch (err) {
      toast(err.message || 'Could not disable WhatsApp reminders.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeConsent = async () => {
    if (!window.confirm('Revoke WhatsApp consent? Personal WhatsApp reminders will be disabled and pending WhatsApp jobs will be cancelled.')) {
      return;
    }
    setRevoking(true);
    try {
      const res = await api.post('/api/notifications/whatsapp/consent/revoke');
      setUser(res.user);
      toast(res.message, 'info');
      await load();
    } catch (err) {
      toast(err.message || 'Failed to revoke consent.', 'error');
    } finally {
      setRevoking(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await api.post('/api/notifications/whatsapp/test');
      toast(res.message, 'success');
      await load();
    } catch (err) {
      toast(err.message || 'WhatsApp test notification failed.', 'error');
      await load();
    } finally {
      setTesting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const ch = data?.channel || {};
  const settings = data?.settings || {};

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <Link
          to="/settings"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            WhatsApp Notifications
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Personal birthday reminders sent strictly to <strong>your own</strong> WhatsApp number. Separate from Email.
          </p>
        </div>
      </div>

      {/* Current Version Active Channel Notice */}
      <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-4 text-xs leading-relaxed text-brand-900 dark:border-brand-900 dark:bg-brand-950/40 dark:text-brand-100">
        <strong>Current Version:</strong> Gmail SMTP (<Link to="/settings/email" className="underline font-medium">Email Notifications</Link>) is the only active automatic reminder channel. Automated WhatsApp notifications remain disabled (<code>WHATSAPP_ENABLED=false</code>). You can still send manual birthday wishes via <strong>wa.me</strong> from any birthday card or detail page.
      </div>

      {/* Connection Status Card */}
      <div className="card-soft space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Meta WhatsApp Cloud API Connection
              </p>
              <p className="text-xs text-slate-500">
                Template: <code>{ch.templateName || 'wishmate_reminder'}</code> ({ch.templateLang || 'en'})
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={ch.environment === 'production' ? 'success' : 'warning'}>
              {ch.environment === 'production' ? 'Production' : 'Test Mode'}
            </Badge>
            <StatusBadge status={ch.state} />
          </div>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300">{ch.message}</p>

        {!ch.configured && ch.missingVariables?.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <p className="font-semibold">Not Configured — missing server environment variables:</p>
            <p className="mt-1 font-mono text-[11px]">{ch.missingVariables.join(', ')}</p>
            <p className="mt-1.5">
              Login, birthdays, calendar, and Email notifications continue working normally without WhatsApp credentials.
            </p>
          </div>
        )}

        {(ch.lastError || settings.lastError) && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{settings.lastError || ch.lastError}</span>
          </div>
        )}

        <div className="grid gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3 dark:border-slate-800">
          <div>
            <p className="text-slate-500">Number verification</p>
            <p className="mt-1">
              <StatusBadge status={settings.verificationStatus || 'unverified'} />
            </p>
          </div>
          <div>
            <p className="text-slate-500">Last notification status</p>
            <p className="mt-1">
              {settings.lastStatus ? (
                <StatusBadge status={settings.lastStatus} />
              ) : (
                <span className="text-slate-400">None yet</span>
              )}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Webhook status</p>
            <p className="mt-1 font-medium text-slate-900 dark:text-white">
              {ch.webhookConfigured ? 'Configured' : 'Not configured'}
            </p>
          </div>
        </div>
      </div>

      {/* Personal Recipient & Consent Form */}
      <form onSubmit={handleSave} className="card-soft space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Your Personal WhatsApp Settings
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reminders go ONLY to this number. WishMate never auto-messages people in your birthday list.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-brand-600"
            />
            Enable WhatsApp reminders
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
          <Field label="Default country code" htmlFor="wa-cc">
            <Select
              id="wa-cc"
              value={form.countryCode}
              onChange={(e) => setForm({ ...form, countryCode: e.target.value })}
            >
              {COUNTRY_CODES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Your WhatsApp phone number (E.164)"
            htmlFor="wa-phone"
            hint="Example: +919876543210 or enter 10 digits with +91 selected."
          >
            <Input
              id="wa-phone"
              type="tel"
              placeholder="+919876543210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Preferred default reminder time" htmlFor="wa-time">
            <Input
              id="wa-time"
              type="time"
              value={form.defaultTime}
              onChange={(e) => setForm({ ...form, defaultTime: e.target.value })}
            />
          </Field>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={form.includeRelationship}
                onChange={(e) => setForm({ ...form, includeRelationship: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-brand-600"
              />
              Include relationship label (e.g. Best Friend)
            </label>
          </div>
        </div>

        {/* Explicit Consent Box */}
        <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-4 dark:border-brand-900 dark:bg-brand-950/30">
          <label className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-100">
            <input
              type="checkbox"
              checked={form.consentGranted}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  consentGranted: e.target.checked,
                  enabled: e.target.checked ? p.enabled : false,
                }))
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600"
            />
            <span>
              <strong>Explicit Opt-In Consent:</strong> I confirm this WhatsApp number belongs to me and I consent to receive automated personal birthday reminders from WishMate. I can disable alerts anytime or reply <code>STOP</code> to opt out.
            </span>
          </label>
          {settings.consent?.granted && settings.consent?.grantedAt && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Consent granted on {formatShortDateTime(settings.consent.grantedAt)}
            </p>
          )}
          {!settings.consent?.granted && settings.consent?.revokedAt && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              Consent revoked on {formatShortDateTime(settings.consent.revokedAt)}
              {settings.consent.source === 'webhook_stop' ? ' (via STOP reply)' : ''}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={saving}>
              Save WhatsApp Settings
            </Button>
            <Button
              type="button"
              variant="secondary"
              loading={testing}
              disabled={!ch.configured || !settings.consent?.granted || !settings.phoneE164}
              onClick={handleTest}
            >
              <Send className="h-4 w-4" />
              Send Test Notification
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {settings.enabled && (
              <Button type="button" variant="ghost" size="sm" onClick={handleDisable}>
                <PowerOff className="h-4 w-4" />
                Disable
              </Button>
            )}
            {settings.consent?.granted && (
              <Button type="button" variant="danger" size="sm" loading={revoking} onClick={handleRevokeConsent}>
                Revoke Consent
              </Button>
            )}
          </div>
        </div>
      </form>

      {/* Setup Requirements Guide */}
      <div className="card-soft space-y-3 p-5 sm:p-6">
        <h2 className="inline-flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
          <Info className="h-4 w-4 text-brand-600" />
          Setup Requirements (Official Meta Cloud API)
        </h2>
        <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <li>Create a Meta Developer app and add the <strong>WhatsApp Business Platform</strong> product.</li>
          <li>In Meta <strong>Test Mode</strong>, add your personal recipient phone number to the allowed test recipients list.</li>
          <li>Create and get approval for template <code>wishmate_reminder</code>: <em>&ldquo;Hi &#123;&#123;1&#125;&#125;, this is a reminder that the birthday of &#123;&#123;2&#125;&#125; is on &#123;&#123;3&#125;&#125;. Open WishMate to prepare your wish.&rdquo;</em></li>
          <li>Set <code>WHATSAPP_ENABLED=true</code> and add your access token, phone number ID, API version, verify token, and app secret to <code>server/.env</code> (never paste secrets in chat or frontend).</li>
          <li>Configure the webhook URL <code>https://YOUR-BACKEND/api/webhooks/whatsapp</code> in Meta to receive delivery statuses and handle <code>STOP</code> replies.</li>
        </ol>
      </div>

      {/* Recent WhatsApp History */}
      <div className="card-soft space-y-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recent WhatsApp Activity</h2>
          <Link to="/notifications" className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400">
            Full history
          </Link>
        </div>
        {(data?.recentLogs || []).length === 0 ? (
          <p className="text-xs text-slate-500">No WhatsApp reminder logs yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.recentLogs.map((log) => (
              <li key={log._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    {log.birthdayName || (log.type === 'test' ? 'Test WhatsApp notification' : 'WhatsApp reminder')}
                  </p>
                  <p className="text-slate-500">
                    {formatShortDateTime(log.createdAt)} · {log.recipientMasked || '—'}
                    {log.safeError ? ` · ${log.safeError}` : ''}
                  </p>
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
