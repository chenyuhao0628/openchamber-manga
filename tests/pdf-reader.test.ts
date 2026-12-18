import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { isMangaError } from '../src/core/errors.ts';
import {
  clearPdfCatalogCache,
  parsePdfInfoOutput,
  readPdfCatalog,
  renderPdfPage,
} from '../src/core/pdf-reader.ts';
import { detectTools } from '../src/core/tools.ts';
import { detectImageMime } from '../src/shared/mime.ts';
import { makePdfBuffer } from './fixtures.ts';

test('parsePdfInfoOutput parses page count, per-page sizes, and rotation metadata', () => {
  const sample = [
    'Pages:          2',
    'Page    1 size: 595 x 842 pts (A4)',
    'Page    1 rot:  0',
    'Page    2 size: 595 x 842 pts (A4)',
    'Page    2 rot:  90',
  ].join('\n');
  const parsed = parsePdfInfoOutput(sample);
  assert.equal(parsed.pageCount, 2);
  assert.deepEqual(parsed.pageSizes.get(1), { width: 595, height: 842 });
  assert.equal(parsed.pageRots.get(2), 90);
});

test('pdf-reader reports PDF_ENGINE_MISSING cleanly when Poppler is unavailable', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-pdf-missing-'));
  try {
    const pdfPath = path.join(dir, 'book.pdf');
    await writeFile(pdfPath, makePdfBuffer([{ width: 400, height: 600 }]));
    await assert.rejects(
      () =>
        readPdfCatalog(pdfPath, {
          pdfinfo: null,
          pdftoppm: null,
          cwebp: null,
          sips: null,
        }),
      (err: unknown) => isMangaError(err) && err.code === 'PDF_ENGINE_MISSING' && err.status === 422,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('pdf-reader reads multi-page PDF dimensions and rasterizes page via Poppler', async (t) => {
  const tools = await detectTools();
  if (!tools.pdfinfo || !tools.pdftoppm) {
    t.skip('Poppler not installed in test environment');
    return;
  }

  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-pdf-'));
  try {
    const pdfPath = path.join(dir, 'comic.pdf');
    await writeFile(
      pdfPath,
      makePdfBuffer([
        { width: 400, height: 600 },
        { width: 900, height: 600 },
      ]),
    );
    clearPdfCatalogCache();
    const catalog = await readPdfCatalog(pdfPath, tools);
    assert.equal(catalog.pageCount, 2);
    assert.equal(catalog.pages[0].width, 400);
    assert.equal(catalog.pages[0].height, 600);
    assert.equal(catalog.pages[1].width, 900);
    assert.equal(catalog.pages[1].height, 600);

    const jpg = await renderPdfPage(pdfPath, 0, {
      quality: 'saver',
      tools,
      workDir: path.join(dir, 'tmp'),
    });
    assert.equal(detectImageMime(jpg), 'image/jpeg');
    assert.ok(jpg.byteLength > 500);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
