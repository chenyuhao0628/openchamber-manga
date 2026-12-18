import { connectHost, type HostReadyContext } from '@openchamber/sdk';
import { applyHostReady, mountEmpty, mountSpinner } from '@openchamber/sdk/ui';
import nativeCss from '../../ui/native.css';
import { installScrollbarActivity } from '../../ui/scrollbar.ts';
import {
  DEFAULT_GLOBAL_PREFERENCES,
  type BookDetailPayload,
  type BookPreferences,
  type BookProgress,
  type BookSummary,
  type BootstrapPayload,
  type ChapterSummary,
  type DeviceReaderPrefs,
  type GlobalPreferences,
  type QualityPreset,
} from '../shared/types.ts';
import { ClientApiError, MangaClient } from './client.ts';
import {
  ACTIVE_READING_STORAGE_KEY,
  parseActiveReadingState,
  shouldAutoResumeOnPage,
  type ActiveReadingState,
} from './fullscreen.ts';
import { i18n, t } from './i18n.ts';
import styleCss from './style.css';
import { DetailView } from './views/detail.ts';
import { LibraryView } from './views/library.ts';
import { mountReaderHost, type ActiveReaderHandle } from './views/reader-host.ts';

const DEVICE_PREFS_KEY = 'device_reader_prefs_v1';

type ViewMode = 'loading' | 'error' | 'library' | 'detail' | 'reader';

function injectStyles(): void {
  if (document.getElementById('openchamber-manga-styles')) return;
  const style = document.createElement('style');
  style.id = 'openchamber-manga-styles';
  style.textContent = `${nativeCss}\n${styleCss}`;
  document.head.appendChild(style);
}

function applyDeviceContext(ctx: HostReadyContext): { isPhone: boolean; isPageSurface: boolean } {
  const rootEl = document.documentElement;
  const device = ctx.device;
  const isPhone = device?.formFactor === 'phone' || (!device && window.innerWidth <= 430);
  const pointer = device?.pointer ?? (isPhone ? 'coarse' : 'fine');
  const isPageSurface = ctx.surface === 'page';

  rootEl.dataset.mangaFormFactor = device?.formFactor ?? (isPhone ? 'phone' : 'desktop');
  rootEl.dataset.mangaPointer = pointer;
  rootEl.dataset.mangaSurface = ctx.surface;

  const insets = device?.insets ?? { top: 0, right: 0, bottom: 0, left: 0 };
  rootEl.style.setProperty('--manga-inset-top', `${Math.max(0, Math.round(insets.top))}px`);
  rootEl.style.setProperty('--manga-inset-right', `${Math.max(0, Math.round(insets.right))}px`);
  rootEl.style.setProperty('--manga-inset-bottom', `${Math.max(0, Math.round(insets.bottom))}px`);
  rootEl.style.setProperty('--manga-inset-left', `${Math.max(0, Math.round(insets.left))}px`);

  return { isPhone, isPageSurface };
}

function defaultDevicePrefs(isPhone: boolean): DeviceReaderPrefs {
  return {
    quality: isPhone ? 'saver' : 'balanced',
  };
}

function parseDevicePrefs(raw: unknown, fallback: DeviceReaderPrefs): DeviceReaderPrefs {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback;
  const rec = raw as Record<string, unknown>;
  const quality: QualityPreset =
    rec.quality === 'saver' || rec.quality === 'balanced' || rec.quality === 'original'
      ? rec.quality
      : fallback.quality;
  return {
    quality,
    ...(rec.readingMode === 'strip' || rec.readingMode === 'paged'
      ? { readingMode: rec.readingMode }
      : {}),
    ...(typeof rec.darkCanvas === 'boolean' ? { darkCanvas: rec.darkCanvas } : {}),
    ...(typeof rec.spreadMode === 'boolean' ? { spreadMode: rec.spreadMode } : {}),
    ...(typeof rec.stripMaxWidthPct === 'number' && Number.isFinite(rec.stripMaxWidthPct)
      ? { stripMaxWidthPct: Math.max(55, Math.min(100, Math.round(rec.stripMaxWidthPct))) }
      : {}),
  };
}

