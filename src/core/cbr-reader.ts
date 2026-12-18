import { access, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createExtractorFromFile } from 'node-unrar-js';
import {
  compareNatural,
  isImageFilename,
  mimeFromExtension,
} from '../shared/mime.ts';
import type { CacheManager } from './cache-manager.ts';
import { MangaError } from './errors.ts';
import { probeImageFile, type ImageDimensions } from './image-probe.ts';
import { normalizeArchiveEntryName } from './path-guard.ts';
import { Semaphore } from './tools.ts';

export const MAX_CBR_ENTRIES = 5_000;
export const MAX_CBR_ENTRY_BYTES = 32 * 1024 * 1024;
export const MAX_CBR_SOLID_TOTAL_BYTES = 512 * 1024 * 1024;

export interface CbrImageEntry {
  rawName: string;
  name: string;
  mime: string;
  size: number;
  solid: boolean;
}

export interface CbrCatalog {
  signature: string;
  isSolid: boolean;
  entries: CbrImageEntry[];
  encryptedCount: number;
}

// node-unrar-js keeps a global singleton unrar.extractor reference; all WASM calls must be serialized.
const unrarMutex = new Semaphore(1);
let cachedWasmBinary: ArrayBuffer | null = null;
const catalogCache = new Map<string, { signature: string; catalog: CbrCatalog }>();
const unpackInFlight = new Map<string, Promise<string>>();

async function loadUnrarWasm(): Promise<ArrayBuffer> {
  if (cachedWasmBinary) return cachedWasmBinary;
  const selfDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.join(selfDir, 'unrar.wasm'),
    path.resolve(selfDir, '../../service/unrar.wasm'),
    path.resolve(selfDir, '../../node_modules/node-unrar-js/dist/js/unrar.wasm'),
  ];
  for (const candidate of candidates) {
    try {
      const buf = await readFile(candidate);
      cachedWasmBinary = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      return cachedWasmBinary;
    } catch {
      // try next path
    }
  }
  throw new MangaError('CBR_ENGINE_MISSING', 500, '缺少内置 RAR 解析组件 unrar.wasm');
}

function mapUnrarError(err: unknown): MangaError {
  if (err instanceof MangaError) return err;
  const reason = (err as { reason?: string })?.reason ?? '';
  if (reason === 'ERAR_MISSING_PASSWORD' || reason === 'ERAR_BAD_PASSWORD') {
    return new MangaError('ARCHIVE_ENCRYPTED', 422, '暂不支持加密的 CBR/RAR 漫画包');
  }
  if (reason === 'ERAR_BAD_ARCHIVE' || reason === 'ERAR_BAD_DATA' || reason === 'ERAR_UNKNOWN_FORMAT') {
    return new MangaError('ARCHIVE_CORRUPT', 422, 'CBR/RAR 归档已损坏或格式无效');
  }
  const message = err instanceof Error ? err.message : 'CBR/RAR 解析失败';
  return new MangaError('ARCHIVE_CORRUPT', 422, message);
}

export async function readCbrCatalog(filePath: string): Promise<CbrCatalog> {
  const info = await stat(filePath);
  const signature = `${info.size}:${Math.round(info.mtimeMs)}`;
  const cached = catalogCache.get(filePath);
  if (cached && cached.signature === signature) {
    return cached.catalog;
  }

  const wasmBinary = await loadUnrarWasm();
  const catalog = await unrarMutex.run(async () => {
    try {
      const extractor = await createExtractorFromFile({
        wasmBinary,
        filepath: filePath,
      });
      const list = extractor.getFileList();
      if (list.arcHeader.flags.headerEncrypted) {
        throw new MangaError('ARCHIVE_ENCRYPTED', 422, '暂不支持目录加密的 CBR/RAR 漫画包');
      }
      const entries: CbrImageEntry[] = [];
      let encryptedCount = 0;
      let seenCount = 0;
      let anySolid = Boolean(list.arcHeader.flags.solid);

      for (const header of list.fileHeaders) {
        seenCount += 1;
        if (seenCount > MAX_CBR_ENTRIES) {
          throw new MangaError(
            'ARCHIVE_TOO_MANY_ENTRIES',
            413,
            `CBR 归档条目过多（超过 ${MAX_CBR_ENTRIES} 条上限）`,
          );
        }
        if (header.flags.directory) continue;
        const safeName = normalizeArchiveEntryName(header.name);
        if (!safeName || !isImageFilename(safeName)) continue;
        if (header.flags.encrypted) {
          encryptedCount += 1;
          continue;
        }
        if (header.flags.solid) anySolid = true;
        entries.push({
          rawName: header.name,
          name: safeName,
          mime: mimeFromExtension(safeName),
          size: header.unpSize,
          solid: header.flags.solid,
        });
      }

      entries.sort((a, b) => compareNatural(a.name, b.name));
      return {
        signature,
        isSolid: anySolid,
        entries,
        encryptedCount,
      } satisfies CbrCatalog;
    } catch (err) {
      throw mapUnrarError(err);
    }
  });

  if (catalogCache.size >= 32) {
    const oldest = catalogCache.keys().next().value;
    if (oldest !== undefined) catalogCache.delete(oldest);
  }
  catalogCache.set(filePath, { signature, catalog });
  return catalog;
}

