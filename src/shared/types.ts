export type BookKind = 'comic' | 'novel';
export type ChapterContentKind = 'pages' | 'text';
export type ChapterFormat = 'folder' | 'cbz' | 'cbr' | 'pdf';
export type ReadingMode = 'strip' | 'paged';
export type ReadingDirection = 'rtl' | 'ltr';
export type FitMode = 'width' | 'height' | 'contain';
export type QualityPreset = 'saver' | 'balanced' | 'original';
export type CacheScope = 'all' | 'thumbs' | 'pages' | 'cbr';
export type PrivacyStyle = 'mosaic' | 'blur' | 'solid';

export interface LibraryRoot {
  id: string;
  path: string;
  label: string;
  addedAt: number;
  excludedRelativePaths?: string[];
}

export interface RootPreviewBook {
  relativePath: string;
  title: string;
  folderPath: string;
  formats: ChapterFormat[];
  chapterCount: number;
  chapterTitles: string[];
  included: boolean;
}

export interface RootPreviewPayload {
  rootId?: string;
  path: string;
  label: string;
  books: RootPreviewBook[];
  unsupportedCount: number;
  warnings: ScanWarning[];
}

export interface BookSummary {
  id: string;
  rootId: string;
  rootLabel: string;
  kind: BookKind;
  title: string;
  relativePath: string;
  folderPath: string;
  formats: ChapterFormat[];
  chapterCount: number;
  chapterTitles: string[];
  pageCount: number | null;
  updatedAt: number;
  hasCover: boolean;
  coverSignature: string;
  favorite: boolean;
  progress: BookProgress | null;
  bookPrefs: BookPreferences;
}

export interface SubdirectorySummary {
  key: string;
  rootId: string;
  rootLabel: string;
  path: string;
  bookCount: number;
  pdfCount: number;
}

export interface ChapterSummary {
  id: string;
  bookId: string;
  title: string;
  relativePath: string;
  format: ChapterFormat;
  contentKind: ChapterContentKind;
  pageCount: number | null;
  sizeBytes: number;
  mtimeMs: number;
  index: number;
  completed: boolean;
  lastPageIndex: number | null;
}

export interface PageMeta {
  index: number;
  name: string;
  mime: string;
  size: number | null;
  width: number | null;
  height: number | null;
}

export type ReadingPosition =
  | {
      kind: 'pages';
      pageIndex: number;
      totalPages: number;
      scrollRatio?: number;
    }
  | {
      kind: 'text';
      charOffset: number;
      scrollRatio?: number;
    };

export interface BookProgress {
  bookId: string;
  chapterId: string;
  chapterTitle: string;
  position: ReadingPosition;
  completedChapterIds: string[];
  chapterPages: Record<string, number>;
  updatedAt: number;
}

export interface BookPreferences {
  favorite?: boolean;
  readingMode?: ReadingMode;
  readingDirection?: ReadingDirection;
  fitMode?: FitMode;
  spreadMode?: boolean;
}

export interface GlobalPreferences {
  defaultMode: ReadingMode;
  defaultDirection: ReadingDirection;
  defaultFit: FitMode;
  stripMaxWidthPct: number;
  darkCanvas: boolean;
  preloadCount: number;
  privacyMode: boolean;
  privacyStyle: PrivacyStyle;
  privacyMaskTitle: boolean;
}

export interface ServiceCapabilities {
  cbz: boolean;
  cbr: boolean;
  pdf: boolean;
  pdfEngine: 'poppler' | 'missing';
  imageOptimizer: 'cwebp' | 'sips' | 'none';
}

export interface CacheStats {
  thumbsBytes: number;
  pagesBytes: number;
  cbrBytes: number;
  totalBytes: number;
}

export interface ScanWarning {
  rootId: string;
  path: string;
  code: string;
  message: string;
}

export interface BootstrapPayload {
  version: string;
  roots: LibraryRoot[];
  books: BookSummary[];
  recent: BookSummary[];
  subdirectories: SubdirectorySummary[];
  excludedCounts: Record<string, number>;
  preferences: GlobalPreferences;
  capabilities: ServiceCapabilities;
  cacheStats: CacheStats;
  warnings: ScanWarning[];
  unsupportedCount: number;
  scannedAt: number;
}

export interface BrowseDirEntry {
  name: string;
  path: string;
  readable: boolean;
  pdfCount?: number;
  archiveCount?: number;
  subDirCount?: number;
}

export interface BrowseDirPayload {
  currentPath: string;
  parentPath: string | null;
  dirs: BrowseDirEntry[];
}

export interface BookDetailPayload {
  book: BookSummary;
  chapters: ChapterSummary[];
  progress: BookProgress | null;
  bookPrefs: BookPreferences;
}

export interface ChapterPagesPayload {
  bookId: string;
  bookTitle: string;
  chapter: ChapterSummary;
  contentKind: ChapterContentKind;
  pages: PageMeta[];
  prevChapterId: string | null;
  nextChapterId: string | null;
  progress: BookProgress | null;
}

export interface ProgressUpdateInput {
  bookId: string;
  chapterId: string;
  position: ReadingPosition;
  completed?: boolean;
  updatedAt: number;
  force?: boolean;
}

export interface ProgressUpdateResult {
  progress: BookProgress;
  accepted: boolean;
}

export interface DeviceReaderPrefs {
  quality: QualityPreset;
  readingMode?: ReadingMode;
  darkCanvas?: boolean;
  spreadMode?: boolean;
  stripMaxWidthPct?: number;
}

export const DEFAULT_GLOBAL_PREFERENCES: GlobalPreferences = {
  defaultMode: 'strip',
  defaultDirection: 'rtl',
  defaultFit: 'width',
  stripMaxWidthPct: 86,
  darkCanvas: true,
  preloadCount: 2,
  privacyMode: false,
  privacyStyle: 'mosaic',
  privacyMaskTitle: false,
};

export const QUALITY_MAX_WIDTH: Record<QualityPreset, number | null> = {
  saver: 1080,
  balanced: 1600,
  original: null,
};
