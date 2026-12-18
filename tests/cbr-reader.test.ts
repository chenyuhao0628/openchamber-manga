import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { CacheManager } from '../src/core/cache-manager.ts';
import {
  clearCbrCatalogCache,
  probeCbrPageDimensions,
  readCbrCatalog,
  readCbrPageBytes,
} from '../src/core/cbr-reader.ts';
import { isMangaError } from '../src/core/errors.ts';
import { makePng, makeRar4Buffer } from './fixtures.ts';

test('cbr-reader extracts non-solid RAR4 pages via WASM and blocks traversal entry names', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-cbr-'));
  try {
    const p1 = makePng(200, 300, 4);
    const p2 = makePng(400, 300, 5);
    const rarPath = path.join(dir, 'vol1.cbr');
    await writeFile(
      rarPath,
      makeRar4Buffer([
        { name: '../../escape.png', data: p1 },
        { name: 'ch1/02.png', data: p2 },
        { name: 'ch1/01.png', data: p1 },
      ]),
    );

    clearCbrCatalogCache();
    const cache = new CacheManager(path.join(dir, 'data'));
    const catalog = await readCbrCatalog(rarPath);
    assert.equal(catalog.isSolid, false);
    assert.deepEqual(
      catalog.entries.map((e) => e.name),
      ['ch1/01.png', 'ch1/02.png'],
    );

    const bytes0 = await readCbrPageBytes(rarPath, catalog, 0, cache);
    assert.equal(Buffer.compare(bytes0, p1), 0);

    const dims1 = await probeCbrPageDimensions(rarPath, catalog, 1, cache);
    assert.deepEqual(dims1, { width: 400, height: 300, mime: 'image/png' });

    // Confirm nothing escaped outside cache/cbr
    const rootEntries = await readdir(dir);
    assert.equal(rootEntries.includes('escape.png'), false);
    cache.dispose();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('cbr-reader unpacks solid RAR4 once into disk LRU cache and handles corrupt/encrypted CBR', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-cbr-solid-'));
  try {
    const p1 = makePng(120, 180, 7);
    const p2 = makePng(160, 220, 8);
    const solidPath = path.join(dir, 'solid.cbr');
    await writeFile(
      solidPath,
      makeRar4Buffer(
        [
          { name: '001.png', data: p1 },
          { name: '002.png', data: p2 },
        ],
        { solid: true },
      ),
    );

    clearCbrCatalogCache();
    const cache = new CacheManager(path.join(dir, 'data'));
    const catalog = await readCbrCatalog(solidPath);
    assert.equal(catalog.isSolid, true);

    const [b0, b1] = await Promise.all([
      readCbrPageBytes(solidPath, catalog, 0, cache),
      readCbrPageBytes(solidPath, catalog, 1, cache),
    ]);
    assert.equal(Buffer.compare(b0, p1), 0);
    assert.equal(Buffer.compare(b1, p2), 0);

    const encPath = path.join(dir, 'enc.cbr');
    await writeFile(
      encPath,
      makeRar4Buffer([{ name: '001.png', data: p1, encrypted: true }]),
    );
    const encCatalog = await readCbrCatalog(encPath);
    assert.equal(encCatalog.entries.length, 0);
    assert.equal(encCatalog.encryptedCount, 1);

    const badPath = path.join(dir, 'bad.cbr');
    await writeFile(badPath, Buffer.from('not a rar file'));
    await assert.rejects(
      () => readCbrCatalog(badPath),
      (err: unknown) => isMangaError(err) && err.code === 'ARCHIVE_CORRUPT' && err.status === 422,
    );
    cache.dispose();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
