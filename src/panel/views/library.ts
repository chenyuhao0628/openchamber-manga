import {
  mountBanner,
  mountButton,
  mountEmpty,
  mountSearchField,
  mountSelect,
  mountSwitch,
  mountTextField,
} from '@openchamber/sdk/ui';
import { formatBytes } from '../../shared/mime.ts';
import type {
  BookSummary,
  BootstrapPayload,
  BrowseDirPayload,
  ChapterFormat,
  GlobalPreferences,
  PrivacyStyle,
  RootPreviewPayload,
} from '../../shared/types.ts';
import type { MangaClient } from '../client.ts';
import { t } from '../i18n.ts';
import {
  applyLoadedCoverWithPrivacy,
  coverPrivacyClass,
  maskDisplayTitle,
  shouldSkipCoverFetch,
} from '../privacy.ts';
import {
  countBooksByFormat,
  filterAndSortBooks,
  type FilteredBookMatch,
  type FormatFilter,
  type SortKey,
} from '../library-filter.ts';

type Disposable = { dispose: () => void };

export interface LibraryViewCallbacks {
  isPageSurface?: boolean;
  onExitPage?: () => void;
  onOpenBook: (book: BookSummary) => void;
  onContinueBook: (book: BookSummary) => void;
  onToggleFavorite: (book: BookSummary) => void;
  onExcludeBook: (book: BookSummary) => Promise<void>;
  onUpdateGlobalPrefs: (patch: Partial<GlobalPreferences>) => Promise<void>;
  onRefresh: () => Promise<void>;
  onBootstrapReplaced: (next: BootstrapPayload) => void;
  onToast: (kind: 'info' | 'success' | 'error', message: string) => void;
}

const FORMAT_LABELS: Record<ChapterFormat, string> = {
  folder: 'DIR',
  cbz: 'CBZ',
  cbr: 'CBR',
  pdf: 'PDF',
};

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

export class LibraryView {
  readonly root: HTMLElement;
  private readonly client: MangaClient;
  private readonly callbacks: LibraryViewCallbacks;
  private data: BootstrapPayload;
  private isPageSurface: boolean;

  private searchQuery = '';
  private favoritesOnly = false;
  private formatFilter: FormatFilter = 'all';
  private subdirectoryKey = '';
  private sortBy: SortKey = 'recent';
  private showSettings = false;
  private refreshing = false;

  // Settings/add-root state preserved across re-renders
  private pathDraft = '';
  private labelDraft = '';
  private addingRoot = false;
  private previewLoading = false;
  private previewState: RootPreviewPayload | null = null;
  private previewSelected = new Set<string>();
  private confirmingExcludeBookId: string | null = null;
  private confirmingRemoveId: string | null = null;
  private clearingCache = false;
  private browserState: BrowseDirPayload | null = null;
  private browserLoading = false;
  private browserError: string | null = null;
  private settingsError: string | null = null;
  private settingsNotice: string | null = null;

  private disposables: Disposable[] = [];
  private coverObserver: IntersectionObserver | null = null;
  private disposed = false;

  constructor(
    container: HTMLElement,
    client: MangaClient,
    initialData: BootstrapPayload,
    callbacks: LibraryViewCallbacks,
  ) {
    this.root = container;
    this.client = client;
    this.data = initialData;
    this.callbacks = callbacks;
    this.isPageSurface = callbacks.isPageSurface ?? false;
    this.render();
  }

  setPageSurface(next: boolean): void {
    if (this.isPageSurface === next) return;
    this.isPageSurface = next;
    this.render();
  }

  updateData(next: BootstrapPayload): void {
    this.data = next;
    this.render();
  }

  rerender(): void {
    this.render();
  }

  private clearDisposables(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables = [];
    if (this.coverObserver) {
      this.coverObserver.disconnect();
      this.coverObserver = null;
    }
  }

  dispose(): void {
    this.disposed = true;
    this.clearDisposables();
    this.root.replaceChildren();
  }

  private filteredMatches(): FilteredBookMatch[] {
    return filterAndSortBooks(this.data.books, {
      query: this.searchQuery,
      favoritesOnly: this.favoritesOnly,
      format: this.formatFilter,
      subdirectoryKey: this.subdirectoryKey,
      sortBy: this.sortBy,
    });
  }

  private hasActiveFilters(): boolean {
    return Boolean(
      this.searchQuery.trim() ||
        this.favoritesOnly ||
        this.formatFilter !== 'all' ||
        this.subdirectoryKey,
    );
  }

  private render(): void {
    if (this.disposed) return;
    this.clearDisposables();
    this.root.replaceChildren();

    const shell = el('div', 'manga-view manga-library');
    this.root.appendChild(shell);

    if (this.showSettings) {
      this.renderSettingsView(shell);
      return;
    }

    this.renderShelfView(shell);
  }

