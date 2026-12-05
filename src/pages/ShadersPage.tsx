import { useCallback, useEffect, useState } from 'react';
import { Download, ExternalLink, FolderOpen, Package, Search, Trash2 } from 'lucide-react';
import { useApp } from '../lib/store';
import { api } from '../lib/api';
import { Button, Card, Empty, LoaderBadge, ProgressBar, SectionTitle, inputCls } from '../components/ui';
import { Dropdown } from '../components/Dropdown';
import type { ModHit, ShaderFile, ShaderProgress } from '../lib/types';
import type { Page } from '../App';
import { tk, useI18n } from '../lib/i18n';

const MODDED = ['fabric', 'forge', 'neoforge', 'quilt'];

export function ShadersPage({ go }: { go: (p: Page) => void }) {
  const app = useApp();
  const { t, tr, lang, bytes } = useI18n();
  const versions = app.installed.filter((v) => MODDED.includes(v.loader));
  const current = versions.find((v) => v.id === app.settings.selectedVersion) || versions[0];
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<ModHit[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState('');
  const [prog, setProg] = useState<ShaderProgress | null>(null);
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);
  const [files, setFiles] = useState<ShaderFile[]>([]);

  const loadFiles = useCallback(async () => {
    if (!current) return;
    try {
      setFiles(await api.shaders.list(current.id));
    } catch {
      setFiles([]);
    }
  }, [current]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  useEffect(() => api.shaders.onProgress((p) => setProg(p)), []);

  useEffect(() => {
    if (!current) return;
    let alive = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const r = await api.shaders.search({ versionId: current.id, query });
        if (alive) {
          setHits(r.hits);
          setTotal(r.total);
        }
      } catch (e) {
        if (alive) {
          setError((e as Error).message);
          setHits([]);
        }
      } finally {
        if (alive) setLoading(false);
      }
    }, query ? 300 : 0);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [current, query, retryTick]);

  const install = async (h: ModHit) => {
    if (!current) return;
    setBusy(h.id);
    setProg({ projectId: h.id, stage: 'resolve', percent: 0 });
    try {
      const r = await api.shaders.install({ versionId: current.id, projectId: h.id });
      app.notify(tk('sh.installed', { name: r.file }), 'success');
      loadFiles();
    } catch (e) {
      app.notify((e as Error).message, 'error');
    } finally {
      setBusy('');
      setProg(null);
    }
  };

  const remove = async (file: string) => {
    if (!current) return;
    try {
      setFiles(await api.shaders.remove({ versionId: current.id, file }));
    } catch (e) {
      app.notify((e as Error).message, 'error');
    }
  };

  if (!versions.length)
    return (
      <div className="fade h-full p-6">
        <h1 className="mb-2 text-2xl font-semibold text-white">{t('nav.shaders')}</h1>
        <Empty
          icon={<Package className="h-8 w-8" />}
          title={t('mods.needLoader')}
          text={t('sh.needLoaderText')}
          action={<Button variant="primary" onClick={() => go('versions')}>{t('mods.toVersions')}</Button>}
        />
      </div>
    );

  const stageText = (p: ShaderProgress) =>
    p.stage === 'download' ? t('sh.stage.download', { n: Math.round(p.percent * 100) }) : t(('sh.stage.' + p.stage) as 'sh.stage.resolve');

  return (
    <div className="fade grid h-full grid-cols-[minmax(0,1fr)_320px] gap-5 p-6">
      <div className="flex min-h-0 flex-col">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">{t('nav.shaders')}</h1>
            <p className="mt-1 text-sm text-slate-400">{t('sh.subtitle')}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => api.shell.openExternal(`https://www.curseforge.com/minecraft/search?class=shaders&search=${encodeURIComponent(query)}`)}>
              <ExternalLink className="h-3.5 w-3.5" /> {t('mods.curseforge')}
            </Button>
            <Dropdown
              className="w-72"
              value={current?.id || ''}
              onChange={(v) => app.saveSettings({ selectedVersion: v })}
              options={versions.map((v) => ({ value: v.id, label: v.id, sub: `Minecraft ${v.mc}`, right: <LoaderBadge loader={v.loader} /> }))}
            />
          </div>
        </div>
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('sh.searchPh', { mc: current?.mc || '' })} className={`${inputCls} ps-9`} />
        </div>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pe-1">
          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              <div className="min-w-0 flex-1 whitespace-pre-line break-words">{tr(error)}</div>
              <Button size="sm" onClick={() => setRetryTick((n) => n + 1)} disabled={loading}>{t('common.retry')}</Button>
            </div>
          )}
          {loading && hits.length === 0 && Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-[72px] animate-pulse rounded-xl bg-white/[0.04]" />)}
          {hits.map((h) => (
            <Card key={h.id} className="p-3">
              <div className="flex items-center gap-3">
                {h.icon ? (
                  <img src={h.icon} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-black/30 object-cover" />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white/5">
                    <Package className="h-5 w-5 text-slate-500" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="truncate text-sm font-semibold text-white">{h.title}</span>
                    <span className="shrink-0 text-[11px] text-slate-500">{h.author}</span>
                  </div>
                  <div className="line-clamp-2 text-xs leading-snug text-slate-400">{h.description}</div>
                </div>
                <div className="shrink-0 text-end">
                  <div className="mb-1.5 text-[10px] text-slate-500">{t('mods.downloads', { n: Intl.NumberFormat(lang, { notation: 'compact' }).format(h.downloads) })}</div>
                  <Button size="sm" variant="primary" loading={busy === h.id} disabled={!!busy && busy !== h.id} onClick={() => install(h)}>
                    {busy !== h.id && <Download className="h-3.5 w-3.5" />} {t('common.install')}
                  </Button>
                </div>
              </div>
              {busy === h.id && prog && prog.projectId === h.id && (
                <div className="mt-2.5">
                  <ProgressBar value={Math.round(prog.percent * 100)} indeterminate={prog.stage === 'resolve'} />
                  <div className="mt-1 text-[11px] text-slate-400">{stageText(prog)}</div>
                </div>
              )}
            </Card>
          ))}
          {!loading && !error && !hits.length && <div className="py-10 text-center text-sm text-slate-500">{t('common.nothingFound')}</div>}
          {total > hits.length && hits.length > 0 && <div className="py-3 text-center text-xs text-slate-500">{t('sh.shownRefine', { a: hits.length, b: total })}</div>}
        </div>
      </div>

      <Card className="flex min-h-0 flex-col p-4">
        <SectionTitle
          right={
            <button className="no-drag text-slate-400 hover:text-white" title={t('mods.openGameFolder')} onClick={() => current && api.shell.openInstance(current.id)}>
              <FolderOpen className="h-4 w-4" />
            </button>
          }
        >
          {t('sh.installedList', { n: files.length })}
        </SectionTitle>
        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
          {files.length === 0 && <p className="text-xs text-slate-500">{t('sh.emptyFolder')}</p>}
          {files.map((f) => (
            <div key={f.file} className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-black/20 px-2.5 py-2">
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs text-slate-200">{f.file}</div>
                <div className="text-[10px] text-slate-600">{bytes(f.size)}</div>
              </div>
              <button title={t('common.delete')} className="no-drag rounded-md p-1.5 text-rose-300 hover:bg-rose-500/15" onClick={() => remove(f.file)}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">{t('sh.irisHint')}</p>
      </Card>
    </div>
  );
}
