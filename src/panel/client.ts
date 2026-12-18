import type { HostClient } from '@openchamber/sdk';
import { HostRequestError } from '@openchamber/sdk';
import { detectImageMime } from '../shared/mime.ts';
import type {
  BookDetailPayload,
  BookPreferences,
  BootstrapPayload,
  BrowseDirPayload,
  CacheScope,
  CacheStats,
  ChapterPagesPayload,
  GlobalPreferences,
  LibraryRoot,
  ProgressUpdateInput,
  ProgressUpdateResult,
  QualityPreset,
  RootPreviewPayload,
} from '../shared/types.ts';

export type QueuePriority = 0 | 1 | 2 | 3;

export interface LoadedImageAsset {
  url: string;
  mime: string;
  byteLength: number;
  cacheKey: string;
}

interface RawImageEntry {
  bytes: Uint8Array<ArrayBuffer>;
  mime: string;
  byteLength: number;
}

interface QueueTask {
  key: string;
  priority: QueuePriority;
  generation: number;
  isCover: boolean;
  run: () => Promise<RawImageEntry>;
  waiters: Array<{
    resolve: (entry: RawImageEntry) => void;
    reject: (err: Error) => void;
  }>;
}

export class ClientApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = 'ClientApiError';
    this.code = code;
    this.status = status;
  }
}

function decodeBase64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buf = new ArrayBuffer(binary.length);
  const view = new Uint8Array(buf);
  for (let i = 0; i < binary.length; i += 1) {
    view[i] = binary.charCodeAt(i);
  }
  return view;
}

function parseErrorPayload(rawText: string, status: number): ClientApiError {
  try {
    const parsed = JSON.parse(rawText) as { code?: string; error?: string };
    return new ClientApiError(
      parsed.code || `HTTP_${status}`,
      status,
      parsed.error || `请求失败 (${status})`,
    );
  } catch {
    return new ClientApiError(`HTTP_${status}`, status, rawText.slice(0, 200) || `请求失败 (${status})`);
  }
}

function normalizeHostError(err: unknown): ClientApiError {
  if (err instanceof ClientApiError) return err;
  if (err instanceof HostRequestError) {
    return new ClientApiError(err.code, 503, err.message);
  }
  if (err instanceof Error) {
    return new ClientApiError('CLIENT_ERROR', 500, err.message);
  }
  return new ClientApiError('CLIENT_ERROR', 500, '未知错误');
}

export class MangaClient {
  private readonly host: HostClient;
  private supportsBytes = true;
  private maxConcurrent = 3;
  private pageCacheCap = 24;
  private readonly coverCacheCap = 64;

  private activeCount = 0;
  private pageGeneration = 1;
  private readonly queue: QueueTask[] = [];
  private readonly queuedByKey = new Map<string, QueueTask>();
  private readonly inFlightByKey = new Map<string, Promise<RawImageEntry>>();

  private readonly pageBytesCache = new Map<string, RawImageEntry>();
  private readonly coverBytesCache = new Map<string, RawImageEntry>();
  private readonly livePageUrls = new Map<string, string>();
  private readonly liveCoverUrls = new Map<string, string>();

  constructor(host: HostClient) {
    this.host = host;
  }

  configure(options: { supportsBytes: boolean; isPhone: boolean }): void {
    this.supportsBytes = options.supportsBytes;
    this.maxConcurrent = options.isPhone ? 2 : 3;
    this.pageCacheCap = options.isPhone ? 12 : 24;
    this.trimLru(this.pageBytesCache, this.pageCacheCap);
  }

