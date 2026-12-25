import { Cake } from 'lucide-react';

export function Logo({ className = '', showText = true }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight text-slate-900 dark:text-white ${className}`}>
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
        <Cake className="h-4.5 w-4.5" />
      </span>
      {showText && <span className="text-lg">WishMate</span>}
    </span>
  );
}
