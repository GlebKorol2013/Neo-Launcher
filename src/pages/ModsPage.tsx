import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FolderOpen, Package, Power, Search, Trash2, ExternalLink } from 'lucide-react';
import { useApp } from '../lib/store';
import { api } from '../lib/api';
import { Button, Card, Empty, LoaderBadge, SectionTitle, inputCls } from '../components/ui';
import { Dropdown } from '../components/Dropdown';
import type { ModFile, ModHit } from '../lib/types';
import type { Page } from '../App';
import { tk, useI18n } from '../lib/i18n';

const MODDED = ['fabric', 'forge', 'neoforge', 'quilt'];

export function ModsPage({ go }: { go: (p: Page) => void }) {
  const app = useApp();
  const { t, tr, lang, bytes } = useI18n();
  const modded = app.installed.filter((v) => MODDED.includes(v.loader));
  const current = modded.find((v) => v.id === app.settings.selectedVersion) || modded[0];
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<ModHit[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);
  const searchKey = useRef('');
  const [files, setFiles] = useState<ModFile[]>([]);
  const [busy, setBusy] = useState<string>('');

  const loadFiles = useCallback(async () => {
    if (!current) return;
    try {
      setFiles(await api.mods.list(current.id));
    } catch {
      setFiles([]);
    }
  }, [current]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  useEffect(() => {
    if (!current) return;
    let alive = true;
    searchKey.current = current.id + '\n' + query;
    setLoading(true);
    setError('');
    const timer = setTimeout(async () => {
      try {
        const r = await api.mods.search({ versionId: current.id, query });
        if (!alive) return;
        setHits(r.hits);
        setTotal(r.total);
      } catch (e) {
        if (alive) {
          setError((e as Error).message);
          setHits([]);
        }
      } finally {
        if (alive) setLoading(false);
      }
    }, query ? 350 : 0);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [current, query, retryTick]);

  const loadMore = async () => {
    if (!current || loadingMore || loading || hits.length >= total) return;
    setLoadingMore(true);
    const key = searchKey.current;
    try {
      const r = await api.mods.search({ versionId: current.id, query, offset: hits.length });
      if (key !== searchKey.current) return; // пока грузилось, поиск изменился
      setHits((prev) => [...prev, ...r.hits]);
      setTotal(r.total);
    } catch (e) {
      app.notify((e as Error).message, 'error');
    } finally {
      setLoadingMore(false);
    }
  };

  if (!modded.length) {
    return (
      <div className="fade h-full p-6">
        <h1 className="mb-5 text-2xl font-semibold tracking-tight text-white">{t('nav.mods')}</h1>
        <Empty
          icon={<Package className="h-8 w-8" />}
          title={t('mods.needLoader')}
          text={t('mods.needLoaderText')}
          action={<Button variant="primary" onClick={() => go('versions')}>{t('mods.toVersions')}</Button>}
        />
      </div>
    );
  }

  const install = async (h: ModHit) => {
    setBusy(h.id);
    try {
      const r = await api.mods.install({ versionId: current!.id, projectId: h.id });
      app.notify(tk('toast.installed', { id: r.join(', ') }), 'success');
      loadFiles();
    } catch (e) {
      app.notify((e as Error).message, 'error');
    }
    setBusy('');
  };

  return (
    <div className="fade grid h-full grid-cols-[minmax(0,1fr)_340px] gap-5 p-6">
      <div className="flex min-h-0 flex-col">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">{t('nav.mods')}</h1>
            <p className="mt-1 text-sm text-slate-400">{t('mods.subtitle')}</p>
          </div>
          <div className="flex items-center gap-2"><Button size="sm" variant="ghost" onClick={() => api.shell.openExternal(`https://www.curseforge.com/minecraft/search?class=mc-mods&search=${encodeURIComponent(query)}`)}><ExternalLink className="h-3.5 w-3.5"/> {t('mods.curseforge')}</Button><Dropdown
            className="w-72"
            value={current?.id || ''}
            onChange={(v) => app.saveSettings({ selectedVersion: v })}
            options={modded.map((v) => ({ value: v.id, label: v.id, sub: `Minecraft ${v.mc}`, right: <LoaderBadge loader={v.loader} /> }))}
          /></div>
        </div>
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('mods.searchPh', { mc: current?.mc || '', loader: current?.loader || '' })} className={`${inputCls} ps-9`} />
        </div>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pe-1">
          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              <div className="min-w-0 flex-1 whitespace-pre-line break-words">{tr(error)}</div>
              <Button size="sm" onClick={() => setRetryTick((n) => n + 1)} disabled={loading}>{t('common.retry')}</Button>
            </div>
          )}
          {loading && hits.length === 0 && Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-[72px] animate-pulse rounded-xl bg-white/[0.04]" />)}
          {hits.map((h) => (
            <Card key={h.id} className="flex items-center gap-3 p-3">
              {h.icon ? <img src={h.icon} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-black/30 object-cover" /> : <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white/5"><Package className="h-5 w-5 text-slate-500" /></div>}
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="truncate text-sm font-semibold text-white">{h.title}</span>
                  <span className="shrink-0 text-[11px] text-slate-500">{h.author}</span>
                </div>
                <div className="line-clamp-2 text-xs leading-snug text-slate-400">{h.description}</div>
              </div>
              <div className="shrink-0 text-end">
                <div className="mb-1.5 text-[10px] text-slate-500">{t('mods.downloads', { n: Intl.NumberFormat(lang, { notation: 'compact' }).format(h.downloads) })}</div>
                <Button size="sm" variant="primary" loading={busy === h.id} onClick={() => install(h)}>
                  {busy !== h.id && <Download className="h-3.5 w-3.5" />} {t('common.install')}
                </Button>
              </div>
            </Card>
          ))}
          {!loading && !error && hits.length === 0 && <div className="py-10 text-center text-sm text-slate-500">{t('common.nothingFound')}</div>}
          {total > hits.length && hits.length > 0 && (
            <div className="flex flex-col items-center gap-2 py-3">
              <Button onClick={loadMore} loading={loadingMore} disabled={loadingMore || loading}>
                {loadingMore ? t('common.loading') : t('common.loadMore')}
              </Button>
              <span className="text-[11px] text-slate-600">{t('common.shownOf', { a: hits.length, b: total })}</span>
            </div>
          )}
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
          {t('mods.installedMods', { n: files.length })}
        </SectionTitle>
        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
          {files.length === 0 && <p className="text-xs text-slate-500">{t('mods.emptyFolder')}</p>}
          {files.map((f) => (
            <div key={f.file} className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-black/20 px-2.5 py-2">
              <div className="min-w-0 flex-1">
                <div className={`truncate text-xs ${f.enabled ? 'text-slate-200' : 'text-slate-500 line-through'}`}>{f.file.replace(/\.disabled$/, '')}</div>
                <div className="text-[10px] text-slate-600">{bytes(f.size)}</div>
              </div>
              <button title={f.enabled ? t('mods.disable') : t('mods.enable')} className={`no-drag rounded-md p-1.5 hover:bg-white/10 ${f.enabled ? 'text-emerald-300' : 'text-slate-500'}`} onClick={async () => { await api.mods.toggle({ versionId: current!.id, file: f.file }); loadFiles(); }}>
                <Power className="h-3.5 w-3.5" />
              </button>
              <button title={t('common.delete')} className="no-drag rounded-md p-1.5 text-rose-300 hover:bg-rose-500/15" onClick={async () => { await api.mods.remove({ versionId: current!.id, file: f.file }); loadFiles(); }}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
