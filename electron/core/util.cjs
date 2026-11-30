'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { pipeline } = require('stream/promises');
const { Readable } = require('stream');

const UA = 'NeoLauncher/1.1.1 (+https://github.com/neo-launcher)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Языконезависимое сообщение для интерфейса: ⟦ключ|{"параметр":"значение"}⟧.
 * Интерфейс переводит его на выбранный язык (src/lib/i18n.ts → tr()).
 */
function msg(key, vars) {
  return vars && Object.keys(vars).length ? `⟦${key}|${JSON.stringify(vars)}⟧` : `⟦${key}⟧`;
}
/** Ошибка с локализуемым текстом */
function err(key, vars, cause) {
  const e = new Error(msg(key, vars), cause ? { cause } : undefined);
  e.i18nKey = key;
  return e;
}

const REQUEST_TIMEOUT = 30000; // ожидание ответа сервера
const IDLE_TIMEOUT = 45000; // максимальная пауза между кусками данных при скачивании

function isTimeout(e) {
  return !!e && (e.name === 'TimeoutError' || e.name === 'AbortError' || e.code === 'ETIMEDOUT' || e.code === 'UND_ERR_CONNECT_TIMEOUT');
}

/**
 * fetch с повторами и таймаутом. opts.timeout (мс) — общий лимит на запрос,
 * включая чтение тела для fetchJson/fetchText. 0 — без общего лимита (используется download,
 * где действует собственный таймаут простоя).
 */
async function fetchRetry(url, opts = {}, tries = 3) {
  const { timeout = REQUEST_TIMEOUT, signal: outer, ...rest } = opts;
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const signals = [];
      if (timeout > 0) signals.push(AbortSignal.timeout(timeout));
      if (outer) signals.push(outer);
      const signal = signals.length > 1 ? AbortSignal.any(signals) : signals[0];
      const res = await fetch(url, { redirect: 'follow', ...rest, signal, headers: { 'User-Agent': UA, ...(rest.headers || {}) } });
      if (!res.ok) {
        const e = err('err.http', { status: res.status, url: String(url) });
        e.status = res.status;
        throw e;
      }
      return res;
    } catch (e) {
      lastErr = isTimeout(e) && !e.status ? err('err.timeout', { sec: Math.round((timeout || REQUEST_TIMEOUT) / 1000), url: String(url) }, e) : e;
      if (outer && outer.aborted) break;
      if (e.status && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) break;
      if (i < tries - 1) await sleep(500 * (i + 1));
    }
  }
  throw lastErr;
}

async function fetchJson(url, opts) {
  const res = await fetchRetry(url, opts);
  try {
    return await res.json();
  } catch (e) {
    if (isTimeout(e)) throw err('err.timeout', { sec: Math.round(((opts && opts.timeout) || REQUEST_TIMEOUT) / 1000), url: String(url) }, e);
    throw err('err.badJson', { url: String(url) }, e);
  }
}
async function fetchText(url, opts) {
  const res = await fetchRetry(url, opts);
  try {
    return await res.text();
  } catch (e) {
    if (isTimeout(e)) throw err('err.timeout', { sec: Math.round(((opts && opts.timeout) || REQUEST_TIMEOUT) / 1000), url: String(url) }, e);
    throw e;
  }
}

function sha1File(p) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha1');
    const s = fs.createReadStream(p);
    s.on('error', reject);
    s.on('data', (d) => h.update(d));
    s.on('end', () => resolve(h.digest('hex')));
  });
}

async function fileOk(p, { sha1, size } = {}) {
  try {
    const st = await fs.promises.stat(p);
    if (!st.isFile() || st.size === 0) return false;
    if (size != null && st.size !== size) return false;
    if (sha1) return (await sha1File(p)) === String(sha1).toLowerCase();
    return true;
  } catch {
    return false;
  }
}

function networkErrorDetails(error) {
  const parts = [];
  let current = error;
  const seen = new Set();
  while (current && !seen.has(current)) {
    seen.add(current);
    if (current.message) parts.push(current.message);
    if (current.code) parts.push(`code ${current.code}`);
    current = current.cause;
  }
  return [...new Set(parts)].join(' → ') || String(error);
}

/** Проверка, что URL использует HTTPS и ведёт на один из разрешённых хостов */
function hostAllowed(url, hosts) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== 'https:') return false;
  if (u.username || u.password) return false;
  const h = u.hostname.toLowerCase();
  return hosts.some((x) => h === x || h.endsWith('.' + x));
}

/**
 * Скачивание с проверкой.
 *  opts.sha1 / opts.size — обязательное совпадение контрольной суммы/размера;
 *  opts.allowedHosts — список доменов, на которые разрешено попасть после перенаправлений (только HTTPS);
 *  opts.validate(tmpPath) — дополнительная проверка содержимого до установки (например, целостность ZIP);
 *  opts.onProgress(done, total) — прогресс по байтам;
 *  opts.maxSize — защита от неожиданно огромных файлов.
 */
