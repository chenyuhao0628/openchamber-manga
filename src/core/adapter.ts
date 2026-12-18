import { access, lstat, readdir, readFile, realpath, stat } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  ARCHIVE_EXTENSIONS,
  compareNatural,
  detectImageMime,
  extLower,
  isImageFilename,
  mimeFromExtension,
  PDF_EXTENSIONS,
} from '../shared/mime.ts';
import type {
  BrowseDirEntry,
  BrowseDirPayload,
  ChapterFormat,
  PageMeta,
  QualityPreset,
} from '../shared/types.ts';
import type { CacheManager } from './cache-manager.ts';
import {
  probeCbrPageDimensions,
  readCbrCatalog,
  readCbrPageBytes,
} from './cbr-reader.ts';
import { MangaError } from './errors.ts';
import {
  optimizeImageBytes,
  qualityPresetParams,
} from './image-optimizer.ts';
import { probeImageFile } from './image-probe.ts';
import {
  assertCanonicalInsideRoot,
  expandHomePath,
  isPathInside,
} from './path-guard.ts';
import { readPdfCatalog, renderPdfPage } from './pdf-reader.ts';
import type { IndexedBook, IndexedChapter } from './scanner.ts';
import type { MangaStore } from './store.ts';
import type { ResolvedTools } from './tools.ts';
import {
  extractZipEntry,
  MAX_ZIP_ENTRY_BYTES,
  probeZipEntryDimensions,
  readZipCatalog,
} from './zip-reader.ts';

export interface AdapterContext {
  tools: ResolvedTools;
  cache: CacheManager;
  store: MangaStore;
  workDir: string;
}

export interface PageBinaryResult {
  bytes: Buffer;
  mime: string;
}

export interface FormatAdapter {
  readonly format: ChapterFormat;
  listPages(chapter: IndexedChapter, ctx: AdapterContext): Promise<PageMeta[]>;
  readRawPage(chapter: IndexedChapter, pageIndex: number, ctx: AdapterContext): Promise<PageBinaryResult>;
  readPage(
    chapter: IndexedChapter,
    pageIndex: number,
    quality: QualityPreset,
    ctx: AdapterContext,
  ): Promise<PageBinaryResult>;
}

const inFlightPages = new Map<string, Promise<PageBinaryResult>>();

function dedupePageWork(key: string, work: () => Promise<PageBinaryResult>): Promise<PageBinaryResult> {
  const existing = inFlightPages.get(key);
  if (existing) return existing;
  const promise = work().finally(() => {
    inFlightPages.delete(key);
  });
  inFlightPages.set(key, promise);
  return promise;
}

async function listFolderImageFiles(chapter: IndexedChapter): Promise<
  Array<{ name: string; fullPath: string; size: number; mtimeMs: number }>
> {
  const dirReal = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
  const entries = await readdir(dirReal, { withFileTypes: true });
  const images: Array<{ name: string; fullPath: string; size: number; mtimeMs: number }> = [];

  for (const entry of entries) {
    if (!isImageFilename(entry.name)) continue;
    const candidate = path.join(dirReal, entry.name);
    let realTarget: string;
    let info;
    try {
      const linfo = await lstat(candidate);
      if (linfo.isSymbolicLink()) {
        realTarget = await realpath(candidate);
        if (!isPathInside(chapter.rootRealPath, realTarget)) continue;
        info = await stat(realTarget);
      } else {
        realTarget = candidate;
        info = linfo;
      }
    } catch {
      continue;
    }
    if (!info.isFile()) continue;
    images.push({
      name: entry.name,
      fullPath: realTarget,
      size: info.size,
      mtimeMs: info.mtimeMs,
    });
  }

  images.sort((a, b) => compareNatural(a.name, b.name));
  return images;
}

