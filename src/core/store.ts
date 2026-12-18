import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_GLOBAL_PREFERENCES,
  type BookPreferences,
  type BookProgress,
  type GlobalPreferences,
  type LibraryRoot,
  type PageMeta,
  type ProgressUpdateInput,
  type ProgressUpdateResult,
} from '../shared/types.ts';
import { MangaError } from './errors.ts';

interface LibraryFile {
  version: 1;
  roots: LibraryRoot[];
}

interface ProgressFile {
  version: 1;
  books: Record<string, BookProgress>;
  bookPrefs: Record<string, BookPreferences>;
}

interface PreferencesFile {
  version: 1;
  preferences: GlobalPreferences;
}

interface ChapterDimCacheEntry {
  signature: string;
  pages: PageMeta[];
  updatedAt: number;
}

interface IndexCacheFile {
  version: 1;
  chapters: Record<string, ChapterDimCacheEntry>;
}

export function resolveConfigDir(
  env: NodeJS.ProcessEnv = process.env,
  homeDir: string = os.homedir(),
): string {
  const override = env.OPENCHAMBER_MANGA_CONFIG_DIR?.trim();
  if (override) return path.resolve(override);
  return path.join(homeDir, '.config', 'openchamber', 'manga');
}

export function resolveDataDir(
  env: NodeJS.ProcessEnv = process.env,
  homeDir: string = os.homedir(),
): string {
  const fromEnv = env.OPENCHAMBER_SERVICE_DATA_DIR?.trim();
  if (fromEnv) return path.resolve(fromEnv);
  return resolveConfigDir(env, homeDir);
}

