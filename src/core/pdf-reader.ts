import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import type { QualityPreset } from '../shared/types.ts';
import { MangaError } from './errors.ts';
import { runBinary, Semaphore, type ResolvedTools } from './tools.ts';

export interface PdfPageInfo {
  index: number;
  width: number;
  height: number;
}

export interface PdfCatalog {
  signature: string;
  pageCount: number;
  pages: PdfPageInfo[];
}

const pdfInfoSemaphore = new Semaphore(4);
const pdfRenderSemaphore = new Semaphore(2);
const pdfCatalogCache = new Map<string, { signature: string; catalog: PdfCatalog }>();

const PDF_RENDER_WIDTH: Record<QualityPreset, number> = {
  saver: 1080,
  balanced: 1600,
  original: 2200,
};

const PDF_JPEG_QUALITY: Record<QualityPreset, number> = {
  saver: 80,
  balanced: 85,
  original: 92,
};

export function parsePdfInfoOutput(text: string): {
  pageCount: number;
  defaultSize: { width: number; height: number };
  pageSizes: Map<number, { width: number; height: number }>;
  pageRots: Map<number, number>;
} {
  let pageCount = 0;
  let defaultSize = { width: 595, height: 842 };
  const pageSizes = new Map<number, { width: number; height: number }>();
  const pageRots = new Map<number, number>();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    const pagesMatch = /^Pages:\s+(\d+)/i.exec(line);
    if (pagesMatch) {
      pageCount = Number(pagesMatch[1]);
      continue;
    }
    const singleSize = /^Page size:\s+([\d.]+)\s*x\s*([\d.]+)/i.exec(line);
    if (singleSize) {
      const width = Math.round(Number(singleSize[1]));
      const height = Math.round(Number(singleSize[2]));
      if (width > 0 && height > 0) defaultSize = { width, height };
      continue;
    }
    const perPageSize = /^Page\s+(\d+)\s+size:\s+([\d.]+)\s*x\s*([\d.]+)/i.exec(line);
    if (perPageSize) {
      const p = Number(perPageSize[1]);
      const width = Math.round(Number(perPageSize[2]));
      const height = Math.round(Number(perPageSize[3]));
      if (p > 0 && width > 0 && height > 0) {
        pageSizes.set(p, { width, height });
      }
      continue;
    }
    const perPageRot = /^Page\s+(\d+)\s+rot:\s+(-?\d+)/i.exec(line);
    if (perPageRot) {
      const p = Number(perPageRot[1]);
      const rot = ((Number(perPageRot[2]) % 360) + 360) % 360;
      if (p > 0) pageRots.set(p, rot);
    }
  }

  return { pageCount, defaultSize, pageSizes, pageRots };
}

export async function readPdfCatalog(
  filePath: string,
  tools: ResolvedTools,
): Promise<PdfCatalog> {
  if (!tools.pdfinfo || !tools.pdftoppm) {
    throw new MangaError(
      'PDF_ENGINE_MISSING',
      422,
      '未检测到 Poppler（pdfinfo/pdftoppm），请在宿主机安装 poppler 后阅读 PDF（如 macOS 执行 brew install poppler）',
    );
  }
  const info = await stat(filePath);
  const signature = `${info.size}:${Math.round(info.mtimeMs)}`;
  const cached = pdfCatalogCache.get(filePath);
  if (cached && cached.signature === signature) {
    return cached.catalog;
  }

  const headRes = await pdfInfoSemaphore.run(() =>
    runBinary(tools.pdfinfo!, ['--', filePath], { timeoutMs: 15_000 }),
  );
  const parsedHead = parsePdfInfoOutput(headRes.stdout.toString('utf8'));
  const pageCount = parsedHead.pageCount;
  if (!Number.isInteger(pageCount) || pageCount <= 0) {
    throw new MangaError('ARCHIVE_CORRUPT', 422, '无法读取 PDF 页数，文件可能已损坏或受密码保护');
  }

  let sizeSource = parsedHead;
  if (pageCount > 1 && pageCount <= 600) {
    try {
      const detailRes = await pdfInfoSemaphore.run(() =>
        runBinary(tools.pdfinfo!, ['-f', '1', '-l', String(pageCount), '--', filePath], {
          timeoutMs: 20_000,
        }),
      );
      sizeSource = parsePdfInfoOutput(detailRes.stdout.toString('utf8'));
    } catch {
      // Fall back to default page size if per-page inspection fails
    }
  }

  const pages: PdfPageInfo[] = [];
  for (let i = 1; i <= pageCount; i += 1) {
    const base = sizeSource.pageSizes.get(i) ?? parsedHead.defaultSize;
    const rot = sizeSource.pageRots.get(i) ?? 0;
    const swapped = rot === 90 || rot === 270;
    pages.push({
      index: i - 1,
      width: swapped ? base.height : base.width,
      height: swapped ? base.width : base.height,
    });
  }

  const catalog: PdfCatalog = { signature, pageCount, pages };
  if (pdfCatalogCache.size >= 48) {
    const oldest = pdfCatalogCache.keys().next().value;
    if (oldest !== undefined) pdfCatalogCache.delete(oldest);
  }
  pdfCatalogCache.set(filePath, { signature, catalog });
  return catalog;
}

export async function renderPdfPage(
  filePath: string,
  pageIndex: number,
  options: {
    targetWidth?: number;
    quality?: QualityPreset;
    jpegQuality?: number;
    tools: ResolvedTools;
    workDir: string;
  },
): Promise<Buffer> {
  const { tools, workDir } = options;
  if (!tools.pdftoppm) {
    throw new MangaError(
      'PDF_ENGINE_MISSING',
      422,
      '未检测到 pdftoppm，请在宿主机安装 poppler 后阅读 PDF',
    );
  }
  const pageNum = pageIndex + 1;
  if (!Number.isInteger(pageNum) || pageNum < 1) {
    throw new MangaError('INVALID_PAGE', 400, '页码无效');
  }

  const preset = options.quality ?? 'balanced';
  const targetWidth = Math.max(200, Math.min(3200, Math.round(options.targetWidth ?? PDF_RENDER_WIDTH[preset])));
  const jpegQuality = Math.max(50, Math.min(95, Math.round(options.jpegQuality ?? PDF_JPEG_QUALITY[preset])));

  await mkdir(workDir, { recursive: true, mode: 0o700 });
  const prefix = path.join(workDir, `pdf-${randomBytes(8).toString('hex')}`);
  const outFile = `${prefix}.jpg`;

  try {
    await pdfRenderSemaphore.run(() =>
      runBinary(
        tools.pdftoppm!,
        [
          '-f',
          String(pageNum),
          '-l',
          String(pageNum),
          '-singlefile',
          '-jpeg',
          '-jpegopt',
          `quality=${jpegQuality}`,
          '-scale-to-x',
          String(targetWidth),
          '-scale-to-y',
          '-1',
          '--',
          filePath,
          prefix,
        ],
        { timeoutMs: 45_000 },
      ),
    );
    return await readFile(outFile);
  } finally {
    await rm(outFile, { force: true }).catch(() => undefined);
  }
}

export function clearPdfCatalogCache(): void {
  pdfCatalogCache.clear();
}
