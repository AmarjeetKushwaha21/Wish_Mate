import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, MessageCircle, Plus, Bell, Gift, Cake } from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { formatCountdown, getInitials } from '../utils/dates.js';
import { Button } from '../components/common/Button.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Field, Input, Textarea } from '../components/common/FormControls.jsx';
import { LoadingSpinner } from '../components/common/Feedback.jsx';
import { WishModal } from '../components/birthdays/WishModal.jsx';

export function BirthdayDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [birthday, setBirthday] = useState(null);
  const [loading, setLoading] = useState(true);
  const [wishOpen, setWishOpen] = useState(false);
  const [memoryForm, setMemoryForm] = useState({
    year: new Date().getFullYear(),
    gift: '',
    cake: '',
    celebration: '',
    notes: '',
  });
  const [addingMemory, setAddingMemory] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/birthdays/${id}`);
      setBirthday(res.birthday);
    } catch (err) {
      toast(err.message || 'Birthday not found.', 'error');
      navigate('/birthdays');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    if (!window.confirm(`Delete ${birthday.name}'s birthday?`)) return;
    try {
      await api.delete(`/api/birthdays/${id}`);
      toast('Birthday deleted.', 'success');
      navigate('/birthdays');
    } catch (err) {
      toast(err.message || 'Failed to delete.', 'error');
    }
  };

  const handleAddMemory = async (e) => {
    e.preventDefault();
    setAddingMemory(true);
    try {
      const res = await api.post(`/api/birthdays/${id}/memories`, memoryForm);
      setBirthday(res.birthday);
      setMemoryForm({ year: new Date().getFullYear(), gift: '', cake: '', celebration: '', notes: '' });
      toast('Memory saved.', 'success');
    } catch (err) {
      toast(err.message || 'Could not save memory.', 'error');
    } finally {
      setAddingMemory(false);
    }
  };

  const handleRemoveMemory = async (memoryId) => {
    try {
      const res = await api.delete(`/api/birthdays/${id}/memories/${memoryId}`);
      setBirthday(res.birthday);
      toast('Memory removed.', 'success');
    } catch (err) {
      toast(err.message || 'Failed to remove memory.', 'error');
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!birthday) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/birthdays"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Birthdays
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="subtle" size="sm" onClick={() => setWishOpen(true)}>
            <MessageCircle className="h-4 w-4" />
            Send Wish
          </Button>
          <Link to={`/birthdays/${id}/edit`}>
            <Button variant="secondary" size="sm">
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
          </Link>
          <Button variant="danger" size="sm" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {/* Header card */}
      <div className="card-soft flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        {birthday.photo ? (
          <img src={birthday.photo} alt={birthday.name} className="h-20 w-20 rounded-full object-cover ring-2 ring-brand-100" />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-brand-100 text-2xl font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
            {getInitials(birthday.name)}
          </div>
        )}
        <div className="flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{birthday.name}</h1>
            <Badge tone={birthday.daysUntil === 0 ? 'brand' : 'info'}>{formatCountdown(birthday.daysUntil)}</Badge>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {birthday.relationship} · 🎂 {birthday.displayDate}
            {birthday.birthYear ? ` (${birthday.birthYear})` : ''}
            {birthday.turningAge !== null ? ` · Turns ${birthday.turningAge}` : ''}
          </p>
          {birthday.observedDateLabel && (
            <p className="text-xs text-amber-700 dark:text-amber-300">
              Non-leap year reminder date: {birthday.observedDateLabel}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Details */}
        <div className="card-soft space-y-3 p-5">
          <h2 className="inline-flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <Gift className="h-4 w-4 text-brand-600" />
            Details & Ideas
          </h2>
          <dl className="space-y-2 text-sm">
            <div><dt className="text-xs text-slate-500">Contact phone (manual wishes only)</dt><dd className="text-slate-800 dark:text-slate-200">{birthday.phoneE164 || '—'}</dd></div>
            <div><dt className="text-xs text-slate-500">Contact email</dt><dd className="text-slate-800 dark:text-slate-200">{birthday.email || '—'}</dd></div>
            <div><dt className="text-xs text-slate-500">Favorite cake</dt><dd className="text-slate-800 dark:text-slate-200">{birthday.favoriteCake || '—'}</dd></div>
            <div><dt className="text-xs text-slate-500">Favorite color</dt><dd className="text-slate-800 dark:text-slate-200">{birthday.favoriteColor || '—'}</dd></div>
            <div><dt className="text-xs text-slate-500">Gift ideas</dt><dd className="whitespace-pre-line text-slate-800 dark:text-slate-200">{birthday.giftIdeas || '—'}</dd></div>
            <div><dt className="text-xs text-slate-500">Notes</dt><dd className="whitespace-pre-line text-slate-800 dark:text-slate-200">{birthday.notes || '—'}</dd></div>
          </dl>
        </div>

        {/* Reminders */}
        <div className="card-soft space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <Bell className="h-4 w-4 text-brand-600" />
              Personal Reminders
            </h2>
            <Badge tone={birthday.remindersEnabled ? 'success' : 'neutral'}>
              {birthday.remindersEnabled ? 'Active' : 'Paused'}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sent to your account owner Email or opted-in WhatsApp number.
          </p>
          <ul className="space-y-2">
            {(birthday.reminders || []).map((r, i) => (
              <li key={i} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-800/40">
                <span>
                  {r.daysBefore === 0 ? 'On birthday' : `${r.daysBefore} day${r.daysBefore === 1 ? '' : 's'} before`} · {r.time}
                </span>
                <div className="flex items-center gap-1.5">
                  <Badge tone="brand">{r.channel === 'whatsapp' ? 'WhatsApp' : 'Email'}</Badge>
                  {!r.enabled && <Badge tone="neutral">Off</Badge>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Memories */}
      <div className="card-soft space-y-4 p-5 sm:p-6">
        <h2 className="inline-flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
          <Cake className="h-4 w-4 text-brand-600" />
          Previous Birthday Memories
        </h2>
        {(birthday.memories || []).length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No memories recorded yet. Save past gifts, cakes, and celebrations below.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {birthday.memories.map((m) => (
              <div key={m._id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-brand-700 dark:text-brand-300">{m.year}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveMemory(m._id)}
                    className="text-xs text-slate-400 hover:text-rose-600"
                  >
                    Remove
                  </button>
                </div>
                {m.gift && <p className="mt-1 text-xs text-slate-600 dark:text-slate-300"><strong>Gift:</strong> {m.gift}</p>}
                {m.cake && <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300"><strong>Cake:</strong> {m.cake}</p>}
                {m.celebration && <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300"><strong>Celebration:</strong> {m.celebration}</p>}
                {m.notes && <p className="mt-1 text-xs text-slate-500">{m.notes}</p>}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAddMemory} className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4 dark:border-slate-800">
          <Field label="Year" htmlFor="mem-year">
            <Input id="mem-year" type="number" min={1900} max={2200} required value={memoryForm.year} onChange={(e) => setMemoryForm({ ...memoryForm, year: e.target.value })} />
          </Field>
          <Field label="Gift" htmlFor="mem-gift">
            <Input id="mem-gift" placeholder="Book, watch..." value={memoryForm.gift} onChange={(e) => setMemoryForm({ ...memoryForm, gift: e.target.value })} />
          </Field>
          <Field label="Cake" htmlFor="mem-cake">
            <Input id="mem-cake" placeholder="Red Velvet" value={memoryForm.cake} onChange={(e) => setMemoryForm({ ...memoryForm, cake: e.target.value })} />
          </Field>
          <Field label="Celebration" htmlFor="mem-cel">
            <Input id="mem-cel" placeholder="Dinner at home" value={memoryForm.celebration} onChange={(e) => setMemoryForm({ ...memoryForm, celebration: e.target.value })} />
          </Field>
          <div className="sm:col-span-3">
            <Textarea rows={2} placeholder="Notes or favorite moment..." value={memoryForm.notes} onChange={(e) => setMemoryForm({ ...memoryForm, notes: e.target.value })} />
          </div>
          <div className="flex items-end">
            <Button type="submit" loading={addingMemory} className="w-full">
              <Plus className="h-4 w-4" />
              Save Memory
            </Button>
          </div>
        </form>
      </div>

      <WishModal birthday={birthday} open={wishOpen} onClose={() => setWishOpen(false)} />
    </div>
  );
}