async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  const dir = path.dirname(filePath);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const tmp = path.join(dir, `.${path.basename(filePath)}.${randomBytes(6).toString('hex')}.tmp`);
  try {
    await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
    await rename(tmp, filePath);
  } catch (err) {
    await rm(tmp, { force: true }).catch(() => undefined);
    throw new MangaError(
      'STORE_WRITE_FAILED',
      500,
      `写入持久化文件失败：${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

async function readStrictJson<T>(filePath: string, label: string): Promise<T | null> {
  let raw: string;
  try {
    raw = await readFile(filePath, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return null;
    }
    throw new MangaError('STORE_READ_FAILED', 500, `无法读取 ${label} 配置文件`);
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('invalid root object');
    }
    return parsed as T;
  } catch {
    throw new MangaError(
      'STORE_CORRUPT',
      500,
      `${label} 配置文件已损坏（已保留原文件未覆盖）：${filePath}`,
    );
  }
}

export class MangaStore {
  readonly dataDir: string;
  readonly cacheDir: string;
  private readonly legacyDir: string | null;
  private readonly libraryPath: string;
  private readonly progressPath: string;
  private readonly preferencesPath: string;
  private readonly indexCachePath: string;
  private migrated = false;
  private dimCacheLoaded = false;
  private dimCache: Record<string, ChapterDimCacheEntry> = {};
  private dimFlushTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(configDir: string, options: { cacheDir?: string; legacyDir?: string | null } = {}) {
    this.dataDir = configDir;
    this.cacheDir = options.cacheDir ?? configDir;
    this.legacyDir =
      options.legacyDir && path.resolve(options.legacyDir) !== path.resolve(configDir)
        ? path.resolve(options.legacyDir)
        : null;
    this.libraryPath = path.join(configDir, 'library.json');
    this.progressPath = path.join(configDir, 'progress.json');
    this.preferencesPath = path.join(configDir, 'preferences.json');
    this.indexCachePath = path.join(this.cacheDir, 'index-cache.json');
  }

  /**
   * One-time best-effort migration from legacy OPENCHAMBER_SERVICE_DATA_DIR
   * into persistent ~/.config/openchamber/manga/ so updates/reinstalls never lose config.
   */
  private async ensureMigrated(): Promise<void> {
    if (this.migrated) return;
    this.migrated = true;
    if (!this.legacyDir) return;
    const files = ['library.json', 'progress.json', 'preferences.json'];
    for (const filename of files) {
      const dest = path.join(this.dataDir, filename);
      const src = path.join(this.legacyDir, filename);
      try {
        await readFile(dest, 'utf8');
        continue; // destination already exists
      } catch (err) {
        if ((err as NodeJS.ErrnoException)?.code !== 'ENOENT') continue;
      }
      try {
        const raw = await readFile(src, 'utf8');
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          await atomicWriteJson(dest, parsed);
        }
      } catch {
        // Ignore missing or unreadable legacy file
      }
    }
  }

  async readRoots(): Promise<LibraryRoot[]> {
    await this.ensureMigrated();
    const parsed = await readStrictJson<LibraryFile>(this.libraryPath, '书库');
    if (!parsed) return [];
    if (parsed.version !== 1 || !Array.isArray(parsed.roots)) {
      throw new MangaError('STORE_CORRUPT', 500, `书库配置文件格式不受支持：${this.libraryPath}`);
    }
    return parsed.roots
      .filter(
        (item): item is LibraryRoot =>
          Boolean(
            item &&
              typeof item.id === 'string' &&
              typeof item.path === 'string' &&
              typeof item.label === 'string' &&
              typeof item.addedAt === 'number',
          ),
      )
      .map((item) => {
        const excluded = Array.isArray(item.excludedRelativePaths)
          ? [...new Set(item.excludedRelativePaths.filter((p): p is string => typeof p === 'string' && p.length > 0))]
          : [];
        return excluded.length > 0
          ? { ...item, excludedRelativePaths: excluded }
          : { id: item.id, path: item.path, label: item.label, addedAt: item.addedAt };
      });
  }

  async writeRoots(roots: LibraryRoot[]): Promise<void> {
    await atomicWriteJson(this.libraryPath, { version: 1, roots } satisfies LibraryFile);
  }

  async readProgressState(): Promise<{
    books: Record<string, BookProgress>;
    bookPrefs: Record<string, BookPreferences>;
  }> {
    await this.ensureMigrated();
    const parsed = await readStrictJson<ProgressFile>(this.progressPath, '阅读进度');
    if (!parsed) {
      return { books: {}, bookPrefs: {} };
    }
    if (parsed.version !== 1 || typeof parsed.books !== 'object' || parsed.books === null) {
      throw new MangaError('STORE_CORRUPT', 500, `阅读进度文件格式不受支持：${this.progressPath}`);
    }
    const bookPrefs =
      parsed.bookPrefs && typeof parsed.bookPrefs === 'object' && !Array.isArray(parsed.bookPrefs)
        ? parsed.bookPrefs
        : {};
    return {
      books: parsed.books,
      bookPrefs,
    };
  }

  async updateProgress(
    input: ProgressUpdateInput,
    chapterTitle: string,
  ): Promise<ProgressUpdateResult> {
    const state = await this.readProgressState();
    const existing = state.books[input.bookId];
    if (existing && !input.force && existing.updatedAt > input.updatedAt) {
      return { progress: existing, accepted: false };
    }

    const completedSet = new Set(existing?.completedChapterIds ?? []);
    if (input.completed === true) {
      completedSet.add(input.chapterId);
    } else if (input.completed === false) {
      completedSet.delete(input.chapterId);
    } else if (
      input.position.kind === 'pages' &&
      input.position.totalPages > 0 &&
      input.position.pageIndex >= input.position.totalPages - 1
    ) {
      completedSet.add(input.chapterId);
    }

    const chapterPages: Record<string, number> = {
      ...(existing?.chapterPages ?? {}),
    };
    if (input.position.kind === 'pages') {
      chapterPages[input.chapterId] = input.position.pageIndex;
    }

    const next: BookProgress = {
      bookId: input.bookId,
      chapterId: input.chapterId,
      chapterTitle,
      position: input.position,
      completedChapterIds: [...completedSet],
      chapterPages,
      updatedAt: input.updatedAt,
    };

    state.books[input.bookId] = next;
    await atomicWriteJson(this.progressPath, {
      version: 1,
      books: state.books,
      bookPrefs: state.bookPrefs,
    } satisfies ProgressFile);
    return { progress: next, accepted: true };
  }

  async updateBookPreferences(
    bookId: string,
    patch: Partial<BookPreferences>,
  ): Promise<BookPreferences> {
    const state = await this.readProgressState();
    const current = state.bookPrefs[bookId] ?? {};
    const next: BookPreferences = { ...current };
    if (patch.favorite !== undefined) next.favorite = patch.favorite;
    if (patch.readingMode !== undefined) next.readingMode = patch.readingMode;
    if (patch.readingDirection !== undefined) next.readingDirection = patch.readingDirection;
    if (patch.fitMode !== undefined) next.fitMode = patch.fitMode;
    if (patch.spreadMode !== undefined) next.spreadMode = patch.spreadMode;
    state.bookPrefs[bookId] = next;
    await atomicWriteJson(this.progressPath, {
      version: 1,
      books: state.books,
      bookPrefs: state.bookPrefs,
    } satisfies ProgressFile);
    return next;
  }

  async readPreferences(): Promise<GlobalPreferences> {
    await this.ensureMigrated();
    const parsed = await readStrictJson<PreferencesFile>(this.preferencesPath, '全局阅读偏好');
    if (!parsed) return { ...DEFAULT_GLOBAL_PREFERENCES };
    if (parsed.version !== 1 || !parsed.preferences || typeof parsed.preferences !== 'object') {
      throw new MangaError('STORE_CORRUPT', 500, `阅读偏好文件格式不受支持：${this.preferencesPath}`);
    }
    return {
      ...DEFAULT_GLOBAL_PREFERENCES,
      ...parsed.preferences,
    };
  }

  async updatePreferences(patch: Partial<GlobalPreferences>): Promise<GlobalPreferences> {
    const current = await this.readPreferences();
    const next: GlobalPreferences = {
      defaultMode: patch.defaultMode ?? current.defaultMode,
      defaultDirection: patch.defaultDirection ?? current.defaultDirection,
      defaultFit: patch.defaultFit ?? current.defaultFit,
      stripMaxWidthPct:
        patch.stripMaxWidthPct !== undefined
          ? Math.max(50, Math.min(100, Math.round(patch.stripMaxWidthPct)))
          : current.stripMaxWidthPct,
      darkCanvas: patch.darkCanvas ?? current.darkCanvas,
      preloadCount:
        patch.preloadCount !== undefined
          ? Math.max(0, Math.min(6, Math.round(patch.preloadCount)))
          : current.preloadCount,
      privacyMode: patch.privacyMode ?? current.privacyMode,
      privacyStyle: patch.privacyStyle ?? current.privacyStyle,
      privacyMaskTitle: patch.privacyMaskTitle ?? current.privacyMaskTitle,
    };
    await atomicWriteJson(this.preferencesPath, {
      version: 1,
      preferences: next,
    } satisfies PreferencesFile);
    return next;
  }

  private async ensureDimCacheLoaded(): Promise<void> {
    if (this.dimCacheLoaded) return;
    this.dimCacheLoaded = true;
    try {
      const raw = await readFile(this.indexCachePath, 'utf8');
      const parsed = JSON.parse(raw) as IndexCacheFile;
      if (parsed && parsed.version === 1 && parsed.chapters && typeof parsed.chapters === 'object') {
        this.dimCache = parsed.chapters;
      }
    } catch {
      // Derived cache: safe to rebuild if missing or corrupt
      this.dimCache = {};
    }
  }

  async getCachedChapterPages(chapterId: string, signature: string): Promise<PageMeta[] | null> {
    await this.ensureDimCacheLoaded();
    const entry = this.dimCache[chapterId];
    if (!entry || entry.signature !== signature) return null;
    return entry.pages;
  }

  async setCachedChapterPages(
    chapterId: string,
    signature: string,
    pages: PageMeta[],
  ): Promise<void> {
    await this.ensureDimCacheLoaded();
    this.dimCache[chapterId] = { signature, pages, updatedAt: Date.now() };
    const keys = Object.keys(this.dimCache);
    if (keys.length > 600) {
      keys.sort((a, b) => this.dimCache[a].updatedAt - this.dimCache[b].updatedAt);
      for (const oldKey of keys.slice(0, keys.length - 500)) {
        delete this.dimCache[oldKey];
      }
    }
    this.scheduleDimFlush();
  }

  private scheduleDimFlush(): void {
    if (this.dimFlushTimer) return;
    this.dimFlushTimer = setTimeout(() => {
      this.dimFlushTimer = null;
      void atomicWriteJson(this.indexCachePath, {
        version: 1,
        chapters: this.dimCache,
      } satisfies IndexCacheFile).catch(() => undefined);
    }, 1000);
    this.dimFlushTimer.unref?.();
  }

  async flushIndexCache(): Promise<void> {
    if (this.dimFlushTimer) {
      clearTimeout(this.dimFlushTimer);
      this.dimFlushTimer = null;
    }
    if (!this.dimCacheLoaded) return;
    await atomicWriteJson(this.indexCachePath, {
      version: 1,
      chapters: this.dimCache,
    } satisfies IndexCacheFile).catch(() => undefined);
  }
}
