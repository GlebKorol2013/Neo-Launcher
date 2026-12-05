import { useEffect, useMemo, useState } from 'react';
import { Check, Download, FolderOpen, HardDrive, Package, Play, RefreshCw, Search, Trash2, TriangleAlert } from 'lucide-react';
import { useApp } from '../lib/store';
import { api } from '../lib/api';
import { Badge, Button, Card, Empty, LoaderBadge, Modal, ProgressBar } from '../components/ui';
import { cn } from '../utils/cn';
import type { InstallRequest, Loader, VanillaType } from '../lib/types';
import type { Page } from '../App';
import { tk, useI18n, type Key } from '../lib/i18n';

type Tab = 'installed' | 'vanilla' | 'fabric' | 'forge' | 'neoforge' | 'optifine';

const TABS: { id: Tab; label: string }[] = [
  { id: 'installed', label: 'ver.tab.installed' },
  { id: 'vanilla', label: 'Vanilla' },
  { id: 'fabric', label: 'Fabric' },
  { id: 'forge', label: 'Forge' },
  { id: 'neoforge', label: 'NeoForge' },
  { id: 'optifine', label: 'OptiFine' },
];

const TYPE_LABEL: Record<VanillaType, Key> = { release: 'ver.type.release', snapshot: 'ver.type.snapshot', old_beta: 'ver.type.beta', old_alpha: 'ver.type.alpha' };
const MODDED: Loader[] = ['fabric', 'forge', 'neoforge', 'quilt'];

export function VersionsPage({ go }: { go: (p: Page) => void }) {
  const app = useApp();
  const { t: tt, tr, num } = useI18n();
  const [tab, setTab] = useState<Tab>('vanilla');
  return (
    <div className="fade flex h-full flex-col p-6">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">{tt('nav.versions')}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {app.catalog ? (
              <>
                {tt('ver.catalogUpdated')} <TimeAgo ts={app.catalog.updatedAt} /> · {tt('ver.mcCount', { n: num(app.catalog.vanilla.versions.length) })}
              </>
            ) : (
              tt('ver.catalogLoading')
            )}
          </p>
        </div>
        <Button onClick={() => app.refreshCatalog(true)} loading={app.catalogLoading}>
          {!app.catalogLoading && <RefreshCw className="h-4 w-4" />} {tt('ver.refreshList')}
        </Button>
      </div>

      {app.catalogError && (
        <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2 text-xs text-amber-200">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="selectable">{tt('ver.sourcesDown', { list: tr(app.catalogError) })}</span>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-1 rounded-xl border border-white/[0.07] bg-black/20 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'no-drag min-w-0 flex-1 rounded-lg px-3 py-2 text-sm font-medium transition',
              tab === t.id ? 'bg-white/[0.1] text-white shadow' : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
            )}
          >
            {t.id === 'installed' ? tt(t.label as Key) : t.label}
            {t.id === 'installed' && app.installed.length > 0 && <span className="ms-1.5 text-xs text-slate-500">{app.installed.length}</span>}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1">{tab === 'installed' ? <InstalledList go={go} /> : <Browser key={tab} kind={tab} />}</div>
    </div>
  );
}

function TimeAgo({ ts }: { ts: number }) {
  const { t } = useI18n();
  const [, force] = useState(0);
  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 15000);
    return () => clearInterval(t);
  }, []);
  const m = Math.floor((Date.now() - ts) / 60000);
  return <span className="text-slate-300">{m < 1 ? t('time.justNow') : t('time.minAgo', { n: m })}</span>;
}