  private renderShelfView(shell: HTMLElement): void {
    // Header
    const header = el('header', 'manga-topbar');
    const titleWrap = el('div', 'manga-topbar-title');
    titleWrap.appendChild(el('h1', 'manga-h1', t('漫画书架')));
    header.appendChild(titleWrap);

    const actions = el('div', 'manga-topbar-actions');
    const privacyWrap = el('div');
    const privacyOn = this.data.preferences.privacyMode;
    const privacyBtn = mountButton(privacyWrap, {
      label: privacyOn ? `🔒 ${t('防窥中')}` : t('隐私'),
      size: 'sm',
      variant: privacyOn ? 'default' : 'ghost',
      onClick: () => {
        void this.callbacks.onUpdateGlobalPrefs({ privacyMode: !privacyOn });
      },
    });
    this.disposables.push(privacyBtn);
    actions.appendChild(privacyWrap);

    const refreshWrap = el('div');
    const refreshBtn = mountButton(refreshWrap, {
      label: this.refreshing ? t('刷新中…') : t('刷新'),
      size: 'sm',
      variant: 'ghost',
      disabled: this.refreshing,
      onClick: () => {
        if (this.refreshing) return;
        this.refreshing = true;
        this.render();
        void this.callbacks.onRefresh().finally(() => {
          this.refreshing = false;
          if (!this.disposed) this.render();
        });
      },
    });
    this.disposables.push(refreshBtn);
    actions.appendChild(refreshWrap);

    const settingsWrap = el('div');
    const settingsBtn = mountButton(settingsWrap, {
      label: t('书库设置'),
      size: 'sm',
      variant: 'outline',
      onClick: () => {
        this.showSettings = true;
        this.settingsError = null;
        this.render();
      },
    });
    this.disposables.push(settingsBtn);
    actions.appendChild(settingsWrap);

    if (this.isPageSurface && this.callbacks.onExitPage) {
      const exitWrap = el('div');
      const exitBtn = mountButton(exitWrap, {
        label: t('退出全屏'),
        size: 'sm',
        variant: 'ghost',
        onClick: () => {
          this.callbacks.onExitPage?.();
        },
      });
      this.disposables.push(exitBtn);
      actions.appendChild(exitWrap);
    }
    header.appendChild(actions);
    shell.appendChild(header);

    const body = el('div', 'manga-scroll-body');
    shell.appendChild(body);

    // Warnings (offline roots, unsupported formats, missing poppler)
    this.renderNotices(body);

    // Empty library onboarding
    if (this.data.roots.length === 0) {
      const emptyBox = el('div', 'manga-empty-wrap');
      const empty = mountEmpty(emptyBox, {
        title: t('还没有添加漫画目录'),
        body: t('添加宿主机上的漫画文件夹（支持图片目录、CBZ、CBR、PDF），电脑和手机均可直接阅读。'),
        action: {
          label: t('添加漫画目录'),
          onClick: () => {
            this.showSettings = true;
            this.settingsError = null;
            this.render();
          },
        },
      });
      this.disposables.push(empty);
      body.appendChild(emptyBox);
      return;
    }

    // Search & filter bar
    const controls = el('div', 'manga-shelf-controls');
    const searchSlot = el('div', 'manga-search-slot');
    const searchField = mountSearchField(searchSlot, {
      value: this.searchQuery,
      placeholder: t('搜索漫画名或路径…'),
      onChange: (val) => {
        this.searchQuery = val;
        searchField.update({ value: val });
        this.renderShelfGridOnly(gridHost);
      },
    });
    this.disposables.push(searchField);
    controls.appendChild(searchSlot);

    // Format filter bar (one-click PDF / CBZ / CBR / Folder matching)
    const fmtCounts = countBooksByFormat(this.data.books);
    const fmtRow = el('div', 'manga-format-bar');
    const fmtEntries: Array<{ id: FormatFilter; label: string; count: number }> = [
      { id: 'all', label: t('全部格式'), count: fmtCounts.all },
      { id: 'pdf', label: 'PDF', count: fmtCounts.pdf },
      { id: 'cbz', label: 'CBZ', count: fmtCounts.cbz },
      { id: 'cbr', label: 'CBR', count: fmtCounts.cbr },
      { id: 'folder', label: t('图片目录'), count: fmtCounts.folder },
    ];
    for (const item of fmtEntries) {
      if (item.id !== 'all' && item.id !== 'pdf' && item.count === 0) continue;
      const chip = el(
        'button',
        `manga-fmt-chip${this.formatFilter === item.id ? ' is-active' : ''}`,
        `${item.label} (${item.count})`,
      );
      chip.type = 'button';
      chip.addEventListener('click', () => {
        this.formatFilter = item.id;
        this.render();
      });
      fmtRow.appendChild(chip);
    }
    controls.appendChild(fmtRow);

    // Unified aligned filter row: Subdirectory + Favorites (left) · Sort (flush right)
    const filterRow = el('div', 'manga-filter-row');
    const filterLeft = el('div', 'manga-filter-left');

    if (this.data.subdirectories && this.data.subdirectories.length > 0) {
      const subSlot = el('div', 'manga-subdir-slot');
      const multipleRoots = this.data.roots.length > 1;
      const subOptions = [
        { id: '', label: `${t('全部目录')} (${this.data.books.length})` },
        ...this.data.subdirectories.map((sub) => {
          const dirName = sub.path
            ? multipleRoots
              ? `${sub.rootLabel}/${sub.path}`
              : sub.path
            : multipleRoots
              ? `${sub.rootLabel} (${t('根目录')})`
              : t('根目录');
          const hint = sub.pdfCount > 0 ? `${sub.bookCount} · ${sub.pdfCount} PDF` : String(sub.bookCount);
          return { id: sub.key, label: `📁 ${dirName}`, hint };
        }),
      ];
      const validKey = subOptions.some((o) => o.id === this.subdirectoryKey)
        ? this.subdirectoryKey
        : '';
      this.subdirectoryKey = validKey;
      const subSelect = mountSelect(subSlot, {
        value: this.subdirectoryKey,
        options: subOptions,
        searchable: true,
        searchPlaceholder: t('按子目录查找…'),
        onChange: (val) => {
          this.subdirectoryKey = val;
          subSelect.update({ value: val });
          this.render();
        },
      });
      this.disposables.push(subSelect);
      filterLeft.appendChild(subSlot);
    }

    const favWrap = el('div', 'manga-fav-filter-slot');
    const favBtn = mountButton(favWrap, {
      label: this.favoritesOnly ? `★ ${t('收藏')}` : t('全部'),
      size: 'sm',
      variant: this.favoritesOnly ? 'default' : 'outline',
      onClick: () => {
        this.favoritesOnly = !this.favoritesOnly;
        this.render();
      },
    });
    this.disposables.push(favBtn);
    filterLeft.appendChild(favWrap);
    filterRow.appendChild(filterLeft);

    const sortSlot = el('div', 'manga-sort-slot');
    const sortSelect = mountSelect(sortSlot, {
      value: this.sortBy,
      options: [
        { id: 'recent', label: t('最近阅读') },
        { id: 'title', label: t('名称') },
        { id: 'updated', label: t('最近更新') },
      ],
      onChange: (val) => {
        this.sortBy = val as SortKey;
        sortSelect.update({ value: val });
        this.renderShelfGridOnly(gridHost);
      },
    });
    this.disposables.push(sortSelect);
    filterRow.appendChild(sortSlot);
    controls.appendChild(filterRow);
    body.appendChild(controls);

    // Continue reading strip (hidden when filtering/searching)
    if (this.data.recent.length > 0 && !this.hasActiveFilters()) {
      const recentSection = el('section', 'manga-section');
      recentSection.appendChild(el('h2', 'manga-section-title', t('继续阅读')));
      const recentList = el('div', 'manga-recent-list');
      for (const book of this.data.recent.slice(0, 3)) {
        recentList.appendChild(this.createRecentCard(book));
      }
      recentSection.appendChild(recentList);
      body.appendChild(recentSection);
    }

    // Main comic grid
    const gridSection = el('section', 'manga-section');
    gridSection.appendChild(el('h2', 'manga-section-title', t('全部漫画')));
    const gridHost = el('div');
    gridSection.appendChild(gridHost);
    body.appendChild(gridSection);

    this.renderShelfGridOnly(gridHost);
  }

