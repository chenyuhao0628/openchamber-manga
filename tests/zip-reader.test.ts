import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { isMangaError } from '../src/core/errors.ts';
import {
  clearZipCatalogCache,
  extractZipEntry,
  probeZipEntryDimensions,
  readZipCatalog,
} from '../src/core/zip-reader.ts';
import { makePng, makeZipBuffer } from './fixtures.ts';

test('zip-reader parses Store/Deflate CBZ, natural sort, Chinese names, and ignores junk/traversal', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-zip-'));
  try {
    const p1 = makePng(320, 480, 1);
    const p2 = makePng(640, 400, 2);
    const p10 = makePng(500, 700, 3);

    const zipBuf = makeZipBuffer([
      { name: '__MACOSX/._001.png', data: p1 },
      { name: '../evil.png', data: p1 },
      { name: '第10页.png', data: p10, method: 8 },
      { name: '第2页.png', data: p2, method: 0 },
      { name: '第1页.png', data: p1, method: 8 },
      { name: 'notes.txt', data: Buffer.from('ignore me') },
    ]);
    const cbzPath = path.join(dir, 'sample.cbz');
    await writeFile(cbzPath, zipBuf);

    clearZipCatalogCache();
    const catalog = await readZipCatalog(cbzPath);
    assert.deepEqual(
      catalog.entries.map((e) => e.name),
      ['第1页.png', '第2页.png', '第10页.png'],
    );

    const dims0 = await probeZipEntryDimensions(cbzPath, catalog.entries[0]);
    assert.deepEqual(dims0, { width: 320, height: 480, mime: 'image/png' });

    const dims1 = await probeZipEntryDimensions(cbzPath, catalog.entries[1]);
    assert.deepEqual(dims1, { width: 640, height: 400, mime: 'image/png' });

    const extracted = await extractZipEntry(cbzPath, catalog.entries[2]);
    assert.equal(Buffer.compare(extracted, p10), 0);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('zip-reader rejects Zip Bomb exceeding bounded inflate limit', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-zip-bomb-'));
  try {
    // 2 MiB all-zero buffer compresses to ~2 KB; test against tight 256 KiB bound
    const bigZero = Buffer.alloc(2 * 1024 * 1024, 0);
    const zipBuf = makeZipBuffer([
      { name: 'bomb.png', data: bigZero, method: 8, fakeUncompressedSize: 1024 },
    ]);
    const cbzPath = path.join(dir, 'bomb.cbz');
    await writeFile(cbzPath, zipBuf);

    clearZipCatalogCache();
    const catalog = await readZipCatalog(cbzPath);
    assert.equal(catalog.entries.length, 1);

    await assert.rejects(
      () => extractZipEntry(cbzPath, catalog.entries[0], 256 * 1024),
      (err: unknown) => isMangaError(err) && err.code === 'PAGE_TOO_LARGE' && err.status === 413,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('zip-reader detects encrypted and corrupt archives cleanly', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-zip-err-'));
  try {
    const encryptedPath = path.join(dir, 'encrypted.cbz');
    await writeFile(
      encryptedPath,
      makeZipBuffer([{ name: '001.png', data: makePng(20, 20), encrypted: true }]),
    );
    clearZipCatalogCache();
    const encCatalog = await readZipCatalog(encryptedPath);
    assert.equal(encCatalog.entries.length, 0);
    assert.equal(encCatalog.encryptedCount, 1);

    const corruptPath = path.join(dir, 'corrupt.cbz');
    await writeFile(corruptPath, Buffer.from('definitely not a zip archive'));
    await assert.rejects(
      () => readZipCatalog(corruptPath),
      (err: unknown) => isMangaError(err) && err.code === 'ARCHIVE_CORRUPT' && err.status === 422,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
