import { useEffect, useState, type ReactNode } from 'react';
import { Boxes, Gamepad2, Package, Palette, Settings as Cog, Terminal, UsersRound, Loader2, Sparkles } from 'lucide-react';
import { AppProvider, useApp } from './lib/store';
import { api, isElectron } from './lib/api';
import { Toasts, ProgressBar } from './components/ui';
import { Face, useAccountSkin } from './components/SkinViewer';
import { PlayPage } from './pages/PlayPage';
import { VersionsPage } from './pages/VersionsPage';
import { SkinsPage } from './pages/SkinsPage';
import { AccountsPage } from './pages/AccountsPage';
import { ModsPage } from './pages/ModsPage';
import { ShadersPage } from './pages/ShadersPage';
import { SettingsPage } from './pages/SettingsPage';
import { ConsolePage } from './pages/ConsolePage';
import { cn } from './utils/cn';
import { I18nProvider, setSystemTags, useI18n, type Key } from './lib/i18n';

export type Page = 'play' | 'versions' | 'mods' | 'shaders' | 'skins' | 'accounts' | 'console' | 'settings';

const NAV: { id: Page; label: Key; icon: typeof Gamepad2 }[] = [
  { id: 'play', label: 'nav.play', icon: Gamepad2 },
  { id: 'versions', label: 'nav.versions', icon: Boxes },
  { id: 'mods', label: 'nav.mods', icon: Package },
  { id: 'shaders', label: 'nav.shaders', icon: Sparkles },
  { id: 'skins', label: 'nav.skins', icon: Palette },
  { id: 'accounts', label: 'nav.accounts', icon: UsersRound },
  { id: 'console', label: 'nav.console', icon: Terminal },
];

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="h-8 w-8 drop-shadow-[0_0_10px_rgba(52,240,176,0.55)]">
        <defs>
          <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#34f0b0" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <path d="M16 2 28 9v14L16 30 4 23V9z" fill="url(#lg1)" opacity="0.95" />
        <path d="M16 2 28 9 16 16 4 9z" fill="#fff" opacity="0.28" />
        <path d="M16 16v14L4 23V9z" fill="#0a0c12" opacity="0.25" />
        <path d="M11 20v-8l10 8v-8" stroke="#0a0c12" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="leading-none">
        <div className="text-[15px] font-bold tracking-tight text-white">
          NEO <span className="text-gradient">LAUNCHER</span>
        </div>
        <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">Minecraft</div>
      </div>
    </div>
  );
}

function Shell() {
  const app = useApp();
  const { t, tr } = useI18n();
  const [page, setPage] = useState<Page>('play');
  const [visitedSkins, setVisitedSkins] = useState(false);
  const mac = isElectron && window.neo?.platform === 'darwin';
  const skin = useAccountSkin(app.account, app.skins);

  useEffect(() => {
    if (page === 'skins') setVisitedSkins(true);
  }, [page]);

  const active = Object.values(app.installs).filter((i) => i.state === 'running' || i.state === 'queued');
  const first = active[0];

  const item = (id: Page, label: string, Icon: typeof Gamepad2) => (
    <button
      key={id}
      onClick={() => setPage(id)}
      className={cn(
        'no-drag group relative flex h-10 w-full items-center gap-3 rounded-xl px-3 text-start text-sm font-medium transition',
        page === id ? 'bg-white/[0.08] text-white' : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
      )}
    >
      {page === id && <span className="absolute -start-3 top-2 h-6 w-1 rounded-e-full bg-gradient-to-b from-emerald-300 to-cyan-400" />}
      <Icon className={cn('h-[18px] w-[18px] shrink-0', page === id ? 'text-emerald-300' : 'text-slate-500 group-hover:text-slate-300')} />
      <span className="truncate">{label}</span>
      {id === 'console' && app.game.state === 'running' && <span className="ms-auto h-2 w-2 animate-pulse rounded-full bg-emerald-400" />}
    </button>
  );

  let content: ReactNode = null;
  if (page === 'play') content = <PlayPage go={setPage} />;
  else if (page === 'versions') content = <VersionsPage go={setPage} />;
  else if (page === 'mods') content = <ModsPage go={setPage} />;
  else if (page === 'shaders') content = <ShadersPage go={setPage} />;
  else if (page === 'accounts') content = <AccountsPage go={setPage} />;
  else if (page === 'console') content = <ConsolePage />;
  else if (page === 'settings') content = <SettingsPage />;

  return (
    <div className="bg-neo-glow flex h-full w-full overflow-hidden text-slate-200">
      <aside className="flex w-[224px] shrink-0 flex-col border-e border-white/[0.06] bg-black/20 px-3 pb-4">
        <div dir="ltr" className={cn('drag flex h-[72px] items-end pb-3 pl-1', mac && 'pt-8')}>
          <Logo />
        </div>
        <nav className="mt-2 flex flex-col gap-1">{NAV.map((n) => item(n.id, t(n.label), n.icon))}</nav>
        <div className="mt-auto flex flex-col gap-3">
          {first && (
            <div className="pop rounded-xl border border-emerald-400/20 bg-emerald-400/[0.05] p-3">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-emerald-200">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> {t('side.installing')}{active.length > 1 ? ` (${active.length})` : ''}
              </div>
              <ProgressBar value={first.percent} indeterminate={first.state === 'queued'} />
              <div className="mt-1.5 truncate text-[10px] text-slate-400">{tr(first.text)}</div>
            </div>
          )}
          {item('settings', t('nav.settings'), Cog)}
          <button onClick={() => setPage('accounts')} className="no-drag flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-2.5 text-start transition hover:bg-white/[0.07]">
            <Face dataUrl={skin.url} size={36} />
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-white">{app.account?.name || t('side.noProfile')}</div>
              <div className="text-[11px] text-slate-500">{app.account ? (app.account.type === 'microsoft' ? 'Microsoft' : t('acc.offline')) : t('side.createProfile')}</div>
            </div>
          </button>
        </div>
      </aside>

      <main className="relative flex min-w-0 flex-1 flex-col">
        <div dir="ltr" className="drag flex h-10 shrink-0 items-center justify-end gap-3 pr-36 text-[11px] text-slate-500">
          {!isElectron && <span className="no-drag rounded-md border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 text-amber-200">{t('top.demo')}</span>}
          {app.catalogLoading && (
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3 w-3 animate-spin" /> {t('top.catalogRefresh')}
            </span>
          )}
        </div>
        <div className="min-h-0 flex-1">
          {content}
          {visitedSkins && (
            <div className={cn('h-full', page === 'skins' ? 'block' : 'hidden')}>
              <SkinsPage />
            </div>
          )}
        </div>
      </main>
      <Toasts toasts={app.toasts} onClose={app.dismissToast} />
    </div>
  );
}

function Localized() {
  const app = useApp();
  const [, setSysKey] = useState('');
  useEffect(() => {
    // при первом запуске (locale = auto) берём язык ОС из главного процесса
    api.app
      .systemLocales()
      .then((r) => {
        setSystemTags([...(r.preferred || []), r.locale]);
        setSysKey((r.preferred || []).join(',') + '|' + r.locale);
      })
      .catch(() => {});
  }, []);
  return (
    <I18nProvider locale={app.settings.locale}>
      <Shell />
    </I18nProvider>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Localized />
    </AppProvider>
  );
}
