import type { BookSummary, ChapterFormat } from '../shared/types.ts';

export type FormatFilter = 'all' | ChapterFormat;
export type SortKey = 'recent' | 'title' | 'updated';

export interface LibraryFilterState {
  query: string;
  favoritesOnly: boolean;
  format: FormatFilter;
  /** Empty string = all directories; otherwise `<rootId>:<folderPath>` */
  subdirectoryKey: string;
  sortBy: SortKey;
}

export interface FilteredBookMatch {
  book: BookSummary;
  matchedChapterTitle: string | null;
}

export function matchesSubdirectory(book: BookSummary, subdirectoryKey: string): boolean {
  if (!subdirectoryKey) return true;
  const sep = subdirectoryKey.indexOf(':');
  if (sep < 0) return true;
  const rootId = subdirectoryKey.slice(0, sep);
  const targetDir = subdirectoryKey.slice(sep + 1);
  if (book.rootId !== rootId) return false;
  if (!targetDir) return true;
  return book.folderPath === targetDir || book.folderPath.startsWith(`${targetDir}/`);
}

export function filterAndSortBooks(
  books: readonly BookSummary[],
  state: LibraryFilterState,
): FilteredBookMatch[] {
  const query = state.query.trim().toLowerCase();
  const matches: FilteredBookMatch[] = [];

  for (const book of books) {
    if (state.favoritesOnly && !book.favorite) continue;
    if (state.format !== 'all' && !book.formats.includes(state.format)) continue;
    if (!matchesSubdirectory(book, state.subdirectoryKey)) continue;

    if (!query) {
      matches.push({ book, matchedChapterTitle: null });
      continue;
    }

    const titleHit = book.title.toLowerCase().includes(query);
    const pathHit =
      book.relativePath.toLowerCase().includes(query) ||
      book.folderPath.toLowerCase().includes(query) ||
      book.rootLabel.toLowerCase().includes(query);
    const formatHit = book.formats.some((fmt) => fmt.toLowerCase() === query);
    const matchedChapter =
      book.chapterTitles.find((ct) => ct.toLowerCase().includes(query)) ?? null;

    if (titleHit || pathHit || formatHit || matchedChapter !== null) {
      matches.push({
        book,
        matchedChapterTitle:
          matchedChapter && matchedChapter.toLowerCase() !== book.title.toLowerCase()
            ? matchedChapter
            : null,
      });
    }
  }

  matches.sort((a, b) => {
    if (state.sortBy === 'recent') {
      const aTime = a.book.progress?.updatedAt ?? 0;
      const bTime = b.book.progress?.updatedAt ?? 0;
      if (aTime !== bTime) return bTime - aTime;
      return b.book.updatedAt - a.book.updatedAt;
    }
    if (state.sortBy === 'updated') {
      if (a.book.updatedAt !== b.book.updatedAt) return b.book.updatedAt - a.book.updatedAt;
    }
    return a.book.title.localeCompare(b.book.title, undefined, {
      numeric: true,
      sensitivity: 'base',
    });
  });

  return matches;
}

export function countBooksByFormat(books: readonly BookSummary[]): Record<FormatFilter, number> {
  const counts: Record<FormatFilter, number> = {
    all: books.length,
    pdf: 0,
    cbz: 0,
    cbr: 0,
    folder: 0,
  };
  for (const book of books) {
    for (const fmt of book.formats) {
      counts[fmt] += 1;
    }
  }
  return counts;
}
