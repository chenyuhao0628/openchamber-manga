import type {
  BookPreferences,
  BookProgress,
  ChapterPagesPayload,
  ChapterSummary,
  DeviceReaderPrefs,
  GlobalPreferences,
} from '../../shared/types.ts';
import type { MangaClient } from '../client.ts';
import { ComicReader } from './comic-reader.ts';

export interface ActiveReaderHandle {
  updateContext: (next: { isPhone: boolean; isPageSurface: boolean }) => void;
  notifyRemoteProgress: (chapterId: string, pageIndex: number, updatedAt: number) => void;
  flushProgressNow: () => void;
  rerender: () => void;
  dispose: () => void;
}

export interface MountReaderOptions {
  container: HTMLElement;
  client: MangaClient;
  payload: ChapterPagesPayload;
  chapters: ChapterSummary[];
  initialPageIndex: number;
  initialScrollRatio?: number;
  bookPrefs: BookPreferences;
  globalPrefs: GlobalPreferences;
  devicePrefs: DeviceReaderPrefs;
  isPhone: boolean;
  isPageSurface: boolean;
  onBack: () => void;
  onExitPage?: () => void;
  onSelectChapter: (chapterId: string, startPage: number) => void;
  onUpdateBookPrefs: (patch: Partial<BookPreferences>) => Promise<void>;
  onUpdateGlobalPrefs: (patch: Partial<GlobalPreferences>) => Promise<void>;
  onUpdateDevicePrefs: (patch: Partial<DeviceReaderPrefs>) => Promise<void>;
  onProgressSaved: (progress: BookProgress) => void;
  onToast?: (kind: 'info' | 'success' | 'error', message: string) => void;
}

/**
 * Dispatcher shell for reader views.
 * MVP mounts ComicReader for image-page chapters; future novel/ebook support
 * will mount a NovelReader branch when payload.contentKind === 'text'.
 */
export function mountReaderHost(options: MountReaderOptions): ActiveReaderHandle {
  return new ComicReader(options);
}