function safeFlatName(index: number): string {
  return `p${String(index).padStart(6, '0')}.bin`;
}

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function ensureSolidUnpacked(
  filePath: string,
  catalog: CbrCatalog,
  cache: CacheManager,
): Promise<string> {
  const dirKey = cache.hashKey(['cbr-solid', filePath, catalog.signature]);
  const targetDir = await cache.getCbrDir(dirKey);
  const readyMarker = path.join(targetDir, '.ready');
  if (await exists(readyMarker)) {
    return targetDir;
  }

  const pending = unpackInFlight.get(dirKey);
  if (pending) return pending;

  const task = (async () => {
    let totalBytes = 0;
    const allowedMap = new Map<string, string>();
    for (let i = 0; i < catalog.entries.length; i += 1) {
      const entry = catalog.entries[i];
      if (entry.size > MAX_CBR_ENTRY_BYTES) {
        throw new MangaError('PAGE_TOO_LARGE', 413, `CBR 中存在超过单页大小上限的图片：${entry.name}`);
      }
      totalBytes += entry.size;
      if (totalBytes > MAX_CBR_SOLID_TOTAL_BYTES) {
        throw new MangaError(
          'ARCHIVE_TOO_LARGE',
          413,
          `固实 CBR 解包总大小超过上限（${Math.round(MAX_CBR_SOLID_TOTAL_BYTES / (1024 * 1024))} MiB）`,
        );
      }
      allowedMap.set(entry.rawName, safeFlatName(i));
    }

    const wasmBinary = await loadUnrarWasm();
    await unrarMutex.run(async () => {
      try {
        const extractor = await createExtractorFromFile({
          wasmBinary,
          filepath: filePath,
          targetPath: targetDir,
          filenameTransform: (name: string) => allowedMap.get(name) ?? '__ignored__.bin',
        });
        const extracted = extractor.extract({
          files: (header) => allowedMap.has(header.name),
        });
        for (const _file of extracted.files) {
          // Iterate generator to complete writing whitelisted files
        }
      } catch (err) {
        throw mapUnrarError(err);
      }
    });

    await writeFile(readyMarker, catalog.signature, { mode: 0o600 });
    cache.schedulePrune('cbr');
    return targetDir;
  })();

  unpackInFlight.set(dirKey, task);
  try {
    return await task;
  } finally {
    unpackInFlight.delete(dirKey);
  }
}

export async function extractCbrPageFile(
  filePath: string,
  catalog: CbrCatalog,
  pageIndex: number,
  cache: CacheManager,
): Promise<string> {
  const entry = catalog.entries[pageIndex];
  if (!entry) {
    throw new MangaError('NOT_FOUND', 404, `页码越界：${pageIndex}`);
  }
  if (entry.size > MAX_CBR_ENTRY_BYTES) {
    throw new MangaError('PAGE_TOO_LARGE', 413, '单页图片超过大小上限');
  }

  if (catalog.isSolid) {
    const dir = await ensureSolidUnpacked(filePath, catalog, cache);
    const outPath = path.join(dir, safeFlatName(pageIndex));
    if (!(await exists(outPath))) {
      throw new MangaError('ARCHIVE_CORRUPT', 422, '无法从固实 CBR 中提取指定页面');
    }
    return outPath;
  }

  const dirKey = cache.hashKey(['cbr-page', filePath, catalog.signature]);
  const targetDir = await cache.getCbrDir(dirKey);
  const flatName = safeFlatName(pageIndex);
  const outPath = path.join(targetDir, flatName);
  if (await exists(outPath)) {
    return outPath;
  }

  const wasmBinary = await loadUnrarWasm();
  await unrarMutex.run(async () => {
    if (await exists(outPath)) return;
    try {
      const extractor = await createExtractorFromFile({
        wasmBinary,
        filepath: filePath,
        targetPath: targetDir,
        filenameTransform: () => flatName,
      });
      const extracted = extractor.extract({
        files: [entry.rawName],
      });
      for (const _file of extracted.files) {
        // Consume generator
      }
    } catch (err) {
      throw mapUnrarError(err);
    }
  });

  if (!(await exists(outPath))) {
    throw new MangaError('ARCHIVE_CORRUPT', 422, '无法从 CBR 中提取指定页面');
  }
  cache.schedulePrune('cbr');
  return outPath;
}

export async function readCbrPageBytes(
  filePath: string,
  catalog: CbrCatalog,
  pageIndex: number,
  cache: CacheManager,
): Promise<Buffer> {
  const pageFile = await extractCbrPageFile(filePath, catalog, pageIndex, cache);
  const info = await stat(pageFile);
  if (info.size > MAX_CBR_ENTRY_BYTES) {
    throw new MangaError('PAGE_TOO_LARGE', 413, '解压后的页面超出大小上限');
  }
  return readFile(pageFile);
}

export async function probeCbrPageDimensions(
  filePath: string,
  catalog: CbrCatalog,
  pageIndex: number,
  cache: CacheManager,
): Promise<ImageDimensions | null> {
  try {
    const pageFile = await extractCbrPageFile(filePath, catalog, pageIndex, cache);
    return await probeImageFile(pageFile);
  } catch {
    return null;
  }
}

export function clearCbrCatalogCache(): void {
  catalogCache.clear();
}
