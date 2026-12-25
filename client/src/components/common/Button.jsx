import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-brand-600 text-white hover:bg-brand-700 border border-transparent shadow-xs disabled:opacity-60',
  secondary:
    'bg-white text-slate-800 border border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700 disabled:opacity-60',
  subtle:
    'bg-brand-50 text-brand-700 border border-brand-100 hover:bg-brand-100 dark:bg-brand-950/50 dark:text-brand-200 dark:border-brand-900/60 dark:hover:bg-brand-900/60 disabled:opacity-60',
  ghost:
    'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white disabled:opacity-60',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 border border-transparent shadow-xs disabled:opacity-60',
};

const SIZES = {
  sm: 'h-8.5 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11.5 px-6 text-sm rounded-xl gap-2',
};

export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    className = '',
    type = 'button',
    children,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition focus-visible:outline-2 focus-visible:outline-brand-600 cursor-pointer disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
});