function boot(): void {
  injectStyles();
  installScrollbarActivity(document);
  i18n.setLocale(navigator.language);

  const root = document.getElementById('root');
  if (!root) return;
  root.className = 'ext ext-container manga-app';

  const host = connectHost();
  const client = new MangaClient(host);

  let hostReady = false;
  let supportsDeviceStorage = false;
  let isPhone = false;
  let isPageSurface = false;

  let mode: ViewMode = 'loading';
  let bootstrapData: BootstrapPayload | null = null;
  let activeDetail: BookDetailPayload | null = null;
  let devicePrefs: DeviceReaderPrefs = defaultDevicePrefs(false);
  let lastError: { title: string; body?: string } | null = null;

  let libraryView: LibraryView | null = null;
  let detailView: DetailView | null = null;
  let activeReader: ActiveReaderHandle | null = null;
  let activeReaderBookId: string | null = null;
  let stateDisposable: { dispose: () => void } | null = null;
  let navSeq = 0;

  const unmountCurrentView = (): void => {
    if (libraryView) {
      libraryView.dispose();
      libraryView = null;
    }
    if (detailView) {
      detailView.dispose();
      detailView = null;
    }
    if (activeReader) {
      activeReader.dispose();
      activeReader = null;
      activeReaderBookId = null;
    }
    if (stateDisposable) {
      stateDisposable.dispose();
      stateDisposable = null;
    }
    root.replaceChildren();
  };

  const renderLoading = (label: string): void => {
    unmountCurrentView();
    mode = 'loading';
    const wrap = document.createElement('div');
    wrap.className = 'manga-center-state';
    stateDisposable = mountSpinner(wrap, { label });
    root.appendChild(wrap);
  };

  const renderError = (title: string, body?: string): void => {
    unmountCurrentView();
    mode = 'error';
    lastError = { title, body };
    const wrap = document.createElement('div');
    wrap.className = 'manga-center-state';
    stateDisposable = mountEmpty(wrap, {
      title,
      body,
      action: {
        label: t('重试连接'),
        onClick: () => {
          void initializeData();
        },
      },
    });
    root.appendChild(wrap);
  };

  const toast = (kind: 'info' | 'success' | 'error', message: string): void => {
    void host.toast({ kind, message }).catch(() => undefined);
  };

  const exitPageSurface = (): void => {
    void host.close().catch(() => undefined);
  };

  const saveActiveReading = (state: ActiveReadingState): void => {
    void host.storage
      .set(ACTIVE_READING_STORAGE_KEY, {
        bookId: state.bookId,
        chapterId: state.chapterId,
        pageIndex: state.pageIndex,
        ...(state.scrollRatio !== undefined ? { scrollRatio: state.scrollRatio } : {}),
        updatedAt: state.updatedAt,
      })
      .catch(() => undefined);
  };

  const clearActiveReading = (): void => {
    void host.storage.delete(ACTIVE_READING_STORAGE_KEY).catch(() => undefined);
  };

  const loadDevicePrefs = async (): Promise<void> => {
    const fallback = defaultDevicePrefs(isPhone);
    if (!supportsDeviceStorage) {
      devicePrefs = fallback;
      return;
    }
    try {
      const saved = await host.storage.get(DEVICE_PREFS_KEY, { scope: 'device' });
      devicePrefs = parseDevicePrefs(saved, fallback);
    } catch {
      devicePrefs = fallback;
    }
  };

  const saveDevicePrefs = async (patch: Partial<DeviceReaderPrefs>): Promise<void> => {
    devicePrefs = { ...devicePrefs, ...patch };
    if (!supportsDeviceStorage) return;
    try {
      await host.storage.set(
        DEVICE_PREFS_KEY,
        {
          quality: devicePrefs.quality,
          ...(devicePrefs.readingMode ? { readingMode: devicePrefs.readingMode } : {}),
          ...(devicePrefs.darkCanvas !== undefined ? { darkCanvas: devicePrefs.darkCanvas } : {}),
          ...(devicePrefs.spreadMode !== undefined ? { spreadMode: devicePrefs.spreadMode } : {}),
          ...(devicePrefs.stripMaxWidthPct !== undefined
            ? { stripMaxWidthPct: devicePrefs.stripMaxWidthPct }
            : {}),
        },
        { scope: 'device' },
      );
    } catch {
      // Non-fatal: keep in-memory preference for current frame
    }
  };

  const applyProgressLocally = (progress: BookProgress): void => {
    if (bootstrapData) {
      const books = bootstrapData.books.map((book) =>
        book.id === progress.bookId ? { ...book, progress } : book,
      );
      const recent = books
        .filter((b) => b.progress !== null)
        .sort((a, b) => (b.progress?.updatedAt ?? 0) - (a.progress?.updatedAt ?? 0))
        .slice(0, 6);
      bootstrapData = { ...bootstrapData, books, recent };
    }
    if (activeDetail && activeDetail.book.id === progress.bookId) {
      const completedSet = new Set(progress.completedChapterIds);
      activeDetail = {
        ...activeDetail,
        progress,
        book: { ...activeDetail.book, progress },
        chapters: activeDetail.chapters.map((ch) => ({
          ...ch,
          completed: completedSet.has(ch.id),
          lastPageIndex:
            typeof progress.chapterPages[ch.id] === 'number'
              ? progress.chapterPages[ch.id]
              : ch.lastPageIndex,
        })),
      };
    }
  };

  const showLibrary = (): void => {
    if (!bootstrapData) {
      void initializeData();
      return;
    }
    unmountCurrentView();
    mode = 'library';
    libraryView = new LibraryView(root, client, bootstrapData, {
      isPageSurface,
      onExitPage: exitPageSurface,
      onOpenBook: (book) => {
        void openBookDetail(book);
      },
      onContinueBook: (book) => {
        void continueBookDirectly(book);
      },
      onToggleFavorite: (book) => {
        void toggleBookFavorite(book);
      },
      onExcludeBook: async (book) => {
        await excludeBookFromShelf(book);
      },
      onUpdateGlobalPrefs: async (patch: Partial<GlobalPreferences>) => {
        try {
          const res = await client.updatePreferences(patch);
          if (bootstrapData) {
            bootstrapData = { ...bootstrapData, preferences: res.preferences };
            libraryView?.updateData(bootstrapData);
          }
        } catch (err) {
          toast('error', err instanceof Error ? err.message : t('未知错误'));
        }
      },
      onRefresh: async () => {
        try {
          const next = await client.rescan();
          bootstrapData = next;
          libraryView?.updateData(next);
        } catch (err) {
          toast('error', err instanceof Error ? err.message : t('未知错误'));
        }
      },
      onBootstrapReplaced: (next) => {
        bootstrapData = next;
      },
      onToast: toast,
    });
  };

  const excludeBookFromShelf = async (book: BookSummary): Promise<void> => {
    try {
      const res = await client.excludeBook(book.id);
      bootstrapData = res.bootstrap;
      toast('info', t('已移出「{title}」，可在书库设置中重新勾选恢复', { title: res.excludedTitle }));
      if (mode === 'detail') {
        activeDetail = null;
        showLibrary();
      } else {
        libraryView?.updateData(res.bootstrap);
      }
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('未知错误'));
    }
  };

  const toggleBookFavorite = async (book: BookSummary): Promise<void> => {
    try {
      const res = await client.updateBookMeta(book.id, { favorite: !book.favorite });
      if (bootstrapData) {
        const books = bootstrapData.books.map((b) =>
          b.id === book.id
            ? { ...b, favorite: res.bookPrefs.favorite === true, bookPrefs: res.bookPrefs }
            : b,
        );
        bootstrapData = { ...bootstrapData, books };
        libraryView?.updateData(bootstrapData);
      }
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('未知错误'));
    }
  };

  const showDetail = (detail: BookDetailPayload): void => {
    activeDetail = detail;
    unmountCurrentView();
    mode = 'detail';
    const globalPrefs = bootstrapData?.preferences ?? DEFAULT_GLOBAL_PREFERENCES;
    detailView = new DetailView(root, client, detail, globalPrefs, {
      isPageSurface,
      onExitPage: exitPageSurface,
      onBack: () => showLibrary(),
      onOpenChapter: (chapter, startPage) => {
        void openChapterReader(detail, chapter, startPage);
      },
      onUpdateBookPrefs: async (patch: Partial<BookPreferences>) => {
        try {
          const res = await client.updateBookMeta(detail.book.id, patch);
          const nextDetail: BookDetailPayload = {
            ...detail,
            bookPrefs: res.bookPrefs,
            book: {
              ...detail.book,
              favorite: res.bookPrefs.favorite === true,
              bookPrefs: res.bookPrefs,
            },
          };
          activeDetail = nextDetail;
          if (bootstrapData) {
            bootstrapData = {
              ...bootstrapData,
              books: bootstrapData.books.map((b) =>
                b.id === detail.book.id ? nextDetail.book : b,
              ),
            };
          }
          detailView?.update(nextDetail, bootstrapData?.preferences ?? DEFAULT_GLOBAL_PREFERENCES);
        } catch (err) {
          toast('error', err instanceof Error ? err.message : t('未知错误'));
        }
      },
      onToggleChapterRead: async (chapter: ChapterSummary, completed: boolean) => {
        try {
          const res = await client.saveProgress({
            bookId: detail.book.id,
            chapterId: chapter.id,
            position: {
              kind: 'pages',
              pageIndex: completed ? Math.max(0, (chapter.pageCount ?? 1) - 1) : 0,
              totalPages: chapter.pageCount ?? 1,
            },
            completed,
            updatedAt: Date.now(),
            force: true,
          });
          applyProgressLocally(res.progress);
          if (activeDetail) {
            detailView?.update(activeDetail, bootstrapData?.preferences ?? DEFAULT_GLOBAL_PREFERENCES);
          }
        } catch (err) {
          toast('error', err instanceof Error ? err.message : t('未知错误'));
        }
      },
      onExcludeBook: async () => {
        await excludeBookFromShelf(detail.book);
      },
    });
  };

  const openBookDetail = async (book: BookSummary): Promise<void> => {
    const seq = ++navSeq;
    renderLoading(book.title);
    try {
      const detail = await client.getBookDetail(book.id);
      if (seq !== navSeq) return;
      if (detail.chapters.length === 1) {
        const ch = detail.chapters[0];
        const resumePage =
          detail.progress?.chapterId === ch.id && detail.progress.position.kind === 'pages'
            ? detail.progress.position.pageIndex
            : 0;
        const resumeScroll =
          detail.progress?.chapterId === ch.id && detail.progress.position.kind === 'pages'
            ? detail.progress.position.scrollRatio
            : 0;
        await openChapterReader(detail, ch, resumePage, resumeScroll);
        return;
      }
      showDetail(detail);
    } catch (err) {
      if (seq !== navSeq) return;
      toast('error', err instanceof Error ? err.message : t('加载失败'));
      showLibrary();
    }
  };

  const continueBookDirectly = async (book: BookSummary): Promise<void> => {
    const seq = ++navSeq;
    renderLoading(book.title);
    try {
      const detail = await client.getBookDetail(book.id);
      if (seq !== navSeq) return;
      const prog = detail.progress;
      const targetChapter =
        (prog ? detail.chapters.find((c) => c.id === prog.chapterId) : null) ??
        detail.chapters[0];
      if (!targetChapter) {
        showDetail(detail);
        return;
      }
      const startPage =
        prog?.chapterId === targetChapter.id && prog.position.kind === 'pages'
          ? prog.position.pageIndex
          : 0;
      const startScroll =
        prog?.chapterId === targetChapter.id && prog.position.kind === 'pages'
          ? prog.position.scrollRatio
          : 0;
      await openChapterReader(detail, targetChapter, startPage, startScroll);
    } catch (err) {
      if (seq !== navSeq) return;
      toast('error', err instanceof Error ? err.message : t('加载失败'));
      showLibrary();
    }
  };

  const openChapterReader = async (
    detail: BookDetailPayload,
    chapter: ChapterSummary,
    startPage: number,
    startScrollRatio = 0,
  ): Promise<void> => {
    const seq = ++navSeq;
    activeDetail = detail;
    renderLoading(chapter.title);
    try {
      const payload = await client.getChapterPages(chapter.id);
      if (seq !== navSeq) return;

      // Refresh latest progress in case another device moved ahead while panel was idle
      let effectivePage = startPage;
      let effectiveScroll = startScrollRatio;
      if (
        payload.progress &&
        payload.progress.chapterId === chapter.id &&
        payload.progress.position.kind === 'pages' &&
        startPage === 0
      ) {
        effectivePage = payload.progress.position.pageIndex;
        effectiveScroll = payload.progress.position.scrollRatio ?? 0;
      }

      unmountCurrentView();
      mode = 'reader';
      activeReaderBookId = detail.book.id;
      saveActiveReading({
        bookId: detail.book.id,
        chapterId: chapter.id,
        pageIndex: effectivePage,
        scrollRatio: effectiveScroll,
        updatedAt: Date.now(),
      });

      activeReader = mountReaderHost({
        container: root,
        client,
        payload,
        chapters: detail.chapters,
        initialPageIndex: effectivePage,
        initialScrollRatio: effectiveScroll,
        bookPrefs: detail.bookPrefs,
        globalPrefs: bootstrapData?.preferences ?? DEFAULT_GLOBAL_PREFERENCES,
        devicePrefs,
        isPhone,
        isPageSurface,
        onBack: () => {
          clearActiveReading();
          if (detail.chapters.length > 1 && activeDetail) {
            showDetail(activeDetail);
          } else {
            showLibrary();
          }
        },
        onExitPage: exitPageSurface,
        onSelectChapter: (nextChapterId, page) => {
          const nextCh = (activeDetail ?? detail).chapters.find((c) => c.id === nextChapterId);
          if (nextCh) {
            void openChapterReader(activeDetail ?? detail, nextCh, page, 0);
          }
        },
        onUpdateBookPrefs: async (patch) => {
          const res = await client.updateBookMeta(detail.book.id, patch);
          if (activeDetail && activeDetail.book.id === detail.book.id) {
            activeDetail = {
              ...activeDetail,
              bookPrefs: res.bookPrefs,
              book: { ...activeDetail.book, bookPrefs: res.bookPrefs },
            };
          }
          if (bootstrapData) {
            bootstrapData = {
              ...bootstrapData,
              books: bootstrapData.books.map((b) =>
                b.id === detail.book.id ? { ...b, bookPrefs: res.bookPrefs } : b,
              ),
            };
          }
        },
        onUpdateGlobalPrefs: async (patch: Partial<GlobalPreferences>) => {
          const res = await client.updatePreferences(patch);
          if (bootstrapData) {
            bootstrapData = { ...bootstrapData, preferences: res.preferences };
          }
        },
        onUpdateDevicePrefs: saveDevicePrefs,
        onProgressSaved: (progress) => {
          applyProgressLocally(progress);
          if (progress.position.kind === 'pages') {
            saveActiveReading({
              bookId: progress.bookId,
              chapterId: progress.chapterId,
              pageIndex: progress.position.pageIndex,
              scrollRatio: progress.position.scrollRatio,
              updatedAt: progress.updatedAt,
            });
          }
        },
        onToast: toast,
      });
    } catch (err) {
      if (seq !== navSeq) return;
      toast('error', err instanceof Error ? err.message : t('加载失败'));
      if (detail.chapters.length > 1) {
        showDetail(detail);
      } else {
        showLibrary();
      }
    }
  };

  const tryAutoResumeOnPage = async (data: BootstrapPayload): Promise<boolean> => {
    if (!isPageSurface) return false;
    let rawActive: unknown;
    try {
      rawActive = await host.storage.get(ACTIVE_READING_STORAGE_KEY);
    } catch {
      return false;
    }
    const activeState = parseActiveReadingState(rawActive);
    if (!shouldAutoResumeOnPage(activeState, isPageSurface)) return false;
    const matchedBook = data.books.find((b) => b.id === activeState.bookId);
    if (!matchedBook) return false;
    try {
      const detail = await client.getBookDetail(matchedBook.id);
      let targetChapterId = activeState.chapterId;
      let targetPage = activeState.pageIndex;
      let targetScroll = activeState.scrollRatio ?? 0;
      if (
        detail.progress &&
        detail.progress.updatedAt > activeState.updatedAt &&
        detail.progress.position.kind === 'pages'
      ) {
        targetChapterId = detail.progress.chapterId;
        targetPage = detail.progress.position.pageIndex;
        targetScroll = detail.progress.position.scrollRatio ?? 0;
      }
      const targetChapter =
        detail.chapters.find((c) => c.id === targetChapterId) ?? detail.chapters[0];
      if (!targetChapter) return false;
      await openChapterReader(detail, targetChapter, targetPage, targetScroll);
      return true;
    } catch {
      return false;
    }
  };

  const initializeData = async (): Promise<void> => {
    renderLoading(t('正在加载漫画书库…'));
    try {
      await loadDevicePrefs();
      const data = await client.bootstrap();
      bootstrapData = data;
      if (await tryAutoResumeOnPage(data)) {
        return;
      }
      showLibrary();
    } catch (err) {
      if (err instanceof ClientApiError && (err.code === 'NO_SERVICE' || err.code === 'DISABLED')) {
        renderError(
          t('本地服务未启动或未授权'),
          t('请在 OpenChamber「设置 → 扩展 → 漫画」中启用并允许本地服务，然后刷新。'),
        );
        return;
      }
      renderError(
        t('加载失败'),
        err instanceof Error ? err.message : t('未知错误'),
      );
    }
  };

  renderLoading(t('正在连接 OpenChamber…'));

  host.onReady((ctx) => {
    applyHostReady(ctx, document.documentElement);
    const localeChanged = i18n.setLocale(ctx.locale);
    const dev = applyDeviceContext(ctx);
    isPhone = dev.isPhone;
    isPageSurface = dev.isPageSurface;
    supportsDeviceStorage = ctx.features?.deviceStorage === true;
    client.configure({
      supportsBytes: ctx.features?.serviceBytes === true,
      isPhone,
    });

    if (!hostReady) {
      hostReady = true;
      void initializeData();
      return;
    }

    libraryView?.setPageSurface(isPageSurface);
    detailView?.setPageSurface(isPageSurface);
    activeReader?.updateContext({ isPhone, isPageSurface });
    if (localeChanged) {
      if (mode === 'library') libraryView?.rerender();
      else if (mode === 'detail') detailView?.rerender();
      else if (mode === 'reader') activeReader?.rerender();
      else if (mode === 'error' && lastError) renderError(lastError.title, lastError.body);
    }
  });

  // Receive live cross-frame progress notifications from same host
  host.onServiceEvent((event) => {
    if (event.topic !== 'progress-updated') return;
    if (!event.data || typeof event.data !== 'object' || Array.isArray(event.data)) return;
    const rec = event.data as Record<string, unknown>;
    const bookId = typeof rec.bookId === 'string' ? rec.bookId : '';
    const chapterId = typeof rec.chapterId === 'string' ? rec.chapterId : '';
    const pageIndex = typeof rec.pageIndex === 'number' ? rec.pageIndex : 0;
    const updatedAt = typeof rec.updatedAt === 'number' ? rec.updatedAt : 0;
    if (!bookId || !chapterId) return;

    if (mode === 'reader' && activeReader && activeReaderBookId === bookId) {
      activeReader.notifyRemoteProgress(chapterId, pageIndex, updatedAt);
    } else if (mode === 'library' && hostReady) {
      void client
        .bootstrap()
        .then((next) => {
          bootstrapData = next;
          if (mode === 'library') libraryView?.updateData(next);
        })
        .catch(() => undefined);
    }
  });

  // Sync progress when switching back to tab/phone app
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      activeReader?.flushProgressNow();
      return;
    }
    if (!hostReady) return;
    if (mode === 'reader' && activeReaderBookId && activeReader) {
      const targetBookId = activeReaderBookId;
      void client
        .getBookDetail(targetBookId)
        .then((detail) => {
          if (detail.progress && detail.progress.position.kind === 'pages') {
            activeReader?.notifyRemoteProgress(
              detail.progress.chapterId,
              detail.progress.position.pageIndex,
              detail.progress.updatedAt,
            );
          }
        })
        .catch(() => undefined);
    }
  });
}

boot();
