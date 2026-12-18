import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { CacheManager } from '../src/core/cache-manager.ts';
import { optimizeImageBytes, qualityPresetParams } from '../src/core/image-optimizer.ts';
import { probeImageBytes } from '../src/core/image-probe.ts';
import { detectTools } from '../src/core/tools.ts';
import { makePng } from './fixtures.ts';

test('image-optimizer downscales and compresses large PNG for Tailscale saver preset', async (t) => {
  const tools = await detectTools();
  if (!tools.cwebp && !tools.sips) {
    t.skip('Neither cwebp nor sips is available');
    return;
  }

  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-opt-'));
  try {
    const largePng = makePng(1800, 1200, 11);
    const params = qualityPresetParams('saver');

    // Original preset keeps raw bytes untouched
    const orig = await optimizeImageBytes(largePng, {
      targetMaxWidth: null,
      webpQuality: 90,
      jpegQuality: 92,
      tools,
      workDir: dir,
    });
    assert.equal(orig.optimized, false);
    assert.equal(orig.bytes.byteLength, largePng.byteLength);

    // Saver preset shrinks width to <= 1080 and drastically reduces transfer size
    const saved = await optimizeImageBytes(largePng, {
      targetMaxWidth: params.targetMaxWidth,
      webpQuality: params.webpQuality,
      jpegQuality: params.jpegQuality,
      tools,
      workDir: dir,
    });
    assert.equal(saved.optimized, true);
    assert.ok(saved.bytes.byteLength < largePng.byteLength);
    const dims = probeImageBytes(saved.bytes);
    assert.ok(dims);
    assert.equal(dims.width, 1080);

    // Also verify sips fallback when cwebp is disabled
    if (tools.sips) {
      const sipsOut = await optimizeImageBytes(largePng, {
        targetMaxWidth: 720,
        webpQuality: 78,
        jpegQuality: 80,
        tools: { ...tools, cwebp: null },
        workDir: dir,
      });
      assert.equal(sipsOut.optimized, true);
      assert.equal(sipsOut.mime, 'image/jpeg');
      const sipsDims = probeImageBytes(sipsOut.bytes);
      assert.ok(sipsDims);
      assert.equal(sipsDims.width, 720);
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('CacheManager tracks partition sizes, prunes LRU over limit, and clears cleanly', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'manga-cache-'));
  try {
    const cache = new CacheManager(dir, {
      thumbs: 5000,
      pages: 8000,
      cbr: 10000,
    });

    await cache.putFile('thumbs', 'k1', Buffer.alloc(2200, 1));
    await new Promise((r) => setTimeout(r, 15));
    await cache.putFile('thumbs', 'k2', Buffer.alloc(2200, 2));
    await new Promise((r) => setTimeout(r, 15));
    await cache.putFile('thumbs', 'k3', Buffer.alloc(2200, 3));

    const remaining = await cache.prunePartition('thumbs');
    assert.ok(remaining <= 5000);
    // Oldest entry k1 evicted, newest k3 preserved
    assert.equal(await cache.getFile('thumbs', 'k1'), null);
    assert.ok((await cache.getFile('thumbs', 'k3')) !== null);

    const cleared = await cache.clear('all');
    assert.equal(cleared.totalBytes, 0);
    cache.dispose();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
