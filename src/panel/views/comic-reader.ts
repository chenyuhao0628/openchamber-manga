import { mountButton, mountSelect, mountSwitch } from '@openchamber/sdk/ui';
import { formatBytes } from '../../shared/mime.ts';
import type {
  BookPreferences,
  BookProgress,
  ChapterPagesPayload,
  ChapterSummary,
  DeviceReaderPrefs,
  FitMode,
  GlobalPreferences,
  QualityPreset,
  ReadingDirection,
  ReadingMode,
} from '../../shared/types.ts';
import { ClientApiError, type LoadedImageAsset, type MangaClient } from '../client.ts';
import {
  enterBestEffortFullscreen,
  exitNativeFullscreenIfActive,
  isNativeFullscreenActive,
} from '../fullscreen.ts';
import { t } from '../i18n.ts';
import { maskDisplayTitle } from '../privacy.ts';
import {
  buildSpreadGroups,
  computeVirtualWindow,
  findSpreadGroupIndex,
  orderedSpreadPages,
  resolveKeyAction,
  resolveSwipeAction,
  resolveTapZoneAction,
  type SpreadGroup,
} from '../reader-logic.ts';

type Disposable = { dispose: () => void };

export interface ComicReaderOptions {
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

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function shortMimeLabel(mime: string): string {
  if (mime === 'image/webp') return 'WebP';
  if (mime === 'image/jpeg') return 'JPEG';
  if (mime === 'image/png') return 'PNG';
  if (mime === 'image/gif') return 'GIF';
  if (mime === 'image/avif') return 'AVIF';
  return 'IMG';
}

export class ComicReader {
  private readonly root: HTMLElement;
  private readonly client: MangaClient;
  private readonly opts: ComicReaderOptions;

  private payload: ChapterPagesPayload;
  private chapters: ChapterSummary[];
  private bookPrefs: BookPreferences;
  private globalPrefs: GlobalPreferences;
  private devicePrefs: DeviceReaderPrefs;
  private isPhone: boolean;
  private isPageSurface: boolean;

  private currentPage = 0;
  private currentScrollRatio = 0;
  private hudVisible = true;
  private activeDrawer: 'none' | 'chapters' | 'settings' = 'none';
  private zoomed = false;
  private immersive = false;
  private nativeFullscreen = false;
  private shownFullscreenFallbackHint = false;
  private fullscreenBtnEl: HTMLButtonElement | null = null;
  private curtainActive = false;
  private curtainEl: HTMLElement | null = null;
  private lastTransferBadge = '';
  private remoteSyncNotice: { chapterId: string; chapterTitle: string; pageIndex: number } | null = null;

  private disposables: Disposable[] = [];
  private stripSlots = new Map<
    number,
    { slot: HTMLElement; img: HTMLImageElement | null; cacheKey: string | null; loading: boolean }
  >();
  private stripScrollEl: HTMLElement | null = null;
  private pagedStageEl: HTMLElement | null = null;
  private hudRootEl: HTMLElement | null = null;
  private pageSliderEl: HTMLInputElement | null = null;
  private pageLabelEl: HTMLElement | null = null;
  private transferBadgeEl: HTMLElement | null = null;
  private syncBannerEl: HTMLElement | null = null;
  private drawerHostEl: HTMLElement | null = null;

  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private scrollTrackRaf = 0;
  private lastTapTime = 0;
  private touchStartX = 0;
  private touchStartY = 0;
  private touchMoved = false;
  private disposed = false;
  private renderToken = 0;

  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onResizeBound: () => void;
  private readonly onFullscreenChangeBound: () => void;

  constructor(opts: ComicReaderOptions) {
    this.opts = opts;
    this.root = opts.container;
    this.client = opts.client;
    this.payload = opts.payload;
    this.chapters = opts.chapters;
    this.bookPrefs = opts.bookPrefs;
    this.globalPrefs = opts.globalPrefs;
    this.devicePrefs = opts.devicePrefs;
    this.isPhone = opts.isPhone;
    this.isPageSurface = opts.isPageSurface;

    const maxIdx = Math.max(0, opts.payload.pages.length - 1);
    this.currentPage = Math.max(0, Math.min(maxIdx, opts.initialPageIndex));
    this.currentScrollRatio = opts.initialScrollRatio ?? 0;

    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onResizeBound = () => {
      if (this.effectiveMode() === 'paged') {
        this.renderPagedView();
      }
    };
    this.onFullscreenChangeBound = () => this.handleFullscreenChange();
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('resize', this.onResizeBound);
    document.addEventListener('fullscreenchange', this.onFullscreenChangeBound);
    document.addEventListener('webkitfullscreenchange', this.onFullscreenChangeBound);

    this.renderShell();
  }

  private effectiveMode(): ReadingMode {
    return this.bookPrefs.readingMode ?? this.globalPrefs.defaultMode;
  }

  private effectiveDirection(): ReadingDirection {
    return this.bookPrefs.readingDirection ?? this.globalPrefs.defaultDirection;
  }

  private effectiveFit(): FitMode {
    return this.bookPrefs.fitMode ?? this.globalPrefs.defaultFit;
  }

  private effectiveSpread(): boolean {
    if (this.isPhone || !this.isPageSurface) return false;
    if (this.root.clientWidth < 900) return false;
    return this.bookPrefs.spreadMode ?? this.devicePrefs.spreadMode ?? false;
  }

  private effectiveQuality(): QualityPreset {
    return this.devicePrefs.quality;
  }

  private effectiveDarkCanvas(): boolean {
    return this.devicePrefs.darkCanvas ?? this.globalPrefs.darkCanvas;
  }

  private effectiveStripWidthPct(): number {
    if (!this.isPageSurface) return 100;
    return this.devicePrefs.stripMaxWidthPct ?? this.globalPrefs.stripMaxWidthPct;
  }