async function serveOptimizedOrCached(
  cacheKeyParts: readonly (string | number)[],
  quality: QualityPreset,
  ctx: AdapterContext,
  loadRaw: () => Promise<PageBinaryResult>,
): Promise<PageBinaryResult> {
  const cacheKey = ctx.cache.hashKey(cacheKeyParts);
  if (quality !== 'original') {
    const cached = await ctx.cache.getFile('pages', cacheKey);
    if (cached) {
      return {
        bytes: cached,
        mime: detectImageMime(cached) ?? 'application/octet-stream',
      };
    }
  }

  return dedupePageWork(cacheKey, async () => {
    const raw = await loadRaw();
    const params = qualityPresetParams(quality);
    const optimized = await optimizeImageBytes(raw.bytes, {
      targetMaxWidth: params.targetMaxWidth,
      webpQuality: params.webpQuality,
      jpegQuality: params.jpegQuality,
      tools: ctx.tools,
      workDir: ctx.workDir,
    });
    if (quality !== 'original' && optimized.optimized) {
      await ctx.cache.putFile('pages', cacheKey, optimized.bytes);
    }
    return { bytes: optimized.bytes, mime: optimized.mime };
  });
}

const folderAdapter: FormatAdapter = {
  format: 'folder',
  async listPages(chapter, ctx) {
    const files = await listFolderImageFiles(chapter);
    const sig = files.map((f) => `${f.name}:${f.size}:${Math.round(f.mtimeMs)}`).join('|');
    const cached = await ctx.store.getCachedChapterPages(chapter.id, sig);
    if (cached && cached.length === files.length) return cached;

    const pages: PageMeta[] = [];
    for (let i = 0; i < files.length; i += 1) {
      const f = files[i];
      const dims = await probeImageFile(f.fullPath).catch(() => null);
      pages.push({
        index: i,
        name: f.name,
        mime: dims?.mime ?? mimeFromExtension(f.name),
        size: f.size,
        width: dims?.width ?? null,
        height: dims?.height ?? null,
      });
    }
    await ctx.store.setCachedChapterPages(chapter.id, sig, pages);
    return pages;
  },
  async readRawPage(chapter, pageIndex) {
    const files = await listFolderImageFiles(chapter);
    const file = files[pageIndex];
    if (!file) throw new MangaError('NOT_FOUND', 404, `页码越界：${pageIndex}`);
    if (file.size > MAX_ZIP_ENTRY_BYTES) {
      throw new MangaError('PAGE_TOO_LARGE', 413, '单页图片超过大小上限（32 MiB）');
    }
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, file.fullPath);
    const bytes = await readFile(safeFile);
    const mime = detectImageMime(bytes) ?? mimeFromExtension(file.name);
    if (!mime.startsWith('image/')) {
      throw new MangaError('INVALID_IMAGE', 422, '目标文件不是有效的图片格式');
    }
    return { bytes, mime };
  },
  async readPage(chapter, pageIndex, quality, ctx) {
    const files = await listFolderImageFiles(chapter);
    const file = files[pageIndex];
    if (!file) throw new MangaError('NOT_FOUND', 404, `页码越界：${pageIndex}`);
    return serveOptimizedOrCached(
      ['folder', file.fullPath, file.size, Math.round(file.mtimeMs), quality],
      quality,
      ctx,
      () => folderAdapter.readRawPage(chapter, pageIndex, ctx),
    );
  },
};

