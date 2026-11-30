import { useEffect, useRef, useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';
import { useApp } from '../lib/store';
import { Button } from '../components/ui';
import { tk, useI18n } from '../lib/i18n';

function tone(line: string) {
  if (/\[(ERROR|FATAL)\]|\/ERROR\]|Exception|Caused by/.test(line)) return 'text-rose-300';
  if (/\[WARN\]|\/WARN\]/.test(line)) return 'text-amber-300';
  if (line.startsWith('[Neo]')) return 'text-emerald-300';
  if (/^\s+at /.test(line)) return 'text-slate-500';
  return 'text-slate-300';
}

export function ConsolePage() {
  const { logs, clearLogs, game, notify } = useApp();
  const { t, tr } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [follow, setFollow] = useState(true);

  useEffect(() => {
    if (follow && ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [logs, follow]);

  return (
    <div className="fade flex h-full flex-col p-6">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">{t('nav.console')}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {t('con.subtitle')} ·{' '}
            <span className={game.state === 'running' ? 'text-emerald-300' : game.state === 'crashed' ? 'text-rose-300' : 'text-slate-300'}>
              {t(({ idle: 'con.idle', preparing: 'con.preparing', running: 'con.running', crashed: 'con.crashed' } as const)[game.state])}
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <label className="no-drag me-2 flex cursor-pointer items-center gap-2 text-xs text-slate-400">
            <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /> {t('con.autoscroll')}
          </label>
          <Button
            size="sm"
            onClick={() => {
              navigator.clipboard?.writeText(logs.map((l) => tr(l)).join('\n'));
              notify(tk('con.copied'), 'success');
            }}
          >
            <Copy className="h-3.5 w-3.5" /> {t('common.copy')}
          </Button>
          <Button size="sm" variant="danger" onClick={clearLogs}>
            <Trash2 className="h-3.5 w-3.5" /> {t('common.clear')}
          </Button>
        </div>
      </div>
      <div ref={ref} dir="ltr" className="selectable min-h-0 flex-1 overflow-auto rounded-2xl border border-white/[0.07] bg-black/40 p-4 font-mono text-[11.5px] leading-[1.55]">
        {logs.length === 0 ? (
          <div className="text-slate-600">{t('con.empty')}</div>
        ) : (
          logs.map((l, i) => (
            <div key={i} className={`whitespace-pre-wrap break-all ${tone(l)}`}>
              {tr(l)}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