  private async requestJson<T>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    options: { query?: Record<string, string>; body?: unknown } = {},
  ): Promise<T> {
    try {
      const result = await this.host.serviceRequest({
        method,
        path,
        ...(options.query ? { query: options.query } : {}),
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      });
      if (result.status < 200 || result.status >= 300) {
        throw parseErrorPayload(result.body, result.status);
      }
      return JSON.parse(result.body) as T;
    } catch (err) {
      throw normalizeHostError(err);
    }
  }

  bootstrap(): Promise<BootstrapPayload> {
    return this.requestJson<BootstrapPayload>('GET', '/api/bootstrap');
  }

  browse(dirPath?: string): Promise<BrowseDirPayload> {
    return this.requestJson<BrowseDirPayload>('GET', '/api/fs/browse', {
      query: dirPath ? { path: dirPath } : undefined,
    });
  }

  previewRoot(dirPath: string, label?: string): Promise<RootPreviewPayload> {
    return this.requestJson('POST', '/api/roots/preview', {
      body: { path: dirPath, ...(label ? { label } : {}) },
    });
  }

  getRootBooks(rootId: string): Promise<RootPreviewPayload> {
    return this.requestJson('GET', '/api/roots/books', { query: { rootId } });
  }

  updateRootSelection(
    rootId: string,
    excludedRelativePaths: string[],
  ): Promise<{ bootstrap: BootstrapPayload }> {
    return this.requestJson('PUT', '/api/roots/selection', {
      body: { rootId, excludedRelativePaths },
    });
  }

  excludeBook(bookId: string): Promise<{ bootstrap: BootstrapPayload; excludedTitle: string }> {
    return this.requestJson('POST', '/api/books/exclude', {
      body: { bookId },
    });
  }

  addRoot(
    dirPath: string,
    label?: string,
    excludedRelativePaths?: string[],
  ): Promise<{ root: LibraryRoot; bootstrap: BootstrapPayload }> {
    return this.requestJson('POST', '/api/roots', {
      body: {
        path: dirPath,
        ...(label ? { label } : {}),
        ...(excludedRelativePaths && excludedRelativePaths.length > 0
          ? { excludedRelativePaths }
          : {}),
      },
    });
  }

  removeRoot(id: string): Promise<{ bootstrap: BootstrapPayload }> {
    return this.requestJson('DELETE', '/api/roots', { query: { id } });
  }

  rescan(): Promise<BootstrapPayload> {
    return this.requestJson('POST', '/api/library/rescan', { body: {} });
  }

  getBookDetail(bookId: string): Promise<BookDetailPayload> {
    return this.requestJson('GET', '/api/books/detail', { query: { bookId } });
  }

  getChapterPages(chapterId: string): Promise<ChapterPagesPayload> {
    return this.requestJson('GET', '/api/chapters/pages', { query: { chapterId } });
  }

  saveProgress(input: ProgressUpdateInput): Promise<ProgressUpdateResult> {
    return this.requestJson('PUT', '/api/progress', { body: input });
  }

  updateBookMeta(
    bookId: string,
    patch: Partial<BookPreferences>,
  ): Promise<{ bookPrefs: BookPreferences }> {
    return this.requestJson('PATCH', '/api/books/meta', {
      body: { bookId, ...patch },
    });
  }

  updatePreferences(
    patch: Partial<GlobalPreferences>,
  ): Promise<{ preferences: GlobalPreferences }> {
    return this.requestJson('PATCH', '/api/preferences', { body: patch });
  }

  clearCache(scope: CacheScope = 'all'): Promise<{ cacheStats: CacheStats }> {
    this.clearMemoryCaches();
    return this.requestJson('POST', '/api/cache/clear', { body: { scope } });
  }

  cancelPendingPages(): void {
    this.pageGeneration += 1;
    for (let i = this.queue.length - 1; i >= 0; i -= 1) {
      const task = this.queue[i];
      if (!task.isCover) {
        this.queue.splice(i, 1);
        this.queuedByKey.delete(task.key);
        const cancelErr = new ClientApiError('CANCELLED', 0, 'Cancelled');
        for (const waiter of task.waiters) {
          waiter.reject(cancelErr);
        }
      }
    }
  }

  private async fetchBinaryEndpoint(
    path: string,
    query: Record<string, string>,
    fallbackMime: string,
  ): Promise<RawImageEntry> {
    try {
      if (this.supportsBytes) {
        const res = await this.host.serviceRequest({
          method: 'GET',
          path,
          query,
          responseType: 'bytes',
        });
        if (res.status < 200 || res.status >= 300) {
          const text = new TextDecoder().decode(res.bytes);
          throw parseErrorPayload(text, res.status);
        }
        const mime = detectImageMime(res.bytes) ?? fallbackMime;
        return { bytes: res.bytes, mime, byteLength: res.bytes.byteLength };
      }

      const fallback = await this.requestJson<{ mime: string; base64: string; size: number }>(
        'GET',
        path,
        { query: { ...query, encoding: 'base64' } },
      );
      const bytes = decodeBase64ToBytes(fallback.base64);
      const mime = detectImageMime(bytes) ?? fallback.mime ?? fallbackMime;
      return { bytes, mime, byteLength: bytes.byteLength };
    } catch (err) {
      throw normalizeHostError(err);
    }
  }

  private trimLru(map: Map<string, RawImageEntry>, max: number): void {
    while (map.size > max) {
      const oldest = map.keys().next().value;
      if (oldest === undefined) break;
      map.delete(oldest);
    }
  }

  private putCache(isCover: boolean, key: string, entry: RawImageEntry): void {
    const cache = isCover ? this.coverBytesCache : this.pageBytesCache;
    const cap = isCover ? this.coverCacheCap : this.pageCacheCap;
    if (cache.has(key)) cache.delete(key);
    cache.set(key, entry);
    this.trimLru(cache, cap);
  }

  private enqueue(
    key: string,
    priority: QueuePriority,
    isCover: boolean,
    run: () => Promise<RawImageEntry>,
  ): Promise<RawImageEntry> {
    const cache = isCover ? this.coverBytesCache : this.pageBytesCache;
    const cached = cache.get(key);
    if (cached) {
      // Refresh LRU position
      cache.delete(key);
      cache.set(key, cached);
      return Promise.resolve(cached);
    }

    const inFlight = this.inFlightByKey.get(key);
    if (inFlight) return inFlight;

    const existing = this.queuedByKey.get(key);
    if (existing) {
      if (priority < existing.priority) {
        existing.priority = priority;
        this.sortQueue();
      }
      return new Promise<RawImageEntry>((resolve, reject) => {
        existing.waiters.push({ resolve, reject });
      });
    }

    const gen = this.pageGeneration;
    return new Promise<RawImageEntry>((resolve, reject) => {
      const task: QueueTask = {
        key,
        priority,
        generation: gen,
        isCover,
        run,
        waiters: [{ resolve, reject }],
      };
      this.queue.push(task);
      this.queuedByKey.set(key, task);
      this.sortQueue();
      this.pump();
    });
  }

  private sortQueue(): void {
    this.queue.sort((a, b) => a.priority - b.priority);
  }

  private pump(): void {
    while (this.activeCount < this.maxConcurrent && this.queue.length > 0) {
      const task = this.queue.shift()!;
      this.queuedByKey.delete(task.key);
      if (!task.isCover && task.generation !== this.pageGeneration) {
        const err = new ClientApiError('CANCELLED', 0, 'Cancelled');
        for (const w of task.waiters) w.reject(err);
        continue;
      }

      this.activeCount += 1;
      const promise = task
        .run()
        .then((entry) => {
          this.putCache(task.isCover, task.key, entry);
          return entry;
        })
        .finally(() => {
          this.activeCount -= 1;
          this.inFlightByKey.delete(task.key);
          this.pump();
        });

      this.inFlightByKey.set(task.key, promise);
      promise.then(
        (entry) => {
          for (const w of task.waiters) w.resolve(entry);
        },
        (err: unknown) => {
          const normalized = normalizeHostError(err);
          for (const w of task.waiters) w.reject(normalized);
        },
      );
    }
  }

  async loadPage(
    chapterId: string,
    pageIndex: number,
    quality: QualityPreset,
    fallbackMime: string,
    priority: QueuePriority = 0,
  ): Promise<LoadedImageAsset> {
    const cacheKey = `page:${chapterId}:${pageIndex}:${quality}`;
    const entry = await this.enqueue(cacheKey, priority, false, () =>
      this.fetchBinaryEndpoint(
        '/api/page',
        { chapterId, page: String(pageIndex), quality },
        fallbackMime,
      ),
    );
    let url = this.livePageUrls.get(cacheKey);
    if (!url) {
      url = URL.createObjectURL(new Blob([entry.bytes], { type: entry.mime }));
      this.livePageUrls.set(cacheKey, url);
    }
    return { url, mime: entry.mime, byteLength: entry.byteLength, cacheKey };
  }

  preloadPage(
    chapterId: string,
    pageIndex: number,
    quality: QualityPreset,
    fallbackMime: string,
    priority: QueuePriority = 1,
  ): void {
    const cacheKey = `page:${chapterId}:${pageIndex}:${quality}`;
    if (this.pageBytesCache.has(cacheKey)) return;
    void this.enqueue(cacheKey, priority, false, () =>
      this.fetchBinaryEndpoint(
        '/api/page',
        { chapterId, page: String(pageIndex), quality },
        fallbackMime,
      ),
    ).catch(() => undefined);
  }

  releasePageUrl(cacheKey: string): void {
    const url = this.livePageUrls.get(cacheKey);
    if (url) {
      URL.revokeObjectURL(url);
      this.livePageUrls.delete(cacheKey);
    }
  }

  revokeAllPageUrls(): void {
    for (const url of this.livePageUrls.values()) {
      URL.revokeObjectURL(url);
    }
    this.livePageUrls.clear();
  }

  async loadCover(
    bookId: string,
    coverSignature: string,
    width: number = 360,
  ): Promise<LoadedImageAsset> {
    const cacheKey = `cover:${bookId}:${coverSignature}:${width}`;
    const entry = await this.enqueue(cacheKey, 2, true, () =>
      this.fetchBinaryEndpoint(
        '/api/cover',
        { bookId, w: String(width) },
        'image/webp',
      ),
    );
    let url = this.liveCoverUrls.get(cacheKey);
    if (!url) {
      url = URL.createObjectURL(new Blob([entry.bytes], { type: entry.mime }));
      this.liveCoverUrls.set(cacheKey, url);
    }
    return { url, mime: entry.mime, byteLength: entry.byteLength, cacheKey };
  }

  clearMemoryCaches(): void {
    this.cancelPendingPages();
    this.revokeAllPageUrls();
    for (const url of this.liveCoverUrls.values()) {
      URL.revokeObjectURL(url);
    }
    this.liveCoverUrls.clear();
    this.pageBytesCache.clear();
    this.coverBytesCache.clear();
  }

  dispose(): void {
    this.clearMemoryCaches();
  }
}