const cbzAdapter: FormatAdapter = {
  format: 'cbz',
  async listPages(chapter, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readZipCatalog(safeFile);
    if (catalog.entries.length === 0 && catalog.encryptedCount > 0) {
      throw new MangaError('ARCHIVE_ENCRYPTED', 422, '该 CBZ/ZIP 为加密压缩包，暂不支持读取');
    }
    const cached = await ctx.store.getCachedChapterPages(chapter.id, catalog.signature);
    if (cached && cached.length === catalog.entries.length) return cached;

    const pages: PageMeta[] = [];
    for (let i = 0; i < catalog.entries.length; i += 1) {
      const entry = catalog.entries[i];
      // Probe first 120 pages immediately; very huge archives still stay fast
      const dims = i < 120 ? await probeZipEntryDimensions(safeFile, entry) : null;
      pages.push({
        index: i,
        name: entry.name,
        mime: dims?.mime ?? entry.mime,
        size: entry.uncompressedSize,
        width: dims?.width ?? null,
        height: dims?.height ?? null,
      });
    }
    await ctx.store.setCachedChapterPages(chapter.id, catalog.signature, pages);
    return pages;
  },
  async readRawPage(chapter, pageIndex) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readZipCatalog(safeFile);
    const entry = catalog.entries[pageIndex];
    if (!entry) throw new MangaError('NOT_FOUND', 404, `页码越界：${pageIndex}`);
    const bytes = await extractZipEntry(safeFile, entry);
    const mime = detectImageMime(bytes) ?? entry.mime;
    if (!mime.startsWith('image/')) {
      throw new MangaError('INVALID_IMAGE', 422, '压缩包条目不是有效的图片格式');
    }
    return { bytes, mime };
  },
  async readPage(chapter, pageIndex, quality, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readZipCatalog(safeFile);
    const entry = catalog.entries[pageIndex];
    if (!entry) throw new MangaError('NOT_FOUND', 404, `页码越界：${pageIndex}`);
    return serveOptimizedOrCached(
      ['cbz', safeFile, catalog.signature, pageIndex, quality],
      quality,
      ctx,
      () => cbzAdapter.readRawPage(chapter, pageIndex, ctx),
    );
  },
};

const cbrAdapter: FormatAdapter = {
  format: 'cbr',
  async listPages(chapter, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readCbrCatalog(safeFile);
    if (catalog.entries.length === 0 && catalog.encryptedCount > 0) {
      throw new MangaError('ARCHIVE_ENCRYPTED', 422, '该 CBR/RAR 为加密压缩包，暂不支持读取');
    }
    const cached = await ctx.store.getCachedChapterPages(chapter.id, catalog.signature);
    if (cached && cached.length === catalog.entries.length) return cached;

    const pages: PageMeta[] = [];
    // For solid CBRs, avoid triggering full unpack on listPages; probe first page or leave lazy.
    for (let i = 0; i < catalog.entries.length; i += 1) {
      const entry = catalog.entries[i];
      const dims =
        !catalog.isSolid && i < 60
          ? await probeCbrPageDimensions(safeFile, catalog, i, ctx.cache)
          : null;
      pages.push({
        index: i,
        name: entry.name,
        mime: dims?.mime ?? entry.mime,
        size: entry.size,
        width: dims?.width ?? null,
        height: dims?.height ?? null,
      });
    }
    await ctx.store.setCachedChapterPages(chapter.id, catalog.signature, pages);
    return pages;
  },
  async readRawPage(chapter, pageIndex, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readCbrCatalog(safeFile);
    const entry = catalog.entries[pageIndex];
    if (!entry) throw new MangaError('NOT_FOUND', 404, `页码越界：${pageIndex}`);
    const bytes = await readCbrPageBytes(safeFile, catalog, pageIndex, ctx.cache);
    const mime = detectImageMime(bytes) ?? entry.mime;
    if (!mime.startsWith('image/')) {
      throw new MangaError('INVALID_IMAGE', 422, 'CBR 条目不是有效的图片格式');
    }
    return { bytes, mime };
  },
  async readPage(chapter, pageIndex, quality, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readCbrCatalog(safeFile);
    if (!catalog.entries[pageIndex]) {
      throw new MangaError('NOT_FOUND', 404, `页码越界：${pageIndex}`);
    }
    return serveOptimizedOrCached(
      ['cbr', safeFile, catalog.signature, pageIndex, quality],
      quality,
      ctx,
      () => cbrAdapter.readRawPage(chapter, pageIndex, ctx),
    );
  },
};

