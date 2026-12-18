export interface ActiveReadingState {
  bookId: string;
  chapterId: string;
  pageIndex: number;
  scrollRatio?: number;
  updatedAt: number;
}

export const ACTIVE_READING_STORAGE_KEY = 'active_reading_v1';
export const ACTIVE_READING_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export function parseActiveReadingState(raw: unknown): ActiveReadingState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  if (
    typeof rec.bookId !== 'string' ||
    !rec.bookId ||
    typeof rec.chapterId !== 'string' ||
    !rec.chapterId ||
    typeof rec.pageIndex !== 'number' ||
    !Number.isInteger(rec.pageIndex) ||
    rec.pageIndex < 0 ||
    typeof rec.updatedAt !== 'number' ||
    !Number.isFinite(rec.updatedAt)
  ) {
    return null;
  }
  const scrollRatio =
    typeof rec.scrollRatio === 'number' && Number.isFinite(rec.scrollRatio)
      ? Math.max(0, Math.min(1, rec.scrollRatio))
      : undefined;
  return {
    bookId: rec.bookId,
    chapterId: rec.chapterId,
    pageIndex: rec.pageIndex,
    ...(scrollRatio !== undefined ? { scrollRatio } : {}),
    updatedAt: rec.updatedAt,
  };
}

export function shouldAutoResumeOnPage(
  state: ActiveReadingState | null,
  isPageSurface: boolean,
  nowMs: number = Date.now(),
): state is ActiveReadingState {
  if (!isPageSurface || !state) return false;
  if (nowMs - state.updatedAt > ACTIVE_READING_TTL_MS) return false;
  return true;
}

export type FullscreenAttemptResult = 'native' | 'immersive-fallback';

type WebkitDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type WebkitElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function isNativeFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as WebkitDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

/**
 * Attempts native browser Fullscreen API when allowed by the host iframe,
 * gracefully degrading to in-frame edge-to-edge immersive mode if blocked.
 */
export async function enterBestEffortFullscreen(
  target: HTMLElement,
): Promise<FullscreenAttemptResult> {
  if (typeof document === 'undefined') return 'immersive-fallback';
  if (isNativeFullscreenActive()) return 'native';
  const doc = document as WebkitDocument;
  const el = target as WebkitElement;
  const fn = el.requestFullscreen ?? el.webkitRequestFullscreen;
  const enabled = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? false;

  if (!enabled || typeof fn !== 'function') {
    return 'immersive-fallback';
  }

  try {
    await fn.call(target);
    return isNativeFullscreenActive() ? 'native' : 'immersive-fallback';
  } catch {
    return 'immersive-fallback';
  }
}

export async function exitNativeFullscreenIfActive(): Promise<void> {
  if (typeof document === 'undefined' || !isNativeFullscreenActive()) return;
  const doc = document as WebkitDocument;
  try {
    if (typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore if already exited
  }
}
