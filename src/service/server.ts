import { randomBytes, timingSafeEqual } from 'node:crypto';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createServiceHost } from '@openchamber/sdk';
import type {
  BookDetailPayload,
  BookPreferences,
  BookProgress,
  BookSummary,
  BootstrapPayload,
  CacheScope,
  ChapterPagesPayload,
  ChapterSummary,
  FitMode,
  GlobalPreferences,
  LibraryRoot,
  PrivacyStyle,
  ProgressUpdateInput,
  QualityPreset,
  ReadingDirection,
  ReadingMode,
  ReadingPosition,
} from '../shared/types.ts';
import {
  browseDirectory,
  getFormatAdapter,
  readBookCover,
  type AdapterContext,
} from '../core/adapter.ts';
import { CacheManager } from '../core/cache-manager.ts';
import { isMangaError, MangaError } from '../core/errors.ts';
import { resolveCanonicalDirectory } from '../core/path-guard.ts';
import {
  previewDirectoryBooks,
  scanLibraryRoots,
  type IndexedBook,
  type ScanResult,
} from '../core/scanner.ts';
import { MangaStore, resolveConfigDir, resolveDataDir } from '../core/store.ts';
import {
  buildCapabilities,
  detectTools,
  type ResolvedTools,
} from '../core/tools.ts';

export const SERVICE_VERSION = '0.5.0';
const MAX_JSON_BODY_BYTES = 64 * 1024;
const VALID_QUALITIES = new Set<QualityPreset>(['saver', 'balanced', 'original']);
const VALID_MODES = new Set<ReadingMode>(['strip', 'paged']);
const VALID_DIRECTIONS = new Set<ReadingDirection>(['rtl', 'ltr']);
const VALID_FITS = new Set<FitMode>(['width', 'height', 'contain']);
const VALID_CACHE_SCOPES = new Set<CacheScope>(['all', 'thumbs', 'pages', 'cbr']);
const VALID_PRIVACY_STYLES = new Set<PrivacyStyle>(['mosaic', 'blur', 'solid']);

export interface MangaServiceOptions {
  token: string;
  dataDir?: string;
  homeDir?: string;
  env?: NodeJS.ProcessEnv;
  toolsOverride?: ResolvedTools;
}

export interface MangaServiceInstance {
  server: http.Server;
  store: MangaStore;
  cache: CacheManager;
  dispose: () => Promise<void>;
}