  updateContext(next: { isPhone: boolean; isPageSurface: boolean }): void {
    const changed = this.isPhone !== next.isPhone || this.isPageSurface !== next.isPageSurface;
    this.isPhone = next.isPhone;
    this.isPageSurface = next.isPageSurface;
    if (changed && !this.disposed) {
      this.renderShell();
    }
  }

  notifyRemoteProgress(chapterId: string, pageIndex: number, updatedAt: number): void {
    const localUpdated = this.payload.progress?.updatedAt ?? 0;
    if (updatedAt <= localUpdated) return;
    if (chapterId === this.payload.chapter.id && Math.abs(pageIndex - this.currentPage) <= 1) {
      return;
    }
    const ch = this.chapters.find((c) => c.id === chapterId);
    this.remoteSyncNotice = {
      chapterId,
      chapterTitle: ch?.title ?? this.payload.chapter.title,
      pageIndex,
    };
    this.renderSyncBanner();
  }

  rerender(): void {
    if (!this.disposed) this.renderShell();
  }

  flushProgressNow(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    void this.persistProgress();
  }

  dispose(): void {
    this.disposed = true;
    this.flushProgressNow();
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('resize', this.onResizeBound);
    document.removeEventListener('fullscreenchange', this.onFullscreenChangeBound);
    document.removeEventListener('webkitfullscreenchange', this.onFullscreenChangeBound);
    void exitNativeFullscreenIfActive();
    if (this.scrollTrackRaf) cancelAnimationFrame(this.scrollTrackRaf);
    this.clearDisposables();
    this.releaseAllStripUrls();
    this.client.cancelPendingPages();
    this.client.revokeAllPageUrls();
    this.root.replaceChildren();
  }

  private clearDisposables(): void {
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
  }

  private releaseAllStripUrls(): void {
    for (const slot of this.stripSlots.values()) {
      if (slot.cacheKey) {
        this.client.releasePageUrl(slot.cacheKey);
        slot.cacheKey = null;
      }
      slot.img = null;
    }
    this.stripSlots.clear();
  }

  private renderShell(): void {
    this.renderToken += 1;
    this.clearDisposables();
    this.releaseAllStripUrls();
    this.client.cancelPendingPages();
    this.root.replaceChildren();

    const mode = this.effectiveMode();
    const dark = this.effectiveDarkCanvas();

    const shell = el(
      'div',
      `manga-reader-shell${dark ? ' is-dark-canvas' : ''}${this.hudVisible ? ' hud-visible' : ' hud-hidden'}${this.zoomed ? ' is-zoomed' : ''}${this.immersive ? ' is-immersive' : ''}`,
    );
    this.hudRootEl = shell;
    this.root.appendChild(shell);

    // Top HUD
    const topBar = el('header', 'manga-reader-topbar');
    const backBtn = el('button', 'manga-hud-btn', `← ${t('返回')}`);
    backBtn.type = 'button';
    backBtn.addEventListener('click', () => {
      void exitNativeFullscreenIfActive();
      this.flushProgressNow();
      this.opts.onBack();
    });
    topBar.appendChild(backBtn);

    const maskTitles = this.globalPrefs.privacyMode && this.globalPrefs.privacyMaskTitle;
    const titleGroup = el('div', 'manga-reader-titles');
    titleGroup.appendChild(
      el('div', 'manga-reader-book', maskDisplayTitle(this.payload.bookTitle, maskTitles)),
    );
    if (this.payload.chapter.title !== this.payload.bookTitle) {
      titleGroup.appendChild(
        el('div', 'manga-reader-chapter', maskDisplayTitle(this.payload.chapter.title, maskTitles)),
      );
    }
    topBar.appendChild(titleGroup);

    const rightBtns = el('div', 'manga-hud-group');
    const curtainBtn = el('button', 'manga-hud-btn', t('遮屏'));
    curtainBtn.type = 'button';
    curtainBtn.title = t('点击任意处或按 H 恢复阅读');
    curtainBtn.addEventListener('click', () => {
      this.setCurtainActive(true);
    });
    rightBtns.appendChild(curtainBtn);

    const fsBtn = el(
      'button',
      `manga-hud-btn${this.immersive ? ' is-primary' : ''}`,
      this.fullscreenButtonLabel(),
    );
    fsBtn.type = 'button';
    fsBtn.title = `${t('全屏')} (F)`;
    fsBtn.addEventListener('click', () => {
      void this.toggleFullscreen();
    });
    this.fullscreenBtnEl = fsBtn;
    rightBtns.appendChild(fsBtn);

    if (mode === 'paged') {
      const zoomBtn = el(
        'button',
        'manga-hud-btn',
        this.zoomed ? t('还原 1×') : t('局部放大'),
      );
      zoomBtn.type = 'button';
      zoomBtn.addEventListener('click', () => {
        this.zoomed = !this.zoomed;
        this.renderShell();
      });
      rightBtns.appendChild(zoomBtn);
    }

    const chBtn = el('button', 'manga-hud-btn', t('目录'));
    chBtn.type = 'button';
    chBtn.addEventListener('click', () => {
      this.activeDrawer = this.activeDrawer === 'chapters' ? 'none' : 'chapters';
      this.renderDrawer();
    });
    rightBtns.appendChild(chBtn);

    const setBtn = el('button', 'manga-hud-btn', t('设置'));
    setBtn.type = 'button';
    setBtn.addEventListener('click', () => {
      this.activeDrawer = this.activeDrawer === 'settings' ? 'none' : 'settings';
      this.renderDrawer();
    });
    rightBtns.appendChild(setBtn);

    if (this.isPageSurface && this.opts.onExitPage) {
      const exitPageBtn = el('button', 'manga-hud-btn', t('退出全屏'));
      exitPageBtn.type = 'button';
      exitPageBtn.addEventListener('click', () => {
        void exitNativeFullscreenIfActive();
        this.flushProgressNow();
        this.opts.onExitPage?.();
      });
      rightBtns.appendChild(exitPageBtn);
    }
    topBar.appendChild(rightBtns);
    shell.appendChild(topBar);

    // Sync banner host
    const syncHost = el('div', 'manga-sync-banner-host');
    this.syncBannerEl = syncHost;
    shell.appendChild(syncHost);
    this.renderSyncBanner();

    // Main reading stage
    const stage = el('div', 'manga-reader-stage');
    shell.appendChild(stage);

    if (this.payload.pages.length === 0) {
      const empty = el('div', 'manga-reader-empty', t('章节内没有可显示的图片'));
      stage.appendChild(empty);
    } else if (mode === 'strip') {
      this.mountStripMode(stage);
    } else {
      this.mountPagedMode(stage);
    }

    // Bottom HUD
    const bottomBar = el('footer', 'manga-reader-bottombar');
    const prevChBtn = el('button', 'manga-hud-btn', t('上一话'));
    prevChBtn.type = 'button';
    prevChBtn.disabled = !this.payload.prevChapterId;
    prevChBtn.addEventListener('click', () => {
      if (this.payload.prevChapterId) {
        this.flushProgressNow();
        this.opts.onSelectChapter(this.payload.prevChapterId, 0);
      }
    });
    bottomBar.appendChild(prevChBtn);

    const sliderWrap = el('div', 'manga-slider-wrap');
    const sliderRow = el('div', 'manga-slider-meta');
    const pageLabel = el('span', 'manga-page-counter', this.formatPageCounter());
    this.pageLabelEl = pageLabel;
    sliderRow.appendChild(pageLabel);

    const transferBadge = el('span', 'manga-transfer-badge', this.lastTransferBadge);
    this.transferBadgeEl = transferBadge;
    sliderRow.appendChild(transferBadge);
    sliderWrap.appendChild(sliderRow);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'manga-page-slider';
    slider.min = '0';
    slider.max = String(Math.max(0, this.payload.pages.length - 1));
    slider.value = String(this.currentPage);
    slider.setAttribute('aria-label', t('第 {page}/{total} 页', {
      page: this.currentPage + 1,
      total: this.payload.pages.length,
    }));
    slider.addEventListener('input', () => {
      const next = Number(slider.value);
      if (Number.isInteger(next)) {
        this.jumpToPage(next, false);
      }
    });
    slider.addEventListener('change', () => {
      this.scheduleProgressSave(true);
    });
    this.pageSliderEl = slider;
    sliderWrap.appendChild(slider);
    bottomBar.appendChild(sliderWrap);

    const nextChBtn = el('button', 'manga-hud-btn', t('下一话'));
    nextChBtn.type = 'button';
    nextChBtn.disabled = !this.payload.nextChapterId;
    nextChBtn.addEventListener('click', () => {
      if (this.payload.nextChapterId) {
        this.flushProgressNow();
        this.opts.onSelectChapter(this.payload.nextChapterId, 0);
      }
    });
    bottomBar.appendChild(nextChBtn);

    shell.appendChild(bottomBar);

    // Slide-over drawer host
    const drawerHost = el('div', 'manga-drawer-host');
    this.drawerHostEl = drawerHost;
    shell.appendChild(drawerHost);
    this.renderDrawer();

    // Boss-key temporary privacy curtain
    const curtain = el('button', 'manga-privacy-curtain');
    curtain.type = 'button';
    curtain.hidden = !this.curtainActive;
    curtain.appendChild(el('div', 'manga-privacy-curtain-title', `🔒 ${t('已开启临时遮屏')}`));
    curtain.appendChild(el('div', 'ext-muted', t('点击任意处或按 H 恢复阅读')));
    curtain.addEventListener('click', () => {
      this.setCurtainActive(false);
    });
    this.curtainEl = curtain;
    shell.appendChild(curtain);
  }

