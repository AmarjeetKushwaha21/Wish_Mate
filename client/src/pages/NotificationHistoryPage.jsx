import { useCallback, useEffect, useState } from 'react';
import { Bell, RefreshCw } from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { formatShortDateTime } from '../utils/dates.js';
import { Button } from '../components/common/Button.jsx';
import { Input, Select } from '../components/common/FormControls.jsx';
import { EmptyState, LoadingSpinner } from '../components/common/Feedback.jsx';
import { StatusBadge } from '../components/notifications/StatusBadge.jsx';

export function NotificationHistoryPage() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [filters, setFilters] = useState({ channel: '', status: '', search: '' });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.channel) params.set('channel', filters.channel);
      if (filters.status) params.set('status', filters.status);
      if (filters.search.trim()) params.set('search', filters.search.trim());
      const res = await api.get(`/api/reminders?${params.toString()}`);
      setItems(res.items || []);
    } catch (err) {
      toast(err.message || 'Unable to load history.', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const handleRetry = async (log) => {
    try {
      await api.post(`/api/reminders/${log.jobId || log._id}/retry`);
      toast('Retry triggered.', 'success');
      load();
    } catch (err) {
      toast(err.message || 'Cannot retry this notification.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Notification History</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Delivery records for your personal Email and WhatsApp reminders.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="card-soft grid gap-3 p-4 sm:grid-cols-3">
        <Input
          placeholder="Search contact name..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <Select value={filters.channel} onChange={(e) => setFilters({ ...filters, channel: e.target.value })}>
          <option value="">All channels</option>
          <option value="email">Email</option>
          <option value="whatsapp">WhatsApp</option>
        </Select>
        <Select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All statuses</option>
          <option value="sent">Sent</option>
          <option value="delivered">Delivered</option>
          <option value="read">Read</option>
          <option value="failed">Failed</option>
          <option value="skipped">Skipped</option>
          <option value="deferred">Deferred</option>
          <option value="unknown_outcome">Unknown outcome</option>
        </Select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications recorded yet"
          description="When WishMate sends or simulates a reminder or test alert, it will appear here."
        />
      ) : (
        <div className="card-soft overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40">
              <tr>
                <th className="px-4 py-3 font-medium">Contact / Type</th>
                <th className="px-4 py-3 font-medium">Channel</th>
                <th className="px-4 py-3 font-medium">Attempted</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Details</th>
                <th className="px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((log) => (
                <tr key={log._id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900 dark:text-white">
                      {log.birthdayName || (log.type === 'test' ? 'Test Notification' : 'Account Email')}
                    </p>
                    <p className="text-xs text-slate-500">{log.recipientMasked || '—'}</p>
                  </td>
                  <td className="px-4 py-3 capitalize text-slate-700 dark:text-slate-300">{log.channel}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatShortDateTime(log.attemptedAt || log.createdAt)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={log.status} simulated={log.simulated} />
                  </td>
                  <td className="max-w-[240px] px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                    {log.safeError || (log.providerMessageId ? `ID: ${log.providerMessageId.slice(0, 18)}...` : '—')}
                  </td>
                  <td className="px-4 py-3">
                    {['failed', 'deferred'].includes(log.status) && log.jobId && (
                      <Button variant="secondary" size="sm" onClick={() => handleRetry(log)}>
                        Retry
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