function sendJson(res: http.ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function sendBytes(res: http.ServerResponse, status: number, bytes: Buffer, mime: string): void {
  res.writeHead(status, {
    'Content-Type': mime,
    'Content-Length': String(bytes.byteLength),
    'Cache-Control': 'no-store',
  });
  res.end(bytes);
}

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let failed = false;
    req.on('data', (chunk: Buffer) => {
      if (failed) return;
      size += chunk.length;
      if (size > MAX_JSON_BODY_BYTES) {
        failed = true;
        chunks.length = 0;
        reject(new MangaError('PAYLOAD_TOO_LARGE', 413, '请求体超过 64 KiB 上限'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('error', () => reject(new MangaError('INVALID_REQUEST', 400, '请求连接中断')));
    req.on('end', () => {
      if (failed) return;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('not object');
        }
        resolve(parsed as Record<string, unknown>);
      } catch {
        reject(new MangaError('INVALID_JSON', 400, '请求体必须是有效的 JSON 对象'));
      }
    });
  });
}

function tokenMatches(header: string | undefined, expectedToken: string): boolean {
  if (typeof header !== 'string') return false;
  const expected = `Bearer ${expectedToken}`;
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function requireString(obj: Record<string, unknown>, key: string, maxLen: number): string {
  const value = typeof obj[key] === 'string' ? obj[key].trim() : '';
  if (!value) throw new MangaError('INVALID_REQUEST', 400, `缺少参数 ${key}`);
  if (value.length > maxLen) throw new MangaError('INVALID_REQUEST', 400, `参数 ${key} 过长`);
  return value;
}

function optionalString(obj: Record<string, unknown>, key: string, maxLen: number): string | undefined {
  if (obj[key] === undefined) return undefined;
  if (typeof obj[key] !== 'string') {
    throw new MangaError('INVALID_REQUEST', 400, `参数 ${key} 必须是字符串`);
  }
  const value = obj[key].trim();
  if (value.length > maxLen) throw new MangaError('INVALID_REQUEST', 400, `参数 ${key} 过长`);
  return value || undefined;
}

function parseStringList(raw: unknown, key: string, maxItems = 2000): string[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    throw new MangaError('INVALID_REQUEST', 400, `${key} 必须是字符串数组`);
  }
  if (raw.length > maxItems) {
    throw new MangaError('INVALID_REQUEST', 400, `${key} 条目过多`);
  }
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string' || item.length === 0 || item.length > 1024) {
      throw new MangaError('INVALID_REQUEST', 400, `${key} 包含无效路径项`);
    }
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function parsePosition(raw: unknown): ReadingPosition {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new MangaError('INVALID_REQUEST', 400, 'position 必须是对象');
  }
  const rec = raw as Record<string, unknown>;
  if (rec.kind === 'pages') {
    const pageIndex = Number(rec.pageIndex);
    const totalPages = Number(rec.totalPages);
    if (!Number.isInteger(pageIndex) || pageIndex < 0) {
      throw new MangaError('INVALID_REQUEST', 400, 'pageIndex 必须是非负整数');
    }
    if (!Number.isInteger(totalPages) || totalPages < 0) {
      throw new MangaError('INVALID_REQUEST', 400, 'totalPages 必须是非负整数');
    }
    const scrollRatio =
      rec.scrollRatio === undefined ? undefined : Number(rec.scrollRatio);
    if (scrollRatio !== undefined && (!Number.isFinite(scrollRatio) || scrollRatio < 0 || scrollRatio > 1)) {
      throw new MangaError('INVALID_REQUEST', 400, 'scrollRatio 必须在 0 到 1 之间');
    }
    return {
      kind: 'pages',
      pageIndex,
      totalPages,
      ...(scrollRatio !== undefined ? { scrollRatio } : {}),
    };
  }
  if (rec.kind === 'text') {
    const charOffset = Number(rec.charOffset);
    if (!Number.isInteger(charOffset) || charOffset < 0) {
      throw new MangaError('INVALID_REQUEST', 400, 'charOffset 必须是非负整数');
    }
    const scrollRatio =
      rec.scrollRatio === undefined ? undefined : Number(rec.scrollRatio);
    return {
      kind: 'text',
      charOffset,
      ...(scrollRatio !== undefined && Number.isFinite(scrollRatio) ? { scrollRatio } : {}),
    };
  }
  throw new MangaError('INVALID_REQUEST', 400, '不支持的 position.kind');
}

function toBookSummary(
  book: IndexedBook,
  progress: BookProgress | null,
  bookPrefs: BookPreferences,
): BookSummary {
  const knownPages = book.chapters.every((c) => c.pageCount !== null)
    ? book.chapters.reduce((sum, c) => sum + (c.pageCount ?? 0), 0)
    : null;
  return {
    id: book.id,
    rootId: book.rootId,
    rootLabel: book.rootLabel,
    kind: book.kind,
    title: book.title,
    relativePath: book.relativePath,
    folderPath: book.folderPath,
    formats: book.formats,
    chapterCount: book.chapters.length,
    chapterTitles: book.chapters.slice(0, 200).map((c) => c.title),
    pageCount: knownPages,
    updatedAt: book.updatedAt,
    hasCover: book.chapters.length > 0 || book.coverFilePath !== null,
    coverSignature: book.coverSignature,
    favorite: bookPrefs.favorite === true,
    progress,
    bookPrefs,
  };
}