const pdfAdapter: FormatAdapter = {
  format: 'pdf',
  async listPages(chapter, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readPdfCatalog(safeFile, ctx.tools);
    const cached = await ctx.store.getCachedChapterPages(chapter.id, catalog.signature);
    if (cached && cached.length === catalog.pageCount) return cached;

    const mime = ctx.tools.cwebp ? 'image/webp' : 'image/jpeg';
    const pages: PageMeta[] = catalog.pages.map((p) => ({
      index: p.index,
      name: `Page ${p.index + 1}`,
      mime,
      size: null,
      width: p.width,
      height: p.height,
    }));
    await ctx.store.setCachedChapterPages(chapter.id, catalog.signature, pages);
    return pages;
  },
  async readRawPage(chapter, pageIndex, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readPdfCatalog(safeFile, ctx.tools);
    if (pageIndex < 0 || pageIndex >= catalog.pageCount) {
      throw new MangaError('NOT_FOUND', 404, `PDF 页码越界：${pageIndex}`);
    }
    const bytes = await renderPdfPage(safeFile, pageIndex, {
      quality: 'original',
      tools: ctx.tools,
      workDir: ctx.workDir,
    });
    return { bytes, mime: 'image/jpeg' };
  },
  async readPage(chapter, pageIndex, quality, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readPdfCatalog(safeFile, ctx.tools);
    if (pageIndex < 0 || pageIndex >= catalog.pageCount) {
      throw new MangaError('NOT_FOUND', 404, `PDF 页码越界：${pageIndex}`);
    }
    const cacheKey = ctx.cache.hashKey(['pdf', safeFile, catalog.signature, pageIndex, quality]);
    const cached = await ctx.cache.getFile('pages', cacheKey);
    if (cached) {
      return { bytes: cached, mime: detectImageMime(cached) ?? 'image/jpeg' };
    }
    return dedupePageWork(cacheKey, async () => {
      const jpeg = await renderPdfPage(safeFile, pageIndex, {
        quality,
        tools: ctx.tools,
        workDir: ctx.workDir,
      });
      const params = qualityPresetParams(quality);
      // Optionally convert rendered JPEG -> WebP via cwebp for additional Tailscale bandwidth savings
      if (ctx.tools.cwebp && quality !== 'original') {
        const optimized = await optimizeImageBytes(jpeg, {
          targetMaxWidth: null,
          webpQuality: params.webpQuality,
          jpegQuality: params.jpegQuality,
          tools: ctx.tools,
          workDir: ctx.workDir,
          forceReencode: true,
        });
        await ctx.cache.putFile('pages', cacheKey, optimized.bytes);
        return { bytes: optimized.bytes, mime: optimized.mime };
      }
      await ctx.cache.putFile('pages', cacheKey, jpeg);
      return { bytes: jpeg, mime: 'image/jpeg' };
    });
  },
};

const adapters = new Map<ChapterFormat, FormatAdapter>([
  ['folder', folderAdapter],
  ['cbz', cbzAdapter],
  ['cbr', cbrAdapter],
  ['pdf', pdfAdapter],
]);

export function getFormatAdapter(format: ChapterFormat): FormatAdapter {
  const adapter = adapters.get(format);
  if (!adapter) {
    throw new MangaError('UNSUPPORTED_FORMAT', 422, `暂不支持的格式：${format}`);
  }
  return adapter;
}

