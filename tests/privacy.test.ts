import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeMosaicGrid,
  coverPrivacyClass,
  maskDisplayTitle,
  shouldSkipCoverFetch,
} from '../src/panel/privacy.ts';

test('maskDisplayTitle safely masks CJK, ASCII, emoji and short titles', () => {
  assert.equal(maskDisplayTitle('环肥燕瘦', false), '环肥燕瘦');
  assert.equal(maskDisplayTitle('环肥燕瘦', true), '环***');
  assert.equal(maskDisplayTitle('A', true), '*');
  assert.equal(maskDisplayTitle('   ', true), '***');
  assert.equal(maskDisplayTitle('🔥热血漫画', true), '🔥***');
});

test('computeMosaicGrid maintains aspect ratio within safe pixel bounds', () => {
  assert.deepEqual(computeMosaicGrid(800, 1200, 12), { cols: 12, rows: 18 });
  assert.deepEqual(computeMosaicGrid(1600, 800, 12), { cols: 12, rows: 6 });
  assert.deepEqual(computeMosaicGrid(0, 0, 12), { cols: 12, rows: 17 });
});

test('cover privacy helpers resolve solid skip and CSS classes accurately', () => {
  assert.equal(shouldSkipCoverFetch({ privacyMode: false, privacyStyle: 'solid' }), false);
  assert.equal(shouldSkipCoverFetch({ privacyMode: true, privacyStyle: 'solid' }), true);
  assert.equal(shouldSkipCoverFetch({ privacyMode: true, privacyStyle: 'mosaic' }), false);

  assert.equal(coverPrivacyClass({ privacyMode: false, privacyStyle: 'mosaic' }), '');
  assert.equal(coverPrivacyClass({ privacyMode: true, privacyStyle: 'mosaic' }), ' is-privacy-mosaic');
  assert.equal(coverPrivacyClass({ privacyMode: true, privacyStyle: 'blur' }), ' is-privacy-blur');
  assert.equal(coverPrivacyClass({ privacyMode: true, privacyStyle: 'solid' }), ' is-privacy-solid');
});
