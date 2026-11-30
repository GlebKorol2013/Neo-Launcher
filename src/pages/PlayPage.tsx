import { useState } from 'react';
import { AlertTriangle, Cpu, Download, FolderOpen, Play, RefreshCw, Square, Terminal, UserRound, Sparkles } from 'lucide-react';
import { useApp } from '../lib/store';
import { api } from '../lib/api';
import { Badge, Button, Card, LoaderBadge, Modal, ProgressBar, SectionTitle } from '../components/ui';
import { Dropdown } from '../components/Dropdown';
import { Face, SkinViewer, useAccountSkin } from '../components/SkinViewer';
import type { Page } from '../App';
import { useI18n } from '../lib/i18n';

export function PlayPage({ go }: { go: (p: Page) => void }) {
  const app = useApp();
  const { t, tr, lang } = useI18n();
  const { version, account, installed, accounts, game, settings, catalog, installs, newVersions, skins } = app;
  const skin = useAccountSkin(account, skins);
  const [anim, setAnim] = useState(true);
  const busy = game.state === 'preparing';
  const running = game.state === 'running';

  const latestRelease = catalog?.vanilla.latest.release;
  const latestSnap = catalog?.vanilla.latest.snapshot;
  const hasInstalled = (id?: string) => !!id && installed.some((v) => v.id === id);

  const quick = (id?: string) => {
    if (!id) return null;
    const key = `vanilla:${id}`;
    const p = installs[key];
    const done = hasInstalled(id);
    return (
      <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
            {id}
            {newVersions.includes(id) && <Badge tone="green">{t('badge.new')}</Badge>}
          </div>
          {p && p.state !== 'done' ? (
            <div className="mt-1.5">
              <ProgressBar value={p.percent} />
              <div className="mt-1 truncate text-[10px] text-slate-500">{tr(p.text)}</div>
            </div>
          ) : (
            <div className="text-[11px] text-slate-500">{done ? t('play.installed') : t('play.available')}</div>
          )}
        </div>
        {!done && !(p && p.state !== 'error') && (
          <Button size="sm" onClick={() => app.installVersion({ key, kind: 'vanilla', mc: id })}>
            <Download className="h-3.5 w-3.5" /> {t('common.install')}
          </Button>
        )}
        {done && (
          <Button size="sm" variant="ghost" onClick={() => app.saveSettings({ selectedVersion: id })}>
            {t('common.select')}
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="fade grid h-full grid-cols-[minmax(0,1fr)_330px] gap-5 overflow-y-auto p-6">
      <div className="flex min-w-0 flex-col gap-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            {account ? (
              <>
                {t('play.hello')} <span className="text-gradient">{account.name}</span>
              </>
            ) : (
              t('play.welcome')
            )}
          </h1>
          <p className="mt-1 text-sm text-slate-400">{t('play.subtitle')}</p>
        </div>

        <Card className="p-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="mb-1.5 text-xs font-medium text-slate-400">{t('play.gameVersion')}</div>
              <Dropdown
                value={version?.id || ''}
                onChange={(v) => app.saveSettings({ selectedVersion: v })}
                placeholder={t('play.noVersions')}
                disabled={busy || running}
                options={installed.map((v) => ({
                  value: v.id,
                  label: v.id,
                  sub: v.loader === 'vanilla' ? `Minecraft ${v.mc}` : `Minecraft ${v.mc}`,
                  right: <LoaderBadge loader={v.loader} />,
                }))}
              />
            </div>
            <div>
              <div className="mb-1.5 text-xs font-medium text-slate-400">{t('play.profile')}</div>
              <Dropdown
                value={account?.id || ''}
                onChange={(v) => app.saveSettings({ selectedAccount: v })}
                placeholder={t('play.noProfiles')}
                disabled={busy || running}
                options={accounts.map((a) => ({
                  value: a.id,
                  label: a.name,
                  sub: a.type === 'microsoft' ? 'Microsoft' : t('acc.offline'),
                  left: <AccountFace accountId={a.id} />,
                  right: a.type === 'microsoft' ? <Badge tone="violet">MS</Badge> : <Badge>{t('acc.offlineBadge')}</Badge>,
                }))}
              />
            </div>
          </div>

          <div className="mt-5 flex items-center gap-4">
            {running ? (
              <Button size="lg" variant="danger" className="min-w-56" onClick={() => app.killGame()}>
                <Square className="h-5 w-5" /> {t('play.stop')}
              </Button>
            ) : (
              <Button size="lg" variant="primary" className="min-w-56" loading={busy} onClick={() => (!installed.length ? go('versions') : !accounts.length ? go('accounts') : app.launch())}>
                {!busy && <Play className="h-5 w-5 fill-current" />}
                {busy ? t('play.preparing') : !installed.length ? t('play.installVersion') : !accounts.length ? t('side.createProfile') : t('nav.play')}
              </Button>
            )}
            <div className="min-w-0 flex-1">
              {busy ? (
                <>
                  <div className="mb-1.5 flex justify-between text-xs text-slate-400">
                    <span className="truncate">{tr(game.text)}</span>
                    <span>{game.percent ?? 0}%</span>
                  </div>
                  <ProgressBar value={game.percent ?? 0} />
                </>
              ) : running ? (
                <div className="flex items-center gap-2 text-sm text-emerald-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> {t('p.running')}
                  <button className="ms-2 text-xs text-slate-400 underline-offset-2 hover:text-white hover:underline" onClick={() => go('console')}>
                    {t('play.openConsoleLower')}
                  </button>
                </div>
              ) : (
                <div className="text-xs text-slate-500">
                  {version ? (
                    <>
                      {t('play.ram')} <span className="text-slate-300">{(settings.ramMb / 1024).toLocaleString(lang, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} {t('unit.GB')}</span> · {t('play.javaAuto')} · {t('play.folder')}{' '}
                      <span className="text-slate-300">{settings.isolate ? t('play.folderSeparate') : t('play.folderShared')}</span>
                    </>
                  ) : (
                    t('play.installHint')
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
            <Button size="sm" variant="ghost" onClick={() => go('console')}>
              <Terminal className="h-3.5 w-3.5" /> {t('nav.console')}
            </Button>
            <Button size="sm" variant="ghost" disabled={!version} onClick={() => version && api.shell.openInstance(version.id)}>
              <FolderOpen className="h-3.5 w-3.5" /> {t('play.gameFolder')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => go('settings')}>
              <Cpu className="h-3.5 w-3.5" /> {t('play.memoryJava')}
            </Button>
          </div>
        </Card>

        <Card className="p-5">
          <SectionTitle
            right={
              <Button size="sm" variant="ghost" onClick={() => app.refreshCatalog(true)} disabled={app.catalogLoading}>
                <RefreshCw className={`h-3.5 w-3.5 ${app.catalogLoading ? 'animate-spin' : ''}`} /> {t('common.refresh')}
              </Button>
            }
          >
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" /> {t('play.fresh')}
            </span>
          </SectionTitle>
          {catalog ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1.5 text-[11px] uppercase tracking-wider text-slate-500">{t('play.latestRelease')}</div>
                {quick(latestRelease)}
              </div>
              <div>
                <div className="mb-1.5 text-[11px] uppercase tracking-wider text-slate-500">{t('play.latestSnapshot')}</div>
                {quick(latestSnap)}
              </div>
            </div>
          ) : (
            <div className="h-20 animate-pulse rounded-xl bg-white/[0.04]" />
          )}
          <p className="mt-3 text-[11px] text-slate-500">
            {t('play.autoRefresh', { min: settings.autoRefreshMin })}
          </p>
        </Card>

        {!installed.length && (
          <Card className="flex items-center gap-4 border-emerald-400/20 bg-emerald-400/[0.04] p-5">
            <Download className="h-6 w-6 shrink-0 text-emerald-300" />
            <div className="flex-1 text-sm text-slate-300">
              {t('play.noInstalled')}
            </div>
            <Button variant="primary" onClick={() => go('versions')}>
              {t('play.toVersions')}
            </Button>
          </Card>
        )}
      </div>

      {/* правая колонка — превью скина */}
      <div className="flex flex-col gap-5">
        <Card className="relative flex h-[440px] flex-col overflow-hidden p-0">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(52,240,176,0.14),transparent_65%)]" />
          <SkinViewer dataUrl={skin.url} model={skin.model} animate={anim} autoRotate={!anim} className="min-h-0 flex-1" />
          <div className="relative flex items-center justify-between border-t border-white/[0.06] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <UserRound className="h-4 w-4 text-slate-500" />
              <span className="truncate text-sm text-slate-200">{account?.name || t('side.noProfile')}</span>
            </div>
            <div className="flex gap-1.5">
              <Button size="sm" variant="ghost" onClick={() => setAnim((a) => !a)}>
                {anim ? t('skin.stand') : t('skin.walk')}
              </Button>
              <Button size="sm" onClick={() => go('skins')}>
                {t('nav.skins')}
              </Button>
            </div>
          </div>
        </Card>
        {installed.length > 0 && version && (
          <Card className="p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">{t('play.selected')}</div>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="truncate text-sm font-medium text-white">{version.id}</span>
              <LoaderBadge loader={version.loader} />
            </div>
            <div className="mt-1 text-xs text-slate-500">Minecraft {version.mc}</div>
          </Card>
        )}
      </div>

      <Modal open={game.state === 'crashed'} onClose={app.dismissCrash} title={t('play.crashTitle')} wide>
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="selectable whitespace-pre-line break-words">{tr(game.text)}</span>
        </div>
        {game.hint && (
          <div className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3 text-xs leading-relaxed text-amber-100">
            <b className="text-amber-200">{t('play.crashHint')}</b> {tr(game.hint)}
          </div>
        )}
        {game.tail && game.tail.length > 0 && (
          <pre dir="ltr" className="selectable mt-3 max-h-64 overflow-auto rounded-xl bg-black/40 p-3 font-mono text-[11px] leading-relaxed text-slate-300">{game.tail.join('\n')}</pre>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <Button
            onClick={() => {
              app.dismissCrash();
              go('console');
            }}
          >
            {t('play.openConsole')}
          </Button>
          <Button variant="primary" onClick={app.dismissCrash}>
            {t('common.ok')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function AccountFace({ accountId }: { accountId: string }) {
  const { accounts, skins } = useApp();
  const acc = accounts.find((a) => a.id === accountId) || null;
  const s = useAccountSkin(acc, skins);
  return <Face dataUrl={s.url} size={32} />;
}