/* ---------- установленные ---------- */
function InstalledList({ go }: { go: (p: Page) => void }) {
  const app = useApp();
  const { t, date } = useI18n();
  const [del, setDel] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  if (!app.installed.length) {
    return <div className="space-y-3"><Card className="flex items-center justify-between p-4"><div className="text-sm text-slate-400">{t('ver.createHint')}</div><Button variant="primary" onClick={() => setCreateOpen(true)}>{t('ver.newInstall')}</Button></Card><Empty icon={<HardDrive className="h-8 w-8" />} title={t('ver.emptyTitle')} text={t('ver.emptyText')} /><CreateInstallationModal open={createOpen} onClose={() => setCreateOpen(false)} go={go} /></div>;
  }
  return (
    <div className="h-full overflow-y-auto pe-1">
      <div className="mb-3 flex justify-end"><Button variant="primary" onClick={() => setCreateOpen(true)}>{t('ver.newInstall')}</Button></div>
      <div className="grid gap-2.5">
        {app.installed.map((v) => (
          <Card key={v.id} className="flex items-center gap-4 px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-white">{v.id}</span>
                <LoaderBadge loader={v.loader} />
                {app.settings.selectedVersion === v.id && <Badge tone="green">{t('ver.badge.selected')}</Badge>}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                Minecraft {v.mc} · {t('ver.installedOn', { date: date(v.installedAt) })}
              </div>
            </div>
            <Button size="sm" variant="primary" onClick={() => { app.saveSettings({ selectedVersion: v.id }); go('play'); }}>
              <Play className="h-3.5 w-3.5 fill-current" /> {t('nav.play')}
            </Button>
            {MODDED.includes(v.loader) && (
              <Button size="sm" onClick={() => { app.saveSettings({ selectedVersion: v.id }); go('mods'); }}>
                <Package className="h-3.5 w-3.5" /> {t('nav.mods')}
              </Button>
            )}
            <Button size="sm" variant="ghost" title={t('common.openFolder')} onClick={() => api.shell.openInstance(v.id)}>
              <FolderOpen className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="danger" title={t('common.delete')} onClick={() => setDel(v.id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </Card>
        ))}
      </div>
      <CreateInstallationModal open={createOpen} onClose={() => setCreateOpen(false)} go={go} />
      <Modal open={!!del} onClose={() => setDel(null)} title={t('ver.deleteTitle')}>
        <p className="text-sm text-slate-300">{t('ver.deleteText', { id: del || '' })}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDel(null)}>{t('common.cancel')}</Button>
          <Button variant="danger" onClick={() => { if (del) app.removeVersion(del); setDel(null); }}>{t('common.delete')}</Button>
        </div>
      </Modal>
    </div>
  );
}

function CreateInstallationModal({ open, onClose, go }: { open: boolean; onClose: () => void; go: (p: Page) => void }) {
  const app = useApp();
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [mc, setMc] = useState('');
  const [launchAfter, setLaunchAfter] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open && !mc) setMc(app.catalog?.vanilla.latest.release || app.catalog?.vanilla.versions[0]?.id || ''); }, [open, mc, app.catalog]);
  const versions = app.catalog?.vanilla.versions || [];
  const create = async () => {
    setBusy(true);
    try {
      const id = await api.installed.createCustom({ name, mc });
      await app.refreshInstalled();
      await app.saveSettings({ selectedVersion: id });
      app.notify(tk('ver.created', { id }), 'success');
      onClose();
      if (launchAfter) {
        if (!app.account) { app.notify(tk('ver.createdNeedProfile'), 'info'); go('accounts'); }
        else { go('play'); await api.game.launch({ versionId: id, accountId: app.account.id }); }
      }
    } catch (e) { app.notify((e as Error).message, 'error'); }
    finally { setBusy(false); }
  };
  return <Modal open={open} onClose={onClose} title={t('ver.createTitle')} wide>
    <div className="mx-auto max-w-xl space-y-4">
      <div><label className="mb-1.5 block text-xs font-medium text-slate-400">{t('ver.name')}</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('ver.namePh')} className="h-10 w-full rounded-lg border border-white/10 bg-black/30 px-3 text-sm outline-none focus:border-emerald-400/50" /></div>
      <div><label className="mb-1.5 block text-xs font-medium text-slate-400">{t('ver.mcVersion')}</label><select value={mc} onChange={(e) => setMc(e.target.value)} className="h-10 w-full rounded-lg border border-white/10 bg-[#121622] px-3 text-sm outline-none focus:border-emerald-400/50">{versions.map((v) => <option key={v.id} value={v.id}>{v.id} ({t(TYPE_LABEL[v.type] || 'ver.type.release')})</option>)}</select></div>
      <div><label className="mb-1.5 block text-xs font-medium text-slate-400">{t('ver.gameDir')}</label><div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-slate-500">{t('ver.gameDirText')}</div></div>
      <div><label className="mb-1.5 block text-xs font-medium text-slate-400">{t('ver.resolution')}</label><div className="grid grid-cols-2 gap-3"><input disabled placeholder={t('ver.autoWidth')} className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-slate-500"/><input disabled placeholder={t('ver.autoHeight')} className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-slate-500"/></div></div>
      <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={launchAfter} onChange={(e) => setLaunchAfter(e.target.checked)} className="accent-emerald-400"/> {t('ver.launchAfter')}</label>
      <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-4"><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={busy} disabled={!name.trim() || !mc || busy} onClick={create}>{t('common.install')}</Button></div>
    </div>
  </Modal>;
}

