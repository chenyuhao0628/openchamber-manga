import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { isMangaError } from '../src/core/errors.ts';
import { assertCanonicalInsideRoot } from '../src/core/path-guard.ts';
import { scanLibraryRoots } from '../src/core/scanner.ts';
import { MangaStore } from '../src/core/store.ts';
import { makePdfBuffer, makePng, makeRar4Buffer, makeZipBuffer } from './fixtures.ts';

test('scanner handles all 4 layouts, natural sort, unsupported counts, and blocks symlink escapes', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-scan-'));
  const libDir = path.join(dir, 'library');
  const outsideDir = path.join(dir, 'outside');
  try {
    await mkdir(libDir, { recursive: true });
    await mkdir(outsideDir, { recursive: true });

    const img = makePng(100, 140, 1);
    await writeFile(path.join(outsideDir, 'secret.png'), img);

    // 1. Single CBZ file under root
    await writeFile(path.join(libDir, 'Standalone.cbz'), makeZipBuffer([{ name: '01.png', data: img }]));

    // 2. Multi-chapter image folder + external symlink escape attempt
    await mkdir(path.join(libDir, 'SeriesA', '第10话'), { recursive: true });
    await mkdir(path.join(libDir, 'SeriesA', '第2话'), { recursive: true });
    await writeFile(path.join(libDir, 'SeriesA', '第10话', '01.png'), img);
    await writeFile(path.join(libDir, 'SeriesA', '第2话', '01.png'), img);
    await symlink(outsideDir, path.join(libDir, 'SeriesA', '逃逸目录'));

    // 3. Multi-volume mixed archive book (CBZ + CBR + PDF)
    await mkdir(path.join(libDir, 'MixedBook'), { recursive: true });
    await writeFile(
      path.join(libDir, 'MixedBook', 'Vol.01.cbz'),
      makeZipBuffer([{ name: '01.png', data: img }]),
    );
    await writeFile(
      path.join(libDir, 'MixedBook', 'Vol.02.cbr'),
      makeRar4Buffer([{ name: '01.png', data: img }]),
    );
    await writeFile(
      path.join(libDir, 'MixedBook', 'Vol.03.pdf'),
      makePdfBuffer([{ width: 400, height: 600 }]),
    );

    // 4. Unsupported extension notice
    await writeFile(path.join(libDir, 'future-novel.epub'), Buffer.from('epub placeholder'));

    const scan = await scanLibraryRoots([
      { id: 'r1', path: libDir, label: 'Comics', addedAt: 1 },
    ]);

    assert.equal(scan.unsupportedCount, 1);
    assert.deepEqual(
      scan.books.map((b) => b.title),
      ['MixedBook', 'SeriesA', 'Standalone'],
    );

    const seriesA = scan.books.find((b) => b.title === 'SeriesA')!;
    assert.deepEqual(
      seriesA.chapters.map((c) => c.title),
      ['第2话', '第10话'],
    );

    const mixed = scan.books.find((b) => b.title === 'MixedBook')!;
    assert.deepEqual(
      mixed.chapters.map((c) => c.format),
      ['cbz', 'cbr', 'pdf'],
    );

    // Path guard explicitly rejects symlink target escaping root
    const escapeLink = path.join(libDir, 'escape-file.png');
    await symlink(path.join(outsideDir, 'secret.png'), escapeLink);
    await assert.rejects(
      () => assertCanonicalInsideRoot(libDir, escapeLink),
      (err: unknown) => isMangaError(err) && err.code === 'PATH_ESCAPE' && err.status === 403,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('MangaStore preserves corrupt JSON files and guards against stale cross-device progress overwrites', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-store-'));
  try {
    const store = new MangaStore(dir);
    await store.writeRoots([{ id: 'r1', path: '/tmp/a', label: 'A', addedAt: 100 }]);
    assert.equal((await store.readRoots()).length, 1);

    // Newer progress accepted
    const first = await store.updateProgress(
      {
        bookId: 'b1',
        chapterId: 'c1',
        position: { kind: 'pages', pageIndex: 12, totalPages: 30 },
        updatedAt: 2000,
      },
      'Ch 1',
    );
    assert.equal(first.accepted, true);
    assert.equal(first.progress.position.kind === 'pages' && first.progress.position.pageIndex, 12);

    // Older timestamp rejected without force
    const stale = await store.updateProgress(
      {
        bookId: 'b1',
        chapterId: 'c1',
        position: { kind: 'pages', pageIndex: 3, totalPages: 30 },
        updatedAt: 1500,
      },
      'Ch 1',
    );
    assert.equal(stale.accepted, false);
    assert.equal(stale.progress.position.kind === 'pages' && stale.progress.position.pageIndex, 12);

    // Explicit force=true overrides (e.g. manual Mark Unread)
    const forced = await store.updateProgress(
      {
        bookId: 'b1',
        chapterId: 'c1',
        position: { kind: 'pages', pageIndex: 0, totalPages: 30 },
        completed: false,
        updatedAt: 1500,
        force: true,
      },
      'Ch 1',
    );
    assert.equal(forced.accepted, true);

    // Corrupt library.json throws STORE_CORRUPT and keeps original bytes intact
    const corruptRaw = '{ broken json !!!';
    await writeFile(path.join(dir, 'library.json'), corruptRaw, 'utf8');
    await assert.rejects(
      () => store.readRoots(),
      (err: unknown) => isMangaError(err) && err.code === 'STORE_CORRUPT' && err.status === 500,
    );
    assert.equal(await readFile(path.join(dir, 'library.json'), 'utf8'), corruptRaw);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
