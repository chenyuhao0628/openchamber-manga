import { open, stat } from 'node:fs/promises';
import { createInflateRaw } from 'node:zlib';
import {
  compareNatural,
  isImageFilename,
  mimeFromExtension,
} from '../shared/mime.ts';
import { MangaError } from './errors.ts';
import { normalizeArchiveEntryName } from './path-guard.ts';
import { probeImageBytes, type ImageDimensions } from './image-probe.ts';

export const MAX_ZIP_ENTRIES = 5_000;
export const MAX_ZIP_ENTRY_BYTES = 32 * 1024 * 1024; // 32 MiB hard guard against Zip Bombs

const EOCD_SIG = 0x06054b50;
const ZIP64_LOCATOR_SIG = 0x07064b50;
const ZIP64_EOCD_SIG = 0x06064b50;
const CD_ENTRY_SIG = 0x02014b50;
const LOCAL_HEADER_SIG = 0x04034b50;

export interface ZipImageEntry {
  name: string;
  mime: string;
  method: number;
  flags: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

export interface ZipCatalog {
  signature: string;
  entries: ZipImageEntry[];
  encryptedCount: number;
}

interface CacheNode {
  signature: string;
  catalog: ZipCatalog;
}

const catalogCache = new Map<string, CacheNode>();
const CATALOG_CACHE_MAX = 48;

function setCachedCatalog(filePath: string, node: CacheNode): void {
  if (catalogCache.has(filePath)) catalogCache.delete(filePath);
  catalogCache.set(filePath, node);
  if (catalogCache.size > CATALOG_CACHE_MAX) {
    const oldestKey = catalogCache.keys().next().value;
    if (oldestKey !== undefined) catalogCache.delete(oldestKey);
  }
}

function decodeZipEntryName(raw: Buffer, flags: number): string {
  const isUtf8 = (flags & 0x0800) !== 0;
  if (isUtf8) return raw.toString('utf8');
  // Try UTF-8 first; if no replacement chars appear, accept it (many tools write UTF-8 without bit 11).
  const utf8 = raw.toString('utf8');
  if (!utf8.includes('\uFFFD')) return utf8;
  try {
    return new TextDecoder('gb18030', { fatal: false }).decode(raw);
  } catch {
    return raw.toString('latin1');
  }
}

function parseZip64Extra(
  extra: Buffer,
  uncomp32: number,
  comp32: number,
  offset32: number,
): { uncompressedSize: number; compressedSize: number; localHeaderOffset: number } {
  let uncompressedSize = uncomp32;
  let compressedSize = comp32;
  let localHeaderOffset = offset32;

  let pos = 0;
  while (pos + 4 <= extra.length) {
    const headerId = extra.readUInt16LE(pos);
    const dataSize = extra.readUInt16LE(pos + 2);
    pos += 4;
    if (pos + dataSize > extra.length) break;
    if (headerId === 0x0001) {
      let cursor = pos;
      if (uncomp32 === 0xffffffff && cursor + 8 <= pos + dataSize) {
        uncompressedSize = Number(extra.readBigUInt64LE(cursor));
        cursor += 8;
      }
      if (comp32 === 0xffffffff && cursor + 8 <= pos + dataSize) {
        compressedSize = Number(extra.readBigUInt64LE(cursor));
        cursor += 8;
      }
      if (offset32 === 0xffffffff && cursor + 8 <= pos + dataSize) {
        localHeaderOffset = Number(extra.readBigUInt64LE(cursor));
      }
      break;
    }
    pos += dataSize;
  }

  return { uncompressedSize, compressedSize, localHeaderOffset };
}

export async function readZipCatalog(filePath: string): Promise<ZipCatalog> {
  const info = await stat(filePath);
  const signature = `${info.size}:${Math.round(info.mtimeMs)}`;
  const cached = catalogCache.get(filePath);
  if (cached && cached.signature === signature) {
    return cached.catalog;
  }

  if (info.size < 22) {
    throw new MangaError('ARCHIVE_CORRUPT', 422, 'CBZ/ZIP 文件过小或已损坏');
  }

  const handle = await open(filePath, 'r');
  try {
    const tailLen = Math.min(info.size, 65_557);
    const tailOffset = info.size - tailLen;
    const tailBuf = Buffer.allocUnsafe(tailLen);
    await handle.read(tailBuf, 0, tailLen, tailOffset);

    let eocdPos = -1;
    for (let i = tailLen - 22; i >= 0; i -= 1) {
      if (tailBuf.readUInt32LE(i) === EOCD_SIG) {
        const commentLen = tailBuf.readUInt16LE(i + 20);
        if (i + 22 + commentLen === tailLen) {
          eocdPos = i;
          break;
        }
      }
    }
    if (eocdPos < 0) {
      throw new MangaError('ARCHIVE_CORRUPT', 422, '无法识别的 CBZ/ZIP 归档尾记录');
    }

    let cdEntries = tailBuf.readUInt16LE(eocdPos + 10);
    let cdSize = tailBuf.readUInt32LE(eocdPos + 12);
    let cdOffset = tailBuf.readUInt32LE(eocdPos + 16);

    // Check for ZIP64 EOCD locator right before EOCD
    if (
      (cdEntries === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) &&
      eocdPos >= 20 &&
      tailBuf.readUInt32LE(eocdPos - 20) === ZIP64_LOCATOR_SIG
    ) {
      const zip64EocdOffset = Number(tailBuf.readBigUInt64LE(eocdPos - 12));
      if (zip64EocdOffset >= 0 && zip64EocdOffset + 56 <= info.size) {
        const z64 = Buffer.allocUnsafe(56);
        await handle.read(z64, 0, 56, zip64EocdOffset);
        if (z64.readUInt32LE(0) === ZIP64_EOCD_SIG) {
          cdEntries = Number(z64.readBigUInt64LE(32));
          cdSize = Number(z64.readBigUInt64LE(40));
          cdOffset = Number(z64.readBigUInt64LE(48));
        }
      }
    }

    if (cdEntries > MAX_ZIP_ENTRIES) {
      throw new MangaError(
        'ARCHIVE_TOO_MANY_ENTRIES',
        413,
        `归档条目过多（${cdEntries} 条，上限 ${MAX_ZIP_ENTRIES}）`,
      );
    }
    if (cdSize > 32 * 1024 * 1024 || cdOffset < 0 || cdOffset + cdSize > info.size) {
      throw new MangaError('ARCHIVE_CORRUPT', 422, 'CBZ/ZIP 中央目录区域损坏或越界');
    }

    const cdBuf = Buffer.allocUnsafe(cdSize);
    await handle.read(cdBuf, 0, cdSize, cdOffset);

    const entries: ZipImageEntry[] = [];
    let encryptedCount = 0;
    let pos = 0;
    let parsed = 0;

    while (pos + 46 <= cdBuf.length && parsed < cdEntries) {
      if (cdBuf.readUInt32LE(pos) !== CD_ENTRY_SIG) {
        throw new MangaError('ARCHIVE_CORRUPT', 422, 'CBZ/ZIP 中央目录记录签名无效');
      }
      const flags = cdBuf.readUInt16LE(pos + 8);
      const method = cdBuf.readUInt16LE(pos + 10);
      const comp32 = cdBuf.readUInt32LE(pos + 20);
      const uncomp32 = cdBuf.readUInt32LE(pos + 24);
      const nameLen = cdBuf.readUInt16LE(pos + 28);
      const extraLen = cdBuf.readUInt16LE(pos + 30);
      const commentLen = cdBuf.readUInt16LE(pos + 32);
      const offset32 = cdBuf.readUInt32LE(pos + 42);

      const nameStart = pos + 46;
      const extraStart = nameStart + nameLen;
      const nextPos = extraStart + extraLen + commentLen;
      if (nextPos > cdBuf.length) {
        throw new MangaError('ARCHIVE_CORRUPT', 422, 'CBZ/ZIP 中央目录记录被截断');
      }

      const rawName = decodeZipEntryName(cdBuf.subarray(nameStart, extraStart), flags);
      const isDir = rawName.endsWith('/');
      if (!isDir) {
        const safeName = normalizeArchiveEntryName(rawName);
        if (safeName && isImageFilename(safeName)) {
          if ((flags & 0x0001) !== 0) {
            encryptedCount += 1;
          } else {
            const extraBuf = cdBuf.subarray(extraStart, extraStart + extraLen);
            const sizes = parseZip64Extra(extraBuf, uncomp32, comp32, offset32);
            entries.push({
              name: safeName,
              mime: mimeFromExtension(safeName),
              method,
              flags,
              compressedSize: sizes.compressedSize,
              uncompressedSize: sizes.uncompressedSize,
              localHeaderOffset: sizes.localHeaderOffset,
            });
          }
        }
      }

      pos = nextPos;
      parsed += 1;
    }

    entries.sort((a, b) => compareNatural(a.name, b.name));
    const catalog: ZipCatalog = { signature, entries, encryptedCount };
    setCachedCatalog(filePath, { signature, catalog });
    return catalog;
  } finally {
    await handle.close();
  }
}

async function readCompressedPayload(
  filePath: string,
  entry: ZipImageEntry,
): Promise<Buffer> {
  if ((entry.flags & 0x0001) !== 0) {
    throw new MangaError('ARCHIVE_ENCRYPTED', 422, '暂不支持加密的 CBZ/ZIP 漫画包');
  }
  if (entry.method !== 0 && entry.method !== 8) {
    throw new MangaError(
      'ARCHIVE_UNSUPPORTED_METHOD',
      422,
      `不支持的 ZIP 压缩算法（method=${entry.method}）`,
    );
  }
  if (entry.uncompressedSize > MAX_ZIP_ENTRY_BYTES || entry.compressedSize > MAX_ZIP_ENTRY_BYTES) {
    throw new MangaError(
      'PAGE_TOO_LARGE',
      413,
      `单页图片超过大小上限（最大 ${Math.round(MAX_ZIP_ENTRY_BYTES / (1024 * 1024))} MiB）`,
    );
  }

  const handle = await open(filePath, 'r');
  try {
    const header = Buffer.allocUnsafe(30);
    const { bytesRead } = await handle.read(header, 0, 30, entry.localHeaderOffset);
    if (bytesRead < 30 || header.readUInt32LE(0) !== LOCAL_HEADER_SIG) {
      throw new MangaError('ARCHIVE_CORRUPT', 422, 'CBZ/ZIP 局部文件头损坏');
    }
    const localNameLen = header.readUInt16LE(26);
    const localExtraLen = header.readUInt16LE(28);
    const dataOffset = entry.localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compBuf = Buffer.allocUnsafe(entry.compressedSize);
    const readRes = await handle.read(compBuf, 0, entry.compressedSize, dataOffset);
    if (readRes.bytesRead < entry.compressedSize) {
      throw new MangaError('ARCHIVE_CORRUPT', 422, 'CBZ/ZIP 页面数据不完整');
    }
    return compBuf;
  } finally {
    await handle.close();
  }
}

function inflateBounded(compressed: Buffer, maxBytes: number, stopAtPrefix = false): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const inflater = createInflateRaw();
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    const finish = (buf: Buffer) => {
      if (settled) return;
      settled = true;
      inflater.destroy();
      resolve(buf);
    };

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      inflater.destroy();
      reject(err);
    };

    inflater.on('data', (chunk: Buffer) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        if (stopAtPrefix) {
          const keep = chunk.length - (total - maxBytes);
          if (keep > 0) chunks.push(chunk.subarray(0, keep));
          finish(Buffer.concat(chunks));
          return;
        }
        fail(
          new MangaError(
            'PAGE_TOO_LARGE',
            413,
            `ZIP 页面解压后超出体积上限（>${Math.round(maxBytes / (1024 * 1024))} MiB，已中止保护）`,
          ),
        );
        return;
      }
      chunks.push(chunk);
    });

    inflater.on('end', () => finish(Buffer.concat(chunks)));
    inflater.on('error', () =>
      fail(new MangaError('ARCHIVE_CORRUPT', 422, 'CBZ/ZIP 页面流解压失败，文件可能已损坏')),
    );

    inflater.end(compressed);
  });
}

export async function extractZipEntry(
  filePath: string,
  entry: ZipImageEntry,
  maxBytes: number = MAX_ZIP_ENTRY_BYTES,
): Promise<Buffer> {
  const compBuf = await readCompressedPayload(filePath, entry);
  if (entry.method === 0) {
    if (compBuf.length > maxBytes) {
      throw new MangaError('PAGE_TOO_LARGE', 413, '单页图片超过大小上限');
    }
    return compBuf;
  }
  return inflateBounded(compBuf, maxBytes, false);
}

export async function probeZipEntryDimensions(
  filePath: string,
  entry: ZipImageEntry,
): Promise<ImageDimensions | null> {
  try {
    const compBuf = await readCompressedPayload(filePath, entry);
    if (entry.method === 0) {
      return probeImageBytes(compBuf.subarray(0, Math.min(compBuf.length, 65_536)));
    }
    const prefix = await inflateBounded(compBuf, 65_536, true);
    return probeImageBytes(prefix);
  } catch {
    return null;
  }
}

export function clearZipCatalogCache(): void {
  catalogCache.clear();
}
