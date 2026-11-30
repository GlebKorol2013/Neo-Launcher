import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../utils/cn';
import { useI18n } from '../lib/i18n';

export interface Option<T extends string> {
  value: T;
  label: ReactNode;
  sub?: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
}

interface Props<T extends string> {
  value: T | '';
  onChange: (v: T) => void;
  options: Option<T>[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  up?: boolean;
}

export function Dropdown<T extends string>({ value, onChange, options, placeholder, className, disabled, up }: Props<T>) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ left: number; top: number; width: number; maxHeight: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as Element)?.closest?.('[data-neo-dropdown-menu]')) setOpen(false);
    };
    const reposition = () => {
      const el = ref.current?.querySelector('button');
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const roomBelow = window.innerHeight - rect.bottom - 12;
      const roomAbove = rect.top - 12;
      const maxHeight = Math.max(100, Math.min(288, up ? roomAbove : (roomBelow >= 180 || roomBelow >= roomAbove ? roomBelow : roomAbove)));
      const top = up || (roomBelow < 180 && roomAbove > roomBelow) ? Math.max(8, rect.top - maxHeight - 6) : rect.bottom + 6;
      setMenuPos({ left: rect.left, top, width: rect.width, maxHeight });
    };
    reposition();
    window.addEventListener('mousedown', h);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => { window.removeEventListener('mousedown', h); window.removeEventListener('resize', reposition); window.removeEventListener('scroll', reposition, true); };
  }, [open, up]);

  const cur = options.find((o) => o.value === value);
  return (
    <div ref={ref} className={cn('no-drag relative', open && 'z-50', className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={(e) => {
          if (!open) {
            const rect = e.currentTarget.getBoundingClientRect();
            const roomBelow = window.innerHeight - rect.bottom - 12;
            const roomAbove = rect.top - 12;
            const maxHeight = Math.max(100, Math.min(288, up ? roomAbove : (roomBelow >= 180 || roomBelow >= roomAbove ? roomBelow : roomAbove)));
            const top = up || (roomBelow < 180 && roomAbove > roomBelow) ? Math.max(8, rect.top - maxHeight - 6) : rect.bottom + 6;
            setMenuPos({ left: rect.left, top, width: rect.width, maxHeight });
          }
          setOpen((o) => !o);
        }}
        className="flex h-12 w-full items-center gap-3 rounded-xl border border-white/[0.09] bg-black/30 px-3 text-start transition hover:border-white/20 disabled:opacity-50"
      >
        {cur?.left}
        <span className="min-w-0 flex-1">
          {cur ? (
            <>
              <span className="block truncate text-sm text-slate-100">{cur.label}</span>
              {cur.sub && <span className="block truncate text-[11px] text-slate-500">{cur.sub}</span>}
            </>
          ) : (
            <span className="text-sm text-slate-500">{placeholder ?? t('dd.choose')}</span>
          )}
        </span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-500 transition', open && 'rotate-180')} />
      </button>
      {open && menuPos && createPortal(
        <div data-neo-dropdown-menu style={{ position: 'fixed', left: menuPos.left, top: menuPos.top, width: menuPos.width, maxHeight: menuPos.maxHeight, zIndex: 10000 }} className="pop overflow-y-auto rounded-xl border border-white/10 bg-[#121622] p-1 shadow-2xl">
          {options.length === 0 && <div className="px-3 py-3 text-xs text-slate-500">{t('dd.empty')}</div>}
          {options.map((o) => (
            <button key={o.value} type="button" onClick={() => { onChange(o.value); setOpen(false); }} className={cn('flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-start transition hover:bg-white/[0.07]', o.value === value && 'bg-white/[0.05]')}>
              {o.left}
              <span className="min-w-0 flex-1"><span className="block truncate text-sm text-slate-100">{o.label}</span>{o.sub && <span className="block truncate text-[11px] text-slate-500">{o.sub}</span>}</span>
              {o.right}{o.value === value && <Check className="h-4 w-4 text-emerald-300" />}
            </button>
          ))}
        </div>, document.body
      )}
    </div>
  );
}
