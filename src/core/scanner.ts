import { createHash } from 'node:crypto';
import { lstat, open, readdir, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import {
  ARCHIVE_EXTENSIONS,
  compareNatural,
  extLower,
  isIgnoredEntryName,
  isImageFilename,
  PDF_EXTENSIONS,
  UNSUPPORTED_BOOK_EXTENSIONS,
} from '../shared/mime.ts';
import type {
  BookKind,
  ChapterContentKind,
  ChapterFormat,
  LibraryRoot,
  RootPreviewPayload,
  ScanWarning,
  SubdirectorySummary,
} from '../shared/types.ts';
import { isPathInside } from './path-guard.ts';

export const MAX_SCAN_DEPTH = 8;

export interface IndexedChapter {
  id: string;
  bookId: string;
  rootId: string;
  rootRealPath: string;
  title: string;
  relativePath: string;
  sourcePath: string;
  format: ChapterFormat;
  contentKind: ChapterContentKind;
  pageCount: number | null;
  sizeBytes: number;
  mtimeMs: number;
  index: number;
  coverImagePath?: string;
}

export interface IndexedBook {
  id: string;
  rootId: string;
  rootLabel: string;
  rootRealPath: string;
  kind: BookKind;
  title: string;
  relativePath: string;
  folderPath: string;
  sourcePath: string;
  formats: ChapterFormat[];
  chapters: IndexedChapter[];
  updatedAt: number;
  coverFilePath: string | null;
  coverSignature: string;
}

export interface ScanResult {
  books: IndexedBook[];
  booksById: Map<string, IndexedBook>;
  chaptersById: Map<string, IndexedChapter>;
  subdirectories: SubdirectorySummary[];
  excludedCounts: Record<string, number>;
  warnings: ScanWarning[];
  unsupportedCount: number;
  scannedAt: number;
}

export function stableId(parts: readonly string[]): string {
  const hash = createHash('sha256');
  for (const part of parts) {
    hash.update(part);
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 16);
}

function stripExt(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
}

function joinRel(parentRel: string, name: string): string {
  return parentRel ? `${parentRel}/${name}` : name;
}

function parentRelOf(relPath: string): string {
  const idx = relPath.lastIndexOf('/');
  return idx > 0 ? relPath.slice(0, idx) : '';
}

function formatFromFilename(name: string): ChapterFormat | null {
  const ext = extLower(name);
  if (ext === '.cbz' || ext === '.zip') return 'cbz';
  if (ext === '.cbr' || ext === '.rar') return 'cbr';
  if (ext === '.pdf') return 'pdf';
  return null;
}

function isCoverFilename(name: string): boolean {
  const base = stripExt(name).toLowerCase();
  return (base === 'cover' || base === 'folder' || base === 'poster') && isImageFilename(name);
}

function isSupportedFile(name: string): boolean {
  const ext = extLower(name);
  return ARCHIVE_EXTENSIONS.has(ext) || PDF_EXTENSIONS.has(ext);
}

/**
 * Checks magic header (%PDF-) for extensionless files so downloaded PDFs
 * without a `.pdf` suffix are still recognized.
 */
async function hasPdfMagicHeader(filePath: string, size: number): Promise<boolean> {
  if (size < 64) return false;
  let handle;
  try {
    handle = await open(filePath, 'r');
    const buf = Buffer.allocUnsafe(5);
    const { bytesRead } = await handle.read(buf, 0, 5, 0);
    return (
      bytesRead === 5 &&
      buf[0] === 0x25 && // %
      buf[1] === 0x50 && // P
      buf[2] === 0x44 && // D
      buf[3] === 0x46 && // F
      buf[4] === 0x2d    // -
    );
  } catch {
    return false;
  } finally {
    await handle?.close().catch(() => undefined);
  }
}

interface ImageEntry {
  name: string;
  fullPath: string;
  mtimeMs: number;
  size: number;
}

interface ComicFileEntry {
  name: string;
  fullPath: string;
  format: ChapterFormat;
  mtimeMs: number;
  size: number;
}

interface SubDirEntry {
  name: string;
  fullPath: string;
  realPath: string;
  mtimeMs: number;
}

interface DirInspection {
  directImages: ImageEntry[];
  directFiles: ComicFileEntry[];
  subDirs: SubDirEntry[];
  unsupportedCount: number;
}

interface LeafImageNode {
  kind: 'leaf-images';
  name: string;
  relPath: string;
  realPath: string;
  images: ImageEntry[];
  cover: ImageEntry | null;
  mtimeMs: number;
  totalSize: number;
}

interface BooksNode {
  kind: 'books';
  books: IndexedBook[];
}

interface EmptyNode {
  kind: 'empty';
}

type WalkNodeResult = LeafImageNode | BooksNode | EmptyNode;

async function inspectDir(
  dirPath: string,
  rootRealPath: string,
  visitedInodes: Set<string>,
): Promise<DirInspection> {
  const result: DirInspection = {
    directImages: [],
    directFiles: [],
    subDirs: [],
    unsupportedCount: 0,
  };

  let entries;
  try {
    entries = await readdir(dirPath, { withFileTypes: true });
  } catch {
    return result;
  }

  for (const entry of entries) {
    if (isIgnoredEntryName(entry.name)) continue;
    const candidate = path.join(dirPath, entry.name);
    let realTarget: string;
    let info;
    try {
      const linfo = await lstat(candidate);
      if (linfo.isSymbolicLink()) {
        realTarget = await realpath(candidate);
        if (!isPathInside(rootRealPath, realTarget)) {
          continue;
        }
        info = await stat(realTarget);
      } else {
        realTarget = candidate;
        info = linfo;
      }
    } catch {
      continue;
    }

    if (info.isDirectory()) {
      const inodeKey = `${info.dev}:${info.ino}`;
      if (visitedInodes.has(inodeKey)) continue;
      visitedInodes.add(inodeKey);
      result.subDirs.push({
        name: entry.name,
        fullPath: candidate,
        realPath: realTarget,
        mtimeMs: info.mtimeMs,
      });
    } else if (info.isFile()) {
      if (isImageFilename(entry.name)) {
        result.directImages.push({
          name: entry.name,
          fullPath: realTarget,
          mtimeMs: info.mtimeMs,
          size: info.size,
        });
      } else if (isSupportedFile(entry.name)) {
        const format = formatFromFilename(entry.name);
        if (format) {
          result.directFiles.push({
            name: entry.name,
            fullPath: realTarget,
            format,
            mtimeMs: info.mtimeMs,
            size: info.size,
          });
        }
      } else if (UNSUPPORTED_BOOK_EXTENSIONS.has(extLower(entry.name))) {
        result.unsupportedCount += 1;
      } else if (extLower(entry.name) === '' && (await hasPdfMagicHeader(realTarget, info.size))) {
        result.directFiles.push({
          name: entry.name,
          fullPath: realTarget,
          format: 'pdf',
          mtimeMs: info.mtimeMs,
          size: info.size,
        });
      }
    }
  }

  result.directImages.sort((a, b) => compareNatural(a.name, b.name));
  result.directFiles.sort((a, b) => compareNatural(a.name, b.name));
  result.subDirs.sort((a, b) => compareNatural(a.name, b.name));
  return result;
}

function buildStandaloneFileBook(
  root: LibraryRoot,
  rootRealPath: string,
  parentRel: string,
  file: ComicFileEntry,
): IndexedBook {
  const relPath = joinRel(parentRel, file.name);
  const bookId = stableId([root.id, relPath]);
  const chapterId = stableId([bookId, relPath]);
  const title = stripExt(file.name);
  return {
    id: bookId,
    rootId: root.id,
    rootLabel: root.label,
    rootRealPath,
    kind: 'comic',
    title,
    relativePath: relPath,
    folderPath: parentRel,
    sourcePath: file.fullPath,
    formats: [file.format],
    chapters: [
      {
        id: chapterId,
        bookId,
        rootId: root.id,
        rootRealPath,
        title,
        relativePath: relPath,
        sourcePath: file.fullPath,
        format: file.format,
        contentKind: 'pages',
        pageCount: null,
        sizeBytes: file.size,
        mtimeMs: file.mtimeMs,
        index: 0,
      },
    ],
    updatedAt: Math.round(file.mtimeMs),
    coverFilePath: null,
    coverSignature: `${file.size}:${Math.round(file.mtimeMs)}`,
  };
}

function buildLeafFolderBook(
  root: LibraryRoot,
  rootRealPath: string,
  leaf: LeafImageNode,
): IndexedBook {
  const bookId = stableId([root.id, leaf.relPath]);
  const chapterId = stableId([bookId, leaf.relPath]);
  return {
    id: bookId,
    rootId: root.id,
    rootLabel: root.label,
    rootRealPath,
    kind: 'comic',
    title: leaf.name,
    relativePath: leaf.relPath,
    folderPath: parentRelOf(leaf.relPath),
    sourcePath: leaf.realPath,
    formats: ['folder'],
    chapters: [
      {
        id: chapterId,
        bookId,
        rootId: root.id,
        rootRealPath,
        title: leaf.name,
        relativePath: leaf.relPath,
        sourcePath: leaf.realPath,
        format: 'folder',
        contentKind: 'pages',
        pageCount: leaf.images.length,
        sizeBytes: leaf.totalSize,
        mtimeMs: leaf.mtimeMs,
        index: 0,
        coverImagePath: leaf.cover?.fullPath,
      },
    ],
    updatedAt: Math.round(leaf.mtimeMs),
    coverFilePath: leaf.cover?.fullPath ?? null,
    coverSignature: leaf.cover ? `${leaf.cover.size}:${Math.round(leaf.cover.mtimeMs)}` : '0',
  };
}

async function scanSingleRoot(root: LibraryRoot): Promise<{
  books: IndexedBook[];
  warnings: ScanWarning[];
  unsupportedCount: number;
}> {
  const warnings: ScanWarning[] = [];
  let unsupportedCount = 0;

  let rootRealPath: string;
  try {
    rootRealPath = await realpath(root.path);
    const rootInfo = await stat(rootRealPath);
    if (!rootInfo.isDirectory()) {
      warnings.push({
        rootId: root.id,
        path: root.path,
        code: 'NOT_A_DIRECTORY',
        message: `路径不是目录：${root.path}`,
      });
      return { books: [], warnings, unsupportedCount };
    }
  } catch {
    warnings.push({
      rootId: root.id,
      path: root.path,
      code: 'ROOT_UNAVAILABLE',
      message: `无法访问目录（可能已断开或无权限）：${root.path}`,
    });
    return { books: [], warnings, unsupportedCount };
  }

  const rootStat = await stat(rootRealPath);
  const visitedInodes = new Set<string>([`${rootStat.dev}:${rootStat.ino}`]);

  const walkDir = async (
    dirRealPath: string,
    dirName: string,
    relPath: string,
    dirMtimeMs: number,
    depth: number,
  ): Promise<WalkNodeResult> => {
    const inspected = await inspectDir(dirRealPath, rootRealPath, visitedInodes);
    unsupportedCount += inspected.unsupportedCount;

    const leafChildren: LeafImageNode[] = [];
    const childBooks: IndexedBook[] = [];

    if (depth < MAX_SCAN_DEPTH) {
      for (const sub of inspected.subDirs) {
        const subRel = joinRel(relPath, sub.name);
        const child = await walkDir(sub.realPath, sub.name, subRel, sub.mtimeMs, depth + 1);
        if (child.kind === 'leaf-images') {
          leafChildren.push(child);
        } else if (child.kind === 'books') {
          childBooks.push(...child.books);
        }
      }
    }

    const explicitCover = inspected.directImages.find((img) => isCoverFilename(img.name)) ?? null;

    // Root directory (depth 0): never collapse unrelated top-level books together
    if (depth === 0) {
      const books: IndexedBook[] = [];

      // Special case: root itself is a single folder of comic images
      if (
        inspected.directImages.length > 0 &&
        inspected.directFiles.length === 0 &&
        leafChildren.length === 0 &&
        childBooks.length === 0
      ) {
        const cover = explicitCover ?? inspected.directImages[0] ?? null;
        const maxMtime = Math.max(...inspected.directImages.map((i) => i.mtimeMs), dirMtimeMs);
        const totalSize = inspected.directImages.reduce((sum, i) => sum + i.size, 0);
        const bookId = stableId([root.id, '.']);
        const chapterId = stableId([bookId, '.']);
        books.push({
          id: bookId,
          rootId: root.id,
          rootLabel: root.label,
          rootRealPath,
          kind: 'comic',
          title: root.label || path.basename(rootRealPath),
          relativePath: '.',
          folderPath: '',
          sourcePath: rootRealPath,
          formats: ['folder'],
          chapters: [
            {
              id: chapterId,
              bookId,
              rootId: root.id,
              rootRealPath,
              title: root.label || path.basename(rootRealPath),
              relativePath: '.',
              sourcePath: rootRealPath,
              format: 'folder',
              contentKind: 'pages',
              pageCount: inspected.directImages.length,
              sizeBytes: totalSize,
              mtimeMs: maxMtime,
              index: 0,
              coverImagePath: cover?.fullPath,
            },
          ],
          updatedAt: Math.round(maxMtime),
          coverFilePath: cover?.fullPath ?? null,
          coverSignature: cover ? `${cover.size}:${Math.round(cover.mtimeMs)}` : '0',
        });
        return { kind: 'books', books };
      }

      for (const file of inspected.directFiles) {
        books.push(buildStandaloneFileBook(root, rootRealPath, '', file));
      }
      for (const leaf of leafChildren) {
        books.push(buildLeafFolderBook(root, rootRealPath, leaf));
      }
      books.push(...childBooks);
      return books.length > 0 ? { kind: 'books', books } : { kind: 'empty' };
    }

    // Non-root directory (depth >= 1)
    // Case 1: Pure leaf image directory
    if (
      inspected.directImages.length > 0 &&
      inspected.directFiles.length === 0 &&
      leafChildren.length === 0 &&
      childBooks.length === 0
    ) {
      const cover = explicitCover ?? inspected.directImages[0] ?? null;
      const maxMtime = Math.max(...inspected.directImages.map((i) => i.mtimeMs), dirMtimeMs);
      const totalSize = inspected.directImages.reduce((sum, i) => sum + i.size, 0);
      return {
        kind: 'leaf-images',
        name: dirName,
        relPath,
        realPath: dirRealPath,
        images: inspected.directImages,
        cover,
        mtimeMs: maxMtime,
        totalSize,
      };
    }

    // Case 2: Category / container directory holding deeper book subtrees
    if (childBooks.length > 0) {
      const books: IndexedBook[] = [...childBooks];
      for (const file of inspected.directFiles) {
        books.push(buildStandaloneFileBook(root, rootRealPath, relPath, file));
      }
      for (const leaf of leafChildren) {
        books.push(buildLeafFolderBook(root, rootRealPath, leaf));
      }
      const looseImages = inspected.directImages.filter((img) => !isCoverFilename(img.name));
      if (looseImages.length > 0) {
        const cover = explicitCover ?? looseImages[0] ?? null;
        const maxMtime = Math.max(...looseImages.map((i) => i.mtimeMs), dirMtimeMs);
        const totalSize = looseImages.reduce((sum, i) => sum + i.size, 0);
        books.push(
          buildLeafFolderBook(root, rootRealPath, {
            kind: 'leaf-images',
            name: dirName,
            relPath,
            realPath: dirRealPath,
            images: looseImages,
            cover,
            mtimeMs: maxMtime,
            totalSize,
          }),
        );
      }
      return { kind: 'books', books };
    }

    // Case 3: Book directory holding direct archives/PDFs and/or leaf image chapters
    if (inspected.directFiles.length === 0 && leafChildren.length === 0) {
      return { kind: 'empty' };
    }

    const bookId = stableId([root.id, relPath]);
    const chapters: IndexedChapter[] = [];
    const formats = new Set<ChapterFormat>();

    for (const file of inspected.directFiles) {
      const chRel = joinRel(relPath, file.name);
      formats.add(file.format);
      chapters.push({
        id: stableId([bookId, chRel]),
        bookId,
        rootId: root.id,
        rootRealPath,
        title: stripExt(file.name),
        relativePath: chRel,
        sourcePath: file.fullPath,
        format: file.format,
        contentKind: 'pages',
        pageCount: null,
        sizeBytes: file.size,
        mtimeMs: file.mtimeMs,
        index: 0,
      });
    }

    for (const leaf of leafChildren) {
      formats.add('folder');
      chapters.push({
        id: stableId([bookId, leaf.relPath]),
        bookId,
        rootId: root.id,
        rootRealPath,
        title: leaf.name,
        relativePath: leaf.relPath,
        sourcePath: leaf.realPath,
        format: 'folder',
        contentKind: 'pages',
        pageCount: leaf.images.length,
        sizeBytes: leaf.totalSize,
        mtimeMs: leaf.mtimeMs,
        index: 0,
        coverImagePath: leaf.cover?.fullPath,
      });
    }

    const contentImages = inspected.directImages.filter((img) => !isCoverFilename(img.name));
    if (contentImages.length > 0) {
      const maxMtime = Math.max(...contentImages.map((i) => i.mtimeMs), dirMtimeMs);
      const totalSize = contentImages.reduce((sum, i) => sum + i.size, 0);
      formats.add('folder');
      chapters.push({
        id: stableId([bookId, relPath]),
        bookId,
        rootId: root.id,
        rootRealPath,
        title: `${dirName} (散页)`,
        relativePath: relPath,
        sourcePath: dirRealPath,
        format: 'folder',
        contentKind: 'pages',
        pageCount: contentImages.length,
        sizeBytes: totalSize,
        mtimeMs: maxMtime,
        index: 0,
        coverImagePath: contentImages[0]?.fullPath,
      });
    }

    chapters.sort((a, b) => compareNatural(a.relativePath, b.relativePath));
    chapters.forEach((chapter, idx) => {
      chapter.index = idx;
    });

    const latestMtime = Math.max(...chapters.map((c) => c.mtimeMs), dirMtimeMs);
    const firstChapter = chapters[0];
    const coverFilePath = explicitCover?.fullPath ?? firstChapter.coverImagePath ?? null;
    const coverSig = explicitCover
      ? `${explicitCover.size}:${Math.round(explicitCover.mtimeMs)}`
      : `${firstChapter.sizeBytes}:${Math.round(firstChapter.mtimeMs)}`;

    return {
      kind: 'books',
      books: [
        {
          id: bookId,
          rootId: root.id,
          rootLabel: root.label,
          rootRealPath,
          kind: 'comic',
          title: dirName,
          relativePath: relPath,
          folderPath: parentRelOf(relPath),
          sourcePath: dirRealPath,
          formats: [...formats],
          chapters,
          updatedAt: Math.round(latestMtime),
          coverFilePath,
          coverSignature: coverSig,
        },
      ],
    };
  };

  const rootRes = await walkDir(rootRealPath, root.label || path.basename(rootRealPath), '', rootStat.mtimeMs, 0);
  const books = rootRes.kind === 'books' ? rootRes.books : [];
  return { books, warnings, unsupportedCount };
}

function buildSubdirectories(books: readonly IndexedBook[]): SubdirectorySummary[] {
  const map = new Map<string, SubdirectorySummary>();

  const bump = (book: IndexedBook, dirPath: string): void => {
    const key = `${book.rootId}:${dirPath}`;
    let entry = map.get(key);
    if (!entry) {
      entry = {
        key,
        rootId: book.rootId,
        rootLabel: book.rootLabel,
        path: dirPath,
        bookCount: 0,
        pdfCount: 0,
      };
      map.set(key, entry);
    }
    entry.bookCount += 1;
    if (book.formats.includes('pdf')) {
      entry.pdfCount += 1;
    }
  };

  for (const book of books) {
    // Always record root-level entry for this root
    bump(book, '');
    if (!book.folderPath) continue;
    // Also record every ancestor prefix so selecting "日漫" matches "日漫/作者A"
    const segments = book.folderPath.split('/').filter(Boolean);
    let prefix = '';
    for (const seg of segments) {
      prefix = prefix ? `${prefix}/${seg}` : seg;
      bump(book, prefix);
    }
  }

  return [...map.values()].sort((a, b) => {
    const rootCmp = compareNatural(a.rootLabel, b.rootLabel);
    if (rootCmp !== 0) return rootCmp;
    return compareNatural(a.path, b.path);
  });
}

export async function previewDirectoryBooks(
  canonicalPath: string,
  label: string,
  excludedRelativePaths: readonly string[] = [],
  rootId?: string,
): Promise<RootPreviewPayload> {
  const tempRoot: LibraryRoot = {
    id: rootId ?? 'preview',
    path: canonicalPath,
    label,
    addedAt: Date.now(),
  };
  const partial = await scanSingleRoot(tempRoot);
  const excludedSet = new Set(excludedRelativePaths);
  const books = partial.books
    .sort((a, b) => compareNatural(a.relativePath, b.relativePath))
    .map((b) => ({
      relativePath: b.relativePath,
      title: b.title,
      folderPath: b.folderPath,
      formats: b.formats,
      chapterCount: b.chapters.length,
      chapterTitles: b.chapters.slice(0, 50).map((c) => c.title),
      included: !excludedSet.has(b.relativePath),
    }));
  return {
    ...(rootId ? { rootId } : {}),
    path: canonicalPath,
    label,
    books,
    unsupportedCount: partial.unsupportedCount,
    warnings: partial.warnings,
  };
}

export async function scanLibraryRoots(roots: LibraryRoot[]): Promise<ScanResult> {
  const books: IndexedBook[] = [];
  const warnings: ScanWarning[] = [];
  const excludedCounts: Record<string, number> = {};
  let unsupportedCount = 0;

  for (const root of roots) {
    const partial = await scanSingleRoot(root);
    const excludedSet = new Set(root.excludedRelativePaths ?? []);
    let hiddenCount = 0;
    for (const book of partial.books) {
      if (excludedSet.has(book.relativePath)) {
        hiddenCount += 1;
        continue;
      }
      books.push(book);
    }
    excludedCounts[root.id] = hiddenCount;
    warnings.push(...partial.warnings);
    unsupportedCount += partial.unsupportedCount;
  }

  books.sort((a, b) => compareNatural(a.title, b.title));

  const booksById = new Map<string, IndexedBook>();
  const chaptersById = new Map<string, IndexedChapter>();
  for (const book of books) {
    booksById.set(book.id, book);
    for (const chapter of book.chapters) {
      chaptersById.set(chapter.id, chapter);
    }
  }

  return {
    books,
    booksById,
    chaptersById,
    subdirectories: buildSubdirectories(books),
    excludedCounts,
    warnings,
    unsupportedCount,
    scannedAt: Date.now(),
  };
}