export async function readBookCover(
  book: IndexedBook,
  width: number,
  ctx: AdapterContext,
): Promise<PageBinaryResult> {
  const clampedWidth = Math.max(120, Math.min(720, Math.round(width || 360)));
  const cacheKey = ctx.cache.hashKey(['cover', book.id, book.coverSignature, clampedWidth]);
  const cached = await ctx.cache.getFile('thumbs', cacheKey);
  if (cached) {
    return { bytes: cached, mime: detectImageMime(cached) ?? 'image/jpeg' };
  }

  return dedupePageWork(`cover:${cacheKey}`, async () => {
    let raw: PageBinaryResult;
    if (book.coverFilePath) {
      const safeCover = await assertCanonicalInsideRoot(book.rootRealPath, book.coverFilePath);
      const bytes = await readFile(safeCover);
      const mime = detectImageMime(bytes) ?? mimeFromExtension(safeCover);
      raw = { bytes, mime };
    } else {
      const firstChapter = book.chapters[0];
      if (!firstChapter) {
        throw new MangaError('NOT_FOUND', 404, '该漫画暂无可用封面');
      }
      if (firstChapter.format === 'pdf') {
        const safePdf = await assertCanonicalInsideRoot(
          firstChapter.rootRealPath,
          firstChapter.sourcePath,
        );
        const bytes = await renderPdfPage(safePdf, 0, {
          targetWidth: clampedWidth,
          jpegQuality: 78,
          tools: ctx.tools,
          workDir: ctx.workDir,
        });
        raw = { bytes, mime: 'image/jpeg' };
      } else {
        const adapter = getFormatAdapter(firstChapter.format);
        raw = await adapter.readRawPage(firstChapter, 0, ctx);
      }
    }

    const optimized = await optimizeImageBytes(raw.bytes, {
      targetMaxWidth: clampedWidth,
      webpQuality: 75,
      jpegQuality: 78,
      tools: ctx.tools,
      workDir: ctx.workDir,
      forceReencode: true,
    });
    await ctx.cache.putFile('thumbs', cacheKey, optimized.bytes);
    return { bytes: optimized.bytes, mime: optimized.mime };
  });
}

export async function browseDirectory(
  rawPath: string | null | undefined,
  homeDir: string = os.homedir(),
): Promise<BrowseDirPayload> {
  const target = rawPath?.trim() ? expandHomePath(rawPath, homeDir) : path.resolve(homeDir);
  let real: string;
  try {
    real = await realpath(target);
    const info = await stat(real);
    if (!info.isDirectory()) {
      throw new MangaError('NOT_A_DIRECTORY', 400, `指定路径不是目录：${real}`);
    }
  } catch (err) {
    if (err instanceof MangaError) throw err;
    throw new MangaError('NOT_FOUND', 404, `目录不存在或无权限：${target}`);
  }

  let entries;
  try {
    entries = await readdir(real, { withFileTypes: true });
  } catch {
    throw new MangaError('FORBIDDEN', 403, `无法列出目录：${real}`);
  }

  const dirs: BrowseDirEntry[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(real, entry.name);
    let isDir = entry.isDirectory();
    if (!isDir && entry.isSymbolicLink()) {
      try {
        isDir = (await stat(full)).isDirectory();
      } catch {
        isDir = false;
      }
    }
    if (!isDir) continue;
    let readable = true;
    let pdfCount = 0;
    let archiveCount = 0;
    let subDirCount = 0;
    try {
      await access(full, fsConstants.R_OK);
      const children = await readdir(full, { withFileTypes: true }).catch(() => []);
      for (const ch of children) {
        if (ch.name.startsWith('.')) continue;
        if (ch.isDirectory()) {
          subDirCount += 1;
        } else {
          const ext = extLower(ch.name);
          if (PDF_EXTENSIONS.has(ext)) pdfCount += 1;
          else if (ARCHIVE_EXTENSIONS.has(ext)) archiveCount += 1;
        }
      }
    } catch {
      readable = false;
    }
    dirs.push({
      name: entry.name,
      path: full,
      readable,
      pdfCount,
      archiveCount,
      subDirCount,
    });
  }

  dirs.sort((a, b) => compareNatural(a.name, b.name));
  const parsedParent = path.dirname(real);
  const parentPath = parsedParent !== real ? parsedParent : null;

  return {
    currentPath: real,
    parentPath,
    dirs: dirs.slice(0, 500),
  };
}
