'use client';

import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';
import { X } from 'lucide-react';

const selectCls =
  'w-full h-10 px-3 rounded-lg text-sm bg-white border border-black/[0.12] focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-navy-900/40 transition-colors duration-150';

const inputCls =
  'w-full h-10 px-3 rounded-lg text-sm bg-white border border-black/[0.12] focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-navy-900/40 transition-colors duration-150';

const textareaCls =
  'w-full px-3 py-2 rounded-lg text-sm bg-white border border-black/[0.12] focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-navy-900/40 transition-colors duration-150 resize-y min-h-[88px]';

type Accent = 'coupon' | 'sale' | 'promotion' | 'product';

/** Scroll works; scrollbar hidden (modal + inner lists). */
export const hideScrollbarCls =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden';

const accentBar: Record<Accent, string> = {
  coupon: 'border-t-emerald-600',
  sale: 'border-t-navy-900',
  promotion: 'border-t-brand-500',
  product: 'border-t-brand-500',
};

interface AdminOfferModalProps {
  accent?: Accent;
  eyebrow: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
  maxWidth?: 'xl' | '2xl' | '3xl' | '4xl';
  footerClassName?: string;
}

export function AdminOfferModal({
  accent = 'sale',
  eyebrow,
  title,
  subtitle,
  onClose,
  children,
  footer,
  maxWidth = '2xl',
  footerClassName,
}: AdminOfferModalProps) {
  const maxWidthCls =
    maxWidth === 'xl' ? 'sm:max-w-xl'
    : maxWidth === '3xl' ? 'sm:max-w-3xl'
    : maxWidth === '4xl' ? 'sm:max-w-4xl'
    : 'sm:max-w-2xl';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy-900/40 p-0 sm:items-center sm:p-4">
      <div
        className={cn(
          'flex max-h-[94vh] w-full flex-col overflow-hidden',
          'rounded-t-2xl sm:rounded-xl',
          'border border-t-2 border-black/[0.08] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.08)]',
          accentBar[accent],
          maxWidthCls,
        )}
      >
        <div
          className="flex shrink-0 items-start justify-between gap-3 border-b border-black/[0.08] bg-white px-5 py-4"
        >
          <div className="min-w-0">
            <p className="text-xs font-medium text-zinc-500">
              {eyebrow}
            </p>
            <h2 className="mt-0.5 truncate font-serif text-lg font-medium text-navy-900 sm:text-xl">{title}</h2>
            {subtitle ? (
              <p className="mt-1 max-w-md text-xs leading-5 text-zinc-500">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-1.5 text-zinc-400 transition-colors duration-150 hover:bg-stone-100 hover:text-navy-900"
            aria-label="Close"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div
          className={cn(
            'min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5',
            hideScrollbarCls,
          )}
        >
          {children}
        </div>

        <div className={cn('flex shrink-0 gap-2.5 border-t border-black/[0.08] bg-stone-50/70 p-4 sm:px-5', footerClassName)}>
          {footer}
        </div>
      </div>
    </div>
  );
}

interface AdminOfferSectionProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  children: React.ReactNode;
  variant?: 'default' | 'muted' | 'highlight';
}

export function AdminOfferSection({
  title,
  description,
  icon: Icon,
  action,
  children,
  variant = 'default',
}: AdminOfferSectionProps) {
  return (
    <section
      className={cn(
        'space-y-3 rounded-xl border p-4',
        variant === 'default' && 'border-black/[0.08] bg-white',
        variant === 'muted' && 'border-black/[0.06] bg-stone-50/70',
        variant === 'highlight' && 'border-brand-200/80 bg-brand-50/30',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          {Icon ? (
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" strokeWidth={1.5} />
          ) : null}
          <div className="min-w-0">
            <p className="text-sm font-medium text-navy-900">{title}</p>
            {description ? (
              <p className="mt-0.5 text-xs leading-5 text-zinc-500">{description}</p>
            ) : null}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

interface AdminOfferFieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}

export function AdminOfferField({ label, required, hint, children, className }: AdminOfferFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label className="block text-xs font-medium text-zinc-600">
        {label}
        {required ? <span className="ml-0.5 text-brand-700">*</span> : null}
      </label>
      {children}
      {hint ? <p className="text-xs leading-4 text-zinc-500">{hint}</p> : null}
    </div>
  );
}

export function AdminOfferSelect({
  value,
  onChange,
  children,
  className,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <select value={value} onChange={onChange} className={cn(selectCls, className)}>
      {children}
    </select>
  );
}

export function AdminOfferDateTime({
  value,
  onChange,
  required,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
}) {
  return (
    <input
      type="datetime-local"
      value={value}
      onChange={onChange}
      required={required}
      className={inputCls}
    />
  );
}

export function AdminOfferTextarea({
  value,
  onChange,
  placeholder,
  rows = 4,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={onChange}
      rows={rows}
      placeholder={placeholder}
      className={textareaCls}
    />
  );
}

interface ToggleCardOption {
  value: string | boolean;
  title: string;
  description: string;
}

export function AdminOfferToggleCards<T extends string | boolean>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: ToggleCardOption[];
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {options.map((opt) => {
        const selected = value === opt.value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => onChange(opt.value as T)}
            className={cn(
              'text-left rounded-xl border px-3.5 py-3 transition-colors',
              selected
                ? 'border-brand-600/40 bg-brand-50/50 ring-2 ring-brand-500/20 shadow-sm'
                : 'border-gray-200/80 bg-white/60 hover:border-gray-300 hover:bg-white',
            )}
          >
            <p className="text-sm font-semibold text-gray-900">{opt.title}</p>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">{opt.description}</p>
          </button>
        );
      })}
    </div>
  );
}

export function AdminOfferSwitch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex items-start gap-3 cursor-pointer group">
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only peer"
        />
        <span className="block h-6 w-11 rounded-full bg-gray-200 peer-checked:bg-brand-600 transition-colors" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5" />
      </span>
      <span className="min-w-0">
        <span className="text-sm font-medium text-gray-800 group-hover:text-gray-900">{label}</span>
        {description ? (
          <span className="block text-xs text-gray-500 mt-0.5 leading-relaxed">{description}</span>
        ) : null}
      </span>
    </label>
  );
}

export function AdminOfferPresetPills({
  options,
  selected,
  onSelect,
}: {
  options: Array<{ key: string; label: string }>;
  selected: string;
  onSelect: (key: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt.key}
          type="button"
          onClick={() => onSelect(opt.key)}
          className={cn(
            'text-xs px-3 py-1.5 rounded-full border font-medium transition-colors',
            selected === opt.key
              ? 'border-brand-700 bg-brand-700 text-white shadow-sm'
              : 'border-gray-200 bg-white/70 text-gray-700 hover:border-brand-300 hover:text-brand-800',
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function AdminOfferInfoBox({
  children,
  tone = 'amber',
}: {
  children: React.ReactNode;
  tone?: 'amber' | 'blue' | 'emerald';
}) {
  const tones = {
    amber: 'border-amber-200/80 bg-amber-50/80 text-amber-950',
    blue: 'border-blue-200/80 bg-blue-50/80 text-blue-950',
    emerald: 'border-emerald-200/80 bg-emerald-50/80 text-emerald-950',
  };
  return (
    <div className={cn('rounded-xl border px-3.5 py-3 text-xs leading-relaxed', tones[tone])}>
      {children}
    </div>
  );
}

export const adminOfferInputCls = inputCls;
export const adminOfferTextareaCls = textareaCls;
export const adminOfferSelectCls = selectCls;
