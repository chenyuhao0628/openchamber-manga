import { mountButton, mountSelect } from '@openchamber/sdk/ui';
import type {
  BookDetailPayload,
  BookPreferences,
  ChapterSummary,
  GlobalPreferences,
  ReadingDirection,
  ReadingMode,
} from '../../shared/types.ts';
import type { MangaClient } from '../client.ts';
import { t } from '../i18n.ts';
import {
  applyLoadedCoverWithPrivacy,
  coverPrivacyClass,
  maskDisplayTitle,
  shouldSkipCoverFetch,
} from '../privacy.ts';

type Disposable = { dispose: () => void };

export interface DetailViewCallbacks {
  isPageSurface?: boolean;
  onExitPage?: () => void;
  onBack: () => void;
  onOpenChapter: (chapter: ChapterSummary, resumePage: number) => void;
  onUpdateBookPrefs: (patch: Partial<BookPreferences>) => Promise<void>;
  onToggleChapterRead: (chapter: ChapterSummary, completed: boolean) => Promise<void>;
  onExcludeBook: () => Promise<void>;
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

export class DetailView {
  readonly root: HTMLElement;
  private readonly client: MangaClient;
  private readonly callbacks: DetailViewCallbacks;
  private detail: BookDetailPayload;
  private globalPrefs: GlobalPreferences;
  private isPageSurface: boolean;
  private descending = false;
  private unreadOnly = false;
  private confirmingExclude = false;
  private disposables: Disposable[] = [];
  private disposed = false;

  constructor(
    container: HTMLElement,
    client: MangaClient,
    detail: BookDetailPayload,
    globalPrefs: GlobalPreferences,
    callbacks: DetailViewCallbacks,
  ) {
    this.root = container;
    this.client = client;
    this.detail = detail;
    this.globalPrefs = globalPrefs;
    this.callbacks = callbacks;
    this.isPageSurface = callbacks.isPageSurface ?? false;
    this.render();
  }

  setPageSurface(next: boolean): void {
    if (this.isPageSurface === next) return;
    this.isPageSurface = next;
    this.render();
  }

  update(detail: BookDetailPayload, globalPrefs: GlobalPreferences): void {
    this.detail = detail;
    this.globalPrefs = globalPrefs;
    this.render();
  }

  rerender(): void {
    this.render();
  }

  private clearDisposables(): void {
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
  }

  dispose(): void {
    this.disposed = true;
    this.clearDisposables();
    this.root.replaceChildren();
  }

  private resolveResumeTarget(): { chapter: ChapterSummary; pageIndex: number } | null {
    const chapters = this.detail.chapters;
    if (chapters.length === 0) return null;
    const prog = this.detail.progress;
    if (prog) {
      const found = chapters.find((c) => c.id === prog.chapterId);
      if (found) {
        const pageIndex = prog.position.kind === 'pages' ? prog.position.pageIndex : 0;
        return { chapter: found, pageIndex };
      }
    }
    return { chapter: chapters[0], pageIndex: 0 };
  }

