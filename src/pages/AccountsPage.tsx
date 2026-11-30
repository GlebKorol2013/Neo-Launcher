import { useState } from 'react';
import { Check, Dices, Plus, RefreshCw, Trash2, UserPlus } from 'lucide-react';
import { useApp } from '../lib/store';
import { api } from '../lib/api';
import { Badge, Button, Card, Empty, Field, Modal, SectionTitle, inputCls } from '../components/ui';
import { Dropdown } from '../components/Dropdown';
import { Face, useAccountSkin } from '../components/SkinViewer';
import type { Account } from '../lib/types';
import type { Page } from '../App';
import { tk, useI18n } from '../lib/i18n';

const ADJ = ['Neo', 'Pixel', 'Cube', 'Block', 'Cyber', 'Shadow', 'Lava', 'Ender', 'Frost', 'Turbo'];
const NOUN = ['Miner', 'Knight', 'Fox', 'Wolf', 'Creeper', 'Ranger', 'Builder', 'Ghost', 'Dragon', 'Wizard'];
const randomNick = () => `${ADJ[Math.floor(Math.random() * ADJ.length)]}${NOUN[Math.floor(Math.random() * NOUN.length)]}${Math.floor(Math.random() * 90 + 10)}`.slice(0, 16);

export function AccountsPage({ go }: { go: (p: Page) => void }) {
  const app = useApp();
  const { t } = useI18n();
  const [nick, setNick] = useState('');
  const [ms, setMs] = useState(false);
  const [del, setDel] = useState<Account | null>(null);
  const nickOk = /^[A-Za-z0-9_]{3,16}$/.test(nick);

  const addOffline = async () => {
    try {
      const a = await api.accounts.addOffline(nick.trim());
      await app.refreshAccounts();
      await app.saveSettings({ selectedAccount: a.id });
      setNick('');
      app.notify(tk('acc.created', { name: a.name }), 'success');
    } catch (e) {
      app.notify((e as Error).message, 'error');
    }
  };

  const loginMs = async () => {
    setMs(true);
    try {
      const a = await api.accounts.loginMicrosoft();
      await app.refreshAccounts();
      await app.saveSettings({ selectedAccount: a.id });
      app.notify(tk('acc.signedIn', { name: a.name }), 'success');
    } catch (e) {
      app.notify((e as Error).message, 'error');
    } finally {
      setMs(false);
    }
  };

  return (
    <div className="fade h-full overflow-y-auto p-6">
      <h1 className="text-2xl font-semibold tracking-tight text-white">{t('nav.accounts')}</h1>
      <p className="mt-1 text-sm text-slate-400">{t('acc.subtitle')}</p>

      <div className="mt-5 grid grid-cols-2 gap-4">
        <Card className="p-5">
          <SectionTitle>{t('acc.offlineProfile')}</SectionTitle>
          <Field label={t('acc.nick')} hint={t('acc.nickHint')}>
            <div className="flex gap-2">
              <input value={nick} onChange={(e) => setNick(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && nickOk && addOffline()} placeholder={t('acc.nickPh')} maxLength={16} className={inputCls} />
              <Button title={t('acc.randomNick')} onClick={() => setNick(randomNick())}>
                <Dices className="h-4 w-4" />
              </Button>
            </div>
          </Field>
          <Button variant="primary" className="mt-4 w-full" disabled={!nickOk} onClick={addOffline}>
            <UserPlus className="h-4 w-4" /> {t('side.createProfile')}
          </Button>
        </Card>

        <Card className="p-5">
          <SectionTitle>Microsoft</SectionTitle>
          <p className="text-sm leading-relaxed text-slate-300">{t('acc.msText')}</p>
          <Button className="mt-4 w-full" variant="soft" loading={ms} onClick={loginMs}>
            {!ms && (
              <svg viewBox="0 0 23 23" className="h-4 w-4">
                <path fill="#f35325" d="M1 1h10v10H1z" />
                <path fill="#81bc06" d="M12 1h10v10H12z" />
                <path fill="#05a6f0" d="M1 12h10v10H1z" />
                <path fill="#ffba08" d="M12 12h10v10H12z" />
              </svg>
            )}
            {t('acc.msLogin')}
          </Button>
          <p className="mt-2 text-[11px] text-slate-500">{t('acc.azureHint')}</p>
        </Card>
      </div>

      <div className="mt-6">
        <SectionTitle>{t('acc.yourProfiles', { n: app.accounts.length })}</SectionTitle>
        {app.accounts.length === 0 ? (
          <Empty icon={<UserPlus className="h-8 w-8" />} title={t('acc.emptyTitle')} text={t('acc.emptyText')} />
        ) : (
          <div className="grid gap-2.5">
            {app.accounts.map((a) => (
              <AccountRow key={a.id} acc={a} selected={app.account?.id === a.id} onDelete={() => setDel(a)} onRelogin={loginMs} go={go} />
            ))}
          </div>
        )}
      </div>

      <Modal open={!!del} onClose={() => setDel(null)} title={t('acc.deleteTitle')}>
        <p className="text-sm text-slate-300">{t('acc.deleteText', { name: del?.name || '' })}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDel(null)}>{t('common.cancel')}</Button>
          <Button variant="danger" onClick={async () => { if (del) { app.setAccounts(await api.accounts.remove(del.id)); } setDel(null); }}>{t('common.delete')}</Button>
        </div>
      </Modal>
    </div>
  );
}