  private setCurtainActive(active: boolean): void {
    this.curtainActive = active;
    if (this.curtainEl) {
      this.curtainEl.hidden = !active;
    }
  }

  private fullscreenButtonLabel(): string {
    if (this.isPageSurface) {
      return this.immersive ? t('退出沉浸') : t('沉浸');
    }
    if (!this.immersive) return t('全屏');
    return this.nativeFullscreen ? t('退出全屏') : t('退出沉浸');
  }

  private syncImmersiveUi(): void {
    if (this.hudRootEl) {
      this.hudRootEl.classList.toggle('is-immersive', this.immersive);
    }
    if (this.fullscreenBtnEl) {
      this.fullscreenBtnEl.textContent = this.fullscreenButtonLabel();
      this.fullscreenBtnEl.classList.toggle('is-primary', this.immersive);
    }
  }

  private handleFullscreenChange(): void {
    if (this.disposed) return;
    const active = isNativeFullscreenActive();
    const wasNative = this.nativeFullscreen;
    this.nativeFullscreen = active;
    if (wasNative && !active && this.immersive) {
      this.immersive = false;
      this.syncImmersiveUi();
      this.setHudVisible(true);
    } else {
      this.syncImmersiveUi();
    }
  }

  private async toggleFullscreen(): Promise<void> {
    if (this.immersive || this.nativeFullscreen) {
      await this.exitImmersive();
      return;
    }
    this.immersive = true;
    this.activeDrawer = 'none';
    this.renderDrawer();
    this.syncImmersiveUi();
    this.setHudVisible(false);

    const target = document.documentElement ?? this.hudRootEl;
    if (!target) return;
    const result = await enterBestEffortFullscreen(target);
    if (this.disposed) return;

    if (result === 'native') {
      this.nativeFullscreen = true;
      this.syncImmersiveUi();
    } else if (!this.shownFullscreenFallbackHint) {
      this.shownFullscreenFallbackHint = true;
      this.opts.onToast?.(
        'info',
        t('已进入零留白沉浸模式（整窗全屏可用右上角展开图标或侧栏「扩展页面 → 漫画」）'),
      );
    }
  }

