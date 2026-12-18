import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSpreadGroups,
  computeVirtualWindow,
  findSpreadGroupIndex,
  orderedSpreadPages,
  resolveKeyAction,
  resolveSwipeAction,
  resolveTapZoneAction,
} from '../src/panel/reader-logic.ts';

test('computeVirtualWindow clamps active page range properly', () => {
  assert.deepEqual(computeVirtualWindow(0, 20, 4), { start: 0, end: 4 });
  assert.deepEqual(computeVirtualWindow(10, 20, 4), { start: 6, end: 14 });
  assert.deepEqual(computeVirtualWindow(19, 20, 4), { start: 15, end: 19 });
  assert.deepEqual(computeVirtualWindow(0, 0, 4), { start: 0, end: -1 });
});

test('buildSpreadGroups keeps cover standalone and preserves wide spreads unsplit', () => {
  const pages = [
    { index: 0, width: 800, height: 1200 }, // cover -> solo
    { index: 1, width: 800, height: 1200 }, // paired with 2
    { index: 2, width: 800, height: 1200 },
    { index: 3, width: 1600, height: 1100 }, // wide spread -> solo
    { index: 4, width: 800, height: 1200 }, // paired with 5
    { index: 5, width: 800, height: 1200 },
  ];

  const spread = buildSpreadGroups(pages, true);
  assert.deepEqual(
    spread.map((g) => g.pageIndices),
    [[0], [1, 2], [3], [4, 5]],
  );
  assert.equal(findSpreadGroupIndex(spread, 2), 1);
  assert.equal(findSpreadGroupIndex(spread, 3), 2);
  assert.deepEqual(orderedSpreadPages([1, 2], 'rtl'), [2, 1]);
  assert.deepEqual(orderedSpreadPages([1, 2], 'ltr'), [1, 2]);
});

test('tap zones, swipes, and keyboard keys respect RTL vs LTR direction', () => {
  assert.equal(resolveTapZoneAction(0.15, 'rtl'), 'next');
  assert.equal(resolveTapZoneAction(0.5, 'rtl'), 'toggle-ui');
  assert.equal(resolveTapZoneAction(0.85, 'rtl'), 'prev');

  assert.equal(resolveTapZoneAction(0.15, 'ltr'), 'prev');
  assert.equal(resolveTapZoneAction(0.85, 'ltr'), 'next');

  assert.equal(resolveKeyAction('ArrowLeft', 'rtl'), 'next');
  assert.equal(resolveKeyAction('ArrowRight', 'rtl'), 'prev');
  assert.equal(resolveKeyAction('ArrowLeft', 'ltr'), 'prev');
  assert.equal(resolveKeyAction('ArrowRight', 'ltr'), 'next');
  assert.equal(resolveKeyAction('[', 'rtl'), 'prev-chapter');
  assert.equal(resolveKeyAction(']', 'rtl'), 'next-chapter');

  assert.equal(resolveSwipeAction(-80, 'ltr'), 'next');
  assert.equal(resolveSwipeAction(-80, 'rtl'), 'prev');
  assert.equal(resolveSwipeAction(20, 'ltr'), 'none');
});
