import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACTIVE_READING_STORAGE_KEY,
  ACTIVE_READING_TTL_MS,
  enterBestEffortFullscreen,
  exitNativeFullscreenIfActive,
  parseActiveReadingState,
  shouldAutoResumeOnPage,
} from '../src/panel/fullscreen.ts';
import { resolveKeyAction } from '../src/panel/reader-logic.ts';

test('parseActiveReadingState accepts valid payload and clamps scrollRatio', () => {
  const parsed = parseActiveReadingState({
    bookId: 'book-1',
    chapterId: 'ch-1',
    pageIndex: 12,
    scrollRatio: 1.5,
    updatedAt: 1_700_000_000_000,
  });
  assert.deepEqual(parsed, {
    bookId: 'book-1',
    chapterId: 'ch-1',
    pageIndex: 12,
    scrollRatio: 1,
    updatedAt: 1_700_000_000_000,
  });

  const withoutScroll = parseActiveReadingState({
    bookId: 'book-2',
    chapterId: 'ch-2',
    pageIndex: 0,
    updatedAt: 1_700_000_000_000,
  });
  assert.deepEqual(withoutScroll, {
    bookId: 'book-2',
    chapterId: 'ch-2',
    pageIndex: 0,
    updatedAt: 1_700_000_000_000,
  });
});

test('parseActiveReadingState rejects malformed payloads', () => {
  assert.equal(parseActiveReadingState(null), null);
  assert.equal(parseActiveReadingState([]), null);
  assert.equal(parseActiveReadingState({ bookId: '', chapterId: 'c', pageIndex: 0, updatedAt: 1 }), null);
  assert.equal(parseActiveReadingState({ bookId: 'b', chapterId: 'c', pageIndex: -1, updatedAt: 1 }), null);
  assert.equal(parseActiveReadingState({ bookId: 'b', chapterId: 'c', pageIndex: 1.5, updatedAt: 1 }), null);
  assert.equal(parseActiveReadingState({ bookId: 'b', chapterId: 'c', pageIndex: 0, updatedAt: NaN }), null);
});

test('shouldAutoResumeOnPage checks surface and TTL', () => {
  const now = 2_000_000_000_000;
  const fresh = {
    bookId: 'b1',
    chapterId: 'c1',
    pageIndex: 4,
    updatedAt: now - 10_000,
  };
  const expired = {
    bookId: 'b1',
    chapterId: 'c1',
    pageIndex: 4,
    updatedAt: now - ACTIVE_READING_TTL_MS - 1,
  };

  assert.equal(ACTIVE_READING_STORAGE_KEY, 'active_reading_v1');
  assert.equal(shouldAutoResumeOnPage(fresh, true, now), true);
  assert.equal(shouldAutoResumeOnPage(fresh, false, now), false);
  assert.equal(shouldAutoResumeOnPage(expired, true, now), false);
  assert.equal(shouldAutoResumeOnPage(null, true, now), false);
});

test('resolveKeyAction maps F/f to toggle-fullscreen', () => {
  assert.equal(resolveKeyAction('f', 'rtl'), 'toggle-fullscreen');
  assert.equal(resolveKeyAction('F', 'ltr'), 'toggle-fullscreen');
});

test('fullscreen helpers degrade cleanly in non-DOM environments', async () => {
  const res = await enterBestEffortFullscreen({} as HTMLElement);
  assert.equal(res, 'immersive-fallback');
  await assert.doesNotReject(() => exitNativeFullscreenIfActive());
});