  private render(): void {
    if (this.disposed) return;
    this.clearDisposables();
    this.root.replaceChildren();

    const { book, chapters, progress, bookPrefs } = this.detail;
    const maskTitles = this.globalPrefs.privacyMode && this.globalPrefs.privacyMaskTitle;
    const displayTitle = maskDisplayTitle(book.title, maskTitles);
    const shell = el('div', 'manga-view manga-detail');
    this.root.appendChild(shell);

    // Top bar
    const top = el('header', 'manga-topbar');
    const backWrap = el('div');
    const backBtn = mountButton(backWrap, {
      label: `← ${t('返回')}`,
      size: 'sm',
      variant: 'ghost',
      onClick: () => this.callbacks.onBack(),
    });
    this.disposables.push(backBtn);
    top.appendChild(backWrap);
    top.appendChild(el('h1', 'manga-h1 manga-ellipsis', displayTitle));
    if (this.isPageSurface && this.callbacks.onExitPage) {
      const exitWrap = el('div');
      const exitBtn = mountButton(exitWrap, {
        label: t('退出全屏'),
        size: 'sm',
        variant: 'ghost',
        onClick: () => this.callbacks.onExitPage?.(),
      });
      this.disposables.push(exitBtn);
      top.appendChild(exitWrap);
    }
    shell.appendChild(top);

    const body = el('div', 'manga-scroll-body');
    shell.appendChild(body);

    // Hero block
    const hero = el('section', 'manga-detail-hero');
    const coverWrap = el('div', `manga-detail-cover${coverPrivacyClass(this.globalPrefs)}`);
    coverWrap.appendChild(
      el(
        'span',
        'manga-cover-fallback',
        this.globalPrefs.privacyMode && this.globalPrefs.privacyStyle === 'solid'
          ? '🔒'
          : displayTitle.slice(0, 2),
      ),
    );
    if (book.hasCover && !shouldSkipCoverFetch(this.globalPrefs)) {
      const img = el('img', 'manga-cover-img');
      img.alt = displayTitle;
      coverWrap.appendChild(img);
      void this.client
        .loadCover(book.id, book.coverSignature, 360)
        .then((asset) => {
          if (this.disposed || !img.isConnected) return;
          applyLoadedCoverWithPrivacy(
            img,
            asset.url,
            this.globalPrefs.privacyMode,
            this.globalPrefs.privacyStyle,
            () => !this.disposed,
          );
        })
        .catch(() => undefined);
    }
    hero.appendChild(coverWrap);

    const info = el('div', 'manga-detail-info');
    info.appendChild(el('h2', 'manga-detail-title', displayTitle));
    info.appendChild(
      el(
        'div',
        'ext-muted',
        `${t('{count} 话', { count: chapters.length })} · ${book.formats.map((f) => f.toUpperCase()).join(' / ')}`,
      ),
    );

    const heroActions = el('div', 'ext-actions manga-hero-actions');
    const resume = this.resolveResumeTarget();
    if (resume) {
      const readWrap = el('div');
      const readBtn = mountButton(readWrap, {
        label: progress ? t('继续阅读') : t('开始阅读'),
        size: 'sm',
        onClick: () => this.callbacks.onOpenChapter(resume.chapter, resume.pageIndex),
      });
      this.disposables.push(readBtn);
      heroActions.appendChild(readWrap);
    }

    const favWrap = el('div');
    const favBtn = mountButton(favWrap, {
      label: book.favorite ? `★ ${t('已收藏')}` : `☆ ${t('收藏')}`,
      size: 'sm',
      variant: book.favorite ? 'secondary' : 'outline',
      onClick: () => {
        void this.callbacks.onUpdateBookPrefs({ favorite: !book.favorite });
      },
    });
    this.disposables.push(favBtn);
    heroActions.appendChild(favWrap);

    if (this.confirmingExclude) {
      const confirmWrap = el('div');
      const confirmBtn = mountButton(confirmWrap, {
        label: t('确认移出'),
        size: 'sm',
        variant: 'destructive',
        onClick: () => {
          this.confirmingExclude = false;
          void this.callbacks.onExcludeBook();
        },
      });
      this.disposables.push(confirmBtn);
      heroActions.appendChild(confirmWrap);

      const cancelWrap = el('div');
      const cancelBtn = mountButton(cancelWrap, {
        label: t('取消'),
        size: 'sm',
        variant: 'ghost',
        onClick: () => {
          this.confirmingExclude = false;
          this.render();
        },
      });
      this.disposables.push(cancelBtn);
      heroActions.appendChild(cancelWrap);
    } else {
      const exWrap = el('div');
      const exBtn = mountButton(exWrap, {
        label: t('移出书架'),
        size: 'sm',
        variant: 'ghost',
        onClick: () => {
          this.confirmingExclude = true;
          this.render();
        },
      });
      this.disposables.push(exBtn);
      heroActions.appendChild(exWrap);
    }
    info.appendChild(heroActions);

    // Quick per-book mode selector
    const modeSlot = el('div', 'manga-detail-mode');
    const effMode: ReadingMode = bookPrefs.readingMode ?? this.globalPrefs.defaultMode;
    const effDir: ReadingDirection = bookPrefs.readingDirection ?? this.globalPrefs.defaultDirection;
    const currentCombo = effMode === 'strip' ? 'strip' : effDir === 'rtl' ? 'paged-rtl' : 'paged-ltr';
    const modeSelect = mountSelect(modeSlot, {
      label: t('阅读模式（本书）'),
      value: currentCombo,
      options: [
        { id: 'strip', label: t('条漫竖滑') },
        { id: 'paged-rtl', label: `${t('页漫翻页')} · ${t('从右到左 (日漫)')}` },
        { id: 'paged-ltr', label: `${t('页漫翻页')} · ${t('从左到右')}` },
      ],
      onChange: (val) => {
        modeSelect.update({ value: val });
        if (val === 'strip') {
          void this.callbacks.onUpdateBookPrefs({ readingMode: 'strip' });
        } else if (val === 'paged-rtl') {
          void this.callbacks.onUpdateBookPrefs({ readingMode: 'paged', readingDirection: 'rtl' });
        } else {
          void this.callbacks.onUpdateBookPrefs({ readingMode: 'paged', readingDirection: 'ltr' });
        }
      },
    });
    this.disposables.push(modeSelect);
    info.appendChild(modeSlot);

    hero.appendChild(info);
    body.appendChild(hero);

    // Chapter list controls
    const listHead = el('div', 'manga-chapter-head');
    listHead.appendChild(el('h2', 'manga-section-title', `${t('章节目录')} (${chapters.length})`));

    const listTools = el('div', 'ext-actions');
    const orderWrap = el('div');
    const orderBtn = mountButton(orderWrap, {
      label: this.descending ? t('倒序') : t('正序'),
      size: 'xs',
      variant: 'outline',
      onClick: () => {
        this.descending = !this.descending;
        this.render();
      },
    });
    this.disposables.push(orderBtn);
    listTools.appendChild(orderWrap);

    const unreadWrap = el('div');
    const unreadBtn = mountButton(unreadWrap, {
      label: t('仅看未读'),
      size: 'xs',
      variant: this.unreadOnly ? 'default' : 'outline',
      onClick: () => {
        this.unreadOnly = !this.unreadOnly;
        this.render();
      },
    });
    this.disposables.push(unreadBtn);
    listTools.appendChild(unreadWrap);
    listHead.appendChild(listTools);
    body.appendChild(listHead);

    // Chapters
    const filtered = chapters.filter((c) => !this.unreadOnly || !c.completed);
    const ordered = this.descending ? [...filtered].reverse() : filtered;

    const listEl = el('div', 'manga-chapter-list');
    for (const chapter of ordered) {
      const isCurrent = progress?.chapterId === chapter.id;
      const row = el('div', `manga-chapter-row${isCurrent ? ' is-current' : ''}${chapter.completed ? ' is-read' : ''}`);

      const openArea = el('button', 'manga-chapter-open');
      openArea.type = 'button';
      openArea.addEventListener('click', () => {
        const startPage = isCurrent && progress?.position.kind === 'pages'
          ? progress.position.pageIndex
          : chapter.lastPageIndex ?? 0;
        this.callbacks.onOpenChapter(chapter, startPage);
      });

      const left = el('div', 'manga-chapter-info');
      left.appendChild(el('div', 'manga-chapter-title', chapter.title));
      const metaParts = [chapter.format.toUpperCase()];
      if (chapter.pageCount !== null) {
        metaParts.push(t('{count} 页', { count: chapter.pageCount }));
      }
      if (chapter.completed) {
        metaParts.push(t('已读'));
      } else if (chapter.lastPageIndex !== null && chapter.lastPageIndex > 0) {
        metaParts.push(`P${chapter.lastPageIndex + 1}`);
      } else if (isCurrent) {
        metaParts.push(t('在读'));
      }
      left.appendChild(el('div', 'ext-muted', metaParts.join(' · ')));
      openArea.appendChild(left);
      row.appendChild(openArea);

      const markBtn = el(
        'button',
        'manga-chapter-mark',
        chapter.completed ? t('标为未读') : t('标为已读'),
      );
      markBtn.type = 'button';
      markBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        void this.callbacks.onToggleChapterRead(chapter, !chapter.completed);
      });
      row.appendChild(markBtn);

      listEl.appendChild(row);
    }

    body.appendChild(listEl);
  }
}