function toChapterSummary(
  book: IndexedBook,
  progress: BookProgress | null,
): ChapterSummary[] {
  const completed = new Set(progress?.completedChapterIds ?? []);
  const chapterPages = progress?.chapterPages ?? {};
  return book.chapters.map((chapter) => ({
    id: chapter.id,
    bookId: chapter.bookId,
    title: chapter.title,
    relativePath: chapter.relativePath,
    format: chapter.format,
    contentKind: chapter.contentKind,
    pageCount: chapter.pageCount,
    sizeBytes: chapter.sizeBytes,
    mtimeMs: Math.round(chapter.mtimeMs),
    index: chapter.index,
    completed: completed.has(chapter.id),
    lastPageIndex:
      typeof chapterPages[chapter.id] === 'number' ? chapterPages[chapter.id] : null,
  }));
}

export function createMangaService(options: MangaServiceOptions): MangaServiceInstance {
  const env = options.env ?? process.env;
  const homeDir = options.homeDir ?? os.homedir();
  const cacheBaseDir = options.dataDir ?? resolveDataDir(env, homeDir);
  const configDir = options.dataDir ?? resolveConfigDir(env, homeDir);
  const store = new MangaStore(configDir, {
    cacheDir: cacheBaseDir,
    legacyDir: cacheBaseDir !== configDir ? cacheBaseDir : null,
  });
  const cache = new CacheManager(cacheBaseDir);
  const workDir = path.join(cacheBaseDir, 'tmp');

  const hostBridge = env.OPENCHAMBER_HOST_CALLBACK_URL
    ? createServiceHost({ env })
    : null;

  let toolsPromise: Promise<ResolvedTools> | null = null;
  const getTools = (): Promise<ResolvedTools> => {
    if (options.toolsOverride) return Promise.resolve(options.toolsOverride);
    if (!toolsPromise) toolsPromise = detectTools(env.PATH);
    return toolsPromise;
  };

  let scanCache: ScanResult | null = null;
  let activeScan: Promise<ScanResult> | null = null;
  let writeChain: Promise<unknown> = Promise.resolve();

  const serializeWrite = <T>(action: () => Promise<T>): Promise<T> => {
    const next = writeChain.then(() => action(), () => action());
    writeChain = next.catch(() => undefined);
    return next;
  };

  const ensureScan = async (force = false): Promise<ScanResult> => {
    if (!force && scanCache) return scanCache;
    if (activeScan) return activeScan;
    const promise = (async () => {
      const roots = await store.readRoots();
      const result = await scanLibraryRoots(roots);
      scanCache = result;
      return result;
    })();
    activeScan = promise;
    try {
      return await promise;
    } finally {
      if (activeScan === promise) activeScan = null;
    }
  };

  const getAdapterContext = async (): Promise<AdapterContext> => ({
    tools: await getTools(),
    cache,
    store,
    workDir,
  });

  const buildBootstrap = async (forceScan = false): Promise<BootstrapPayload> => {
    const [roots, scan, progressState, preferences, tools, cacheStats] = await Promise.all([
      store.readRoots(),
      ensureScan(forceScan),
      store.readProgressState(),
      store.readPreferences(),
      getTools(),
      cache.getStats(),
    ]);

    const books = scan.books.map((book) =>
      toBookSummary(
        book,
        progressState.books[book.id] ?? null,
        progressState.bookPrefs[book.id] ?? {},
      ),
    );

    const recent = books
      .filter((b) => b.progress !== null)
      .sort((a, b) => (b.progress?.updatedAt ?? 0) - (a.progress?.updatedAt ?? 0))
      .slice(0, 6);

    return {
      version: SERVICE_VERSION,
      roots,
      books,
      recent,
      subdirectories: scan.subdirectories,
      excludedCounts: scan.excludedCounts,
      preferences,
      capabilities: buildCapabilities(tools),
      cacheStats,
      warnings: scan.warnings,
      unsupportedCount: scan.unsupportedCount,
      scannedAt: scan.scannedAt,
    };
  };

  const handleRequest = async (req: http.IncomingMessage, res: http.ServerResponse): Promise<void> => {
    if (!tokenMatches(req.headers.authorization, options.token)) {
      throw new MangaError('UNAUTHORIZED', 401, 'unauthorized');
    }

    let url: URL;
    try {
      url = new URL(req.url ?? '/', 'http://127.0.0.1');
    } catch {
      throw new MangaError('INVALID_REQUEST', 400, '请求地址格式不正确');
    }

    const method = req.method ?? 'GET';
    const pathname = url.pathname;

    if (pathname === '/health') {
      if (method !== 'GET') throw new MangaError('METHOD_NOT_ALLOWED', 405, '仅支持 GET');
      sendJson(res, 200, { ok: true, version: SERVICE_VERSION });
      return;
    }

    if (pathname === '/api/bootstrap' && method === 'GET') {
      sendJson(res, 200, await buildBootstrap(false));
      return;
    }

    if (pathname === '/api/fs/browse' && method === 'GET') {
      const target = url.searchParams.get('path');
      sendJson(res, 200, await browseDirectory(target, homeDir));
      return;
    }

    if (pathname === '/api/roots/preview' && method === 'POST') {
      const body = await readJsonBody(req);
      const rawPath = requireString(body, 'path', 1024);
      const customLabel = optionalString(body, 'label', 80);
      const canonical = await resolveCanonicalDirectory(rawPath, homeDir);
      const label = customLabel || path.basename(canonical) || canonical;
      const preview = await previewDirectoryBooks(canonical, label);
      sendJson(res, 200, preview);
      return;
    }

    if (pathname === '/api/roots/books' && method === 'GET') {
      const rootId = url.searchParams.get('rootId')?.trim() ?? '';
      if (!rootId) throw new MangaError('INVALID_REQUEST', 400, '缺少 rootId');
      const roots = await store.readRoots();
      const target = roots.find((r) => r.id === rootId);
      if (!target) throw new MangaError('NOT_FOUND', 404, '未找到指定的书库根目录');
      const preview = await previewDirectoryBooks(
        target.path,
        target.label,
        target.excludedRelativePaths ?? [],
        target.id,
      );
      sendJson(res, 200, preview);
      return;
    }

    if (pathname === '/api/roots/selection' && method === 'PUT') {
      const body = await readJsonBody(req);
      const rootId = requireString(body, 'rootId', 64);
      const excludedRelativePaths = parseStringList(body.excludedRelativePaths, 'excludedRelativePaths');
      await serializeWrite(async () => {
        const roots = await store.readRoots();
        const idx = roots.findIndex((r) => r.id === rootId);
        if (idx < 0) throw new MangaError('NOT_FOUND', 404, '未找到指定的书库根目录');
        const next = roots.map((r, i) => {
          if (i !== idx) return r;
          return excludedRelativePaths.length > 0
            ? { ...r, excludedRelativePaths }
            : { id: r.id, path: r.path, label: r.label, addedAt: r.addedAt };
        });
        await store.writeRoots(next);
        scanCache = null;
      });
      const bootstrap = await buildBootstrap(true);
      sendJson(res, 200, { bootstrap });
      return;
    }

    if (pathname === '/api/books/exclude' && method === 'POST') {
      const body = await readJsonBody(req);
      const bookId = requireString(body, 'bookId', 64);
      const scan = await ensureScan(false);
      const book = scan.booksById.get(bookId);
      if (!book) throw new MangaError('NOT_FOUND', 404, '未找到该书籍');

      await serializeWrite(async () => {
        const roots = await store.readRoots();
        const idx = roots.findIndex((r) => r.id === book.rootId);
        if (idx < 0) throw new MangaError('NOT_FOUND', 404, '未找到所属书库根目录');
        const next = roots.map((r, i) => {
          if (i !== idx) return r;
          const set = new Set(r.excludedRelativePaths ?? []);
          set.add(book.relativePath);
          return { ...r, excludedRelativePaths: [...set] };
        });
        await store.writeRoots(next);
        scanCache = null;
      });

      const bootstrap = await buildBootstrap(true);
      sendJson(res, 200, { bootstrap, excludedTitle: book.title });
      return;
    }

    if (pathname === '/api/roots' && method === 'POST') {
      const body = await readJsonBody(req);
      const rawPath = requireString(body, 'path', 1024);
      const customLabel = optionalString(body, 'label', 80);
      const excludedRelativePaths = parseStringList(body.excludedRelativePaths, 'excludedRelativePaths');
      const canonical = await resolveCanonicalDirectory(rawPath, homeDir);

      const added = await serializeWrite(async () => {
        const roots = await store.readRoots();
        if (roots.some((r) => r.path === canonical)) {
          throw new MangaError('DUPLICATE_ROOT', 400, '该目录已在书库列表中');
        }
        if (roots.length >= 24) {
          throw new MangaError('TOO_MANY_ROOTS', 400, '书库根目录数量已达上限（24）');
        }
        const root: LibraryRoot = {
          id: randomBytes(6).toString('hex'),
          path: canonical,
          label: customLabel || path.basename(canonical) || canonical,
          addedAt: Date.now(),
          ...(excludedRelativePaths.length > 0 ? { excludedRelativePaths } : {}),
        };
        await store.writeRoots([...roots, root]);
        scanCache = null;
        return root;
      });

      const bootstrap = await buildBootstrap(true);
      sendJson(res, 200, { root: added, bootstrap });
      return;
    }

    if (pathname === '/api/roots' && method === 'DELETE') {
      const id = url.searchParams.get('id')?.trim() ?? '';
      if (!id) throw new MangaError('INVALID_REQUEST', 400, '缺少目录 id');
      await serializeWrite(async () => {
        const roots = await store.readRoots();
        const next = roots.filter((r) => r.id !== id);
        if (next.length === roots.length) {
          throw new MangaError('NOT_FOUND', 404, '未找到指定的书库根目录');
        }
        await store.writeRoots(next);
        scanCache = null;
      });
      const bootstrap = await buildBootstrap(true);
      sendJson(res, 200, { bootstrap });
      return;
    }

    if (pathname === '/api/library/rescan' && method === 'POST') {
      scanCache = null;
      sendJson(res, 200, await buildBootstrap(true));
      return;
    }

    if (pathname === '/api/books/detail' && method === 'GET') {
      const bookId = url.searchParams.get('bookId')?.trim() ?? '';
      if (!bookId) throw new MangaError('INVALID_REQUEST', 400, '缺少 bookId');
      const [scan, progressState] = await Promise.all([
        ensureScan(false),
        store.readProgressState(),
      ]);
      const book = scan.booksById.get(bookId);
      if (!book) throw new MangaError('NOT_FOUND', 404, '未找到该漫画，请尝试重新扫描书库');
      const progress = progressState.books[book.id] ?? null;
      const bookPrefs = progressState.bookPrefs[book.id] ?? {};
      const payload: BookDetailPayload = {
        book: toBookSummary(book, progress, bookPrefs),
        chapters: toChapterSummary(book, progress),
        progress,
        bookPrefs,
      };
      sendJson(res, 200, payload);
      return;
    }

    if (pathname === '/api/chapters/pages' && method === 'GET') {
      const chapterId = url.searchParams.get('chapterId')?.trim() ?? '';
      if (!chapterId) throw new MangaError('INVALID_REQUEST', 400, '缺少 chapterId');
      const [scan, progressState, ctx] = await Promise.all([
        ensureScan(false),
        store.readProgressState(),
        getAdapterContext(),
      ]);
      const chapter = scan.chaptersById.get(chapterId);
      if (!chapter) throw new MangaError('NOT_FOUND', 404, '未找到该章节，请重新扫描书库');
      const book = scan.booksById.get(chapter.bookId);
      if (!book) throw new MangaError('NOT_FOUND', 404, '未找到章节所属漫画');

      const adapter = getFormatAdapter(chapter.format);
      const pages = await adapter.listPages(chapter, ctx);
      chapter.pageCount = pages.length;

      const progress = progressState.books[book.id] ?? null;
      const summary = toChapterSummary(book, progress)[chapter.index];
      const prevChapter = chapter.index > 0 ? book.chapters[chapter.index - 1] : null;
      const nextChapter =
        chapter.index + 1 < book.chapters.length ? book.chapters[chapter.index + 1] : null;

      const payload: ChapterPagesPayload = {
        bookId: book.id,
        bookTitle: book.title,
        chapter: summary,
        contentKind: chapter.contentKind,
        pages,
        prevChapterId: prevChapter?.id ?? null,
        nextChapterId: nextChapter?.id ?? null,
        progress,
      };
      sendJson(res, 200, payload);
      return;
    }

    if (pathname === '/api/cover' && method === 'GET') {
      const bookId = url.searchParams.get('bookId')?.trim() ?? '';
      if (!bookId) throw new MangaError('INVALID_REQUEST', 400, '缺少 bookId');
      const wParam = Number(url.searchParams.get('w') ?? '360');
      const width = Number.isFinite(wParam) ? wParam : 360;
      const encoding = url.searchParams.get('encoding');
      const [scan, ctx] = await Promise.all([ensureScan(false), getAdapterContext()]);
      const book = scan.booksById.get(bookId);
      if (!book) throw new MangaError('NOT_FOUND', 404, '未找到该漫画');
      const result = await readBookCover(book, width, ctx);
      if (encoding === 'base64') {
        sendJson(res, 200, {
          mime: result.mime,
          base64: result.bytes.toString('base64'),
          size: result.bytes.byteLength,
        });
      } else {
        sendBytes(res, 200, result.bytes, result.mime);
      }
      return;
    }

    if (pathname === '/api/page' && method === 'GET') {
      const chapterId = url.searchParams.get('chapterId')?.trim() ?? '';
      const pageRaw = url.searchParams.get('page');
      const qualityRaw = (url.searchParams.get('quality') ?? 'balanced') as QualityPreset;
      const encoding = url.searchParams.get('encoding');
      if (!chapterId) throw new MangaError('INVALID_REQUEST', 400, '缺少 chapterId');
      const pageIndex = Number(pageRaw);
      if (pageRaw === null || !Number.isInteger(pageIndex) || pageIndex < 0) {
        throw new MangaError('INVALID_REQUEST', 400, 'page 必须是非负整数');
      }
      if (!VALID_QUALITIES.has(qualityRaw)) {
        throw new MangaError('INVALID_REQUEST', 400, 'quality 必须是 saver / balanced / original');
      }

      const [scan, ctx] = await Promise.all([ensureScan(false), getAdapterContext()]);
      const chapter = scan.chaptersById.get(chapterId);
      if (!chapter) throw new MangaError('NOT_FOUND', 404, '未找到该章节');
      const adapter = getFormatAdapter(chapter.format);
      const result = await adapter.readPage(chapter, pageIndex, qualityRaw, ctx);
      if (encoding === 'base64') {
        if (result.bytes.byteLength > 5 * 1024 * 1024) {
          throw new MangaError('PAGE_TOO_LARGE', 413, '当前宿主不支持二进制传输且图片过大');
        }
        sendJson(res, 200, {
          mime: result.mime,
          base64: result.bytes.toString('base64'),
          size: result.bytes.byteLength,
        });
      } else {
        sendBytes(res, 200, result.bytes, result.mime);
      }
      return;
    }

    if (pathname === '/api/progress' && method === 'PUT') {
      const body = await readJsonBody(req);
      const bookId = requireString(body, 'bookId', 64);
      const chapterId = requireString(body, 'chapterId', 64);
      const position = parsePosition(body.position);
      const updatedAt = Number(body.updatedAt ?? Date.now());
      if (!Number.isFinite(updatedAt) || updatedAt <= 0) {
        throw new MangaError('INVALID_REQUEST', 400, 'updatedAt 必须是有效时间戳');
      }
      const completed =
        body.completed === undefined
          ? undefined
          : typeof body.completed === 'boolean'
            ? body.completed
            : (() => {
                throw new MangaError('INVALID_REQUEST', 400, 'completed 必须是布尔值');
              })();
      const force = body.force === true;

      const scan = await ensureScan(false);
      const chapter = scan.chaptersById.get(chapterId);
      if (!chapter || chapter.bookId !== bookId) {
        throw new MangaError('NOT_FOUND', 404, '未找到对应的漫画章节');
      }

      const input: ProgressUpdateInput = {
        bookId,
        chapterId,
        position,
        completed,
        updatedAt: Math.round(updatedAt),
        force,
      };
      const result = await serializeWrite(() => store.updateProgress(input, chapter.title));
      if (result.accepted && hostBridge) {
        void hostBridge
          .emit('progress-updated', {
            bookId,
            chapterId,
            updatedAt: result.progress.updatedAt,
            pageIndex:
              result.progress.position.kind === 'pages'
                ? result.progress.position.pageIndex
                : 0,
          })
          .catch(() => undefined);
      }
      sendJson(res, 200, result);
      return;
    }

    if (pathname === '/api/books/meta' && method === 'PATCH') {
      const body = await readJsonBody(req);
      const bookId = requireString(body, 'bookId', 64);
      const patch: Partial<BookPreferences> = {};
      if (body.favorite !== undefined) {
        if (typeof body.favorite !== 'boolean') {
          throw new MangaError('INVALID_REQUEST', 400, 'favorite 必须是布尔值');
        }
        patch.favorite = body.favorite;
      }
      if (body.readingMode !== undefined) {
        if (!VALID_MODES.has(body.readingMode as ReadingMode)) {
          throw new MangaError('INVALID_REQUEST', 400, 'readingMode 必须是 strip 或 paged');
        }
        patch.readingMode = body.readingMode as ReadingMode;
      }
      if (body.readingDirection !== undefined) {
        if (!VALID_DIRECTIONS.has(body.readingDirection as ReadingDirection)) {
          throw new MangaError('INVALID_REQUEST', 400, 'readingDirection 必须是 rtl 或 ltr');
        }
        patch.readingDirection = body.readingDirection as ReadingDirection;
      }
      if (body.fitMode !== undefined) {
        if (!VALID_FITS.has(body.fitMode as FitMode)) {
          throw new MangaError('INVALID_REQUEST', 400, 'fitMode 必须是 width / height / contain');
        }
        patch.fitMode = body.fitMode as FitMode;
      }
      if (body.spreadMode !== undefined) {
        if (typeof body.spreadMode !== 'boolean') {
          throw new MangaError('INVALID_REQUEST', 400, 'spreadMode 必须是布尔值');
        }
        patch.spreadMode = body.spreadMode;
      }
      const bookPrefs = await serializeWrite(() => store.updateBookPreferences(bookId, patch));
      sendJson(res, 200, { bookPrefs });
      return;
    }

    if (pathname === '/api/preferences' && method === 'PATCH') {
      const body = await readJsonBody(req);
      const patch: Partial<GlobalPreferences> = {};
      if (body.defaultMode !== undefined) {
        if (!VALID_MODES.has(body.defaultMode as ReadingMode)) {
          throw new MangaError('INVALID_REQUEST', 400, 'defaultMode 无效');
        }
        patch.defaultMode = body.defaultMode as ReadingMode;
      }
      if (body.defaultDirection !== undefined) {
        if (!VALID_DIRECTIONS.has(body.defaultDirection as ReadingDirection)) {
          throw new MangaError('INVALID_REQUEST', 400, 'defaultDirection 无效');
        }
        patch.defaultDirection = body.defaultDirection as ReadingDirection;
      }
      if (body.defaultFit !== undefined) {
        if (!VALID_FITS.has(body.defaultFit as FitMode)) {
          throw new MangaError('INVALID_REQUEST', 400, 'defaultFit 无效');
        }
        patch.defaultFit = body.defaultFit as FitMode;
      }
      if (body.stripMaxWidthPct !== undefined) {
        const num = Number(body.stripMaxWidthPct);
        if (!Number.isFinite(num)) throw new MangaError('INVALID_REQUEST', 400, 'stripMaxWidthPct 无效');
        patch.stripMaxWidthPct = num;
      }
      if (body.darkCanvas !== undefined) {
        if (typeof body.darkCanvas !== 'boolean') {
          throw new MangaError('INVALID_REQUEST', 400, 'darkCanvas 必须是布尔值');
        }
        patch.darkCanvas = body.darkCanvas;
      }
      if (body.preloadCount !== undefined) {
        const num = Number(body.preloadCount);
        if (!Number.isFinite(num)) throw new MangaError('INVALID_REQUEST', 400, 'preloadCount 无效');
        patch.preloadCount = num;
      }
      if (body.privacyMode !== undefined) {
        if (typeof body.privacyMode !== 'boolean') {
          throw new MangaError('INVALID_REQUEST', 400, 'privacyMode 必须是布尔值');
        }
        patch.privacyMode = body.privacyMode;
      }
      if (body.privacyStyle !== undefined) {
        if (!VALID_PRIVACY_STYLES.has(body.privacyStyle as PrivacyStyle)) {
          throw new MangaError('INVALID_REQUEST', 400, 'privacyStyle 必须是 mosaic / blur / solid');
        }
        patch.privacyStyle = body.privacyStyle as PrivacyStyle;
      }
      if (body.privacyMaskTitle !== undefined) {
        if (typeof body.privacyMaskTitle !== 'boolean') {
          throw new MangaError('INVALID_REQUEST', 400, 'privacyMaskTitle 必须是布尔值');
        }
        patch.privacyMaskTitle = body.privacyMaskTitle;
      }
      const preferences = await serializeWrite(() => store.updatePreferences(patch));
      sendJson(res, 200, { preferences });
      return;
    }

    if (pathname === '/api/cache/clear' && method === 'POST') {
      const body = await readJsonBody(req);
      const scope = (body.scope ?? 'all') as CacheScope;
      if (!VALID_CACHE_SCOPES.has(scope)) {
        throw new MangaError('INVALID_REQUEST', 400, 'scope 必须是 all / thumbs / pages / cbr');
      }
      const cacheStats = await cache.clear(scope);
      sendJson(res, 200, { cacheStats });
      return;
    }

    throw new MangaError('NOT_FOUND', 404, `未知路由：${method} ${pathname}`);
  };

  const server = http.createServer((req, res) => {
    void handleRequest(req, res).catch((err: unknown) => {
      if (res.headersSent) {
        res.end();
        return;
      }
      if (isMangaError(err)) {
        sendJson(res, err.status, { ok: false, code: err.code, error: err.message });
        return;
      }
      const message = err instanceof Error ? err.message : '服务内部错误';
      sendJson(res, 500, { ok: false, code: 'INTERNAL_ERROR', error: message });
    });
  });

  const dispose = async (): Promise<void> => {
    cache.dispose();
    await store.flushIndexCache();
    await new Promise<void>((resolve) => {
      if (!server.listening) {
        resolve();
        return;
      }
      server.close(() => resolve());
    });
  };

  return { server, store, cache, dispose };
}