async function download(url, dest, opts = {}) {
  if (!opts.force && (await fileOk(dest, opts))) {
    if (opts.onProgress) opts.onProgress(1, 1);
    return false;
  }
  if (opts.allowedHosts && !hostAllowed(url, opts.allowedHosts)) throw err('err.untrustedUrl', { url: String(url) });
  await fs.promises.mkdir(path.dirname(dest), { recursive: true });
  let lastErr;
  const attempts = opts.attempts || 3;
  for (let i = 0; i < attempts; i++) {
    const tmp = dest + '.part';
    const ctrl = new AbortController();
    let idle = setTimeout(() => ctrl.abort(new DOMException('idle', 'TimeoutError')), REQUEST_TIMEOUT);
    const bump = () => {
      clearTimeout(idle);
      idle = setTimeout(() => ctrl.abort(new DOMException('idle', 'TimeoutError')), IDLE_TIMEOUT);
    };
    try {
      const res = await fetchRetry(url, { timeout: 0, signal: ctrl.signal }, 1);
      bump();
      // финальный адрес после перенаправлений тоже обязан быть доверенным
      if (opts.allowedHosts && res.url && !hostAllowed(res.url, opts.allowedHosts)) {
        const e = err('err.untrustedRedirect', { url: String(res.url) });
        e.fatal = true;
        throw e;
      }
      if (!res.body) throw err('err.emptyBody');
      const total = Number(res.headers.get('content-length')) || opts.size || 0;
      if (opts.maxSize && total > opts.maxSize) {
        const e = err('err.tooLarge', { size: (total / 1048576).toFixed(1) });
        e.fatal = true;
        throw e;
      }
      let got = 0;
      const src = Readable.fromWeb(res.body);
      src.on('data', (chunk) => {
        got += chunk.length;
        bump();
        if (opts.maxSize && got > opts.maxSize) src.destroy(err('err.tooLarge', { size: (got / 1048576).toFixed(1) }));
        if (opts.onProgress) opts.onProgress(got, total);
      });
      await pipeline(src, fs.createWriteStream(tmp));
      clearTimeout(idle);
      const st = await fs.promises.stat(tmp);
      if (st.size === 0) throw err('err.emptyFile');
      if (opts.size != null && st.size !== opts.size) throw err('err.sizeMismatch', { expected: opts.size, got: st.size });
      if (opts.sha1 && (await sha1File(tmp)) !== String(opts.sha1).toLowerCase()) throw err('err.sha1Mismatch');
      if (opts.validate) await opts.validate(tmp);
      await fs.promises.rename(tmp, dest);
      return true;
    } catch (e) {
      clearTimeout(idle);
      lastErr = isTimeout(e) || isTimeout(e.cause) ? err('err.stalled', { sec: IDLE_TIMEOUT / 1000 }, e) : e;
      await fs.promises.rm(tmp, { force: true }).catch(() => {});
      if (e.fatal || (e.status && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429)) break;
      if (i < attempts - 1) await sleep(700 * (i + 1));
    }
  }
  throw err('err.download', { url: String(url), reason: networkErrorDetails(lastErr) }, lastErr);
}

async function pool(items, limit, worker) {
  let i = 0;
  let firstErr = null;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length && !firstErr) {
      const idx = i++;
      try {
        await worker(items[idx], idx);
      } catch (e) {
        firstErr = e;
      }
    }
  });
  await Promise.all(runners);
  if (firstErr) throw firstErr;
}

function osInfo() {
  return {
    name: process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'osx' : 'linux',
    arch: process.arch === 'arm64' ? 'arm64' : process.arch === 'ia32' ? 'x86' : 'x86_64',
  };
}

async function exists(p) {
  try {
    await fs.promises.access(p);
    return true;
  } catch {
    return false;
  }
}

async function readJson(p, fallback) {
  try {
    return JSON.parse(await fs.promises.readFile(p, 'utf8'));
  } catch {
    return fallback;
  }
}

async function writeJson(p, data) {
  await fs.promises.mkdir(path.dirname(p), { recursive: true });
  await fs.promises.writeFile(p, JSON.stringify(data, null, 2));
}

/** Сравнение версий вида 1.20.1 / 47.2.0 */
function cmpVer(a, b) {
  const pa = String(a).split(/[.\-_]/).map((x) => parseInt(x, 10));
  const pb = String(b).split(/[.\-_]/).map((x) => parseInt(x, 10));
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = Number.isNaN(pa[i]) ? 0 : pa[i] || 0;
    const y = Number.isNaN(pb[i]) ? 0 : pb[i] || 0;
    if (x !== y) return x - y;
  }
  return 0;
}

function mcMinor(id) {
  const m = /^(\d+)\.(\d+)(?:\.(\d+))?/.exec(id || '');
  if (!m) return null;
  return { major: +m[1], minor: +m[2], patch: +(m[3] || 0) };
}

module.exports = {
  UA, sleep, msg, err, isTimeout, hostAllowed, REQUEST_TIMEOUT, fetchRetry, fetchJson, fetchText, sha1File, fileOk, download, pool, networkErrorDetails,
  osInfo, exists, readJson, writeJson, cmpVer, mcMinor, os,
};