  private async exitImmersive(): Promise<void> {
    this.immersive = false;
    this.nativeFullscreen = false;
    await exitNativeFullscreenIfActive();
    if (this.disposed) return;
    this.syncImmersiveUi();
    this.setHudVisible(true);
  }

  private formatPageCounter(): string {
    const total = this.payload.pages.length;
    if (total === 0) return '0 / 0';
    return `${this.currentPage + 1} / ${total}`;
  }

  private updateHudMeta(): void {
    if (this.pageLabelEl) {
      this.pageLabelEl.textContent = this.formatPageCounter();
    }
    if (this.pageSliderEl && this.pageSliderEl.value !== String(this.currentPage)) {
      this.pageSliderEl.value = String(this.currentPage);
    }
    if (this.transferBadgeEl) {
      this.transferBadgeEl.textContent = this.lastTransferBadge;
    }
  }

  private setHudVisible(visible: boolean): void {
    this.hudVisible = visible;
    if (!this.hudRootEl) return;
    this.hudRootEl.classList.toggle('hud-visible', visible);
    this.hudRootEl.classList.toggle('hud-hidden', !visible);
  }

  private toggleHud(): void {
    if (this.activeDrawer !== 'none') {
      this.activeDrawer = 'none';
      this.renderDrawer();
      return;
    }
    this.setHudVisible(!this.hudVisible);
  }

  private renderSyncBanner(): void {
    if (!this.syncBannerEl) return;
    this.syncBannerEl.replaceChildren();
    if (!this.remoteSyncNotice) return;
    const notice = this.remoteSyncNotice;

    const bar = el('div', 'manga-sync-banner');
    bar.appendChild(
      el(
        'span',
        'manga-sync-text',
        t('另一端已读至「{chapter}」第 {page} 页', {
          chapter: notice.chapterTitle,
          page: notice.pageIndex + 1,
        }),
      ),
    );
    const actions = el('div', 'ext-actions');
    const jumpBtn = el('button', 'manga-hud-btn is-primary', t('跳转'));
    jumpBtn.type = 'button';
    jumpBtn.addEventListener('click', () => {
      this.remoteSyncNotice = null;
      this.renderSyncBanner();
      if (notice.chapterId === this.payload.chapter.id) {
        this.jumpToPage(notice.pageIndex, true);
      } else {
        this.opts.onSelectChapter(notice.chapterId, notice.pageIndex);
      }
    });
    const dismissBtn = el('button', 'manga-hud-btn', t('忽略'));
    dismissBtn.type = 'button';
    dismissBtn.addEventListener('click', () => {
      this.remoteSyncNotice = null;
      this.renderSyncBanner();
    });
    actions.appendChild(jumpBtn);
    actions.appendChild(dismissBtn);
    bar.appendChild(actions);
    this.syncBannerEl.appendChild(bar);
  }

  // ---- STRIP MODE ----

  private mountStripMode(stage: HTMLElement): void {
    const scroller = el('div', 'manga-strip-scroll');
    this.stripScrollEl = scroller;
    stage.appendChild(scroller);

    const column = el('div', 'manga-strip-column');
    const pct = this.effectiveStripWidthPct();
    if (this.isPageSurface && pct < 100) {
      column.style.maxWidth = `${Math.round((pct / 100) * 1120)}px`;
    }
    scroller.appendChild(column);

    for (const page of this.payload.pages) {
      const slot = el('div', 'manga-strip-slot');
      slot.dataset.pageIndex = String(page.index);
      const ratio =
        page.width && page.height && page.width > 0 && page.height > 0
          ? `${page.width} / ${page.height}`
          : '720 / 1024';
      slot.style.aspectRatio = ratio;
      slot.appendChild(el('span', 'manga-slot-num', `${page.index + 1}`));
      column.appendChild(slot);
      this.stripSlots.set(page.index, { slot, img: null, cacheKey: null, loading: false });
    }

    // End-of-chapter footer card
    const endCard = el('div', 'manga-chapter-end');
    endCard.appendChild(el('div', 'ext-muted', t('已到本话末尾')));
    const nextChapter = this.payload.nextChapterId
      ? this.chapters.find((c) => c.id === this.payload.nextChapterId)
      : null;
    if (nextChapter) {
      const nextBtnWrap = el('div');
      const nextBtn = mountButton(nextBtnWrap, {
        label: t('进入下一话：{title}', { title: nextChapter.title }),
        size: 'sm',
        onClick: () => {
          this.flushProgressNow();
          this.opts.onSelectChapter(nextChapter.id, 0);
        },
      });
      this.disposables.push(nextBtn);
      endCard.appendChild(nextBtnWrap);
    } else {
      endCard.appendChild(el('div', 'manga-card-title', t('已是最后一话')));
      const backBtnWrap = el('div');
      const backBtn = mountButton(backBtnWrap, {
        label: t('返回目录'),
        size: 'sm',
        variant: 'outline',
        onClick: () => {
          this.flushProgressNow();
          this.opts.onBack();
        },
      });
      this.disposables.push(backBtn);
      endCard.appendChild(backBtnWrap);
    }
    column.appendChild(endCard);

    // Click to toggle HUD (ignore clicks on interactive controls)
    scroller.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, a, input, select')) return;
      this.toggleHud();
    });

    scroller.addEventListener(
      'scroll',
      () => {
        if (this.scrollTrackRaf) return;
        this.scrollTrackRaf = requestAnimationFrame(() => {
          this.scrollTrackRaf = 0;
          this.syncStripCurrentPageFromScroll();
        });
      },
      { passive: true },
    );