function AccountRow({ acc, selected, onDelete, onRelogin, go }: { acc: Account; selected: boolean; onDelete: () => void; onRelogin: () => void; go: (p: Page) => void }) {
  const app = useApp();
  const { t } = useI18n();
  const skin = useAccountSkin(acc, app.skins);
  const [busy, setBusy] = useState(false);
  return (
    <Card className={`flex items-center gap-4 px-4 py-3 ${selected ? 'border-emerald-400/30 bg-emerald-400/[0.04]' : ''}`}>
      <Face dataUrl={skin.url} size={48} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-white">{acc.name}</span>
          {acc.type === 'microsoft' ? <Badge tone="violet">MICROSOFT</Badge> : <Badge>{t('acc.offlineBadge')}</Badge>}
          {selected && <Badge tone="green">{t('acc.active')}</Badge>}
          {acc.expired && <Badge tone="rose">{t('acc.expired')}</Badge>}
        </div>
        <div dir="ltr" className="selectable mt-0.5 truncate text-start font-mono text-[11px] text-slate-500">{acc.uuid}</div>
      </div>

      {acc.type === 'offline' && (
        <Dropdown
          className="w-52"
          value={acc.skinId || ''}
          onChange={async (id) => app.setAccounts(await api.accounts.setSkin(acc.id, id === '__none' ? '' : id))}
          placeholder={t('acc.defaultSkin')}
          options={[
            { value: '__none', label: t('acc.byDefault'), sub: 'Steve / Alex' },
            ...app.skins.map((s) => ({ value: s.id, label: s.name, sub: s.model === 'slim' ? 'Slim' : 'Classic', left: <Face dataUrl={s.dataUrl} size={28} /> })),
          ]}
        />
      )}
      {acc.type === 'offline' && app.skins.length === 0 && (
        <Button size="sm" variant="ghost" onClick={() => go('skins')}>
          <Plus className="h-3.5 w-3.5" /> {t('acc.createSkin')}
        </Button>
      )}
      {acc.type === 'microsoft' && (acc.expired ? (
        <Button size="sm" variant="primary" onClick={onRelogin}>{t('acc.relogin')}</Button>
      ) : (
        <Button
          size="sm"
          variant="ghost"
          title={t('acc.refreshProfile')}
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              app.setAccounts(await api.accounts.refresh(acc.id));
            } catch (e) {
              app.notify((e as Error).message, 'error');
            }
            setBusy(false);
          }}
        >
          {!busy && <RefreshCw className="h-4 w-4" />}
        </Button>
      ))}
      <Button size="sm" variant={selected ? 'soft' : 'primary'} disabled={selected} onClick={() => app.saveSettings({ selectedAccount: acc.id })}>
        {selected ? <Check className="h-3.5 w-3.5" /> : null} {selected ? t('acc.selectedBtn') : t('common.select')}
      </Button>
      <Button size="sm" variant="danger" onClick={onDelete}>
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </Card>
  );
}
