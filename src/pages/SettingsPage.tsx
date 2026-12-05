import { useEffect, useState } from 'react';
import { Copy, FileText, FolderOpen, Search, Wifi } from 'lucide-react';
import { useApp } from '../lib/store';
import { api } from '../lib/api';
import { Button, Card, Field, SectionTitle, Toggle, inputCls } from '../components/ui';
import type { NetDiagnosis, Settings } from '../lib/types';
import { LOCALES, systemLang, useI18n } from '../lib/i18n';

function TextSetting({ k, label, hint, placeholder, mono }: { k: 'javaPath' | 'jvmArgs' | 'msClientId'; label: string; hint?: string; placeholder?: string; mono?: boolean }) {
  const { settings, saveSettings } = useApp();
  const [v, setV] = useState(settings[k]);
  useEffect(() => setV(settings[k]), [settings, k]);
  return (
    <Field label={label} hint={hint}>
      <input value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v !== settings[k] && saveSettings({ [k]: v.trim() } as Partial<Settings>)} placeholder={placeholder} dir={v || k === 'jvmArgs' ? 'ltr' : undefined} className={`${inputCls} ${mono ? 'font-mono text-xs' : ''}`} />
    </Field>
  );
}

export function SettingsPage() {
  const app = useApp();
  const { t, tr, lang } = useI18n();
  const { settings, saveSettings, info } = app;
  const gb = (mb: number) => (mb / 1024).toLocaleString(lang, { maximumFractionDigits: 1 }) + ' ' + t('unit.GB');
  const sysName = LOCALES.find(([id]) => id === systemLang())?.[1] || 'English';
  const [java, setJava] = useState('');
  const [w, setW] = useState(String(settings.width || ''));
  const [h, setH] = useState(String(settings.height || ''));

  useEffect(() => {
    setW(String(settings.width || ''));
    setH(String(settings.height || ''));
  }, [settings.width, settings.height]);

  const [diag, setDiag] = useState<NetDiagnosis | null>(null);
  const [diagBusy, setDiagBusy] = useState(false);
  const runDiag = async () => {
    setDiagBusy(true);
    try {
      setDiag(await api.app.diagnoseNetwork());
    } catch (e) {
      app.notify((e as Error).message, 'error');
    } finally {
      setDiagBusy(false);
    }
  };
  const copyDiag = async () => {
    if (!diag) return;
    try {
      await navigator.clipboard.writeText(diag.report);
      app.notify(t('set.netCopied'), 'success');
    } catch (e) {
      app.notify((e as Error).message, 'error');
    }
  };

  const detect = async () => {
    const r = await api.java.detect();
    setJava(r.found ? t('set.javaFound', { text: r.text || r.bin || '', major: r.major ?? '?' }) : t('set.javaNotFound'));
  };

  return (
    <div className="fade h-full overflow-y-auto p-6">
      <h1 className="text-2xl font-semibold tracking-tight text-white">{t('nav.settings')}</h1>
      <p className="mt-1 text-sm text-slate-400">{t('set.autosave')}</p>

      <Card className="mt-4 max-w-5xl p-5"><SectionTitle>{t('set.langTitle')}</SectionTitle><Field label={t('set.lang')} hint={t('set.langHint')}><select value={settings.locale || 'auto'} onChange={(e) => saveSettings({ locale: e.target.value })} className={inputCls}>{LOCALES.map(([id, label]) => <option key={id} value={id} dir="auto">{id === 'auto' ? t('set.langAuto', { name: sysName }) : label}</option>)}</select></Field></Card>

      <div className="mt-5 grid max-w-5xl grid-cols-2 gap-4">
        <Card className="p-5">
          <SectionTitle>{t('set.memory')}</SectionTitle>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-slate-400">{t('set.ram')}</span>
            <span className="text-lg font-semibold text-white">{gb(settings.ramMb)}</span>
          </div>
          <input type="range" min={1024} max={16384} step={512} value={settings.ramMb} onChange={(e) => saveSettings({ ramMb: Number(e.target.value) })} className="mt-2 w-full" />
          <div className="mt-1 flex justify-between text-[10px] text-slate-600">
            <span>{gb(1024)}</span>
            <span>{gb(4096)}</span>
            <span>{gb(8192)}</span>
            <span>{gb(16384)}</span>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">{t('set.ramHint')}</p>
        </Card>

        <Card className="p-5">
          <SectionTitle>Java</SectionTitle>
          <TextSetting k="javaPath" label={t('set.javaPath')} placeholder={t('set.javaPathPh')} hint={t('set.javaPathHint')} mono />
          <div className="mt-3 flex items-center gap-2">
            <Button
              size="sm"
              onClick={async () => {
                const p = await api.java.pick();
                if (p) saveSettings({ javaPath: p });
              }}
            >
              <FolderOpen className="h-3.5 w-3.5" /> {t('set.pickFile')}
            </Button>
            <Button size="sm" variant="ghost" onClick={detect}>
              <Search className="h-3.5 w-3.5" /> {t('set.checkSystem')}
            </Button>
            {settings.javaPath && (
              <Button size="sm" variant="ghost" onClick={() => saveSettings({ javaPath: '' })}>
                {t('set.reset')}
              </Button>
            )}
          </div>
          {java && <div className="selectable mt-2 text-xs text-slate-400">{tr(java)}</div>}
        </Card>

        <Card className="p-5">
          <SectionTitle>{t('set.launch')}</SectionTitle>
          <Toggle checked={settings.hideOnLaunch} onChange={(v) => saveSettings({ hideOnLaunch: v })} label={t('set.hideOnLaunch')} hint={t('set.hideOnLaunchHint')} />
          <Toggle checked={settings.isolate} onChange={(v) => saveSettings({ isolate: v })} label={t('set.isolate')} hint={t('set.isolateHint')} />
          <Toggle checked={settings.fullscreen} onChange={(v) => saveSettings({ fullscreen: v })} label={t('set.fullscreen')} />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label={t('set.width')}>
              <input value={w} inputMode="numeric" placeholder={t('set.auto')} onChange={(e) => setW(e.target.value.replace(/\D/g, ''))} onBlur={() => saveSettings({ width: Number(w) || 0 })} className={inputCls} />
            </Field>
            <Field label={t('set.height')}>
              <input value={h} inputMode="numeric" placeholder={t('set.auto')} onChange={(e) => setH(e.target.value.replace(/\D/g, ''))} onBlur={() => saveSettings({ height: Number(h) || 0 })} className={inputCls} />
            </Field>
          </div>
        </Card>

        <Card className="p-5">
          <SectionTitle>{t('set.advanced')}</SectionTitle>
          <TextSetting k="jvmArgs" label={t('set.jvmArgs')} placeholder="-XX:+UseG1GC -XX:+UnlockExperimentalVMOptions" hint={t('set.jvmArgsHint')} mono />
          <div className="mt-3">
            <Field label={t('set.autoRefresh')} hint={t('set.autoRefreshHint')}>
              <select value={settings.autoRefreshMin} onChange={(e) => saveSettings({ autoRefreshMin: Number(e.target.value) })} className={inputCls}>
                {[2, 5, 10, 30, 60].map((m) => (
                  <option key={m} value={m}>
                    {t('set.everyMin', { n: m })}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        <Card className="col-span-2 p-5">
          <SectionTitle>{t('set.msTitle')}</SectionTitle>
          <TextSetting
            k="msClientId"
            label={t('set.msClientId')}
            placeholder={t('set.msClientIdPh')}
            hint={t('set.msClientIdHint')}
            mono
          />
        </Card>

        <Card className="col-span-2 p-5">
          <SectionTitle>{t('set.netTitle')}</SectionTitle>
          <p className="text-xs leading-relaxed text-slate-400">{t('set.netText')}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="primary" loading={diagBusy} onClick={runDiag}>
              {!diagBusy && <Wifi className="h-4 w-4" />} {diagBusy ? t('set.netRunning') : t('set.netRun')}
            </Button>
            {diag && (
              <Button onClick={copyDiag}>
                <Copy className="h-4 w-4" /> {t('set.netCopy')}
              </Button>
            )}
            <Button variant="ghost" onClick={() => api.shell.openLogs()}>
              <FileText className="h-4 w-4" /> {t('set.netOpenLog')}
            </Button>
          </div>
          {diag && (
            <div className="mt-4 space-y-3">
              <ul className="space-y-1.5">
                {diag.hints.map((h, i) => (
                  <li key={i} className={`whitespace-pre-line break-words rounded-lg border px-3 py-2 text-xs ${diag.ok && diag.hints.length === 1 ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200' : 'border-amber-400/20 bg-amber-400/10 text-amber-100'}`}>
                    {tr(h)}
                  </li>
                ))}
              </ul>
              <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
                {diag.results.map((r) => {
                  const good = r.chromium || r.node;
                  return (
                    <div key={r.name} className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${good ? 'border-white/[0.06] bg-white/[0.03] text-slate-300' : 'border-rose-500/25 bg-rose-500/10 text-rose-200'}`}>
                      <div className="truncate font-medium" dir="ltr">{r.name}</div>
                      <div className="mt-0.5 text-slate-500">{good ? t('net.diag.reachable') : t('net.diag.unreachable')}</div>
                    </div>
                  );
                })}
              </div>
              <details className="rounded-lg border border-white/[0.06] bg-black/20">
                <summary className="cursor-pointer px-3 py-2 text-xs text-slate-400">{t('set.netReport')}</summary>
                <pre dir="ltr" className="selectable max-h-72 overflow-auto whitespace-pre-wrap break-all px-3 pb-3 font-mono text-[10.5px] leading-relaxed text-slate-400">{diag.report}</pre>
              </details>
            </div>
          )}
        </Card>

        <Card className="col-span-2 flex items-center gap-4 p-5">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-white">
              Neo Launcher <span className="text-slate-500">v{info?.version}</span>
            </div>
            <div className="mt-0.5 text-xs text-slate-500">
              Electron {info?.electron} · {info?.platform}/{info?.arch}
            </div>
            <div className="selectable mt-1 truncate font-mono text-[11px] text-slate-500">{t('set.data')} <span dir="ltr">{tr(info?.root || '')}</span></div>
            {info?.exe && <div className="selectable mt-0.5 truncate font-mono text-[11px] text-slate-600" dir="ltr" title={info.exe}>{info.exe}</div>}
          </div>
          <Button onClick={() => api.shell.openRoot()}>
            <FolderOpen className="h-4 w-4" /> {t('set.openData')}
          </Button>
        </Card>
      </div>
    </div>
  );
}
