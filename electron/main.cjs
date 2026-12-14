'use strict';
const { app, BrowserWindow, ipcMain, shell, dialog, Menu, Tray, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const P = require('./core/paths.cjs');
const U = require('./core/util.cjs');
const catalog = require('./core/catalog.cjs');
const V = require('./core/vanilla.cjs');
const Loaders = require('./core/loaders.cjs');
const Java = require('./core/java.cjs');
const Game = require('./core/game.cjs');
const Auth = require('./core/auth.cjs');
const store = require('./core/store.cjs');
const skins = require('./core/skins.cjs');
const mods = require('./core/mods.cjs');
const content = require('./core/content.cjs');
const MT = require('./core/i18n-main.cjs');
const NetDiag = require('./core/netdiag.cjs');
const Updater = require('./core/updater.cjs');

// версия берётся из package.json — при новом релизе её меняют только там
const APP_VERSION = require('../package.json').version;
const ICON = path.join(__dirname, '..', 'build', 'icon.png');
const isMac = process.platform === 'darwin';

/*
 * Portable-режим: рядом с программой лежит portable.txt (он есть только в portable-архиве) —
 * все данные (версии, Java, аккаунты, скины, миры и профиль Chromium) хранятся в папке data рядом с ней.
 * Папку лаунчера можно переносить куда угодно, в том числе на флешку.
 */
function portableRoot() {
  if (!app.isPackaged || isMac) return null;
  const base = process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(process.execPath);
  if (!fs.existsSync(path.join(base, 'portable.txt'))) return null;
  const dir = path.join(base, 'data');
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(dir, fs.constants.W_OK);
    return dir;
  } catch {
    return null; // папка только для чтения — работаем как обычная установка
  }
}
const PORTABLE = process.env.NEO_HOME ? null : portableRoot();
if (PORTABLE) app.setPath('userData', path.join(PORTABLE, 'electron'));

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

P.init(process.env.NEO_HOME || PORTABLE || path.join(app.getPath('appData'), '.neolauncher'));

// Установленная копия Windows: песочнице Chromium нужно право чтения папки программы,
// иначе сетевой процесс не работает (см. core/netdiag.cjs). Выполняется до запуска служебных процессов.
if (gotLock) NetDiag.repairInstallAcl(APP_VERSION);
// Песочница сетевого процесса Chromium (LPAC) в установленной копии ломает сеть, если у папки
// программы нет нужных прав. Отключаем её (так работали версии Electron до 41); посторонние
// сайты лаунчер не открывает, кроме окна входа Microsoft.
if (process.platform === 'win32') {
  const prev = app.commandLine.getSwitchValue('disable-features');
  app.commandLine.appendSwitch('disable-features', [prev, 'NetworkServiceSandbox'].filter(Boolean).join(','));
}
// 3D-превью скинов: если видеокарта Chromium недоступна (WSL, виртуалки, старые драйверы),
// WebGL работает через программный SwiftShader. С Chromium 137+ этот запасной путь включается только флагом.
// Лаунчер показывает лишь свой интерфейс, так что флаг безопасен.
app.commandLine.appendSwitch('enable-unsafe-swiftshader');
app.on('child-process-gone', (_e, details) => NetDiag.noteChildGone(details));

let win = null;
let tray = null;
let cachedLocale = 'auto';

const emit = (channel, payload) => {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
};

