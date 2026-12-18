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

test('scanner recursively discovers deep nested PDFs, uppercase .PDF, extensionless PDFs, and mixed category folders', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-deep-pdf-'));
  const libDir = path.join(dir, 'library');
  try {
    const pdfBytes = makePdfBuffer([{ width: 400, height: 600 }]);
    const imgBytes = makePng(100, 140, 2);

    // Depth 4: Category/Author/DeepSeries/Vol01.PDF & Vol02.pdf
    await mkdir(path.join(libDir, '日漫', '作者A', '深度作品'), { recursive: true });
    await writeFile(path.join(libDir, '日漫', '作者A', '深度作品', 'Vol01.PDF'), pdfBytes);
    await writeFile(path.join(libDir, '日漫', '作者A', '深度作品', 'Vol02.pdf'), pdfBytes);

    // Standalone PDF sitting alongside subdirectories inside category folder (depth 1)
    await writeFile(path.join(libDir, '日漫', '单本画集.pdf'), pdfBytes);

    // Extensionless PDF matched via %PDF- magic header at depth 3
    await mkdir(path.join(libDir, '杂项', '未命名目录'), { recursive: true });
    await writeFile(path.join(libDir, '杂项', '未命名目录', '无后缀漫画PDF'), pdfBytes);

    // Deep nested image chapters (depth 3)
    await mkdir(path.join(libDir, '日漫', '图像系列', '第1话'), { recursive: true });
    await mkdir(path.join(libDir, '日漫', '图像系列', '第2话'), { recursive: true });
    await writeFile(path.join(libDir, '日漫', '图像系列', '第1话', '01.png'), imgBytes);
    await writeFile(path.join(libDir, '日漫', '图像系列', '第2话', '01.png'), imgBytes);

    const scan = await scanLibraryRoots([
      { id: 'r1', path: libDir, label: 'AllComics', addedAt: 1 },
    ]);

    const titles = scan.books.map((b) => b.title);
    assert.ok(titles.includes('深度作品'), `expected 深度作品 in ${titles.join(', ')}`);
    assert.ok(titles.includes('单本画集'), `expected 单本画集 in ${titles.join(', ')}`);
    assert.ok(titles.includes('未命名目录'), `expected 未命名目录 in ${titles.join(', ')}`);
    assert.ok(titles.includes('图像系列'), `expected 图像系列 in ${titles.join(', ')}`);

    const deepSeries = scan.books.find((b) => b.title === '深度作品')!;
    assert.equal(deepSeries.folderPath, '日漫/作者A');
    assert.deepEqual(deepSeries.formats, ['pdf']);
    assert.equal(deepSeries.chapters.length, 2);

    const standalone = scan.books.find((b) => b.title === '单本画集')!;
    assert.equal(standalone.folderPath, '日漫');
    assert.deepEqual(standalone.formats, ['pdf']);

    const extless = scan.books.find((b) => b.title === '未命名目录')!;
    assert.deepEqual(extless.formats, ['pdf']);
    assert.equal(extless.chapters[0].title, '无后缀漫画PDF');

    const imgSeries = scan.books.find((b) => b.title === '图像系列')!;
    assert.equal(imgSeries.folderPath, '日漫');
    assert.equal(imgSeries.chapters.length, 2);

    // Subdirectory summary aggregates ancestor counts and pdfCount
    const jpSub = scan.subdirectories.find((s) => s.path === '日漫');
    assert.ok(jpSub);
    assert.equal(jpSub.bookCount, 3); // 深度作品 + 单本画集 + 图像系列
    assert.equal(jpSub.pdfCount, 2);  // 深度作品 + 单本画集

    const authorSub = scan.subdirectories.find((s) => s.path === '日漫/作者A');
    assert.ok(authorSub);
    assert.equal(authorSub.bookCount, 1);
    assert.equal(authorSub.pdfCount, 1);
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

test('MangaStore migrates legacy OPENCHAMBER_SERVICE_DATA_DIR config into persistent ~/.config dir', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-migrate-'));
  const legacyDir = path.join(dir, 'legacy-service-data');
  const persistentDir = path.join(dir, 'persistent-config');
  try {
    await mkdir(legacyDir, { recursive: true });
    await writeFile(
      path.join(legacyDir, 'library.json'),
      JSON.stringify({
        version: 1,
        roots: [{ id: 'old1', path: '/tmp/comics', label: 'OldComics', addedAt: 100 }],
      }),
      'utf8',
    );

    const store = new MangaStore(persistentDir, { cacheDir: legacyDir, legacyDir });
    const roots = await store.readRoots();
    assert.equal(roots.length, 1);
    assert.equal(roots[0].label, 'OldComics');

    // Confirm persisted into persistentDir so deleting legacyDir still preserves roots
    await rm(legacyDir, { recursive: true, force: true });
    const afterCleanup = new MangaStore(persistentDir);
    assert.equal((await afterCleanup.readRoots())[0].label, 'OldComics');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
