import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  detectImageMime,
  isAnimatedGif,
} from '../shared/mime.ts';
import type { QualityPreset } from '../shared/types.ts';
import { QUALITY_MAX_WIDTH } from '../shared/types.ts';
import { probeImageBytes } from './image-probe.ts';
import { runBinary, Semaphore, type ResolvedTools } from './tools.ts';

const optimizerSemaphore = new Semaphore(2);

const CWEBP_SUPPORTED_INPUTS = new Set(['image/jpeg', 'image/png', 'image/webp']);

const EXT_FOR_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/bmp': '.bmp',
  'image/avif': '.avif',
};

export interface OptimizeOptions {
  targetMaxWidth: number | null;
  webpQuality: number;
  jpegQuality: number;
  tools: ResolvedTools;
  workDir: string;
  forceReencode?: boolean;
}

export interface OptimizeResult {
  bytes: Buffer;
  mime: string;
  optimized: boolean;
}

export function qualityPresetParams(preset: QualityPreset): {
  targetMaxWidth: number | null;
  webpQuality: number;
  jpegQuality: number;
} {
  switch (preset) {
    case 'saver':
      return { targetMaxWidth: QUALITY_MAX_WIDTH.saver, webpQuality: 78, jpegQuality: 80 };
    case 'balanced':
      return { targetMaxWidth: QUALITY_MAX_WIDTH.balanced, webpQuality: 84, jpegQuality: 85 };
    case 'original':
      return { targetMaxWidth: null, webpQuality: 90, jpegQuality: 92 };
  }
}

export async function optimizeImageBytes(
  rawBytes: Buffer,
  options: OptimizeOptions,
): Promise<OptimizeResult> {
  const rawMime = detectImageMime(rawBytes) ?? 'application/octet-stream';
  if (!rawMime.startsWith('image/')) {
    return { bytes: rawBytes, mime: rawMime, optimized: false };
  }

  // Original quality preset: pass through untouched
  if (options.targetMaxWidth === null && !options.forceReencode) {
    return { bytes: rawBytes, mime: rawMime, optimized: false };
  }

  // Keep animated GIF frames intact unless explicitly forced for thumbnails
  if (rawMime === 'image/gif' && !options.forceReencode && isAnimatedGif(rawBytes)) {
    return { bytes: rawBytes, mime: rawMime, optimized: false };
  }

  const dims = probeImageBytes(rawBytes);
  const needsResize = Boolean(
    dims && options.targetMaxWidth !== null && dims.width > options.targetMaxWidth,
  );

  // Avoid pointless re-encoding on already compact WebP/JPEG within target width
  if (
    !options.forceReencode &&
    !needsResize &&
    rawBytes.byteLength <= 320 * 1024 &&
    (rawMime === 'image/webp' || rawMime === 'image/jpeg')
  ) {
    return { bytes: rawBytes, mime: rawMime, optimized: false };
  }

  const canUseCwebp = Boolean(options.tools.cwebp && CWEBP_SUPPORTED_INPUTS.has(rawMime));
  const canUseSips = Boolean(options.tools.sips);
  if (!canUseCwebp && !canUseSips) {
    return { bytes: rawBytes, mime: rawMime, optimized: false };
  }

  await mkdir(options.workDir, { recursive: true, mode: 0o700 });
  const token = randomBytes(8).toString('hex');
  const inExt = EXT_FOR_MIME[rawMime] ?? '.img';
  const inFile = path.join(options.workDir, `in-${token}${inExt}`);
  const outFile = path.join(options.workDir, `out-${token}${canUseCwebp ? '.webp' : '.jpg'}`);

  try {
    await writeFile(inFile, rawBytes, { mode: 0o600 });
    let encoded: Buffer;
    let outMime: string;

    if (canUseCwebp) {
      const args: string[] = ['-quiet', '-mt', '-q', String(options.webpQuality)];
      if (needsResize && options.targetMaxWidth !== null) {
        args.push('-resize', String(options.targetMaxWidth), '0');
      }
      args.push('-o', outFile, '--', inFile);
      await optimizerSemaphore.run(() =>
        runBinary(options.tools.cwebp!, args, { timeoutMs: 20_000 }),
      );
      encoded = await readFile(outFile);
      outMime = 'image/webp';
    } else {
      const args: string[] = [];
      if (needsResize && options.targetMaxWidth !== null) {
        args.push('--resampleWidth', String(options.targetMaxWidth));
      }
      args.push(
        '-s',
        'format',
        'jpeg',
        '-s',
        'formatOptions',
        String(options.jpegQuality),
        inFile,
        '--out',
        outFile,
      );
      await optimizerSemaphore.run(() =>
        runBinary(options.tools.sips!, args, { timeoutMs: 20_000 }),
      );
      encoded = await readFile(outFile);
      outMime = 'image/jpeg';
    }

    // Anti-bloat guard: never return a larger file when no resize occurred
    if (!needsResize && encoded.byteLength >= rawBytes.byteLength) {
      return { bytes: rawBytes, mime: rawMime, optimized: false };
    }
    return { bytes: encoded, mime: outMime, optimized: true };
  } catch {
    // Graceful degradation: return original image if encoder fails on an unusual image
    return { bytes: rawBytes, mime: rawMime, optimized: false };
  } finally {
    await Promise.all([
      rm(inFile, { force: true }).catch(() => undefined),
      rm(outFile, { force: true }).catch(() => undefined),
    ]);
  }
}