function createWindow() {
  const opts = {
    width: 1220,
    height: 760,
    minWidth: 1000,
    minHeight: 640,
    show: false,
    title: 'Neo Launcher',
    backgroundColor: '#1a1c1e',
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  };
  if (fs.existsSync(ICON)) opts.icon = ICON;
  if (isMac) opts.trafficLightPosition = { x: 14, y: 11 };
  else opts.titleBarOverlay = { color: '#161719', symbolColor: '#cbd5e1', height: 36 };
  win = new BrowserWindow(opts);
  if (!isMac) Menu.setApplicationMenu(null);

  const index = path.join(__dirname, '..', 'dist', 'index.html');
  if (fs.existsSync(index)) {
    win.loadFile(index);
  } else {
    const lang = MT.resolve(cachedLocale, app.getLocale());
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<html lang="${lang}" dir="${MT.isRtl(lang) ? 'rtl' : 'ltr'}"><body style="background:#1a1c1e;color:#e2e8f0;font-family:sans-serif;padding:40px"><h2>${MT.t(lang, 'notBuiltTitle')}</h2><p>${MT.t(lang, 'notBuiltText')}</p></body></html>`));
  }
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) e.preventDefault();
  });
  win.on('closed', () => {
    win = null;
  });
}

let trayShow = () => {};
function buildTrayMenu() {
  if (!tray) return;
  const lang = MT.resolve(cachedLocale, app.getLocale());
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: MT.t(lang, 'trayShow'), click: () => trayShow() },
      { label: MT.t(lang, 'trayKill'), click: () => Game.kill() },
      { type: 'separator' },
      { label: MT.t(lang, 'trayQuit'), click: () => app.quit() },
    ])
  );
}

function createTray() {
  try {
    if (!fs.existsSync(ICON)) return;
    tray = new Tray(nativeImage.createFromPath(ICON).resize({ width: 18, height: 18 }));
    tray.setToolTip('Neo Launcher');
    const show = () => {
      if (!win) createWindow();
      else {
        win.show();
        win.focus();
      }
    };
    trayShow = show;
    buildTrayMenu();
    tray.on('click', show);
  } catch {
    tray = null;
  }
}

/* ---------- IPC ---------- */
function handle(channel, fn) {
  ipcMain.handle(channel, async (_e, ...args) => {
    try {
      return { ok: true, data: await fn(...args) };
    } catch (e) {
      return { ok: false, error: e && e.message ? e.message : String(e) };
    }
  });
}

/** Не чаще 10 раз в секунду: прогресс приходит на каждый кусок файла, и интерфейс не успевал перерисовываться */
function throttle(fn, urgent = () => false) {
  let last = 0;
  return (arg) => {
    const now = Date.now();
    if (!urgent(arg) && now - last < 100) return;
    last = now;
    fn(arg);
  };
}

let installChain = Promise.resolve();
const activeInstalls = new Set();

function registerIpc() {
  handle('app:info', async () => ({ portable: !!PORTABLE, version: APP_VERSION, platform: process.platform, arch: process.arch, root: P.root(), electron: process.versions.electron, exe: process.execPath }));

  /* ---------- обновление лаунчера из релизов GitHub ---------- */
  handle('update:check', () => Updater.check({ current: APP_VERSION, portable: !!PORTABLE }));
  handle('update:notes', (q) => Updater.notes({ from: String((q && q.from) || APP_VERSION), to: APP_VERSION }));
  handle('update:install', async () => {
    if (await Game.isRunning()) throw U.err('upd.gameRunning');
    return Updater.install((p) => emit('update:progress', p));
  });

  handle('catalog:all', (force) => catalog.all(!!force, (name, data) => emit('catalog:part', { name, data })));

  handle('installed:list', () => V.listInstalled());
  handle('installed:createCustom', (req) => V.createCustomInstallation(req));
  handle('installed:remove', async (id) => {
    await V.removeVersion(id);
    return V.listInstalled();
  });

  /** Очередь установок: загрузчики и сборки ставятся по одной (установщики Forge не любят параллельный запуск) */
  const queueInstall = (key, worker, extra = () => {}) => {
    if (activeInstalls.has(key)) throw U.err('err.install.already');
    activeInstalls.add(key);
    let last = 0;
    const progress = (f, text) => {
      const now = Date.now();
      if (f < 1 && now - last < 100) return;
      last = now;
      const percent = Math.round(Math.min(1, Math.max(0, f)) * 100);
      emit('install:progress', { key, state: 'running', percent, text: text || '' });
      extra(percent, text || '');
    };
    emit('install:progress', { key, state: 'queued', percent: 0, text: U.msg('p.queued') });
    const run = async () => {
      try {
        const conf = await store.getConfig();
        const id = await worker(progress, conf);
        emit('install:progress', { key, state: 'done', percent: 100, text: U.msg('p.installed'), versionId: id });
        return id;
      } catch (e) {
        emit('install:progress', { key, state: 'error', percent: 0, text: e.message });
        throw e;
      } finally {
        activeInstalls.delete(key);
      }
    };
    const job = installChain.then(run, run);
    installChain = job.catch(() => {});
    return job;
  };

  handle('install:start', async (req) => queueInstall(String(req.key || Date.now()), (progress, conf) => Loaders.install(req, progress, conf)));

  /* ---------- каталог Modrinth ---------- */
  handle('catalog:search', (q) => content.search(q || {}));
  handle('catalog:gameVersions', () => content.gameVersions());
  handle('catalog:project', (q) => mods.project({ versionId: q && q.versionId, projectId: q && q.projectId, kind: q && q.type }));
  handle('catalog:install', async (q) => {
    const projectId = q && q.projectId;
    const report = throttle((f) => emit('catalog:progress', { projectId, percent: f }), (f) => f >= 1);
    if (q.type === 'mod') return mods.install(q, report);
    if (q.type === 'shader') return mods.installShader(q, (p) => report(p.stage === 'done' ? 1 : p.percent || 0));
    if (q.type === 'resourcepack') return content.installResourcepack(q, report);
    throw U.err('err.installer.kind', { kind: String(q.type) });
  });
  handle('catalog:installModpack', (q) => {
    const projectId = String((q && q.projectId) || '');
    return queueInstall(`modpack:${projectId}`, (progress, conf) => content.installModpack({ projectId, fileVersionId: q.fileVersionId }, progress, conf), (percent) =>
      emit('catalog:progress', { projectId, percent: percent / 100 })
    );
  });

  handle('game:launch', async ({ versionId, accountId }) => {
    const conf = await store.getConfig();
    await store.setConfig({ selectedAccount: accountId, selectedVersion: versionId });
    return Game.launch({ versionId, accountId }, (ch, payload) => {
      emit(ch, payload);
      if (ch === 'game:state') {
        // прячем окно только если есть иконка в трее, чтобы его можно было вернуть
        if (payload.state === 'running' && conf.hideOnLaunch && win && tray) win.hide();
        if ((payload.state === 'idle' || payload.state === 'crashed') && win && !win.isVisible()) {
          win.show();
          win.focus();
        }
      }
    });
  });
  handle('game:kill', () => Game.kill());
  handle('game:running', () => Game.isRunning());

  handle('accounts:list', () => store.listAccounts());
  handle('accounts:addOffline', (name) => store.addOffline(name));
  handle('accounts:loginMicrosoft', () => Auth.signIn(win));
  handle('accounts:remove', async (id) => {
    await store.removeAccount(id);
    return store.listAccounts();
  });
  handle('accounts:setSkin', async ({ id, skinId }) => {
    await store.patchAccount(id, { skinId: skinId || '' });
    return store.listAccounts();
  });
  handle('accounts:refresh', (id) => Auth.refreshProfile(id));

  handle('skins:list', () => skins.list());
  handle('skins:save', (s) => skins.save(s));
  handle('skins:remove', async (id) => {
    await skins.remove(id);
    for (const a of await store.listAccounts()) if (a.skinId === id) await store.patchAccount(a.id, { skinId: '' });
    return skins.list();
  });
  handle('skins:fetchByName', (name) => skins.fetchByName(name));
  handle('skins:fetchUrl', (url) => skins.fetchUrl(url));
  handle('skins:uploadMicrosoft', async ({ accountId, dataUrl, model }) => {
    const m = /^data:image\/png;base64,(.+)$/.exec(dataUrl || '');
    if (!m) throw U.err('err.skin.pngExpected');
    return Auth.uploadSkin(accountId, Buffer.from(m[1], 'base64'), model);
  });
  handle('skins:capes', (accountId) => Auth.listCapes(accountId));
  handle('skins:setCape', ({ accountId, capeId }) => Auth.setCape(accountId, capeId || ''));

  handle('settings:get', () => store.getConfig());
  handle('settings:set', async (patch) => {
    const conf = await store.setConfig(patch);
    if (patch && 'locale' in patch) {
      cachedLocale = conf.locale || 'auto';
      buildTrayMenu();
    }
    return conf;
  });
  handle('app:systemLocales', () => ({ locale: app.getLocale(), preferred: typeof app.getPreferredSystemLanguages === 'function' ? app.getPreferredSystemLanguages() : [] }));

  handle('java:detect', async () => {
    const sys = await Java.system();
    return sys ? { found: true, bin: sys.bin, major: sys.major, text: sys.text } : { found: false };
  });
  handle('dialog:pickJava', async () => {
    const r = await dialog.showOpenDialog(win, { title: MT.t(MT.resolve(cachedLocale, app.getLocale()), 'pickJava'), properties: ['openFile'] });
    return r.canceled ? '' : r.filePaths[0];
  });

  handle('shell:openRoot', () => shell.openPath(P.root()));
  handle('shell:openInstance', async (versionId) => {
    const conf = await store.getConfig();
    const dir = await V.gameDirOf(versionId, conf);
    await fs.promises.mkdir(dir, { recursive: true });
    return shell.openPath(dir);
  });
  handle('shell:openExternal', (url) => {
    if (!/^https:\/\//.test(url)) throw U.err('err.httpsOnly');
    return shell.openExternal(url);
  });

  handle('mods:search', (q) => mods.search(q));
  handle('mods:project', (q) => mods.project({ ...q, kind: 'mod' }));
  handle('shaders:project', (q) => mods.project({ ...q, kind: 'shader' }));
  handle('shaders:search', (q) => mods.searchShaders(q));
  handle('shaders:install', (q) => mods.installShader(q, throttle((p) => emit('shaders:progress', p), (p) => p.stage !== 'download')));
  handle('shaders:list', (versionId) => mods.listShaders(versionId));
  handle('shaders:remove', (q) => mods.removeShader(q));
  handle('mods:install', (q) => mods.install(q, throttle((f) => emit('mods:progress', { projectId: q && q.projectId, percent: f }), (f) => f >= 1)));
  handle('mods:list', (versionId) => mods.listInstalled(versionId));
  handle('mods:remove', (q) => mods.remove(q));
  handle('mods:toggle', (q) => mods.toggle(q));
  handle('net:diagnose', () => NetDiag.diagnose(APP_VERSION));
  handle('shell:openLogs', async () => {
    const dir = path.join(P.root(), 'logs');
    await fs.promises.mkdir(dir, { recursive: true });
    return shell.openPath(dir);
  });
}

app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  }
});

app.whenReady().then(async () => {
  if (!gotLock) return;
  await fs.promises.mkdir(P.root(), { recursive: true });
  try {
    cachedLocale = (await store.getConfig()).locale || 'auto';
  } catch {
    /* настройки ещё не созданы */
  }
  NetDiag.checkTransport().catch(() => {});
  registerIpc();
  createWindow();
  createTray();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (!isMac) app.quit();
});