    // Position at initial page and hydrate virtual window
    requestAnimationFrame(() => {
      if (this.disposed) return;
      this.scrollStripToPage(this.currentPage, this.currentScrollRatio);
      this.updateStripVirtualWindow();
    });
  }

  private scrollStripToPage(pageIndex: number, scrollRatio = 0): void {
    const scroller = this.stripScrollEl;
    const entry = this.stripSlots.get(pageIndex);
    if (!scroller || !entry) return;
    const top = entry.slot.offsetTop + Math.round(entry.slot.offsetHeight * Math.max(0, Math.min(0.95, scrollRatio)));
    scroller.scrollTop = Math.max(0, top);
  }

  private syncStripCurrentPageFromScroll(): void {
    const scroller = this.stripScrollEl;
    if (!scroller || this.payload.pages.length === 0) return;
    const probeY = scroller.scrollTop + Math.min(180, scroller.clientHeight * 0.28);

    // Binary search over ordered strip slots
    let lo = 0;
    let hi = this.payload.pages.length - 1;
    let found = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const entry = this.stripSlots.get(mid);
      if (!entry) break;
      if (entry.slot.offsetTop <= probeY) {
        found = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }

    const activeSlot = this.stripSlots.get(found)?.slot;
    if (activeSlot && activeSlot.offsetHeight > 0) {
      const offsetWithin = Math.max(0, scroller.scrollTop - activeSlot.offsetTop);
      this.currentScrollRatio = Math.max(0, Math.min(0.99, offsetWithin / activeSlot.offsetHeight));
    }

    if (found !== this.currentPage) {
      this.currentPage = found;
      this.updateHudMeta();
      this.updateStripVirtualWindow();
      this.scheduleProgressSave(false);
    } else {
      this.scheduleProgressSave(false);
    }
  }

  private updateStripVirtualWindow(): void {
    const total = this.payload.pages.length;
    const radius = this.isPhone ? 3 : 4;
    const win = computeVirtualWindow(this.currentPage, total, radius);
    const quality = this.effectiveQuality();
    const token = this.renderToken;

    // 1. Evict images outside virtual window
    for (const [idx, item] of this.stripSlots.entries()) {
      if (idx < win.start || idx > win.end) {
        if (item.img) {
          item.img.remove();
          item.img = null;
        }
        if (item.cacheKey) {
          this.client.releasePageUrl(item.cacheKey);
          item.cacheKey = null;
        }
        item.loading = false;
        item.slot.classList.remove('has-image', 'has-error');
      }
    }

    // 2. Load pages inside window ordered by distance from currentPage
    const indices: number[] = [];
    for (let i = win.start; i <= win.end; i += 1) {
      indices.push(i);
    }
    indices.sort((a, b) => Math.abs(a - this.currentPage) - Math.abs(b - this.currentPage));

    for (const idx of indices) {
      const item = this.stripSlots.get(idx);
      const meta = this.payload.pages[idx];
      if (!item || !meta || item.img || item.loading) continue;

      item.loading = true;
      const dist = Math.abs(idx - this.currentPage);
      const priority = dist === 0 ? 0 : dist <= 2 ? 1 : 3;

      void this.client
        .loadPage(this.payload.chapter.id, idx, quality, meta.mime, priority)
        .then((asset) => {
          if (this.disposed || token !== this.renderToken) return;
          item.loading = false;
          // Re-check if still inside window
          const liveWin = computeVirtualWindow(this.currentPage, total, radius);
          if (idx < liveWin.start || idx > liveWin.end) {
            this.client.releasePageUrl(asset.cacheKey);
            return;
          }
          this.mountStripImage(idx, item, asset);
          if (idx === this.currentPage) {
            this.lastTransferBadge = `${shortMimeLabel(asset.mime)} · ${formatBytes(asset.byteLength)}`;
            this.updateHudMeta();
          }
        })
        .catch((err: unknown) => {
          item.loading = false;
          if (this.disposed || token !== this.renderToken) return;
          if (err instanceof ClientApiError && err.code === 'CANCELLED') return;
          this.mountStripError(idx, item, err instanceof Error ? err.message : t('加载失败'));
        });
    }

    // 3. Preload slightly ahead
    const preloadAhead = this.globalPrefs.preloadCount;
    for (let offset = 1; offset <= preloadAhead; offset += 1) {
      const target = win.end + offset;
      const meta = this.payload.pages[target];
      if (meta) {
        this.client.preloadPage(this.payload.chapter.id, target, quality, meta.mime, 3);
      }
    }
  }

  private mountStripImage(
    idx: number,
    item: { slot: HTMLElement; img: HTMLImageElement | null; cacheKey: string | null },
    asset: LoadedImageAsset,
  ): void {
    const img = el('img', 'manga-strip-img');
    img.alt = `Page ${idx + 1}`;
    img.decoding = 'async';
    img.src = asset.url;
    img.addEventListener('load', () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        item.slot.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
      }
    });
    item.slot.replaceChildren(img);
    item.slot.classList.add('has-image');
    item.slot.classList.remove('has-error');
    item.img = img;
    item.cacheKey = asset.cacheKey;
  }

  private mountStripError(
    idx: number,
    item: { slot: HTMLElement; loading: boolean },
    message: string,
  ): void {
    item.slot.classList.add('has-error');
    const box = el('div', 'manga-page-error');
    box.appendChild(el('div', '', `${t('加载失败')} (P${idx + 1}): ${message}`));
    const retry = el('button', 'manga-hud-btn', t('重试'));
    retry.type = 'button';
    retry.addEventListener('click', (e) => {
      e.stopPropagation();
      item.slot.replaceChildren(el('span', 'manga-slot-num', `${idx + 1}`));
      item.slot.classList.remove('has-error');
      this.updateStripVirtualWindow();
    });
    box.appendChild(retry);
    item.slot.replaceChildren(box);
  }

  // ---- PAGED MODE ----

  private currentSpreadGroups(): SpreadGroup[] {
    return buildSpreadGroups(this.payload.pages, this.effectiveSpread());
  }

  private mountPagedMode(stage: HTMLElement): void {
    const paged = el('div', `manga-paged-stage fit-${this.effectiveFit()}${this.zoomed ? ' is-zoomed' : ''}`);
    this.pagedStageEl = paged;
    stage.appendChild(paged);

    // Touch swipe & tap gestures
    paged.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return;
        this.touchStartX = e.touches[0].clientX;
        this.touchStartY = e.touches[0].clientY;
        this.touchMoved = false;
      },
      { passive: true },
    );

    paged.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length !== 1) return;
        const dx = Math.abs(e.touches[0].clientX - this.touchStartX);
        const dy = Math.abs(e.touches[0].clientY - this.touchStartY);
        if (dx > 12 || dy > 12) this.touchMoved = true;
      },
      { passive: true },
    );

    paged.addEventListener('touchend', (e) => {
      if (this.zoomed || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - this.touchStartX;
      const dy = e.changedTouches[0].clientY - this.touchStartY;
      if (Math.abs(dx) > Math.abs(dy) * 1.25) {
        const swipe = resolveSwipeAction(dx, this.effectiveDirection(), 48);
        if (swipe === 'next') {
          this.stepPaged(1);
          return;
        }
        if (swipe === 'prev') {
          this.stepPaged(-1);
          return;
        }
      }
    });

    paged.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, a, input, select')) return;
      if (this.touchMoved) {
        this.touchMoved = false;
        return;
      }

      const now = Date.now();
      if (now - this.lastTapTime < 280) {
        this.lastTapTime = 0;
        this.zoomed = !this.zoomed;
        this.renderShell();
        return;
      }
      this.lastTapTime = now;

      if (this.zoomed) {
        this.toggleHud();
        return;
      }

      const rect = paged.getBoundingClientRect();
      const normalizedX = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0.5;
      const action = resolveTapZoneAction(normalizedX, this.effectiveDirection());
      if (action === 'next') this.stepPaged(1);
      else if (action === 'prev') this.stepPaged(-1);
      else this.toggleHud();
    });

    this.renderPagedView();
  }

  private renderPagedView(): void {
    const stage = this.pagedStageEl;
    if (!stage || this.disposed) return;

    const token = ++this.renderToken;
    this.client.cancelPendingPages();
    this.client.revokeAllPageUrls();
    stage.replaceChildren();

    const groups = this.currentSpreadGroups();
    if (groups.length === 0) return;

    const groupIdx = findSpreadGroupIndex(groups, this.currentPage);
    const group = groups[groupIdx];
    const ordered = orderedSpreadPages(group.pageIndices, this.effectiveDirection());
    const quality = this.effectiveQuality();

    const frame = el('div', `manga-paged-frame${ordered.length > 1 ? ' is-spread' : ''}`);
    stage.appendChild(frame);

    let totalBytes = 0;
    let lastMime = '';

    for (const pageIdx of ordered) {
      const meta = this.payload.pages[pageIdx];
      if (!meta) continue;
      const holder = el('div', 'manga-paged-item');
      holder.appendChild(el('div', 'manga-page-loading', `${pageIdx + 1} / ${this.payload.pages.length}`));
      frame.appendChild(holder);

      void this.client
        .loadPage(this.payload.chapter.id, pageIdx, quality, meta.mime, 0)
        .then((asset) => {
          if (this.disposed || token !== this.renderToken) return;
          const img = el('img', 'manga-paged-img');
          img.alt = `Page ${pageIdx + 1}`;
          img.decoding = 'async';
          img.src = asset.url;
          holder.replaceChildren(img);

          totalBytes += asset.byteLength;
          lastMime = asset.mime;
          this.lastTransferBadge = `${shortMimeLabel(lastMime)} · ${formatBytes(totalBytes)}`;
          this.updateHudMeta();
        })
        .catch((err: unknown) => {
          if (this.disposed || token !== this.renderToken) return;
          if (err instanceof ClientApiError && err.code === 'CANCELLED') return;
          const errBox = el('div', 'manga-page-error');
          errBox.appendChild(
            el('div', '', `${t('加载失败')}: ${err instanceof Error ? err.message : t('未知错误')}`),
          );
          const retry = el('button', 'manga-hud-btn', t('重试'));
          retry.type = 'button';
          retry.addEventListener('click', (e) => {
            e.stopPropagation();
            this.renderPagedView();
          });
          errBox.appendChild(retry);
          holder.replaceChildren(errBox);
        });
    }

    // Subtle tap zone hint on first page when HUD is visible
    if (this.hudVisible && !this.zoomed) {
      const hint = el(
        'div',
        'manga-tap-hint',
        this.effectiveDirection() === 'rtl'
          ? t('点左区下一页 · 点中区显隐栏 · 点右区上一页')
          : t('点左区上一页 · 点中区显隐栏 · 点右区下一页'),
      );
      stage.appendChild(hint);
    }

    // Preload next 2 pages (P1) and prev 1 page (P3)
    const maxPageInGroup = Math.max(...group.pageIndices);
    const minPageInGroup = Math.min(...group.pageIndices);
    const preloadCount = Math.max(1, this.globalPrefs.preloadCount);
    for (let i = 1; i <= preloadCount; i += 1) {
      const nextMeta = this.payload.pages[maxPageInGroup + i];
      if (nextMeta) {
        this.client.preloadPage(this.payload.chapter.id, nextMeta.index, quality, nextMeta.mime, 1);
      }
    }
    const prevMeta = this.payload.pages[minPageInGroup - 1];
    if (prevMeta) {
      this.client.preloadPage(this.payload.chapter.id, prevMeta.index, quality, prevMeta.mime, 3);
    }

    this.updateHudMeta();
  }

  private stepPaged(deltaGroups: -1 | 1): void {
    const groups = this.currentSpreadGroups();
    if (groups.length === 0) return;
    const currentGroup = findSpreadGroupIndex(groups, this.currentPage);
    const nextGroup = currentGroup + deltaGroups;

    if (nextGroup < 0) {
      if (this.payload.prevChapterId) {
        this.flushProgressNow();
        this.opts.onSelectChapter(this.payload.prevChapterId, 0);
      }
      return;
    }
    if (nextGroup >= groups.length) {
      if (this.payload.nextChapterId) {
        this.flushProgressNow();
        this.opts.onSelectChapter(this.payload.nextChapterId, 0);
      } else {
        this.setHudVisible(true);
      }
      return;
    }

    this.currentPage = groups[nextGroup].pageIndices[0];
    this.currentScrollRatio = 0;
    this.renderPagedView();
    this.scheduleProgressSave(false);
  }

  private jumpToPage(targetIndex: number, immediateSave: boolean): void {
    const maxIdx = Math.max(0, this.payload.pages.length - 1);
    const clamped = Math.max(0, Math.min(maxIdx, targetIndex));
    this.currentPage = clamped;
    this.currentScrollRatio = 0;
    this.updateHudMeta();

    if (this.effectiveMode() === 'strip') {
      this.scrollStripToPage(clamped, 0);
      this.updateStripVirtualWindow();
    } else {
      this.renderPagedView();
    }
    this.scheduleProgressSave(immediateSave);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (this.disposed) return;
    if (event.isComposing || event.keyCode === 229) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }
    if (event.key === 'h' || event.key === 'H') {
      event.preventDefault();
      this.setCurtainActive(!this.curtainActive);
      return;
    }
    if (this.curtainActive) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.setCurtainActive(false);
      }
      return;
    }
    if (event.key === 'Escape' && this.immersive) {
      event.preventDefault();
      void this.exitImmersive();
      return;
    }
    const action = resolveKeyAction(event.key, this.effectiveDirection());
    if (action === 'none') return;

    if (action === 'toggle-fullscreen') {
      event.preventDefault();
      void this.toggleFullscreen();
      return;
    }
    if (action === 'toggle-ui') {
      event.preventDefault();
      this.toggleHud();
      return;
    }
    if (action === 'prev-chapter' && this.payload.prevChapterId) {
      event.preventDefault();
      this.flushProgressNow();
      this.opts.onSelectChapter(this.payload.prevChapterId, 0);
      return;
    }
    if (action === 'next-chapter' && this.payload.nextChapterId) {
      event.preventDefault();
      this.flushProgressNow();
      this.opts.onSelectChapter(this.payload.nextChapterId, 0);
      return;
    }

    if (this.effectiveMode() === 'paged') {
      if (action === 'next') {
        event.preventDefault();
        this.stepPaged(1);
      } else if (action === 'prev') {
        event.preventDefault();
        this.stepPaged(-1);
      }
    }
  }

  // ---- DRAWERS ----

  private renderDrawer(): void {
    if (!this.drawerHostEl) return;
    this.drawerHostEl.replaceChildren();
    if (this.activeDrawer === 'none') return;

    const backdrop = el('div', 'manga-drawer-backdrop');
    backdrop.addEventListener('click', () => {
      this.activeDrawer = 'none';
      this.renderDrawer();
    });
    this.drawerHostEl.appendChild(backdrop);

    const sheet = el('aside', 'manga-drawer-sheet');
    const head = el('div', 'manga-drawer-head');
    head.appendChild(
      el('strong', '', this.activeDrawer === 'chapters' ? t('章节目录') : t('设置')),
    );
    const closeBtn = el('button', 'manga-hud-btn', t('关闭'));
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => {
      this.activeDrawer = 'none';
      this.renderDrawer();
    });
    head.appendChild(closeBtn);
    sheet.appendChild(head);

    const body = el('div', 'manga-drawer-body');
    if (this.activeDrawer === 'chapters') {
      this.renderChaptersDrawer(body);
    } else {
      this.renderSettingsDrawer(body);
    }
    sheet.appendChild(body);
    this.drawerHostEl.appendChild(sheet);
  }

  private renderChaptersDrawer(body: HTMLElement): void {
    const list = el('div', 'manga-drawer-list');
    for (const ch of this.chapters) {
      const isCurrent = ch.id === this.payload.chapter.id;
      const item = el('button', `manga-drawer-chapter${isCurrent ? ' is-current' : ''}`);
      item.type = 'button';
      item.appendChild(el('span', 'manga-ellipsis', ch.title));
      item.appendChild(el('span', 'ext-muted', ch.format.toUpperCase()));
      item.addEventListener('click', () => {
        this.activeDrawer = 'none';
        if (!isCurrent) {
          this.flushProgressNow();
          this.opts.onSelectChapter(ch.id, ch.lastPageIndex ?? 0);
        } else {
          this.renderDrawer();
        }
      });
      list.appendChild(item);
    }
    body.appendChild(list);
  }

  private renderSettingsDrawer(body: HTMLElement): void {
    // 1. Device-scoped Tailscale Quality preset
    const qualWrap = el('div', 'manga-setting-group');
    const qualSelect = mountSelect(qualWrap, {
      label: t('画质（本设备）'),
      value: this.effectiveQuality(),
      options: [
        { id: 'saver', label: t('省流 1080w') },
        { id: 'balanced', label: t('均衡 1600w') },
        { id: 'original', label: t('原图') },
      ],
      onChange: (val) => {
        const next = val as QualityPreset;
        qualSelect.update({ value: next });
        this.devicePrefs = { ...this.devicePrefs, quality: next };
        void this.opts.onUpdateDevicePrefs({ quality: next });
        this.renderShell();
      },
    });
    this.disposables.push(qualSelect);
    qualWrap.appendChild(
      el('p', 'ext-muted', t('Tailscale 手机推荐省流档，仅按本设备独立记忆，不影响电脑画质。')),
    );
    body.appendChild(qualWrap);

    // 2. Book reading mode
    const modeWrap = el('div', 'manga-setting-group');
    const modeSelect = mountSelect(modeWrap, {
      label: t('阅读模式（本书）'),
      value: this.effectiveMode(),
      options: [
        { id: 'strip', label: t('条漫竖滑') },
        { id: 'paged', label: t('页漫翻页') },
      ],
      onChange: (val) => {
        const next = val as ReadingMode;
        modeSelect.update({ value: next });
        this.bookPrefs = { ...this.bookPrefs, readingMode: next };
        this.zoomed = false;
        void this.opts.onUpdateBookPrefs({ readingMode: next });
        this.renderShell();
      },
    });
    this.disposables.push(modeSelect);
    body.appendChild(modeWrap);

    // 3. Paged-specific options
    if (this.effectiveMode() === 'paged') {
      const dirWrap = el('div', 'manga-setting-group');
      const dirSelect = mountSelect(dirWrap, {
        label: t('翻页方向（页漫）'),
        value: this.effectiveDirection(),
        options: [
          { id: 'rtl', label: t('从右到左 (日漫)') },
          { id: 'ltr', label: t('从左到右') },
        ],
        onChange: (val) => {
          const next = val as ReadingDirection;
          dirSelect.update({ value: next });
          this.bookPrefs = { ...this.bookPrefs, readingDirection: next };
          void this.opts.onUpdateBookPrefs({ readingDirection: next });
          this.renderPagedView();
        },
      });
      this.disposables.push(dirSelect);
      body.appendChild(dirWrap);

      const fitWrap = el('div', 'manga-setting-group');
      const fitSelect = mountSelect(fitWrap, {
        label: t('画面适应'),
        value: this.effectiveFit(),
        options: [
          { id: 'width', label: t('适应宽度') },
          { id: 'height', label: t('适应高度') },
          { id: 'contain', label: t('完整显示') },
        ],
        onChange: (val) => {
          const next = val as FitMode;
          fitSelect.update({ value: next });
          this.bookPrefs = { ...this.bookPrefs, fitMode: next };
          void this.opts.onUpdateBookPrefs({ fitMode: next });
          this.renderShell();
        },
      });
      this.disposables.push(fitSelect);
      body.appendChild(fitWrap);

      if (!this.isPhone && this.isPageSurface) {
        const spreadWrap = el('div', 'manga-setting-group');
        const spreadSwitch = mountSwitch(spreadWrap, {
          label: t('双页跨页（宽屏）'),
          checked: this.bookPrefs.spreadMode ?? this.devicePrefs.spreadMode ?? false,
          onChange: (checked) => {
            spreadSwitch.update({ checked });
            this.bookPrefs = { ...this.bookPrefs, spreadMode: checked };
            void this.opts.onUpdateBookPrefs({ spreadMode: checked });
            this.renderPagedView();
          },
        });
        this.disposables.push(spreadSwitch);
        body.appendChild(spreadWrap);
      }
    } else if (this.isPageSurface) {
      // Strip width slider in full-screen page mode
      const widthGroup = el('div', 'manga-setting-group');
      const curPct = this.effectiveStripWidthPct();
      const lbl = el('div', 'manga-setting-label', `${t('条漫宽度')} (${curPct}%)`);
      widthGroup.appendChild(lbl);
      const range = document.createElement('input');
      range.type = 'range';
      range.min = '55';
      range.max = '100';
      range.step = '5';
      range.value = String(curPct);
      range.className = 'manga-page-slider';
      range.addEventListener('input', () => {
        const next = Number(range.value);
        lbl.textContent = `${t('条漫宽度')} (${next}%)`;
        this.devicePrefs = { ...this.devicePrefs, stripMaxWidthPct: next };
        const col = this.root.querySelector<HTMLElement>('.manga-strip-column');
        if (col) {
          col.style.maxWidth = next < 100 ? `${Math.round((next / 100) * 1120)}px` : '';
        }
      });
      range.addEventListener('change', () => {
        void this.opts.onUpdateDevicePrefs({ stripMaxWidthPct: Number(range.value) });
      });
      widthGroup.appendChild(range);
      body.appendChild(widthGroup);
    }

    // 4. Dark canvas toggle
    const darkWrap = el('div', 'manga-setting-group');
    const darkSwitch = mountSwitch(darkWrap, {
      label: t('暗色阅读背景'),
      checked: this.effectiveDarkCanvas(),
      onChange: (checked) => {
        darkSwitch.update({ checked });
        this.devicePrefs = { ...this.devicePrefs, darkCanvas: checked };
        void this.opts.onUpdateDevicePrefs({ darkCanvas: checked });
        void this.opts.onUpdateGlobalPrefs({ darkCanvas: checked });
        this.hudRootEl?.classList.toggle('is-dark-canvas', checked);
      },
    });
    this.disposables.push(darkSwitch);
    body.appendChild(darkWrap);
  }

  // ---- PROGRESS PERSISTENCE ----

  private scheduleProgressSave(immediate: boolean): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (immediate) {
      void this.persistProgress();
      return;
    }
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      void this.persistProgress();
    }, 800);
  }

  private async persistProgress(): Promise<void> {
    if (this.payload.pages.length === 0) return;
    const now = Date.now();
    try {
      const res = await this.client.saveProgress({
        bookId: this.payload.bookId,
        chapterId: this.payload.chapter.id,
        position: {
          kind: 'pages',
          pageIndex: this.currentPage,
          totalPages: this.payload.pages.length,
          scrollRatio:
            this.effectiveMode() === 'strip'
              ? Math.round(this.currentScrollRatio * 1000) / 1000
              : 0,
        },
        updatedAt: now,
      });
      this.payload.progress = res.progress;
      this.opts.onProgressSaved(res.progress);
      if (!res.accepted && res.progress.position.kind === 'pages') {
        this.remoteSyncNotice = {
          chapterId: res.progress.chapterId,
          chapterTitle: res.progress.chapterTitle,
          pageIndex: res.progress.position.pageIndex,
        };
        this.renderSyncBanner();
      }
    } catch {
      // Ignore transient network drops during auto-save; next page turn retries
    }
  }
}
