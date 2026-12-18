import { createHash, randomBytes } from 'node:crypto';
import {
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  utimes,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import type { CacheScope, CacheStats } from '../shared/types.ts';

export type CachePartition = 'thumbs' | 'pages' | 'cbr';

export interface CacheLimits {
  thumbs: number;
  pages: number;
  cbr: number;
}

export const DEFAULT_CACHE_LIMITS: CacheLimits = {
  thumbs: 128 * 1024 * 1024,
  pages: 512 * 1024 * 1024,
  cbr: 1024 * 1024 * 1024,
};

interface DiskEntry {
  fullPath: string;
  size: number;
  mtimeMs: number;
  isDir: boolean;
}

export class CacheManager {
  readonly baseDir: string;
  readonly limits: CacheLimits;
  private pruneTimers = new Map<CachePartition, ReturnType<typeof setTimeout>>();

  constructor(dataDir: string, limits: Partial<CacheLimits> = {}) {
    this.baseDir = path.join(dataDir, 'cache');
    this.limits = {
      thumbs: limits.thumbs ?? DEFAULT_CACHE_LIMITS.thumbs,
      pages: limits.pages ?? DEFAULT_CACHE_LIMITS.pages,
      cbr: limits.cbr ?? DEFAULT_CACHE_LIMITS.cbr,
    };
  }

  partitionDir(partition: CachePartition): string {
    return path.join(this.baseDir, partition);
  }

  async ensurePartition(partition: CachePartition): Promise<string> {
    const dir = this.partitionDir(partition);
    await mkdir(dir, { recursive: true, mode: 0o700 });
    return dir;
  }

  hashKey(parts: readonly (string | number)[]): string {
    const hash = createHash('sha256');
    for (const part of parts) {
      hash.update(String(part));
      hash.update('\0');
    }
    return hash.digest('hex').slice(0, 32);
  }

  async getFile(partition: 'thumbs' | 'pages', key: string): Promise<Buffer | null> {
    const filePath = path.join(this.partitionDir(partition), `${key}.bin`);
    try {
      const data = await readFile(filePath);
      const now = new Date();
      void utimes(filePath, now, now).catch(() => undefined);
      return data;
    } catch {
      return null;
    }
  }

  async putFile(partition: 'thumbs' | 'pages', key: string, bytes: Uint8Array): Promise<void> {
    const dir = await this.ensurePartition(partition);
    const target = path.join(dir, `${key}.bin`);
    const tmp = path.join(dir, `.tmp-${key}-${randomBytes(4).toString('hex')}`);
    try {
      await writeFile(tmp, bytes, { mode: 0o600 });
      await rename(tmp, target);
      this.schedulePrune(partition);
    } catch {
      await rm(tmp, { force: true }).catch(() => undefined);
    }
  }

  async getCbrDir(key: string): Promise<string> {
    const parent = await this.ensurePartition('cbr');
    const dir = path.join(parent, key);
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const now = new Date();
    void utimes(dir, now, now).catch(() => undefined);
    return dir;
  }

  schedulePrune(partition: CachePartition): void {
    if (this.pruneTimers.has(partition)) return;
    const timer = setTimeout(() => {
      this.pruneTimers.delete(partition);
      void this.prunePartition(partition).catch(() => undefined);
    }, 1500);
    timer.unref?.();
    this.pruneTimers.set(partition, timer);
  }

  private async measureEntry(fullPath: string): Promise<number> {
    let info;
    try {
      info = await stat(fullPath);
    } catch {
      return 0;
    }
    if (!info.isDirectory()) return info.size;
    let total = 0;
    let children: string[];
    try {
      children = await readdir(fullPath);
    } catch {
      return 0;
    }
    for (const child of children) {
      total += await this.measureEntry(path.join(fullPath, child));
    }
    return total;
  }

  private async listTopEntries(partition: CachePartition): Promise<DiskEntry[]> {
    const dir = this.partitionDir(partition);
    let names: string[];
    try {
      names = await readdir(dir);
    } catch {
      return [];
    }
    const entries: DiskEntry[] = [];
    for (const name of names) {
      if (name.startsWith('.tmp-')) continue;
      const fullPath = path.join(dir, name);
      try {
        const info = await stat(fullPath);
        const size = info.isDirectory() ? await this.measureEntry(fullPath) : info.size;
        entries.push({
          fullPath,
          size,
          mtimeMs: Math.max(info.mtimeMs, info.atimeMs),
          isDir: info.isDirectory(),
        });
      } catch {
        // Ignore vanished entries
      }
    }
    return entries;
  }

  async prunePartition(partition: CachePartition): Promise<number> {
    const limit = this.limits[partition];
    const entries = await this.listTopEntries(partition);
    let total = entries.reduce((sum, item) => sum + item.size, 0);
    if (total <= limit) return total;

    entries.sort((a, b) => a.mtimeMs - b.mtimeMs);
    const target = Math.floor(limit * 0.8);
    for (const entry of entries) {
      if (total <= target) break;
      await rm(entry.fullPath, { recursive: entry.isDir, force: true }).catch(() => undefined);
      total -= entry.size;
    }
    return Math.max(0, total);
  }

  async getStats(): Promise<CacheStats> {
    const [thumbs, pages, cbr] = await Promise.all([
      this.listTopEntries('thumbs'),
      this.listTopEntries('pages'),
      this.listTopEntries('cbr'),
    ]);
    const thumbsBytes = thumbs.reduce((s, e) => s + e.size, 0);
    const pagesBytes = pages.reduce((s, e) => s + e.size, 0);
    const cbrBytes = cbr.reduce((s, e) => s + e.size, 0);
    return {
      thumbsBytes,
      pagesBytes,
      cbrBytes,
      totalBytes: thumbsBytes + pagesBytes + cbrBytes,
    };
  }

  async clear(scope: CacheScope = 'all'): Promise<CacheStats> {
    const partitions: CachePartition[] =
      scope === 'all' ? ['thumbs', 'pages', 'cbr'] : [scope];
    for (const partition of partitions) {
      const timer = this.pruneTimers.get(partition);
      if (timer) {
        clearTimeout(timer);
        this.pruneTimers.delete(partition);
      }
      await rm(this.partitionDir(partition), { recursive: true, force: true }).catch(() => undefined);
    }
    return this.getStats();
  }

  dispose(): void {
    for (const timer of this.pruneTimers.values()) {
      clearTimeout(timer);
    }
    this.pruneTimers.clear();
  }
}
