import type { PageMeta, ReadingDirection } from '../shared/types.ts';

export interface VirtualWindow {
  start: number;
  end: number;
}

export interface SpreadGroup {
  groupIndex: number;
  pageIndices: number[];
}

export type ReaderAction =
  | 'prev'
  | 'next'
  | 'toggle-ui'
  | 'toggle-fullscreen'
  | 'prev-chapter'
  | 'next-chapter'
  | 'none';

export function computeVirtualWindow(
  currentIndex: number,
  totalPages: number,
  radius: number = 4,
): VirtualWindow {
  if (totalPages <= 0) return { start: 0, end: -1 };
  const clamped = Math.max(0, Math.min(totalPages - 1, currentIndex));
  const r = Math.max(1, radius);
  return {
    start: Math.max(0, clamped - r),
    end: Math.min(totalPages - 1, clamped + r),
  };
}

export function isWidePage(page: Pick<PageMeta, 'width' | 'height'>): boolean {
  if (!page.width || !page.height) return false;
  return page.width > page.height * 1.15;
}

export function buildSpreadGroups(
  pages: readonly Pick<PageMeta, 'index' | 'width' | 'height'>[],
  spreadEnabled: boolean,
): SpreadGroup[] {
  if (pages.length === 0) return [];
  if (!spreadEnabled) {
    return pages.map((p, idx) => ({ groupIndex: idx, pageIndices: [p.index] }));
  }

  const groups: SpreadGroup[] = [];
  let i = 0;

  // Keep page 0 (cover) standalone so inner double-page spreads align properly
  if (pages.length > 1) {
    groups.push({ groupIndex: groups.length, pageIndices: [pages[0].index] });
    i = 1;
  }

  while (i < pages.length) {
    const first = pages[i];
    const second = pages[i + 1];
    if (!second || isWidePage(first) || isWidePage(second)) {
      groups.push({ groupIndex: groups.length, pageIndices: [first.index] });
      i += 1;
    } else {
      groups.push({ groupIndex: groups.length, pageIndices: [first.index, second.index] });
      i += 2;
    }
  }

  return groups;
}

export function findSpreadGroupIndex(groups: readonly SpreadGroup[], pageIndex: number): number {
  if (groups.length === 0) return 0;
  for (let i = 0; i < groups.length; i += 1) {
    if (groups[i].pageIndices.includes(pageIndex)) return i;
  }
  return 0;
}

export function resolveTapZoneAction(
  normalizedX: number,
  direction: ReadingDirection,
): 'prev' | 'next' | 'toggle-ui' {
  if (normalizedX < 0.3) {
    return direction === 'rtl' ? 'next' : 'prev';
  }
  if (normalizedX > 0.7) {
    return direction === 'rtl' ? 'prev' : 'next';
  }
  return 'toggle-ui';
}

export function resolveSwipeAction(
  deltaX: number,
  direction: ReadingDirection,
  thresholdPx: number = 48,
): 'prev' | 'next' | 'none' {
  if (Math.abs(deltaX) < thresholdPx) return 'none';
  // Dragging finger right-to-left (deltaX < 0) advances in LTR, goes back in RTL
  if (deltaX < 0) {
    return direction === 'rtl' ? 'prev' : 'next';
  }
  return direction === 'rtl' ? 'next' : 'prev';
}

export function resolveKeyAction(
  key: string,
  direction: ReadingDirection,
): ReaderAction {
  switch (key) {
    case 'ArrowLeft':
      return direction === 'rtl' ? 'next' : 'prev';
    case 'ArrowRight':
      return direction === 'rtl' ? 'prev' : 'next';
    case 'PageDown':
    case ' ':
      return 'next';
    case 'PageUp':
      return 'prev';
    case '[':
      return 'prev-chapter';
    case ']':
      return 'next-chapter';
    case 'f':
    case 'F':
      return 'toggle-fullscreen';
    case 'Escape':
      return 'toggle-ui';
    default:
      return 'none';
  }
}

export function orderedSpreadPages(
  pageIndices: readonly number[],
  direction: ReadingDirection,
): number[] {
  if (pageIndices.length <= 1) return [...pageIndices];
  // In RTL manga, the earlier page sits on the right and the later page sits on the left.
  return direction === 'rtl' ? [...pageIndices].reverse() : [...pageIndices];
}
