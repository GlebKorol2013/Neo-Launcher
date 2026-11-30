import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { cn } from '../utils/cn';
import type { Loader } from '../lib/types';
import { useI18n } from '../lib/i18n';

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'soft' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
};

export function Button({ variant = 'soft', size = 'md', loading, className, children, disabled, ...rest }: BtnProps) {
  const sizes = { sm: 'h-8 px-3 text-xs gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-14 px-8 text-base gap-2.5' };
  const variants = {
    primary: 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-semibold shadow-[0_0_28px_-6px_rgba(52,240,176,0.7)] hover:brightness-110 active:brightness-95',
    soft: 'bg-white/[0.06] hover:bg-white/[0.1] text-slate-100 border border-white/[0.08]',
    ghost: 'hover:bg-white/[0.07] text-slate-300',
    danger: 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20',
  };
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        'no-drag inline-flex items-center justify-center rounded-xl font-medium transition-all select-none disabled:opacity-50 disabled:pointer-events-none',
        sizes[size],
        variants[variant],
        className
      )}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-2xl border border-white/[0.07] bg-white/[0.03] backdrop-blur-sm', className)}>{children}</div>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">{children}</h3>
      {right}
    </div>
  );
}

export const LOADER_META: Record<Loader, { label: string; cls: string }> = {
  vanilla: { label: 'Vanilla', cls: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/20' },
  fabric: { label: 'Fabric', cls: 'bg-amber-300/10 text-amber-200 border-amber-300/20' },
  forge: { label: 'Forge', cls: 'bg-orange-400/10 text-orange-300 border-orange-400/20' },
  neoforge: { label: 'NeoForge', cls: 'bg-rose-400/10 text-rose-300 border-rose-400/20' },
  optifine: { label: 'OptiFine', cls: 'bg-sky-400/10 text-sky-300 border-sky-400/20' },
  quilt: { label: 'Quilt', cls: 'bg-violet-400/10 text-violet-300 border-violet-400/20' },
};

export function LoaderBadge({ loader }: { loader: Loader }) {
  const m = LOADER_META[loader] || LOADER_META.vanilla;
  return <span className={cn('inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide', m.cls)}>{m.label}</span>;
}

export function Badge({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'green' | 'amber' | 'violet' | 'rose' }) {
  const tones = {
    slate: 'bg-white/[0.06] text-slate-300 border-white/10',
    green: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/25',
    amber: 'bg-amber-400/10 text-amber-300 border-amber-400/25',
    violet: 'bg-violet-400/10 text-violet-300 border-violet-400/25',
    rose: 'bg-rose-400/10 text-rose-300 border-rose-400/25',
  };
  return <span className={cn('inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide', tones[tone])}>{children}</span>;
}

export function ProgressBar({ value, indeterminate, className }: { value: number; indeterminate?: boolean; className?: string }) {
  return (
    <div className={cn('relative h-2 w-full overflow-hidden rounded-full bg-white/[0.07]', className)}>
      <div
        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-[width] duration-200"
        style={{ width: `${indeterminate ? 100 : Math.max(2, value)}%` }}
      />
      <div className="shimmer absolute inset-0" />
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="no-drag flex w-full items-center justify-between gap-4 rounded-xl px-1 py-2 text-start">
      <span>
        <span className="block text-sm text-slate-200">{label}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
      <span dir="ltr" className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', checked ? 'bg-emerald-400' : 'bg-white/15')}>
        <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </span>
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-slate-400">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] leading-snug text-slate-500">{hint}</span>}
    </label>
  );
}

export const inputCls =
  'no-drag h-10 w-full rounded-xl border border-white/[0.09] bg-black/30 px-3 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/15';

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fade fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm" onMouseDown={onClose}>
      <div
        className={cn('pop no-drag max-h-[85vh] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0f121b] shadow-2xl', wide ? 'max-w-3xl' : 'max-w-md')}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[calc(85vh-56px)] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center">
      <div className="text-slate-500">{icon}</div>
      <div className="text-sm font-medium text-slate-200">{title}</div>
      {text && <div className="max-w-sm text-xs text-slate-500">{text}</div>}
      {action}
    </div>
  );
}

export function Toasts({ toasts, onClose }: { toasts: { id: number; kind: string; text: string }[]; onClose: (id: number) => void }) {
  const { tr } = useI18n();
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-80 flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          onClick={() => onClose(t.id)}
          className={cn(
            'pop pointer-events-auto flex cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs shadow-xl backdrop-blur',
            t.kind === 'error' ? 'border-rose-500/30 bg-rose-950/80 text-rose-100' : t.kind === 'success' ? 'border-emerald-400/30 bg-emerald-950/80 text-emerald-50' : 'border-white/10 bg-slate-900/90 text-slate-100'
          )}
        >
          {t.kind === 'success' && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />}
          <span className="whitespace-pre-line break-words leading-snug">{tr(t.text)}</span>
        </div>
      ))}
    </div>
  );
}
