export type Loader = 'vanilla' | 'fabric' | 'forge' | 'neoforge' | 'optifine' | 'quilt';
export type VanillaType = 'release' | 'snapshot' | 'old_beta' | 'old_alpha';
export type SkinModel = 'classic' | 'slim';

export interface AppInfo {
  version: string;
  /** путь к запущенному EXE — видно, какая копия лаунчера работает */
  exe?: string;
  platform: string;
  arch: string;
  root: string;
  electron: string;
}

export interface VanillaVersion {
  id: string;
  type: VanillaType;
  releaseTime: string;
}
export interface ForgeEntry {
  mc: string;
  version: string;
  full: string;
  recommended: boolean;
  latest: boolean;
}
export interface NeoEntry {
  mc: string;
  version: string;
  full: string;
  beta: boolean;
  legacy: boolean;
}
export interface OptiEntry {
  mc: string;
  type: string;
  patch: string;
  preview: boolean;
  filename: string;
}

export interface Catalog {
  vanilla: { latest: { release?: string; snapshot?: string }; versions: VanillaVersion[] };
  fabric: { games: { version: string; stable: boolean }[]; loaders: { version: string; stable: boolean }[] };
  forge: ForgeEntry[];
  neoforge: NeoEntry[];
  optifine: OptiEntry[];
  errors: string[];
  updatedAt: number;
}

export interface InstalledVersion {
  id: string;
  type: string;
  loader: Loader;
  mc: string;
  releaseTime: string | null;
  installedAt: number;
}

export interface InstallRequest {
  key: string;
  kind: 'vanilla' | 'fabric' | 'forge' | 'neoforge' | 'optifine';
  mc: string;
  loader?: string; // fabric loader version
  version?: string;
  full?: string;
  legacy?: boolean;
  type?: string;
  patch?: string;
}

export interface InstallProgress {
  key: string;
  state: 'queued' | 'running' | 'done' | 'error';
  percent: number;
  text: string;
  versionId?: string;
}

export interface Account {
  id: string;
  type: 'offline' | 'microsoft';
  name: string;
  uuid: string;
  skinId: string;
  skinUrl: string;
  model: SkinModel;
  expired: boolean;
}

export interface SkinEntry {
  id: string;
  name: string;
  model: SkinModel;
  dataUrl: string;
  updated: number;
}

export interface Settings {
  ramMb: number;
  javaPath: string;
  jvmArgs: string;
  isolate: boolean;
  hideOnLaunch: boolean;
  fullscreen: boolean;
  width: number;
  height: number;
  msClientId: string;
  selectedAccount: string;
  selectedVersion: string;
  autoRefreshMin: number;
  locale: string;
}

export interface GameState {
  state: 'idle' | 'preparing' | 'running' | 'crashed';
  versionId?: string;
  text?: string;
  percent?: number;
  code?: number | string;
  tail?: string[];
  pid?: number;
  hint?: string;
}

export interface ModHit {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string | null;
  author: string;
  downloads: number;
}
export interface ModFile {
  file: string;
  size: number;
  enabled: boolean;
}
export interface ShaderFile {
  file: string;
  size: number;
}
export interface ShaderProgress {
  projectId: string;
  stage: 'resolve' | 'download' | 'verify' | 'done';
  percent: number;
}
export interface Cape {
  id: string;
  alias: string;
  url: string;
  active: boolean;
}

export interface NetDiagnosis {
  ok: boolean;
  hints: string[];
  results: { name: string; host: string; chromium: boolean; node: boolean }[];
  report: string;
}

export interface NeoApi {
  isElectron: boolean;
  platform: string;
  app: { info(): Promise<AppInfo>; systemLocales(): Promise<{ locale: string; preferred: string[] }>; diagnoseNetwork(): Promise<NetDiagnosis> };
  catalog: { all(force?: boolean): Promise<Catalog> };
  installed: { list(): Promise<InstalledVersion[]>; remove(id: string): Promise<InstalledVersion[]>; createCustom(req: { name: string; mc: string }): Promise<string> };
  install: { start(req: InstallRequest): Promise<string>; onProgress(cb: (p: InstallProgress) => void): () => void };
  game: {
    launch(req: { versionId: string; accountId: string }): Promise<{ pid: number }>;
    kill(): Promise<void>;
    running(): Promise<boolean>;
    onState(cb: (s: GameState) => void): () => void;
    onLog(cb: (l: { line: string }) => void): () => void;
  };
  accounts: {
    list(): Promise<Account[]>;
    addOffline(name: string): Promise<Account>;
    loginMicrosoft(): Promise<Account>;
    remove(id: string): Promise<Account[]>;
    setSkin(id: string, skinId: string): Promise<Account[]>;
    refresh(id: string): Promise<Account[]>;
  };
  skins: {
    list(): Promise<SkinEntry[]>;
    save(s: { id?: string; name: string; model: SkinModel; dataUrl: string }): Promise<SkinEntry>;
    remove(id: string): Promise<SkinEntry[]>;
    fetchByName(name: string): Promise<{ dataUrl: string; model: SkinModel; name: string }>;
    fetchUrl(url: string): Promise<string>;
    uploadMicrosoft(req: { accountId: string; dataUrl: string; model: SkinModel }): Promise<Account[]>;
    capes(accountId: string): Promise<{ capes: Cape[]; activeId: string }>;
    setCape(accountId: string, capeId: string): Promise<{ capes: Cape[]; activeId: string; pending?: boolean }>;
  };
  settings: { get(): Promise<Settings>; set(p: Partial<Settings>): Promise<Settings> };
  java: { detect(): Promise<{ found: boolean; bin?: string; major?: number | null; text?: string }>; pick(): Promise<string> };
  shell: { openRoot(): Promise<void>; openLogs(): Promise<void>; openInstance(id: string): Promise<void>; openExternal(url: string): Promise<void> };
  shaders: {
    search(q: { versionId: string; query: string; offset?: number }): Promise<{ total: number; hits: ModHit[] }>;
    install(q: { versionId: string; projectId: string }): Promise<{ file: string; version: string; dir: string }>;
    list(versionId: string): Promise<ShaderFile[]>;
    remove(q: { versionId: string; file: string }): Promise<ShaderFile[]>;
    onProgress(cb: (p: ShaderProgress) => void): () => void;
  };
  mods: {
    search(q: { versionId: string; query: string; offset?: number }): Promise<{ total: number; hits: ModHit[] }>;
    install(q: { versionId: string; projectId: string }): Promise<string[]>;
    list(versionId: string): Promise<ModFile[]>;
    remove(q: { versionId: string; file: string }): Promise<void>;
    toggle(q: { versionId: string; file: string }): Promise<void>;
    onProgress(cb: (p: { projectId: string; percent: number }) => void): () => void;
  };
}
