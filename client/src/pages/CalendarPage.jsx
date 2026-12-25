import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Download, CalendarDays } from 'lucide-react';
import { api } from '../services/api.js';
import { RELATIONSHIPS, MONTHS } from '../utils/constants.js';
import { formatCountdown } from '../utils/dates.js';
import { Button } from '../components/common/Button.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Select } from '../components/common/FormControls.jsx';
import { LoadingSpinner } from '../components/common/Feedback.jsx';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarPage() {
  const today = useMemo(() => new Date(), []);
  const [view, setView] = useState('month'); // month | week | year
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), today.getDate()));
  const [relationship, setRelationship] = useState('');
  const [rangeDays, setRangeDays] = useState(30);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const year = cursor.getFullYear();
  const month = cursor.getMonth(); // 0-indexed

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ year: String(year) });
      if (relationship) params.set('relationship', relationship);
      const res = await api.get(`/api/calendar/birthdays?${params.toString()}`);
      setItems(res.items || []);
    } finally {
      setLoading(false);
    }
  }, [year, relationship]);

  useEffect(() => {
    load();
  }, [load]);

  const byDate = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const key = item.calendarDate;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    }
    return map;
  }, [items]);

  const upcomingStrip = useMemo(
    () => items.filter((b) => b.daysUntil <= rangeDays).sort((a, b) => a.daysUntil - b.daysUntil),
    [items, rangeDays]
  );

  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const shiftPeriod = (dir) => {
    setCursor((prev) => {
      if (view === 'year') return new Date(prev.getFullYear() + dir, prev.getMonth(), 1);
      if (view === 'week') return new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + dir * 7);
      return new Date(prev.getFullYear(), prev.getMonth() + dir, 1);
    });
  };

  const monthCells = useMemo(() => {
    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDow; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso, events: byDate.get(iso) || [] });
    }
    return cells;
  }, [year, month, byDate]);

  const weekCells = useMemo(() => {
    const start = new Date(cursor);
    start.setDate(cursor.getDate() - cursor.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return {
        label: `${WEEKDAYS[i]} ${d.getDate()} ${MONTHS[d.getMonth()].label.slice(0, 3)}`,
        iso,
        events: byDate.get(iso) || [],
      };
    });
  }, [cursor, byDate]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Calendar</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Browse upcoming birthdays and export your calendar.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => api.download('/api/birthdays/export/csv', 'wishmate-birthdays.csv')}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => api.download('/api/birthdays/export/ics', 'wishmate-birthdays.ics')}>
            <CalendarDays className="h-4 w-4" />
            Export ICS
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="card-soft flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => shiftPeriod(-1)} aria-label="Previous">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), today.getDate()))}>
            Today
          </Button>
          <Button variant="secondary" size="sm" onClick={() => shiftPeriod(1)} aria-label="Next">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="ml-1 text-sm font-semibold text-slate-900 dark:text-white">
            {view === 'year' ? year : `${MONTHS[month].label} ${year}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 p-0.5 dark:border-slate-700">
            {['month', 'week', 'year'].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-lg px-3 py-1 text-xs font-medium capitalize transition ${
                  view === v
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <Select className="h-8.5 w-40 py-1 text-xs" value={relationship} onChange={(e) => setRelationship(e.target.value)}>
            <option value="">All relationships</option>
            {RELATIONSHIPS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </Select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : view === 'month' ? (
        <div className="card-soft overflow-x-auto p-3 sm:p-4">
          <div className="min-w-[600px]">
            <div className="mb-2 grid grid-cols-7 text-center text-xs font-semibold text-slate-500">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">{w}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {monthCells.map((cell, idx) =>
                cell ? (
                  <div
                    key={cell.iso}
                    className={`min-h-[82px] rounded-xl border p-1.5 ${
                      cell.iso === todayIso
                        ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/30'
                        : 'border-slate-100 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/30'
                    }`}
                  >
                    <div className={`text-xs font-medium ${cell.iso === todayIso ? 'text-brand-700 dark:text-brand-300' : 'text-slate-500'}`}>
                      {cell.day}
                    </div>
                    <div className="mt-1 space-y-1">
                      {cell.events.slice(0, 3).map((ev) => (
                        <Link
                          key={ev._id}
                          to={`/birthdays/${ev._id}`}
                          className="block truncate rounded-md bg-brand-600 px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-brand-700"
                        >
                          🎂 {ev.name}
                        </Link>
                      ))}
                      {cell.events.length > 3 && (
                        <p className="text-[10px] text-slate-500">+{cell.events.length - 3} more</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div key={`empty-${idx}`} className="min-h-[82px]" />
                )
              )}
            </div>
          </div>
        </div>
      ) : view === 'week' ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {weekCells.map((day) => (
            <div
              key={day.iso}
              className={`card-soft min-h-[120px] p-3 ${day.iso === todayIso ? 'ring-1 ring-brand-500' : ''}`}
            >
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{day.label}</p>
              <div className="mt-2 space-y-1.5">
                {day.events.length === 0 ? (
                  <p className="text-[11px] text-slate-400">No birthdays</p>
                ) : (
                  day.events.map((ev) => (
                    <Link
                      key={ev._id}
                      to={`/birthdays/${ev._id}`}
                      className="block rounded-lg bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700 dark:bg-brand-950/60 dark:text-brand-200"
                    >
                      🎂 {ev.name}
                    </Link>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MONTHS.map((m) => {
            const list = items.filter((b) => b.calendarMonth === m.value);
            return (
              <div key={m.value} className="card-soft p-4">
                <h2 className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">{m.label}</h2>
                {list.length === 0 ? (
                  <p className="text-xs text-slate-400">No birthdays</p>
                ) : (
                  <ul className="space-y-1.5">
                    {list.map((b) => (
                      <li key={b._id} className="flex items-center justify-between gap-2 text-xs">
                        <Link to={`/birthdays/${b._id}`} className="truncate font-medium text-slate-700 hover:text-brand-600 dark:text-slate-200">
                          {b.calendarDay} · {b.name}
                        </Link>
                        <span className="shrink-0 text-slate-400">{b.relationship}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Next 7 / 30 / 90 days strip */}
      <div className="card-soft space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Upcoming Birthdays</h2>
          <div className="flex gap-1.5">
            {[7, 30, 90].map((d) => (
              <Button key={d} variant={rangeDays === d ? 'primary' : 'secondary'} size="sm" onClick={() => setRangeDays(d)}>
                {d} days
              </Button>
            ))}
          </div>
        </div>
        {upcomingStrip.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No birthdays in the next {rangeDays} days.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingStrip.map((b) => (
              <Link
                key={b._id}
                to={`/birthdays/${b._id}`}
                className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2.5 text-sm hover:border-brand-200 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900 dark:text-white">{b.name}</p>
                  <p className="text-xs text-slate-500">{b.displayDate} · {b.relationship}</p>
                </div>
                <Badge tone={b.daysUntil === 0 ? 'brand' : 'neutral'}>{formatCountdown(b.daysUntil)}</Badge>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
