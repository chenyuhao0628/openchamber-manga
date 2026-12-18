import { access } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import { execFile } from 'node:child_process';
import path from 'node:path';
import type { ServiceCapabilities } from '../shared/types.ts';
import { MangaError } from './errors.ts';

export interface ResolvedTools {
  pdfinfo: string | null;
  pdftoppm: string | null;
  cwebp: string | null;
  sips: string | null;
}

const EXTRA_SEARCH_DIRS =
  process.platform === 'darwin'
    ? ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin']
    : ['/usr/local/bin', '/usr/bin', '/bin'];

async function isExecutable(filePath: string): Promise<boolean> {
  try {
    await access(filePath, fsConstants.X_OK);
    return true;
  } catch {
    return false;
  }
}

export async function findBinary(
  name: string,
  envPath: string = process.env.PATH ?? '',
): Promise<string | null> {
  const seen = new Set<string>();
  const dirs = [
    ...envPath.split(path.delimiter).filter(Boolean),
    ...EXTRA_SEARCH_DIRS,
  ];
  const candidates =
    process.platform === 'win32' && !name.endsWith('.exe')
      ? [name, `${name}.exe`]
      : [name];
  for (const dir of dirs) {
    if (seen.has(dir)) continue;
    seen.add(dir);
    for (const candidate of candidates) {
      const full = path.join(dir, candidate);
      if (await isExecutable(full)) {
        return full;
      }
    }
  }
  return null;
}

export async function detectTools(envPath?: string): Promise<ResolvedTools> {
  const [pdfinfo, pdftoppm, cwebp, sips] = await Promise.all([
    findBinary('pdfinfo', envPath),
    findBinary('pdftoppm', envPath),
    findBinary('cwebp', envPath),
    process.platform === 'darwin' ? findBinary('sips', envPath) : Promise.resolve(null),
  ]);
  return { pdfinfo, pdftoppm, cwebp, sips };
}

export function buildCapabilities(tools: ResolvedTools): ServiceCapabilities {
  const hasPoppler = Boolean(tools.pdfinfo && tools.pdftoppm);
  const imageOptimizer = tools.cwebp ? 'cwebp' : tools.sips ? 'sips' : 'none';
  return {
    cbz: true,
    cbr: true,
    pdf: hasPoppler,
    pdfEngine: hasPoppler ? 'poppler' : 'missing',
    imageOptimizer,
  };
}

export class Semaphore {
  private active = 0;
  private readonly waiters: Array<() => void> = [];
  private readonly max: number;

  constructor(max: number) {
    this.max = Math.max(1, max);
  }

  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.active >= this.max) {
      await new Promise<void>((resolve) => this.waiters.push(resolve));
    }
    this.active += 1;
    try {
      return await fn();
    } finally {
      this.active -= 1;
      const next = this.waiters.shift();
      if (next) next();
    }
  }
}

export interface ExecResult {
  stdout: Buffer;
  stderr: string;
}

export function runBinary(
  binaryPath: string,
  args: string[],
  options: { timeoutMs?: number; maxBuffer?: number } = {},
): Promise<ExecResult> {
  const timeoutMs = options.timeoutMs ?? 25_000;
  const maxBuffer = options.maxBuffer ?? 16 * 1024 * 1024;
  return new Promise((resolve, reject) => {
    execFile(
      binaryPath,
      args,
      {
        encoding: 'buffer',
        shell: false,
        timeout: timeoutMs,
        maxBuffer,
      },
      (err, stdout, stderr) => {
        if (err) {
          const stderrText = Buffer.isBuffer(stderr)
            ? stderr.toString('utf8').trim()
            : String(stderr ?? '').trim();
          const timedOut = Boolean((err as { killed?: boolean }).killed);
          reject(
            new MangaError(
              timedOut ? 'TOOL_TIMEOUT' : 'TOOL_FAILED',
              timedOut ? 504 : 422,
              stderrText || err.message || '外部图像处理工具执行失败',
            ),
          );
          return;
        }
        resolve({
          stdout: Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout ?? ''),
          stderr: Buffer.isBuffer(stderr) ? stderr.toString('utf8') : String(stderr ?? ''),
        });
      },
    );
  });
}
