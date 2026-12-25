import { Link } from 'react-router-dom';
import { Eye, Pencil, MessageCircle, Trash2, Bell } from 'lucide-react';
import { Badge } from '../common/Badge.jsx';
import { formatCountdown, getInitials } from '../../utils/dates.js';

export function BirthdayCard({ birthday, onWish, onDelete }) {
  const isToday = birthday.daysUntil === 0;
  const activeReminders = (birthday.reminders || []).filter((r) => r.enabled).length;

  return (
    <div
      className={`card-soft flex flex-col gap-4 p-4 transition hover:border-brand-200 dark:hover:border-brand-800 ${
        isToday ? 'ring-1 ring-brand-300 dark:ring-brand-700' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        {birthday.photo ? (
          <img
            src={birthday.photo}
            alt={birthday.name}
            className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
          />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700 dark:bg-brand-950/70 dark:text-brand-300">
            {getInitials(birthday.name)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link
              to={`/birthdays/${birthday._id}`}
              className="truncate text-base font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
            >
              {birthday.name}
            </Link>
            <Badge tone={isToday ? 'brand' : birthday.daysUntil === 1 ? 'info' : 'neutral'}>
              {formatCountdown(birthday.daysUntil)}
            </Badge>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300">{birthday.relationship}</span>
            <span>•</span>
            <span>🎂 {birthday.displayDate}</span>
            {birthday.turningAge !== null && (
              <>
                <span>•</span>
                <span>Turns {birthday.turningAge}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Bell className="h-3.5 w-3.5 text-brand-500" />
          {birthday.remindersEnabled ? `${activeReminders} reminder${activeReminders === 1 ? '' : 's'}` : 'Paused'}
        </span>

        <div className="flex items-center gap-1">
          <Link
            to={`/birthdays/${birthday._id}`}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            title="View details"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">View</span>
          </Link>
          <Link
            to={`/birthdays/${birthday._id}/edit`}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Edit birthday"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Link>
          {onWish && (
            <button
              type="button"
              onClick={() => onWish(birthday)}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-brand-50 px-2.5 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:bg-brand-950/60 dark:text-brand-300 dark:hover:bg-brand-900/60"
              title="Open manual birthday wish composer"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Wish
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(birthday)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
              title="Delete birthday"
              aria-label={`Delete ${birthday.name}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
