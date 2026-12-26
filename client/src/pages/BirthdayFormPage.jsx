import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Upload } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { RELATIONSHIPS, DEFAULT_SCHEDULES, MONTHS } from '../utils/constants.js';
import { resizeImageToDataUrl } from '../utils/imageResize.js';
import { Button } from '../components/common/Button.jsx';
import { Field, Input, Select, Textarea } from '../components/common/FormControls.jsx';
import { LoadingSpinner } from '../components/common/Feedback.jsx';

export function BirthdayFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const defaultTime = user?.defaultReminderTime || '09:00';
  const defaultChannel = user?.defaultChannel || 'email';

  const makeRules = (rel) =>
    (DEFAULT_SCHEDULES[rel] || [0]).map((daysBefore) => ({
      daysBefore,
      channel: defaultChannel,
      time: defaultTime,
      enabled: true,
    }));

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    birthDay: 15,
    birthMonth: 1,
    birthYear: '',
    relationship: 'Best Friend',
    phone: '',
    email: '',
    waWishOptIn: false,
    photo: null,
    notes: '',
    giftIdeas: '',
    favoriteCake: '',
    favoriteColor: '',
    customWish: '',
    remindersEnabled: true,
    reminders: makeRules('Best Friend'),
  });

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/api/birthdays/${id}`)
      .then((res) => {
        const b = res.birthday;
        setForm({
          name: b.name || '',
          birthDay: b.birthDay,
          birthMonth: b.birthMonth,
          birthYear: b.birthYear ?? '',
          relationship: b.relationship || 'Other',
          phone: b.phoneE164 || '',
          email: b.email || '',
          waWishOptIn: Boolean(b.waWishOptIn),
          photo: b.photo || null,
          notes: b.notes || '',
          giftIdeas: b.giftIdeas || '',
          favoriteCake: b.favoriteCake || '',
          favoriteColor: b.favoriteColor || '',
          customWish: b.customWish || '',
          remindersEnabled: b.remindersEnabled !== false,
          reminders: Array.isArray(b.reminders) ? b.reminders : makeRules(b.relationship || 'Other'),
        });
      })
      .catch((err) => setError(err.message || 'Could not load birthday.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleRelationshipChange = (rel) => {
    setForm((prev) => ({
      ...prev,
      relationship: rel,
      reminders: isEdit ? prev.reminders : makeRules(rel),
    }));
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setForm((prev) => ({ ...prev, photo: dataUrl }));
    } catch (err) {
      toast(err.message || 'Invalid image.', 'error');
    }
  };

  const updateRule = (idx, patch) => {
    setForm((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    }));
  };

  const addRule = () => {
    setForm((prev) => ({
      ...prev,
      reminders: [...prev.reminders, { daysBefore: 0, channel: defaultChannel, time: defaultTime, enabled: true }],
    }));
  };

  const removeRule = (idx) => {
    setForm((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        birthDay: Number(form.birthDay),
        birthMonth: Number(form.birthMonth),
        birthYear: form.birthYear === '' ? null : Number(form.birthYear),
        reminders: form.reminders.map((r) => ({ ...r, daysBefore: Number(r.daysBefore) })),
      };

      const res = isEdit
        ? await api.patch(`/api/birthdays/${id}`, payload)
        : await api.post('/api/birthdays', payload);

      if (res.duplicateWarning) {
        toast(res.duplicateWarning, 'info');
      } else {
        toast(isEdit ? 'Birthday updated!' : 'Birthday added!', 'success');
      }
      navigate(`/birthdays/${res.birthday._id}`);
    } catch (err) {
      setError(err.message || 'Could not save birthday.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <Link
          to={isEdit ? `/birthdays/${id}` : '/birthdays'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {isEdit ? 'Edit Birthday' : 'Add Birthday'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            {error}
          </div>
        )}

        {/* Basic Info */}
        <div className="card-soft space-y-4 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Basic Details</h2>

          <div className="flex flex-wrap items-center gap-4">
            {form.photo ? (
              <img src={form.photo} alt="Preview" className="h-16 w-16 rounded-full object-cover ring-1 ring-slate-200" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-xs font-medium text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                Photo
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <Upload className="h-3.5 w-3.5" />
                Upload Photo
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handlePhotoChange} />
              </label>
              {form.photo && (
                <Button variant="ghost" size="sm" onClick={() => setForm((p) => ({ ...p, photo: null }))}>
                  Remove
                </Button>
              )}
              <span className="text-xs text-slate-500">JPEG/PNG/WebP, auto-resized under 200 KB</span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="b-name" required>
              <Input
                id="b-name"
                required
                placeholder="e.g. Rahul Sharma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
            <Field label="Relationship" htmlFor="b-rel">
              <Select id="b-rel" value={form.relationship} onChange={(e) => handleRelationshipChange(e.target.value)}>
                {RELATIONSHIPS.map((rel) => (
                  <option key={rel} value={rel}>
                    {rel}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Day" htmlFor="b-day" required>
              <Input
                id="b-day"
                type="number"
                min={1}
                max={31}
                required
                value={form.birthDay}
                onChange={(e) => setForm({ ...form, birthDay: e.target.value })}
              />
            </Field>
            <Field label="Month" htmlFor="b-month" required>
              <Select
                id="b-month"
                value={form.birthMonth}
                onChange={(e) => setForm({ ...form, birthMonth: Number(e.target.value) })}
              >
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Year (optional)" htmlFor="b-year">
              <Input
                id="b-year"
                type="number"
                min={1900}
                max={2100}
                placeholder="1998"
                value={form.birthYear}
                onChange={(e) => setForm({ ...form, birthYear: e.target.value })}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contact Phone (optional)" htmlFor="b-phone" hint="Used only if you open a manual wa.me wish. Never auto-messaged.">
              <Input
                id="b-phone"
                placeholder="+919876543210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </Field>
            <Field label="Contact Email (optional)" htmlFor="b-email">
              <Input
                id="b-email"
                type="email"
                placeholder="friend@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
          </div>
        </div>

        {/* Reminder Schedule */}
        <div className="card-soft space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Personal Reminder Schedule</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Reminders are sent to <strong>your own</strong> Email or opted-in WhatsApp number—never to this contact.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={form.remindersEnabled}
                onChange={(e) => setForm({ ...form, remindersEnabled: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-brand-600"
              />
              Enabled
            </label>
          </div>

          <div className="space-y-2.5">
            {form.reminders.map((rule, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1fr_1fr_1fr_auto_auto] sm:items-center dark:border-slate-700">
                <Select
                  aria-label="Days before"
                  value={rule.daysBefore}
                  onChange={(e) => updateRule(idx, { daysBefore: Number(e.target.value) })}
                >
                  {[0, 1, 2, 3, 5, 7, 10, 14, 30].map((d) => (
                    <option key={d} value={d}>
                      {d === 0 ? 'On birthday (0d)' : `${d} day${d === 1 ? '' : 's'} before`}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="Channel"
                  value={rule.channel}
                  onChange={(e) => updateRule(idx, { channel: e.target.value })}
                >
                  <option value="email">Email (active)</option>
                  <option value="whatsapp">WhatsApp (disabled in this version)</option>
                </Select>
                <Input
                  type="time"
                  aria-label="Reminder time"
                  value={rule.time}
                  onChange={(e) => updateRule(idx, { time: e.target.value })}
                />
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={(e) => updateRule(idx, { enabled: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600"
                  />
                  Active
                </label>
                <button
                  type="button"
                  onClick={() => removeRule(idx)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  aria-label="Remove reminder rule"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <Button variant="secondary" size="sm" onClick={addRule}>
            <Plus className="h-4 w-4" />
            Add Reminder Rule
          </Button>
        </div>

        {/* Personal Notes & Preferences */}
        <div className="card-soft space-y-4 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Notes & Gift Preferences</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Favorite cake" htmlFor="b-cake">
              <Input id="b-cake" placeholder="Chocolate Truffle" value={form.favoriteCake} onChange={(e) => setForm({ ...form, favoriteCake: e.target.value })} />
            </Field>
            <Field label="Favorite color" htmlFor="b-color">
              <Input id="b-color" placeholder="Purple" value={form.favoriteColor} onChange={(e) => setForm({ ...form, favoriteColor: e.target.value })} />
            </Field>
          </div>
          <Field label="Gift ideas" htmlFor="b-gifts">
            <Textarea id="b-gifts" rows={2} placeholder="Watch, books, handmade card..." value={form.giftIdeas} onChange={(e) => setForm({ ...form, giftIdeas: e.target.value })} />
          </Field>
          <Field label="Personal notes" htmlFor="b-notes">
            <Textarea id="b-notes" rows={2} placeholder="Allergies, plans, reminders..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <Field label="Saved custom wish draft" htmlFor="b-wish">
            <Textarea id="b-wish" rows={2} placeholder="Optional reusable birthday wish for manual sending" value={form.customWish} onChange={(e) => setForm({ ...form, customWish: e.target.value })} />
          </Field>
        </div>

        <div className="flex justify-end gap-3">
          <Link to={isEdit ? `/birthdays/${id}` : '/birthdays'}>
            <Button variant="secondary">Cancel</Button>
          </Link>
          <Button type="submit" loading={saving}>
            {isEdit ? 'Save Changes' : 'Add Birthday'}
          </Button>
        </div>
      </form>
    </div>
  );
}
