import assert from 'node:assert/strict';
import test from 'node:test';
import {
  countBooksByFormat,
  filterAndSortBooks,
  matchesSubdirectory,
} from '../src/panel/library-filter.ts';
import type { BookSummary } from '../src/shared/types.ts';

function sampleBook(partial: Partial<BookSummary> & Pick<BookSummary, 'id' | 'title'>): BookSummary {
  return {
    id: partial.id,
    rootId: partial.rootId ?? 'r1',
    rootLabel: partial.rootLabel ?? 'Comics',
    kind: 'comic',
    title: partial.title,
    relativePath: partial.relativePath ?? partial.title,
    folderPath: partial.folderPath ?? '',
    formats: partial.formats ?? ['pdf'],
    chapterCount: partial.chapterCount ?? 1,
    chapterTitles: partial.chapterTitles ?? [partial.title],
    pageCount: partial.pageCount ?? null,
    updatedAt: partial.updatedAt ?? 100,
    hasCover: true,
    coverSignature: '1:1',
    favorite: partial.favorite ?? false,
    progress: partial.progress ?? null,
    bookPrefs: {},
  };
}

test('library-filter matches PDFs, ancestor subdirectories, and nested PDF chapter filenames', () => {
  const books: BookSummary[] = [
    sampleBook({
      id: 'b1',
      title: '电锯人合集',
      folderPath: '日漫/藤本树',
      relativePath: '日漫/藤本树/电锯人合集',
      formats: ['pdf'],
      chapterCount: 2,
      chapterTitles: ['电锯人 Vol.01', '蕾塞篇特别版'],
    }),
    sampleBook({
      id: 'b2',
      title: '火影忍者',
      folderPath: '日漫',
      relativePath: '日漫/火影忍者',
      formats: ['cbz'],
      chapterTitles: ['第1话'],
    }),
    sampleBook({
      id: 'b3',
      title: '韩漫条漫',
      folderPath: '韩漫',
      relativePath: '韩漫/韩漫条漫',
      formats: ['folder'],
      chapterTitles: ['Ch1'],
    }),
  ];

  // Format counting & PDF filtering
  const counts = countBooksByFormat(books);
  assert.equal(counts.all, 3);
  assert.equal(counts.pdf, 1);
  assert.equal(counts.cbz, 1);
  assert.equal(counts.folder, 1);

  const onlyPdf = filterAndSortBooks(books, {
    query: '',
    favoritesOnly: false,
    format: 'pdf',
    subdirectoryKey: '',
    sortBy: 'title',
  });
  assert.deepEqual(
    onlyPdf.map((m) => m.book.id),
    ['b1'],
  );

  // Ancestor subdirectory lookup: selecting "r1:日漫" includes "日漫" AND "日漫/藤本树"
  assert.equal(matchesSubdirectory(books[0], 'r1:日漫'), true);
  assert.equal(matchesSubdirectory(books[1], 'r1:日漫'), true);
  assert.equal(matchesSubdirectory(books[2], 'r1:日漫'), false);
  assert.equal(matchesSubdirectory(books[0], 'r1:日漫/藤本树'), true);
  assert.equal(matchesSubdirectory(books[1], 'r1:日漫/藤本树'), false);

  // Search by nested PDF chapter filename surfaces matchedChapterTitle
  const chSearch = filterAndSortBooks(books, {
    query: '蕾塞',
    favoritesOnly: false,
    format: 'all',
    subdirectoryKey: '',
    sortBy: 'title',
  });
  assert.equal(chSearch.length, 1);
  assert.equal(chSearch[0].book.id, 'b1');
  assert.equal(chSearch[0].matchedChapterTitle, '蕾塞篇特别版');

  // Search by format keyword "pdf"
  const pdfKeyword = filterAndSortBooks(books, {
    query: 'pdf',
    favoritesOnly: false,
    format: 'all',
    subdirectoryKey: '',
    sortBy: 'title',
  });
  assert.deepEqual(
    pdfKeyword.map((m) => m.book.id),
    ['b1'],
  );
});
