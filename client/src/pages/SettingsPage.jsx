import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, MessageCircle, Download, Trash2, Upload, ChevronRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useTheme } from '../contexts/ThemeContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { api } from '../services/api.js';
import { TIMEZONES } from '../utils/constants.js';
import { resizeImageToDataUrl } from '../utils/imageResize.js';
import { Button } from '../components/common/Button.jsx';
import { Field, Input, Select } from '../components/common/FormControls.jsx';
import { Modal } from '../components/common/Feedback.jsx';

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    photo: user?.photo || null,
    timezone: user?.timezone || 'Asia/Kolkata',
    leapDayPreference: user?.leapDayPreference || 'feb28',
    defaultReminderTime: user?.defaultReminderTime || '09:00',
    defaultChannel: user?.defaultChannel || 'email',
    theme: user?.theme || theme || 'light',
    quietHours: user?.quietHours || { enabled: false, start: '22:00', end: '07:00' },
  });
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setForm((p) => ({ ...p, photo: dataUrl }));
    } catch (err) {
      toast(err.message || 'Invalid image.', 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch('/api/settings', form);
      setUser(res.user);
      setTheme(res.user.theme || form.theme);
      toast('Settings saved.', 'success');
    } catch (err) {
      toast(err.message || 'Could not save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleting(true);
    try {
      await api.delete('/api/account', { password: deletePassword });
      await logout();
      toast('Account permanently deleted.', 'info');
      navigate('/');
    } catch (err) {
      toast(err.message || 'Could not delete account.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your profile, reminder preferences, notification channels, and privacy controls.
        </p>
      </div>

      {/* Dedicated Notification Channel Links */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          to="/settings/email"
          className="card-soft flex items-center justify-between gap-3 p-4 transition hover:border-brand-300 dark:hover:border-brand-700"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-300">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Email Notifications</p>
              <p className="text-xs text-slate-500">Gmail SMTP · Separate channel</p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          to="/settings/whatsapp"
          className="card-soft flex items-center justify-between gap-3 p-4 transition hover:border-brand-300 dark:hover:border-brand-700"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">WhatsApp Notifications</p>
              <p className="text-xs text-slate-500">Personal reminders · Meta Cloud API</p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </Link>
      </div>

      {/* General & Profile Form */}
      <form onSubmit={handleSave} className="card-soft space-y-5 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Profile & Preferences</h2>

        <div className="flex flex-wrap items-center gap-4">
          {form.photo ? (
            <img src={form.photo} alt={form.fullName} className="h-16 w-16 rounded-full object-cover ring-1 ring-slate-200" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
              {(form.fullName || 'U').slice(0, 2).toUpperCase()}
            </div>
          )}
          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <Upload className="h-3.5 w-3.5" />
            Change Photo
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handlePhoto} />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="s-name">
            <Input id="s-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </Field>
          <Field label="Timezone" htmlFor="s-tz">
            <Select id="s-tz" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })}>
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </Select>
          </Field>
          <Field label="Default reminder time" htmlFor="s-time">
            <Input id="s-time" type="time" value={form.defaultReminderTime} onChange={(e) => setForm({ ...form, defaultReminderTime: e.target.value })} />
          </Field>
          <Field label="Default channel for new birthdays" htmlFor="s-ch">
            <Select id="s-ch" value={form.defaultChannel} onChange={(e) => setForm({ ...form, defaultChannel: e.target.value })}>
              <option value="email">Email (Gmail SMTP — active)</option>
              <option value="whatsapp">WhatsApp (disabled in this version)</option>
            </Select>
          </Field>
          <Field label="29 February in non-leap years" htmlFor="s-leap">
            <Select id="s-leap" value={form.leapDayPreference} onChange={(e) => setForm({ ...form, leapDayPreference: e.target.value })}>
              <option value="feb28">28 February (default)</option>
              <option value="mar01">1 March</option>
            </Select>
          </Field>
          <Field label="Appearance" htmlFor="s-theme">
            <Select id="s-theme" value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })}>
              <option value="light">Light (Default)</option>
              <option value="dark">Dark</option>
            </Select>
          </Field>
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={form.quietHours.enabled}
              onChange={(e) => setForm({ ...form, quietHours: { ...form.quietHours, enabled: e.target.checked } })}
              className="h-4 w-4 rounded border-slate-300 text-brand-600"
            />
            Enable Quiet Hours (shifts reminders to end of window)
          </label>
          {form.quietHours.enabled && (
            <div className="grid max-w-sm grid-cols-2 gap-3">
              <Field label="Quiet start">
                <Input type="time" value={form.quietHours.start} onChange={(e) => setForm({ ...form, quietHours: { ...form.quietHours, start: e.target.value } })} />
              </Field>
              <Field label="Quiet end">
                <Input type="time" value={form.quietHours.end} onChange={(e) => setForm({ ...form, quietHours: { ...form.quietHours, end: e.target.value } })} />
              </Field>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button type="submit" loading={saving}>Save Settings</Button>
        </div>
      </form>

      {/* Data & Danger Zone */}
      <div className="card-soft space-y-4 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Privacy & Account Data</h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => api.download('/api/settings/export', 'wishmate-account-export.json')}>
            <Download className="h-4 w-4" />
            Export All My Data (JSON)
          </Button>
          <Button variant="secondary" onClick={() => api.download('/api/birthdays/export/csv', 'wishmate-birthdays.csv')}>
            <Download className="h-4 w-4" />
            Export Birthdays (CSV)
          </Button>
        </div>
        <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Deleting your account permanently removes your profile, birthdays, reminder jobs, notification history, and custom templates.
          </p>
          <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Delete Account
          </Button>
        </div>
      </div>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Confirm Account Deletion">
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            This action cannot be undone. Enter your current password to permanently delete your WishMate account and all stored data.
          </p>
          <Field label="Current password" required>
            <Input
              type="password"
              required
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={deleting}>Permanently Delete</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
