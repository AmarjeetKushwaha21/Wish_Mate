import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Upload, Search, Cake, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { RELATIONSHIPS } from '../utils/constants.js';
import { Button } from '../components/common/Button.jsx';
import { Input, Select } from '../components/common/FormControls.jsx';
import { EmptyState, LoadingSpinner } from '../components/common/Feedback.jsx';
import { BirthdayCard } from '../components/birthdays/BirthdayCard.jsx';
import { WishModal } from '../components/birthdays/WishModal.jsx';

export function BirthdaysListPage() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [relationship, setRelationship] = useState('');
  const [sort, setSort] = useState('upcoming');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [wishTarget, setWishTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '12',
        sort,
      });
      if (search.trim()) params.set('search', search.trim());
      if (relationship) params.set('relationship', relationship);
      const res = await api.get(`/api/birthdays?${params.toString()}`);
      setItems(res.items || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast(err.message || 'Unable to load birthdays.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, relationship, sort, toast]);

  useEffect(() => {
    const timer = setTimeout(load, 200);
    return () => clearTimeout(timer);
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

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Birthdays</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {pagination.total} private contact{pagination.total === 1 ? '' : 's'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/birthdays/import">
            <Button variant="secondary" size="sm">
              <Upload className="h-4 w-4" />
              Import CSV
            </Button>
          </Link>
          <Link to="/birthdays/new">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add Birthday
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card-soft grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
          <Input
            className="pl-9"
            placeholder="Search name, notes..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
        </div>
        <Select
          value={relationship}
          onChange={(e) => {
            setPage(1);
            setRelationship(e.target.value);
          }}
        >
          <option value="">All relationships</option>
          {RELATIONSHIPS.map((rel) => (
            <option key={rel} value={rel}>
              {rel}
            </option>
          ))}
        </Select>
        <Select
          value={sort}
          onChange={(e) => {
            setPage(1);
            setSort(e.target.value);
          }}
        >
          <option value="upcoming">Sort: Soonest first</option>
          <option value="name">Sort: Name (A–Z)</option>
          <option value="month">Sort: Calendar month</option>
          <option value="recent">Sort: Recently added</option>
        </Select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Cake}
          title="No matching birthdays"
          description="Try clearing your filters or add a new birthday contact."
          action={
            <Link to="/birthdays/new">
              <Button>Add Birthday</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((b) => (
              <BirthdayCard key={b._id} birthday={b} onWish={setWishTarget} onDelete={handleDelete} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      )}

      <WishModal birthday={wishTarget} open={Boolean(wishTarget)} onClose={() => setWishTarget(null)} />
    </div>
  );
}