  private renderNotices(container: HTMLElement): void {
    const notices = el('div', 'manga-notices');
    let hasNotice = false;

    for (const warning of this.data.warnings) {
      hasNotice = true;
      const host = el('div');
      const banner = mountBanner(host, {
        tone: 'warning',
        title: warning.message,
      });
      this.disposables.push(banner);
      notices.appendChild(host);
    }

    if (
      !this.data.capabilities.pdf &&
      this.data.books.some((b) => b.formats.includes('pdf'))
    ) {
      hasNotice = true;
      const host = el('div');
      const banner = mountBanner(host, {
        tone: 'warning',
        title: t('未检测到 Poppler（pdfinfo/pdftoppm），PDF 漫画需在宿主机安装 poppler 后阅读'),
      });
      this.disposables.push(banner);
      notices.appendChild(host);
    }

    if (this.data.unsupportedCount > 0) {
      hasNotice = true;
      const note = el(
        'p',
        'ext-notice',
        t('检测到 {count} 个暂不支持的格式文件（如 .cb7 / .epub）', {
          count: this.data.unsupportedCount,
        }),
      );
      notices.appendChild(note);
    }

    if (hasNotice) {
      container.appendChild(notices);
    }
  }

  private ensureCoverObserver(): IntersectionObserver {
    if (this.coverObserver) return this.coverObserver;
    this.coverObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const img = entry.target as HTMLImageElement;
          const bookId = img.dataset.bookId;
          const sig = img.dataset.coverSig;
          if (!bookId || !sig || img.dataset.loaded === '1') continue;
          img.dataset.loaded = '1';
          this.coverObserver?.unobserve(img);
          void this.client
            .loadCover(bookId, sig, 360)
            .then((asset) => {
              if (this.disposed || !img.isConnected) return;
              applyLoadedCoverWithPrivacy(
                img,
                asset.url,
                this.data.preferences.privacyMode,
                this.data.preferences.privacyStyle,
                () => !this.disposed,
              );
            })
            .catch(() => {
              img.dataset.loaded = 'err';
            });
        }
      },
      { rootMargin: '180px 0px' },
    );
    return this.coverObserver;
  }

  private displayBookTitle(title: string): string {
    const prefs = this.data.preferences;
    return maskDisplayTitle(title, prefs.privacyMode && prefs.privacyMaskTitle);
  }

  private attachLazyCover(book: BookSummary, className: string): HTMLElement {
    const prefs = this.data.preferences;
    const wrap = el('div', `${className}${coverPrivacyClass(prefs)}`);
    const displayTitle = this.displayBookTitle(book.title);
    const placeholderText =
      prefs.privacyMode && prefs.privacyStyle === 'solid'
        ? '🔒'
        : displayTitle.slice(0, 2);
    const placeholder = el('span', 'manga-cover-fallback', placeholderText);
    wrap.appendChild(placeholder);
    if (book.hasCover && !shouldSkipCoverFetch(prefs)) {
      const img = el('img', 'manga-cover-img');
      img.alt = displayTitle;
      img.decoding = 'async';
      img.dataset.bookId = book.id;
      img.dataset.coverSig = book.coverSignature;
      wrap.appendChild(img);
      this.ensureCoverObserver().observe(img);
    }
    return wrap;
  }

  private createRecentCard(book: BookSummary): HTMLElement {
    const card = el('button', 'manga-recent-card');
    card.type = 'button';
    card.addEventListener('click', () => this.callbacks.onContinueBook(book));

    card.appendChild(this.attachLazyCover(book, 'manga-recent-thumb'));

    const info = el('div', 'manga-recent-info');
    info.appendChild(el('div', 'manga-card-title', this.displayBookTitle(book.title)));
    const prog = book.progress;
    const subParts: string[] = [];
    if (prog?.chapterTitle && prog.chapterTitle !== book.title) {
      subParts.push(this.displayBookTitle(prog.chapterTitle));
    }
    if (prog?.position.kind === 'pages' && prog.position.totalPages > 0) {
      subParts.push(
        t('第 {page}/{total} 页', {
          page: prog.position.pageIndex + 1,
          total: prog.position.totalPages,
        }),
      );
    }
    info.appendChild(el('div', 'manga-card-sub', subParts.join(' · ') || t('继续阅读')));

    if (prog?.position.kind === 'pages' && prog.position.totalPages > 0) {
      const pct = Math.min(
        100,
        Math.round(((prog.position.pageIndex + 1) / prog.position.totalPages) * 100),
      );
      const track = el('div', 'manga-progress-track');
      const bar = el('div', 'manga-progress-fill');
      bar.style.width = `${pct}%`;
      track.appendChild(bar);
      info.appendChild(track);
    }

    card.appendChild(info);
    return card;
  }

  private renderShelfGridOnly(host: HTMLElement): void {
    host.replaceChildren();
    const matches = this.filteredMatches();
    if (matches.length === 0) {
      const box = el('div', 'manga-empty-wrap');
      const empty = mountEmpty(box, {
        title: t('没有匹配的漫画'),
        action: this.hasActiveFilters()
          ? {
              label: t('清除筛选'),
              onClick: () => {
                this.searchQuery = '';
                this.favoritesOnly = false;
                this.formatFilter = 'all';
                this.subdirectoryKey = '';
                this.render();
              },
            }
          : undefined,
      });
      this.disposables.push(empty);
      host.appendChild(box);
      return;
    }

    const grid = el('div', 'manga-book-grid');
    for (const match of matches) {
      grid.appendChild(this.createBookCard(match.book, match.matchedChapterTitle));
    }
    host.appendChild(grid);
  }

  private createBookCard(book: BookSummary, matchedChapterTitle: string | null): HTMLElement {
    const card = el('div', 'manga-book-card');

    const openBtn = el('button', 'manga-book-open');
    openBtn.type = 'button';
    openBtn.addEventListener('click', () => this.callbacks.onOpenBook(book));

    const coverBox = this.attachLazyCover(book, 'manga-book-cover');
    const badgeRow = el('div', 'manga-cover-badges');
    for (const fmt of book.formats.slice(0, 2)) {
      badgeRow.appendChild(el('span', 'manga-format-pill', FORMAT_LABELS[fmt]));
    }
    coverBox.appendChild(badgeRow);

    if (book.progress?.position.kind === 'pages' && book.progress.position.totalPages > 0) {
      const pct = Math.min(
        100,
        Math.round(
          ((book.progress.position.pageIndex + 1) / book.progress.position.totalPages) * 100,
        ),
      );
      const barWrap = el('div', 'manga-cover-progress');
      const fill = el('div', 'manga-cover-progress-fill');
      fill.style.width = `${pct}%`;
      barWrap.appendChild(fill);
      coverBox.appendChild(barWrap);
    }

    openBtn.appendChild(coverBox);

    const meta = el('div', 'manga-book-meta');
    meta.appendChild(el('div', 'manga-card-title', this.displayBookTitle(book.title)));
    const sub =
      book.chapterCount > 1
        ? t('{count} 话', { count: book.chapterCount })
        : book.pageCount !== null
          ? t('{count} 页', { count: book.pageCount })
          : FORMAT_LABELS[book.formats[0] ?? 'folder'];
    meta.appendChild(el('div', 'manga-card-sub', sub));
    if (book.folderPath) {
      meta.appendChild(el('div', 'manga-card-folder', `📁 ${book.folderPath}`));
    }
    if (matchedChapterTitle) {
      meta.appendChild(
        el('div', 'manga-card-match', t('匹配：{name}', { name: matchedChapterTitle })),
      );
    }
    openBtn.appendChild(meta);
    card.appendChild(openBtn);

    const cardTools = el('div', 'manga-card-corner-tools');
    const favBtn = el('button', `manga-fav-btn${book.favorite ? ' is-fav' : ''}`, book.favorite ? '★' : '☆');
    favBtn.type = 'button';
    favBtn.setAttribute('aria-label', t('收藏'));
    favBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      this.callbacks.onToggleFavorite(book);
    });
    cardTools.appendChild(favBtn);

    const removeBtn = el('button', 'manga-remove-card-btn', '×');
    removeBtn.type = 'button';
    removeBtn.setAttribute('aria-label', t('移出书架'));
    removeBtn.title = t('移出书架');
    removeBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      this.confirmingExcludeBookId =
        this.confirmingExcludeBookId === book.id ? null : book.id;
      this.render();
    });
    cardTools.appendChild(removeBtn);
    card.appendChild(cardTools);

    if (this.confirmingExcludeBookId === book.id) {
      const confirmBar = el('div', 'manga-card-confirm');
      confirmBar.appendChild(el('span', 'manga-card-confirm-label', t('移出书架？')));
      const btnRow = el('div', 'manga-card-confirm-btns');
      const okBtn = el('button', 'manga-mini-btn is-danger', t('确认移出'));
      okBtn.type = 'button';
      okBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.confirmingExcludeBookId = null;
        void this.callbacks.onExcludeBook(book);
      });
      const cancelBtn = el('button', 'manga-mini-btn', t('取消'));
      cancelBtn.type = 'button';
      cancelBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.confirmingExcludeBookId = null;
        this.render();
      });
      btnRow.appendChild(okBtn);
      btnRow.appendChild(cancelBtn);
      confirmBar.appendChild(btnRow);
      card.appendChild(confirmBar);
    }

    return card;
  }

  private renderSettingsView(shell: HTMLElement): void {
    const header = el('header', 'manga-topbar');
    const backWrap = el('div');
    const backBtn = mountButton(backWrap, {
      label: `← ${t('返回')}`,
      size: 'sm',
      variant: 'ghost',
      onClick: () => {
        this.showSettings = false;
        this.browserState = null;
        this.confirmingRemoveId = null;
        this.render();
      },
    });
    this.disposables.push(backBtn);
    header.appendChild(backWrap);
    header.appendChild(el('h1', 'manga-h1', t('书库与缓存管理')));
    shell.appendChild(header);

    const body = el('div', 'manga-scroll-body manga-settings-body');
    shell.appendChild(body);

    if (this.settingsError) {
      const errWrap = el('div');
      const banner = mountBanner(errWrap, { tone: 'error', title: this.settingsError });
      this.disposables.push(banner);
      body.appendChild(errWrap);
    }
    if (this.settingsNotice) {
      const okWrap = el('div');
      const banner = mountBanner(okWrap, {
        tone: 'success',
        title: this.settingsNotice,
        action: {
          label: t('前往书架'),
          onClick: () => {
            this.showSettings = false;
            this.settingsNotice = null;
            this.browserState = null;
            this.render();
          },
        },
      });
      this.disposables.push(banner);
      body.appendChild(okWrap);
    }

    // Add root section
    const addSec = el('section', 'manga-panel-card');
    addSec.appendChild(el('h2', 'manga-section-title', t('添加漫画目录')));

    const pathWrap = el('div');
    const pathField = mountTextField(pathWrap, {
      label: t('目录路径（支持 ~/ 开头）'),
      placeholder: t('例如 ~/Comics 或 /Volumes/Manga'),
      value: this.pathDraft,
      mono: true,
      onChange: (val) => {
        this.pathDraft = val;
        pathField.update({ value: val });
      },
    });
    pathWrap.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && !this.addingRoot) {
        e.preventDefault();
        void this.handleAddRoot();
      }
    });
    this.disposables.push(pathField);
    addSec.appendChild(pathWrap);

    const labelWrap = el('div');
    const labelField = mountTextField(labelWrap, {
      label: t('显示名称（可选）'),
      value: this.labelDraft,
      onChange: (val) => {
        this.labelDraft = val;
        labelField.update({ value: val });
      },
    });
    this.disposables.push(labelField);
    addSec.appendChild(labelWrap);

    const addActions = el('div', 'ext-actions');
    const scanPickWrap = el('div');
    const scanPickBtn = mountButton(scanPickWrap, {
      label: this.previewLoading ? t('扫描中…') : t('扫描并选书'),
      size: 'sm',
      disabled: this.previewLoading || this.addingRoot,
      onClick: () => {
        void this.handlePreviewRoot();
      },
    });
    this.disposables.push(scanPickBtn);
    addActions.appendChild(scanPickWrap);

    const submitWrap = el('div');
    const submitBtn = mountButton(submitWrap, {
      label: this.addingRoot ? t('添加中…') : t('直接全部添加'),
      size: 'sm',
      variant: 'outline',
      disabled: this.addingRoot || this.previewLoading,
      onClick: () => {
        void this.handleAddRoot();
      },
    });
    this.disposables.push(submitBtn);
    addActions.appendChild(submitWrap);

    const browseWrap = el('div');
    const browseBtn = mountButton(browseWrap, {
      label: t('浏览目录'),
      size: 'sm',
      variant: 'outline',
      disabled: this.browserLoading,
      onClick: () => {
        void this.openDirectoryBrowser(this.pathDraft.trim() || undefined);
      },
    });
    this.disposables.push(browseBtn);
    addActions.appendChild(browseWrap);
    addSec.appendChild(addActions);

    // Inline server directory browser
    if (this.browserState || this.browserLoading || this.browserError) {
      addSec.appendChild(this.renderFolderBrowser());
    }

    // Inline scan-then-check book picker (for adding new root or editing existing root)
    if (this.previewState) {
      addSec.appendChild(this.renderBookPicker(this.previewState));
    }

    body.appendChild(addSec);

    // Configured roots list
    const rootsSec = el('section', 'manga-panel-card');
    rootsSec.appendChild(el('h2', 'manga-section-title', t('已添加的漫画根目录')));
    rootsSec.appendChild(
      el(
        'p',
        'ext-muted',
        t(
          '配置保存在 ~/.config/openchamber/manga/，扩展更新或重装不会清空已选目录与进度；移除仅取消登记，绝不删除磁盘文件。',
        ),
      ),
    );

    if (this.data.roots.length === 0) {
      rootsSec.appendChild(el('p', 'ext-muted', t('还没有添加漫画目录')));
    } else {
      const list = el('div', 'manga-root-list');
      for (const root of this.data.roots) {
        const rootBooks = this.data.books.filter((b) => b.rootId === root.id);
        const rootPdfs = rootBooks.filter((b) => b.formats.includes('pdf')).length;
        const hiddenCount = this.data.excludedCounts?.[root.id] ?? 0;
        const statParts: string[] = [
          rootPdfs > 0
            ? t('{books} 本 · {pdfs} PDF', { books: rootBooks.length, pdfs: rootPdfs })
            : t('{books} 本', { books: rootBooks.length }),
        ];
        if (hiddenCount > 0) {
          statParts.push(t('已隐藏 {count} 本', { count: hiddenCount }));
        }

        const row = el('div', 'manga-root-row');
        const info = el('div', 'manga-root-info');
        info.appendChild(el('div', 'manga-root-label', `${root.label} (${statParts.join(' · ')})`));
        info.appendChild(el('div', 'manga-root-path', root.path));
        row.appendChild(info);

        const rowActions = el('div', 'ext-actions');
        if (this.confirmingRemoveId === root.id) {
          const confirmWrap = el('div');
          const confirmBtn = mountButton(confirmWrap, {
            label: t('确认移除'),
            size: 'xs',
            variant: 'destructive',
            onClick: () => {
              void this.handleRemoveRoot(root.id);
            },
          });
          this.disposables.push(confirmBtn);
          rowActions.appendChild(confirmWrap);

          const cancelWrap = el('div');
          const cancelBtn = mountButton(cancelWrap, {
            label: t('取消'),
            size: 'xs',
            variant: 'ghost',
            onClick: () => {
              this.confirmingRemoveId = null;
              this.render();
            },
          });
          this.disposables.push(cancelBtn);
          rowActions.appendChild(cancelWrap);
        } else {
          const manageWrap = el('div');
          const manageBtn = mountButton(manageWrap, {
            label: t('勾选书目'),
            size: 'xs',
            variant: 'outline',
            disabled: this.previewLoading,
            onClick: () => {
              void this.handleManageRootBooks(root.id);
            },
          });
          this.disposables.push(manageBtn);
          rowActions.appendChild(manageWrap);

          const rmWrap = el('div');
          const rmBtn = mountButton(rmWrap, {
            label: t('移除'),
            size: 'xs',
            variant: 'outline',
            onClick: () => {
              this.confirmingRemoveId = root.id;
              this.render();
            },
          });
          this.disposables.push(rmBtn);
          rowActions.appendChild(rmWrap);
        }
        row.appendChild(rowActions);
        list.appendChild(row);
      }
      rootsSec.appendChild(list);
    }
    body.appendChild(rootsSec);

    // Privacy & Cover Masking section
    const privacySec = el('section', 'manga-panel-card');
    privacySec.appendChild(el('h2', 'manga-section-title', t('隐私与防窥设置')));
    privacySec.appendChild(
      el('p', 'ext-muted', t('开启后书架、继续阅读与详情封面均会自动打码，配置持久保存在本机。')),
    );

    const privacyToggleWrap = el('div');
    const privacySwitch = mountSwitch(privacyToggleWrap, {
      label: t('开启封面马赛克（防窥模式）'),
      checked: this.data.preferences.privacyMode,
      onChange: (checked) => {
        privacySwitch.update({ checked });
        void this.callbacks.onUpdateGlobalPrefs({ privacyMode: checked });
      },
    });
    this.disposables.push(privacySwitch);
    privacySec.appendChild(privacyToggleWrap);

    const styleSlot = el('div', 'manga-privacy-style-slot');
    const styleSelect = mountSelect(styleSlot, {
      label: t('封面遮罩样式'),
      value: this.data.preferences.privacyStyle,
      options: [
        { id: 'mosaic', label: t('真像素马赛克（推荐）') },
        { id: 'blur', label: t('毛玻璃模糊') },
        { id: 'solid', label: t('纯色隐藏（不加载封面）') },
      ],
      onChange: (val) => {
        const next = val as PrivacyStyle;
        styleSelect.update({ value: next });
        void this.callbacks.onUpdateGlobalPrefs({ privacyStyle: next });
      },
    });
    this.disposables.push(styleSelect);
    privacySec.appendChild(styleSlot);

    const titleMaskWrap = el('div');
    const titleMaskSwitch = mountSwitch(titleMaskWrap, {
      label: t('同时脱敏书名（仅保留首字）'),
      checked: this.data.preferences.privacyMaskTitle,
      onChange: (checked) => {
        titleMaskSwitch.update({ checked });
        void this.callbacks.onUpdateGlobalPrefs({ privacyMaskTitle: checked });
      },
    });
    this.disposables.push(titleMaskSwitch);
    privacySec.appendChild(titleMaskWrap);
    body.appendChild(privacySec);

    // Capabilities & Cache section
    const capSec = el('section', 'manga-panel-card');
    capSec.appendChild(
      el('h2', 'manga-section-title', `${t('格式与 Tailscale 优化能力')} · v${this.data.version}`),
    );

    const capRow = el('div', 'manga-cap-pills');
    capRow.appendChild(el('span', 'manga-cap-pill is-ok', 'CBZ / ZIP ✓'));
    capRow.appendChild(el('span', 'manga-cap-pill is-ok', 'CBR (RAR4/5 WASM) ✓'));
    capRow.appendChild(
      el(
        'span',
        `manga-cap-pill ${this.data.capabilities.pdf ? 'is-ok' : 'is-warn'}`,
        this.data.capabilities.pdf ? 'PDF (Poppler) ✓' : 'PDF (Poppler ✗)',
      ),
    );
    const optText =
      this.data.capabilities.imageOptimizer === 'cwebp'
        ? t('图像压缩：cwebp (WebP 省流)')
        : this.data.capabilities.imageOptimizer === 'sips'
          ? t('图像压缩：sips (JPEG 省流)')
          : t('图像压缩：未检测到编码器（原图直出）');
    capRow.appendChild(
      el(
        'span',
        `manga-cap-pill ${this.data.capabilities.imageOptimizer !== 'none' ? 'is-ok' : 'is-warn'}`,
        optText,
      ),
    );
    capSec.appendChild(capRow);

    const stats = this.data.cacheStats;
    const statsGrid = el('div', 'manga-cache-grid');
    statsGrid.appendChild(this.createStatCell(t('封面缓存'), formatBytes(stats.thumbsBytes)));
    statsGrid.appendChild(this.createStatCell(t('页面缓存'), formatBytes(stats.pagesBytes)));
    statsGrid.appendChild(this.createStatCell(t('CBR 缓存'), formatBytes(stats.cbrBytes)));
    capSec.appendChild(statsGrid);

    const clearWrap = el('div', 'ext-actions');
    const clearBtn = mountButton(clearWrap, {
      label: this.clearingCache ? t('清理中…') : t('清空全部缓存'),
      size: 'sm',
      variant: 'outline',
      disabled: this.clearingCache,
      onClick: () => {
        void this.handleClearCache();
      },
    });
    this.disposables.push(clearBtn);
    capSec.appendChild(clearWrap);
    body.appendChild(capSec);
  }

  private createStatCell(label: string, value: string): HTMLElement {
    const cell = el('div', 'manga-cache-cell');
    cell.appendChild(el('span', 'ext-muted', label));
    cell.appendChild(el('strong', 'manga-cache-value', value));
    return cell;
  }

  private renderFolderBrowser(): HTMLElement {
    const box = el('div', 'manga-browser-box');
    const head = el('div', 'manga-browser-head');
    head.appendChild(el('strong', '', t('选择漫画根目录')));
    const closeBtn = el('button', 'manga-inline-link', t('关闭'));
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => {
      this.browserState = null;
      this.browserError = null;
      this.render();
    });
    head.appendChild(closeBtn);
    box.appendChild(head);

    if (this.browserError) {
      box.appendChild(el('p', 'ext-notice', this.browserError));
    }

    if (this.browserState) {
      box.appendChild(el('div', 'manga-browser-path', this.browserState.currentPath));

      const bar = el('div', 'ext-actions');
      if (this.browserState.parentPath) {
        const upWrap = el('div');
        const upBtn = mountButton(upWrap, {
          label: `↑ ${t('上级目录')}`,
          size: 'xs',
          variant: 'outline',
          onClick: () => {
            if (this.browserState?.parentPath) {
              void this.openDirectoryBrowser(this.browserState.parentPath);
            }
          },
        });
        this.disposables.push(upBtn);
        bar.appendChild(upWrap);
      }

      const scanHereWrap = el('div');
      const scanHereBtn = mountButton(scanHereWrap, {
        label: this.previewLoading ? t('扫描中…') : t('选定并扫描选书'),
        size: 'xs',
        disabled: this.previewLoading || this.addingRoot,
        onClick: () => {
          if (!this.browserState || this.previewLoading) return;
          const chosen = this.browserState.currentPath;
          this.pathDraft = chosen;
          this.browserState = null;
          void this.handlePreviewRoot(chosen);
        },
      });
      this.disposables.push(scanHereBtn);
      bar.appendChild(scanHereWrap);

      const pickAndAddWrap = el('div');
      const pickAndAddBtn = mountButton(pickAndAddWrap, {
        label: this.addingRoot ? t('添加中…') : t('选定并添加'),
        size: 'xs',
        variant: 'outline',
        disabled: this.addingRoot || this.previewLoading,
        onClick: () => {
          if (!this.browserState || this.addingRoot) return;
          void this.handleAddRoot(this.browserState.currentPath);
        },
      });
      this.disposables.push(pickAndAddBtn);
      bar.appendChild(pickAndAddWrap);

      const fillWrap = el('div');
      const fillBtn = mountButton(fillWrap, {
        label: t('仅填入路径'),
        size: 'xs',
        variant: 'ghost',
        onClick: () => {
          if (!this.browserState) return;
          this.pathDraft = this.browserState.currentPath;
          this.browserState = null;
          this.render();
        },
      });
      this.disposables.push(fillBtn);
      bar.appendChild(fillWrap);
      box.appendChild(bar);

      if (this.browserState.dirs.length === 0) {
        box.appendChild(el('p', 'ext-muted', t('该目录下没有子文件夹')));
      } else {
        const list = el('div', 'manga-browser-list');
        for (const dir of this.browserState.dirs) {
          const item = el('button', 'manga-browser-item');
          item.type = 'button';
          item.disabled = !dir.readable;
          item.appendChild(el('span', 'manga-browser-name', `📁 ${dir.name}`));
          if (!dir.readable) {
            item.appendChild(el('span', 'ext-muted', t('无读取权限')));
          } else {
            const hints: string[] = [];
            if (dir.pdfCount && dir.pdfCount > 0) hints.push(t('{count} 个 PDF', { count: dir.pdfCount }));
            if (dir.archiveCount && dir.archiveCount > 0) hints.push(t('{count} 压缩包', { count: dir.archiveCount }));
            if (dir.subDirCount && dir.subDirCount > 0) hints.push(t('{count} 子目录', { count: dir.subDirCount }));
            if (hints.length > 0) {
              item.appendChild(el('span', 'manga-browser-hint', hints.join(' · ')));
            }
          }
          item.addEventListener('click', () => {
            void this.openDirectoryBrowser(dir.path);
          });
          list.appendChild(item);
        }
        box.appendChild(list);
      }
    }

    return box;
  }

  private renderBookPicker(preview: RootPreviewPayload): HTMLElement {
    const box = el('div', 'manga-picker-box');
    const head = el('div', 'manga-browser-head');
    head.appendChild(
      el(
        'strong',
        '',
        preview.rootId
          ? t('管理书目：勾选保留在书架上的书籍')
          : t('扫描结果：勾选要加入书架的书籍'),
      ),
    );
    const closeBtn = el('button', 'manga-inline-link', t('关闭'));
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => {
      this.previewState = null;
      this.previewSelected.clear();
      this.render();
    });
    head.appendChild(closeBtn);
    box.appendChild(head);

    box.appendChild(el('div', 'manga-browser-path', `${preview.label} · ${preview.path}`));

    if (preview.books.length === 0) {
      box.appendChild(el('p', 'ext-muted', t('该目录下未扫描到可阅读的漫画文件')));
      return box;
    }

    // Quick selection pills
    const quickBar = el('div', 'manga-picker-quick');
    const makeQuick = (label: string, fn: () => void) => {
      const btn = el('button', 'manga-fmt-chip', label);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        fn();
        this.render();
      });
      quickBar.appendChild(btn);
    };
    makeQuick(t('全选'), () => {
      this.previewSelected = new Set(preview.books.map((b) => b.relativePath));
    });
    makeQuick(t('仅选 PDF'), () => {
      this.previewSelected = new Set(
        preview.books.filter((b) => b.formats.includes('pdf')).map((b) => b.relativePath),
      );
    });
    makeQuick(t('仅选 PDF/压缩包'), () => {
      this.previewSelected = new Set(
        preview.books
          .filter((b) => b.formats.some((f) => f === 'pdf' || f === 'cbz' || f === 'cbr'))
          .map((b) => b.relativePath),
      );
    });
    makeQuick(t('全不选'), () => {
      this.previewSelected.clear();
    });
    box.appendChild(quickBar);

    // Checklist rows
    const list = el('div', 'manga-picker-list');
    for (const book of preview.books) {
      const checked = this.previewSelected.has(book.relativePath);
      const row = el('label', `manga-picker-row${checked ? ' is-checked' : ''}`);
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'manga-picker-checkbox';
      cb.checked = checked;
      cb.addEventListener('change', () => {
        if (cb.checked) this.previewSelected.add(book.relativePath);
        else this.previewSelected.delete(book.relativePath);
        this.render();
      });
      row.appendChild(cb);

      const info = el('div', 'manga-picker-info');
      info.appendChild(el('div', 'manga-picker-title', book.title));
      const subParts = [
        book.formats.map((f) => FORMAT_LABELS[f]).join('/'),
        t('{count} 话', { count: book.chapterCount }),
      ];
      if (book.folderPath) subParts.push(`📁 ${book.folderPath}`);
      info.appendChild(el('div', 'ext-muted manga-ellipsis', subParts.join(' · ')));
      row.appendChild(info);
      list.appendChild(row);
    }
    box.appendChild(list);

    const footer = el('div', 'ext-actions manga-picker-footer');
    const confirmWrap = el('div');
    const selectedCount = this.previewSelected.size;
    const totalCount = preview.books.length;
    const confirmLabel = this.addingRoot
      ? t('保存中…')
      : preview.rootId
        ? t('保存选择 ({selected}/{total})', { selected: selectedCount, total: totalCount })
        : t('确认加入已选 ({selected}/{total})', { selected: selectedCount, total: totalCount });

    const confirmBtn = mountButton(confirmWrap, {
      label: confirmLabel,
      size: 'sm',
      disabled: this.addingRoot,
      onClick: () => {
        void this.handleCommitPreview();
      },
    });
    this.disposables.push(confirmBtn);
    footer.appendChild(confirmWrap);

    const cancelWrap = el('div');
    const cancelBtn = mountButton(cancelWrap, {
      label: t('取消'),
      size: 'sm',
      variant: 'ghost',
      onClick: () => {
        this.previewState = null;
        this.previewSelected.clear();
        this.render();
      },
    });
    this.disposables.push(cancelBtn);
    footer.appendChild(cancelWrap);
    box.appendChild(footer);

    return box;
  }

  private async handlePreviewRoot(explicitPath?: string): Promise<void> {
    const dirPath = (explicitPath ?? this.pathDraft).trim();
    if (!dirPath) {
      this.settingsError = t('目录路径（支持 ~/ 开头）');
      this.render();
      return;
    }
    this.previewLoading = true;
    this.settingsError = null;
    this.settingsNotice = null;
    this.render();
    try {
      const existing = this.data.roots.find((r) => r.path === dirPath);
      const preview = existing
        ? await this.client.getRootBooks(existing.id)
        : await this.client.previewRoot(dirPath, this.labelDraft.trim() || undefined);
      this.previewState = preview;
      this.previewSelected = new Set(
        preview.books.filter((b) => b.included).map((b) => b.relativePath),
      );
    } catch (err) {
      this.settingsError = err instanceof Error ? err.message : t('未知错误');
    } finally {
      this.previewLoading = false;
      if (!this.disposed) this.render();
    }
  }

  private async handleManageRootBooks(rootId: string): Promise<void> {
    this.previewLoading = true;
    this.settingsError = null;
    this.settingsNotice = null;
    this.render();
    try {
      const preview = await this.client.getRootBooks(rootId);
      this.previewState = preview;
      this.previewSelected = new Set(
        preview.books.filter((b) => b.included).map((b) => b.relativePath),
      );
    } catch (err) {
      this.settingsError = err instanceof Error ? err.message : t('未知错误');
    } finally {
      this.previewLoading = false;
      if (!this.disposed) this.render();
    }
  }

  private async handleCommitPreview(): Promise<void> {
    const preview = this.previewState;
    if (!preview) return;
    const excludedRelativePaths = preview.books
      .filter((b) => !this.previewSelected.has(b.relativePath))
      .map((b) => b.relativePath);

    this.addingRoot = true;
    this.settingsError = null;
    this.settingsNotice = null;
    this.render();
    try {
      if (preview.rootId) {
        const res = await this.client.updateRootSelection(preview.rootId, excludedRelativePaths);
        this.data = res.bootstrap;
        this.callbacks.onBootstrapReplaced(res.bootstrap);
        const visibleBooks = res.bootstrap.books.filter((b) => b.rootId === preview.rootId);
        const visiblePdfs = visibleBooks.filter((b) => b.formats.includes('pdf')).length;
        const msg = t('已更新书目，当前显示 {books} 本（含 {pdfs} 本 PDF）', {
          books: visibleBooks.length,
          pdfs: visiblePdfs,
        });
        this.settingsNotice = msg;
        this.callbacks.onToast('success', msg);
      } else {
        const res = await this.client.addRoot(
          preview.path,
          this.labelDraft.trim() || preview.label,
          excludedRelativePaths,
        );
        this.pathDraft = '';
        this.labelDraft = '';
        this.data = res.bootstrap;
        this.callbacks.onBootstrapReplaced(res.bootstrap);
        const addedBooks = res.bootstrap.books.filter((b) => b.rootId === res.root.id);
        const addedPdfs = addedBooks.filter((b) => b.formats.includes('pdf')).length;
        const msg = t('已添加「{name}」，发现 {books} 本漫画（含 {pdfs} 本 PDF）', {
          name: res.root.label,
          books: addedBooks.length,
          pdfs: addedPdfs,
        });
        this.settingsNotice = msg;
        this.callbacks.onToast('success', msg);
      }
      this.previewState = null;
      this.previewSelected.clear();
    } catch (err) {
      this.settingsError = err instanceof Error ? err.message : t('未知错误');
    } finally {
      this.addingRoot = false;
      if (!this.disposed) this.render();
    }
  }

  private async openDirectoryBrowser(targetPath?: string): Promise<void> {
    this.browserLoading = true;
    this.browserError = null;
    this.render();
    try {
      this.browserState = await this.client.browse(targetPath);
    } catch (err) {
      this.browserError = err instanceof Error ? err.message : t('未知错误');
    } finally {
      this.browserLoading = false;
      if (!this.disposed) this.render();
    }
  }

  private async handleAddRoot(explicitPath?: string): Promise<void> {
    const dirPath = (explicitPath ?? this.pathDraft).trim();
    if (!dirPath) {
      this.settingsError = t('目录路径（支持 ~/ 开头）');
      this.render();
      return;
    }
    this.addingRoot = true;
    this.settingsError = null;
    this.settingsNotice = null;
    this.render();
    try {
      const res = await this.client.addRoot(dirPath, this.labelDraft.trim() || undefined);
      this.pathDraft = '';
      this.labelDraft = '';
      this.browserState = null;
      this.data = res.bootstrap;
      this.callbacks.onBootstrapReplaced(res.bootstrap);
      const addedBooks = res.bootstrap.books.filter((b) => b.rootId === res.root.id);
      const addedPdfs = addedBooks.filter((b) => b.formats.includes('pdf')).length;
      const summary = t('已添加「{name}」，发现 {books} 本漫画（含 {pdfs} 本 PDF）', {
        name: res.root.label,
        books: addedBooks.length,
        pdfs: addedPdfs,
      });
      this.settingsNotice = summary;
      this.callbacks.onToast('success', summary);
    } catch (err) {
      this.settingsError = err instanceof Error ? err.message : t('未知错误');
    } finally {
      this.addingRoot = false;
      if (!this.disposed) this.render();
    }
  }

  private async handleRemoveRoot(id: string): Promise<void> {
    this.settingsError = null;
    try {
      const res = await this.client.removeRoot(id);
      this.confirmingRemoveId = null;
      this.data = res.bootstrap;
      this.callbacks.onBootstrapReplaced(res.bootstrap);
    } catch (err) {
      this.settingsError = err instanceof Error ? err.message : t('未知错误');
    } finally {
      if (!this.disposed) this.render();
    }
  }

  private async handleClearCache(): Promise<void> {
    this.clearingCache = true;
    this.render();
    try {
      const res = await this.client.clearCache('all');
      this.data = { ...this.data, cacheStats: res.cacheStats };
      this.callbacks.onBootstrapReplaced(this.data);
      this.callbacks.onToast('success', t('缓存已清理'));
    } catch (err) {
      this.settingsError = err instanceof Error ? err.message : t('未知错误');
    } finally {
      this.clearingCache = false;
      if (!this.disposed) this.render();
    }
  }
}