/* ---------- каталог для установки ---------- */
interface Row {
  id: string;
  type: VanillaType | 'release';
  date?: string;
}

function Browser({ kind }: { kind: Exclude<Tab, 'installed'> }) {
  const app = useApp();
  const { t: tt, date } = useI18n();
  const { catalog } = app;
  const [q, setQ] = useState('');
  const [types, setTypes] = useState<Record<string, boolean>>({ release: true, snapshot: false, old_beta: false, old_alpha: false });
  const [sel, setSel] = useState('');
  const [limit, setLimit] = useState(120);

  const typeMap = useMemo(() => {
    const m = new Map<string, { type: VanillaType; date: string }>();
    catalog?.vanilla.versions.forEach((v) => m.set(v.id, { type: v.type, date: v.releaseTime }));
    return m;
  }, [catalog]);

  const rows: Row[] = useMemo(() => {
    if (!catalog) return [];
    let ids: string[] = [];
    if (kind === 'vanilla') ids = catalog.vanilla.versions.map((v) => v.id);
    else if (kind === 'fabric') ids = catalog.fabric.games.map((g) => g.version);
    else if (kind === 'forge') ids = [...new Set(catalog.forge.map((f) => f.mc))];
    else if (kind === 'neoforge') ids = [...new Set(catalog.neoforge.map((f) => f.mc))];
    else ids = [...new Set(catalog.optifine.map((f) => f.mc))];
    return ids.map((id) => ({ id, type: typeMap.get(id)?.type || 'release', date: typeMap.get(id)?.date }));
  }, [catalog, kind, typeMap]);

  const filtered = rows.filter((r) => types[r.type] && r.id.toLowerCase().includes(q.trim().toLowerCase()));
  const selected = sel && filtered.some((r) => r.id === sel) ? sel : filtered[0]?.id || '';
  const isInst = (id: string) => app.installed.some((v) => v.mc === id && v.loader === kind);

  if (!catalog) return <div className="h-full animate-pulse rounded-2xl bg-white/[0.03]" />;

  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_380px] gap-5">
      <Card className="flex min-h-0 flex-col overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] p-3">
          <div className="relative min-w-40 flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setLimit(120); }}
              placeholder={tt('ver.searchPh')}
              className="no-drag h-9 w-full rounded-lg border border-white/[0.09] bg-black/30 ps-9 pe-3 text-sm outline-none placeholder:text-slate-600 focus:border-emerald-400/50"
            />
          </div>
          {(['release', 'snapshot', 'old_beta', 'old_alpha'] as VanillaType[]).map((t) => (
            <button
              key={t}
              onClick={() => setTypes((s) => ({ ...s, [t]: !s[t] }))}
              className={cn('no-drag rounded-lg border px-2.5 py-1.5 text-xs font-medium transition', types[t] ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200' : 'border-white/10 text-slate-500 hover:text-slate-300')}
            >
              {tt(TYPE_LABEL[t])}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {filtered.length === 0 && <div className="p-8 text-center text-sm text-slate-500">{tt('ver.nothingFound')}</div>}
          {filtered.slice(0, limit).map((r) => (
            <button
              key={r.id}
              onClick={() => setSel(r.id)}
              className={cn('no-drag flex w-full items-center gap-3 rounded-lg px-3 py-2 text-start transition', selected === r.id ? 'bg-white/[0.09]' : 'hover:bg-white/[0.04]')}
            >
              <span className="w-28 truncate text-sm font-medium text-slate-100">{r.id}</span>
              <Badge tone={r.type === 'release' ? 'green' : r.type === 'snapshot' ? 'amber' : 'slate'}>{tt(TYPE_LABEL[r.type as VanillaType] || 'ver.type.release')}</Badge>
              {app.newVersions.includes(r.id) && <Badge tone="violet">{tt('badge.new')}</Badge>}
              <span className="ms-auto text-xs text-slate-500">{r.date ? date(r.date) : ''}</span>
              {isInst(r.id) && <Check className="h-4 w-4 text-emerald-300" />}
            </button>
          ))}
          {filtered.length > limit && (
            <button onClick={() => setLimit((l) => l + 200)} className="no-drag mt-1 w-full rounded-lg py-2 text-xs text-slate-400 hover:bg-white/5">
              {tt('common.showMore', { n: filtered.length - limit })}
            </button>
          )}
        </div>
      </Card>

      <Card className="min-h-0 overflow-y-auto p-5">{selected ? <Detail kind={kind} mc={selected} /> : <div className="text-sm text-slate-500">{tt('ver.pickLeft')}</div>}</Card>
    </div>
  );
}

interface Build {
  id: string;
  title: string;
  badges: { text: Key; tone: 'green' | 'amber' | 'violet' | 'slate' | 'rose' }[];
  req: Omit<InstallRequest, 'key'>;
}

function Detail({ kind, mc }: { kind: Exclude<Tab, 'installed'>; mc: string }) {
  const app = useApp();
  const { t, tr } = useI18n();
  const { catalog, installs } = app;
  const [pick, setPick] = useState('');
  const [unstable, setUnstable] = useState(false);

  const builds: Build[] = useMemo(() => {
    if (!catalog) return [];
    if (kind === 'vanilla') return [{ id: mc, title: `Minecraft ${mc}`, badges: [], req: { kind: 'vanilla', mc } }];
    if (kind === 'fabric') {
      return catalog.fabric.loaders
        .filter((l) => unstable || l.stable)
        .slice(0, 40)
        .map((l, i) => ({
          id: l.version,
          title: `Fabric Loader ${l.version}`,
          badges: [...(i === 0 ? [{ text: 'ver.badge.latest' as Key, tone: 'green' as const }] : []), ...(l.stable ? [] : [{ text: 'ver.badge.unstable' as Key, tone: 'amber' as const }])],
          req: { kind: 'fabric' as const, mc, loader: l.version },
        }));
    }
    if (kind === 'forge')
      return catalog.forge.filter((f) => f.mc === mc).map((f) => ({
        id: f.full,
        title: `Forge ${f.version}`,
        badges: [...(f.recommended ? [{ text: 'ver.badge.recommended' as Key, tone: 'green' as const }] : []), ...(f.latest ? [{ text: 'ver.badge.newest' as Key, tone: 'violet' as const }] : [])],
        req: { kind: 'forge' as const, mc, version: f.version, full: f.full },
      }));
    if (kind === 'neoforge')
      return catalog.neoforge.filter((f) => f.mc === mc).map((f, i) => ({
        id: f.full,
        title: `NeoForge ${f.version}`,
        badges: [...(i === 0 && !f.beta ? [{ text: 'ver.badge.latest' as Key, tone: 'green' as const }] : []), ...(f.beta ? [{ text: 'ver.badge.beta' as Key, tone: 'amber' as const }] : []), ...(f.legacy ? [{ text: 'ver.badge.legacy' as Key, tone: 'slate' as const }] : [])],
        req: { kind: 'neoforge' as const, mc, version: f.version, full: f.full, legacy: f.legacy },
      }));
    return catalog.optifine.filter((o) => o.mc === mc).map((o, i) => ({
      id: `${o.type}_${o.patch}`,
      title: `OptiFine ${o.type.replace(/_/g, ' ')} ${o.patch}`,
      badges: [...(i === 0 && !o.preview ? [{ text: 'ver.badge.latest' as Key, tone: 'green' as const }] : []), ...(o.preview ? [{ text: 'ver.badge.preview' as Key, tone: 'amber' as const }] : [])],
      req: { kind: 'optifine' as const, mc, type: o.type, patch: o.patch },
    }));
  }, [catalog, kind, mc, unstable]);

  const cur = builds.find((b) => b.id === pick) || builds.find((b) => b.badges.some((x) => x.text === 'ver.badge.recommended')) || builds[0];
  const key = cur ? `${kind}:${mc}:${cur.id}` : '';
  const prog = key ? installs[key] : undefined;
  const busy = !!prog && (prog.state === 'running' || prog.state === 'queued');
  const alreadyInstalled = (b: Build) => {
    const r = b.req;
    return app.installed.some((v) => {
      if (v.loader !== kind || v.mc !== mc) return false;
      if (kind === 'vanilla') return true;
      if (kind === 'fabric') return v.id.includes(r.loader || '#');
      if (kind === 'optifine') return v.id.endsWith(`${r.type}_${r.patch}`);
      return v.id.includes(r.version || '#');
    });
  };

  const meta = t(('ver.meta.' + kind) as Key);

  return (
    <div>
      <div className="flex items-center gap-2">
        <h2 className="text-xl font-semibold text-white">{mc}</h2>
        <LoaderBadge loader={kind} />
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{meta}</p>

      {kind !== 'vanilla' && (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">{t('ver.builds', { n: builds.length })}</span>
            {kind === 'fabric' && (
              <label className="no-drag flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-500">
                <input type="checkbox" checked={unstable} onChange={(e) => setUnstable(e.target.checked)} /> {t('ver.unstable')}
              </label>
            )}
          </div>
          <div className="max-h-72 space-y-1 overflow-y-auto pe-1">
            {builds.map((b) => (
              <button
                key={b.id}
                onClick={() => setPick(b.id)}
                className={cn('no-drag flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-start text-sm transition', cur?.id === b.id ? 'border-emerald-400/40 bg-emerald-400/[0.07]' : 'border-white/[0.06] hover:bg-white/[0.04]')}
              >
                <span className="min-w-0 flex-1 truncate text-slate-100">{b.title}</span>
                {b.badges.map((x) => (
                  <Badge key={x.text} tone={x.tone}>{t(x.text)}</Badge>
                ))}
                {alreadyInstalled(b) && <Check className="h-4 w-4 text-emerald-300" />}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5">
        {busy || (prog && prog.state === 'error') ? (
          <div>
            <ProgressBar value={prog!.percent} indeterminate={prog!.state === 'queued'} className={prog!.state === 'error' ? 'opacity-30' : ''} />
            <div className={cn('selectable mt-2 whitespace-pre-line break-words text-xs', prog!.state === 'error' ? 'text-rose-300' : 'text-slate-400')}>
              {prog!.state === 'error' ? t('common.errorPrefix') + ' ' : `${prog!.percent}% · `}
              {tr(prog!.text)}
            </div>
            {prog!.state === 'error' && (
              <Button className="mt-3 w-full" onClick={() => cur && app.installVersion({ key, ...cur.req })}>
                {t('common.retry')}
              </Button>
            )}
          </div>
        ) : (
          <Button variant="primary" className="w-full" disabled={!cur} onClick={() => cur && app.installVersion({ key, ...cur.req })}>
            <Download className="h-4 w-4" />
            {cur && alreadyInstalled(cur) ? t('ver.reinstall') : t('common.install')}
          </Button>
        )}
        {kind !== 'vanilla' && !app.installed.some((v) => v.id === mc) && (
          <p className="mt-2 text-[11px] text-slate-500">{t('ver.baseAuto', { mc })}</p>
        )}
      </div>
    </div>
  );
}
