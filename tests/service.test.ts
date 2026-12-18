import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { detectImageMime } from '../src/shared/mime.ts';
import type {
  BookDetailPayload,
  BootstrapPayload,
  BrowseDirPayload,
  ChapterPagesPayload,
  RootPreviewPayload,
} from '../src/shared/types.ts';
import { makePdfBuffer, makePng, makeRar4Buffer, makeZipBuffer } from './fixtures.ts';

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('No address'));
        return;
      }
      const port = addr.port;
      srv.close(() => resolve(port));
    });
  });
}

async function waitForHealth(port: number, token: string): Promise<void> {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 200) return;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 80));
  }
  throw new Error('Bundled service did not become healthy in time');
}

test('bundled service/main.js end-to-end: auth, browse, roots, CBZ/CBR/PDF, Tailscale saver bytes, progress & cache', async () => {
  const workDir = await mkdtemp(path.join(os.tmpdir(), 'manga-e2e-'));
  const homeDir = path.join(workDir, 'home');
  const dataDir = path.join(workDir, 'data');
  const comicsDir = path.join(homeDir, 'Comics');
  await mkdir(path.join(comicsDir, 'MultiFormatBook'), { recursive: true });
  await mkdir(path.join(comicsDir, 'SubCategory', 'DeepAuthor', 'NestedPdfComic'), { recursive: true });
  await mkdir(dataDir, { recursive: true });

  const bigPage = makePng(1600, 1100, 21);
  const smallPage = makePng(640, 900, 22);
  const cbzPath = path.join(comicsDir, 'MultiFormatBook', '01_zip.cbz');
  const cbrPath = path.join(comicsDir, 'MultiFormatBook', '02_rar.cbr');
  const pdfPath = path.join(comicsDir, 'MultiFormatBook', '03_doc.pdf');

  await writeFile(
    cbzPath,
    makeZipBuffer([
      { name: '001.png', data: bigPage },
      { name: '002.png', data: smallPage },
    ]),
  );
  await writeFile(
    cbrPath,
    makeRar4Buffer([
      { name: '001.png', data: smallPage },
      { name: '002.png', data: bigPage },
    ]),
  );
  await writeFile(
    pdfPath,
    makePdfBuffer([
      { width: 420, height: 600 },
      { width: 420, height: 600 },
    ]),
  );
  await writeFile(
    path.join(comicsDir, 'SubCategory', 'DeepAuthor', 'NestedPdfComic', 'Episode01.pdf'),
    makePdfBuffer([{ width: 420, height: 600 }]),
  );

  const port = await getFreePort();
  const token = randomBytes(16).toString('hex');
  const serviceEntry = path.join(pkgRoot, 'service', 'main.js');
  const child = spawn(process.execPath, [serviceEntry], {
    env: {
      PATH: process.env.PATH ?? '',
      HOME: homeDir,
      OPENCHAMBER_SERVICE_PORT: String(port),
      OPENCHAMBER_SERVICE_TOKEN: token,
      OPENCHAMBER_SERVICE_DATA_DIR: dataDir,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stderr = '';
  child.stderr.on('data', (chunk: Buffer) => {
    stderr += chunk.toString('utf8');
  });

  const base = `http://127.0.0.1:${port}`;
  const auth = { Authorization: `Bearer ${token}` };

  try {
    await waitForHealth(port, token);

    // 1. Unauthorized requests rejected with 401
    const unauth = await fetch(`${base}/health`);
    assert.equal(unauth.status, 401);
    const badAuth = await fetch(`${base}/api/bootstrap`, {
      headers: { Authorization: 'Bearer wrong-token' },
    });
    assert.equal(badAuth.status, 401);

    // 2. Oversized JSON body rejected with 413
    const huge = await fetch(`${base}/api/roots`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: 'x'.repeat(70_000) }),
    });
    assert.equal(huge.status, 413);

    // 3. Controlled directory browser lists home/Comics without returning file contents
    const browseRes = await fetch(`${base}/api/fs/browse`, { headers: auth });
    assert.equal(browseRes.status, 200);
    const browse = (await browseRes.json()) as BrowseDirPayload;
    assert.ok(browse.dirs.some((d) => d.name === 'Comics' && d.readable));

    // 3b. Preview scan without saving to library.json
    const previewRes = await fetch(`${base}/api/roots/preview`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: '~/Comics', label: 'My Comics' }),
    });
    assert.equal(previewRes.status, 200);
    const preview = (await previewRes.json()) as RootPreviewPayload;
    assert.equal(preview.books.length, 2);
    assert.ok(preview.books.every((b) => b.included === true));

    // Confirm preview didn't mutate library roots
    const preBoot = (await (await fetch(`${base}/api/bootstrap`, { headers: auth })).json()) as BootstrapPayload;
    assert.equal(preBoot.roots.length, 0);

    // 4. Add library root using ~/Comics with selective exclusion first, then restore via selection API
    const addRes = await fetch(`${base}/api/roots`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: '~/Comics',
        label: 'My Comics',
        excludedRelativePaths: ['SubCategory/DeepAuthor/NestedPdfComic'],
      }),
    });
    assert.equal(addRes.status, 200);
    const initialAdded = (await addRes.json()) as { root: { id: string }; bootstrap: BootstrapPayload };
    assert.equal(initialAdded.bootstrap.books.length, 1);
    assert.equal(initialAdded.bootstrap.excludedCounts[initialAdded.root.id], 1);

    // Inspect root books checklist & restore all books
    const rootBooksRes = await fetch(`${base}/api/roots/books?rootId=${initialAdded.root.id}`, {
      headers: auth,
    });
    assert.equal(rootBooksRes.status, 200);
    const rootBooks = (await rootBooksRes.json()) as RootPreviewPayload;
    assert.equal(rootBooks.books.length, 2);
    assert.equal(
      rootBooks.books.find((b) => b.title === 'NestedPdfComic')?.included,
      false,
    );

    const restoreRes = await fetch(`${base}/api/roots/selection`, {
      method: 'PUT',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ rootId: initialAdded.root.id, excludedRelativePaths: [] }),
    });
    assert.equal(restoreRes.status, 200);
    const restored = (await restoreRes.json()) as { bootstrap: BootstrapPayload };
    const added = { root: initialAdded.root, bootstrap: restored.bootstrap };
    assert.equal(added.bootstrap.books.length, 2);
    const book = added.bootstrap.books.find((b) => b.title === 'MultiFormatBook')!;
    assert.ok(book);
    assert.equal(book.chapterCount, 3);
    const nestedBook = added.bootstrap.books.find((b) => b.title === 'NestedPdfComic')!;
    assert.ok(nestedBook);
    assert.equal(nestedBook.folderPath, 'SubCategory/DeepAuthor');
    assert.deepEqual(nestedBook.formats, ['pdf']);
    assert.deepEqual(nestedBook.chapterTitles, ['Episode01']);
    assert.ok(added.bootstrap.subdirectories.some((s) => s.path === 'SubCategory' && s.pdfCount === 1));
    assert.ok(added.bootstrap.subdirectories.some((s) => s.path === 'SubCategory/DeepAuthor' && s.pdfCount === 1));

    // Exclude single book directly from shelf without deleting disk file
    const excludeRes = await fetch(`${base}/api/books/exclude`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookId: nestedBook.id }),
    });
    assert.equal(excludeRes.status, 200);
    const excluded = (await excludeRes.json()) as { bootstrap: BootstrapPayload; excludedTitle: string };
    assert.equal(excluded.excludedTitle, 'NestedPdfComic');
    assert.equal(excluded.bootstrap.books.length, 1);
    assert.equal(excluded.bootstrap.excludedCounts[added.root.id], 1);
    assert.ok(
      (await stat(path.join(comicsDir, 'SubCategory', 'DeepAuthor', 'NestedPdfComic', 'Episode01.pdf'))).isFile(),
    );

    // 5. Cover thumbnail endpoint (binary + base64 fallback)
    const coverRes = await fetch(`${base}/api/cover?bookId=${book.id}&w=360`, { headers: auth });
    assert.equal(coverRes.status, 200);
    const coverBytes = new Uint8Array(await coverRes.arrayBuffer());
    const coverMime = detectImageMime(coverBytes);
    assert.ok(coverMime && coverMime.startsWith('image/'));

    const coverB64Res = await fetch(`${base}/api/cover?bookId=${book.id}&w=360&encoding=base64`, {
      headers: auth,
    });
    assert.equal(coverB64Res.status, 200);
    const coverB64 = (await coverB64Res.json()) as { mime: string; base64: string };
    assert.ok(coverB64.base64.length > 20);

    // 6. Book detail & chapters across CBZ, CBR, PDF
    const detailRes = await fetch(`${base}/api/books/detail?bookId=${book.id}`, { headers: auth });
    assert.equal(detailRes.status, 200);
    const detail = (await detailRes.json()) as BookDetailPayload;
    assert.deepEqual(
      detail.chapters.map((c) => c.format),
      ['cbz', 'cbr', 'pdf'],
    );

    // 6a. CBZ pages + Tailscale saver vs original comparison
    const cbzCh = detail.chapters[0];
    const cbzPagesRes = await fetch(`${base}/api/chapters/pages?chapterId=${cbzCh.id}`, {
      headers: auth,
    });
    assert.equal(cbzPagesRes.status, 200);
    const cbzPages = (await cbzPagesRes.json()) as ChapterPagesPayload;
    assert.equal(cbzPages.pages.length, 2);
    assert.equal(cbzPages.pages[0].width, 1600);

    const origRes = await fetch(`${base}/api/page?chapterId=${cbzCh.id}&page=0&quality=original`, {
      headers: auth,
    });
    assert.equal(origRes.status, 200);
    const origBytes = new Uint8Array(await origRes.arrayBuffer());
    assert.equal(origBytes.byteLength, bigPage.byteLength);

    const saverRes = await fetch(`${base}/api/page?chapterId=${cbzCh.id}&page=0&quality=saver`, {
      headers: auth,
    });
    assert.equal(saverRes.status, 200);
    const saverBytes = new Uint8Array(await saverRes.arrayBuffer());
    assert.ok(detectImageMime(saverBytes)?.startsWith('image/'));
    if (added.bootstrap.capabilities.imageOptimizer !== 'none') {
      assert.ok(saverBytes.byteLength < origBytes.byteLength);
    }

    // 6b. CBR pages via bundled service/unrar.wasm
    const cbrCh = detail.chapters[1];
    const cbrPagesRes = await fetch(`${base}/api/chapters/pages?chapterId=${cbrCh.id}`, {
      headers: auth,
    });
    assert.equal(cbrPagesRes.status, 200);
    const cbrPages = (await cbrPagesRes.json()) as ChapterPagesPayload;
    assert.equal(cbrPages.pages.length, 2);

    const cbrPageRes = await fetch(`${base}/api/page?chapterId=${cbrCh.id}&page=0&quality=original`, {
      headers: auth,
    });
    assert.equal(cbrPageRes.status, 200);
    const cbrPageBytes = new Uint8Array(await cbrPageRes.arrayBuffer());
    assert.equal(cbrPageBytes.byteLength, smallPage.byteLength);

    // 6c. PDF pages (if Poppler detected)
    if (added.bootstrap.capabilities.pdf) {
      const pdfCh = detail.chapters[2];
      const pdfPagesRes = await fetch(`${base}/api/chapters/pages?chapterId=${pdfCh.id}`, {
        headers: auth,
      });
      assert.equal(pdfPagesRes.status, 200);
      const pdfPages = (await pdfPagesRes.json()) as ChapterPagesPayload;
      assert.equal(pdfPages.pages.length, 2);

      const pdfPageRes = await fetch(`${base}/api/page?chapterId=${pdfCh.id}&page=0&quality=saver`, {
        headers: auth,
      });
      assert.equal(pdfPageRes.status, 200);
      const pdfPageBytes = new Uint8Array(await pdfPageRes.arrayBuffer());
      assert.ok(detectImageMime(pdfPageBytes)?.startsWith('image/'));
    }

    // 7. Progress persistence + stale overwrite protection
    const save1 = await fetch(`${base}/api/progress`, {
      method: 'PUT',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookId: book.id,
        chapterId: cbrCh.id,
        position: { kind: 'pages', pageIndex: 1, totalPages: 2 },
        updatedAt: 5000,
      }),
    });
    assert.equal(save1.status, 200);
    const p1 = (await save1.json()) as { accepted: boolean };
    assert.equal(p1.accepted, true);

    const saveStale = await fetch(`${base}/api/progress`, {
      method: 'PUT',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookId: book.id,
        chapterId: cbrCh.id,
        position: { kind: 'pages', pageIndex: 0, totalPages: 2 },
        updatedAt: 4000,
      }),
    });
    assert.equal(saveStale.status, 200);
    const pStale = (await saveStale.json()) as { accepted: boolean };
    assert.equal(pStale.accepted, false);

    // 7b. Privacy preferences persistence & validation
    const badPriv = await fetch(`${base}/api/preferences`, {
      method: 'PATCH',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ privacyStyle: 'invalid' }),
    });
    assert.equal(badPriv.status, 400);

    const privRes = await fetch(`${base}/api/preferences`, {
      method: 'PATCH',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ privacyMode: true, privacyStyle: 'mosaic', privacyMaskTitle: true }),
    });
    assert.equal(privRes.status, 200);
    const privBody = (await privRes.json()) as {
      preferences: { privacyMode: boolean; privacyStyle: string; privacyMaskTitle: boolean };
    };
    assert.equal(privBody.preferences.privacyMode, true);
    assert.equal(privBody.preferences.privacyStyle, 'mosaic');
    assert.equal(privBody.preferences.privacyMaskTitle, true);

    // 8. Clear cache & remove root without deleting disk files
    const clearRes = await fetch(`${base}/api/cache/clear`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ scope: 'all' }),
    });
    assert.equal(clearRes.status, 200);

    const delRes = await fetch(`${base}/api/roots?id=${added.root.id}`, {
      method: 'DELETE',
      headers: auth,
    });
    assert.equal(delRes.status, 200);
    // Verify original comic files on disk are completely untouched
    assert.ok((await stat(cbzPath)).isFile());
    assert.ok((await stat(cbrPath)).isFile());
    assert.ok((await stat(pdfPath)).isFile());
  } catch (err) {
    throw new Error(`${err instanceof Error ? err.message : String(err)}\nService stderr:\n${stderr}`);
  } finally {
    child.kill('SIGTERM');
    await new Promise((r) => child.once('exit', r));
    await rm(workDir, { recursive: true, force: true });
  }
});
