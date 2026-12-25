import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Users, CalendarDays, Settings, Cake, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { api } from '../services/api.js';
import { Button } from '../components/common/Button.jsx';
import { LoadingSpinner, EmptyState } from '../components/common/Feedback.jsx';
import { BirthdayCard } from '../components/birthdays/BirthdayCard.jsx';
import { WishModal } from '../components/birthdays/WishModal.jsx';

function StatCard({ label, value, accent = false }) {
  return (
    <div className="card-soft p-4 sm:p-5">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p
        className={`mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl ${
          accent ? 'text-brand-600 dark:text-brand-400' : 'text-slate-900 dark:text-white'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [wishTarget, setWishTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/dashboard/summary');
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (birthday) => {
    if (!window.confirm(`Delete ${birthday.name}'s birthday? Pending reminders will be cancelled.`)) {
      return;
    }
    try {
      await api.delete(`/api/birthdays/${birthday._id}`);
      toast('Birthday deleted.', 'success');
      load();
    } catch (err) {
      toast(err.message || 'Failed to delete birthday.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;
  if (error) {
    return (
      <div className="card-soft p-6 text-center">
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        <Button variant="secondary" size="sm" className="mt-4" onClick={load}>
          Try Again
        </Button>
      </div>
    );
  }

  const stats = data?.stats || { total: 0, today: 0, thisWeek: 0, thisMonth: 0 };
  const firstName = (user?.fullName || 'there').split(' ')[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Welcome back, {firstName}!
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Keep every special moment close. Timezone: {data?.timezone || user?.timezone || 'Asia/Kolkata'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/birthdays/new">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add Birthday
            </Button>
          </Link>
          <Link to="/birthdays">
            <Button variant="secondary" size="sm">
              <Users className="h-4 w-4" />
              View All
            </Button>
          </Link>
          <Link to="/calendar">
            <Button variant="secondary" size="sm">
              <CalendarDays className="h-4 w-4" />
              Calendar
            </Button>
          </Link>
          <Link to="/settings/whatsapp">
            <Button variant="subtle" size="sm">
              <Settings className="h-4 w-4" />
              Notifications
            </Button>
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Birthdays" value={stats.total} />
        <StatCard label="Today" value={stats.today} accent={stats.today > 0} />
        <StatCard label="This Week" value={stats.thisWeek} />
        <StatCard label="This Month" value={stats.thisMonth} />
      </div>

      {stats.total === 0 ? (
        <EmptyState
          icon={Cake}
          title="No birthdays added yet"
          description="Add your family, friends, and colleagues—or import a CSV list—to start receiving timely reminders."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/birthdays/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Add First Birthday
                </Button>
              </Link>
              <Link to="/birthdays/import">
                <Button variant="secondary">Import CSV</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-6">
          {data.today.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">🎂 Today</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {data.today.map((b) => (
                  <BirthdayCard key={b._id} birthday={b} onWish={setWishTarget} onDelete={handleDelete} />
                ))}
              </div>
            </section>
          )}

          {data.tomorrow.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Tomorrow</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {data.tomorrow.map((b) => (
                  <BirthdayCard key={b._id} birthday={b} onWish={setWishTarget} onDelete={handleDelete} />
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Upcoming (Next 60 Days)</h2>
              <Link to="/birthdays" className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400">
                See all birthdays
              </Link>
            </div>
            {data.upcoming.length === 0 ? (
              <div className="card-soft p-6 text-sm text-slate-500 dark:text-slate-400">
                No other birthdays in the next 60 days.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {data.upcoming.map((b) => (
                  <BirthdayCard key={b._id} birthday={b} onWish={setWishTarget} onDelete={handleDelete} />
                ))}
              </div>
            )}
          </section>

          {data.recentlyCelebrated.length > 0 && (
            <section className="space-y-3">
              <h2 className="inline-flex items-center gap-1.5 text-base font-semibold text-slate-900 dark:text-white">
                <Clock className="h-4 w-4 text-slate-400" />
                Recently Celebrated
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.recentlyCelebrated.map((b) => (
                  <Link
                    key={b._id}
                    to={`/birthdays/${b._id}`}
                    className="card-soft flex items-center justify-between gap-3 p-4 transition hover:border-brand-200 dark:hover:border-brand-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{b.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {b.relationship} · {b.displayDate}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">{b.daysSinceLast}d ago</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <WishModal birthday={wishTarget} open={Boolean(wishTarget)} onClose={() => setWishTarget(null)} />
    </div>
  );
}
