import { createHash } from 'node:crypto';
import { lstat, readdir, realpath, stat } from 'node:fs/promises';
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
  ScanWarning,
} from '../shared/types.ts';
import { isPathInside } from './path-guard.ts';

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
  rootRealPath: string;
  kind: BookKind;
  title: string;
  relativePath: string;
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

interface DirInspection {
  directImages: Array<{ name: string; fullPath: string; mtimeMs: number; size: number }>;
  directFiles: Array<{ name: string; fullPath: string; format: ChapterFormat; mtimeMs: number; size: number }>;
  subDirs: Array<{ name: string; fullPath: string; realPath: string; mtimeMs: number }>;
  unsupportedCount: number;
}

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
          // Block symlinks escaping configured library root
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
      }
    }
  }

  result.directImages.sort((a, b) => compareNatural(a.name, b.name));
  result.directFiles.sort((a, b) => compareNatural(a.name, b.name));
  result.subDirs.sort((a, b) => compareNatural(a.name, b.name));
  return result;
}

async function scanSingleRoot(root: LibraryRoot): Promise<{
  books: IndexedBook[];
  warnings: ScanWarning[];
  unsupportedCount: number;
}> {
  const warnings: ScanWarning[] = [];
  const books: IndexedBook[] = [];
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
      return { books, warnings, unsupportedCount };
    }
  } catch {
    warnings.push({
      rootId: root.id,
      path: root.path,
      code: 'ROOT_UNAVAILABLE',
      message: `无法访问目录（可能已断开或无权限）：${root.path}`,
    });
    return { books, warnings, unsupportedCount };
  }

  const rootStat = await stat(rootRealPath);
  const visitedInodes = new Set<string>([`${rootStat.dev}:${rootStat.ino}`]);
  const top = await inspectDir(rootRealPath, rootRealPath, visitedInodes);
  unsupportedCount += top.unsupportedCount;

  // Case A: Direct images right inside the root itself -> treat root itself as a single comic book
  if (top.directImages.length > 0 && top.subDirs.length === 0 && top.directFiles.length === 0) {
    const bookId = stableId([root.id, '.']);
    const chapterId = stableId([bookId, '.']);
    const maxMtime = Math.max(...top.directImages.map((i) => i.mtimeMs), rootStat.mtimeMs);
    const totalSize = top.directImages.reduce((sum, i) => sum + i.size, 0);
    const explicitCover = top.directImages.find((img) => isCoverFilename(img.name));
    const cover = explicitCover ?? top.directImages[0];
    books.push({
      id: bookId,
      rootId: root.id,
      rootRealPath,
      kind: 'comic',
      title: root.label || path.basename(rootRealPath),
      relativePath: '.',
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
          pageCount: top.directImages.length,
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
    return { books, warnings, unsupportedCount };
  }

  // Case B: Direct archive/PDF files under root -> each file is a 1-chapter book
  for (const file of top.directFiles) {
    const relPath = file.name;
    const bookId = stableId([root.id, relPath]);
    const chapterId = stableId([bookId, file.name]);
    const title = stripExt(file.name);
    books.push({
      id: bookId,
      rootId: root.id,
      rootRealPath,
      kind: 'comic',
      title,
      relativePath: relPath,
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
    });
  }

  // Case C: Subdirectories under root -> each subdirectory is a book (single-chapter or multi-chapter)
  for (const sub of top.subDirs) {
    const level1 = await inspectDir(sub.realPath, rootRealPath, visitedInodes);
    unsupportedCount += level1.unsupportedCount;

    const bookId = stableId([root.id, sub.name]);
    const chapters: IndexedChapter[] = [];
    const formats = new Set<ChapterFormat>();
    let explicitCover: { fullPath: string; size: number; mtimeMs: number } | null = null;

    const coverCandidate = level1.directImages.find((img) => isCoverFilename(img.name));
    if (coverCandidate) {
      explicitCover = coverCandidate;
    }

    // Sub-case C1: Direct archive/PDF volumes inside book dir
    for (const file of level1.directFiles) {
      const rel = `${sub.name}/${file.name}`;
      formats.add(file.format);
      chapters.push({
        id: stableId([bookId, rel]),
        bookId,
        rootId: root.id,
        rootRealPath,
        title: stripExt(file.name),
        relativePath: rel,
        sourcePath: file.fullPath,
        format: file.format,
        contentKind: 'pages',
        pageCount: null,
        sizeBytes: file.size,
        mtimeMs: file.mtimeMs,
        index: 0,
      });
    }

    // Sub-case C2: Chapter subdirectories inside book dir (depth 2)
    for (const childDir of level1.subDirs) {
      const level2 = await inspectDir(childDir.realPath, rootRealPath, visitedInodes);
      unsupportedCount += level2.unsupportedCount;

      if (level2.directImages.length > 0) {
        const rel = `${sub.name}/${childDir.name}`;
        const maxMtime = Math.max(...level2.directImages.map((i) => i.mtimeMs), childDir.mtimeMs);
        const totalSize = level2.directImages.reduce((sum, i) => sum + i.size, 0);
        formats.add('folder');
        chapters.push({
          id: stableId([bookId, rel]),
          bookId,
          rootId: root.id,
          rootRealPath,
          title: childDir.name,
          relativePath: rel,
          sourcePath: childDir.realPath,
          format: 'folder',
          contentKind: 'pages',
          pageCount: level2.directImages.length,
          sizeBytes: totalSize,
          mtimeMs: maxMtime,
          index: 0,
          coverImagePath: level2.directImages[0]?.fullPath,
        });
      }

      // Also support archives/PDFs placed one level deeper (e.g. Series/Season1/Vol01.cbz)
      for (const nestedFile of level2.directFiles) {
        const rel = `${sub.name}/${childDir.name}/${nestedFile.name}`;
        formats.add(nestedFile.format);
        chapters.push({
          id: stableId([bookId, rel]),
          bookId,
          rootId: root.id,
          rootRealPath,
          title: `${childDir.name} / ${stripExt(nestedFile.name)}`,
          relativePath: rel,
          sourcePath: nestedFile.fullPath,
          format: nestedFile.format,
          contentKind: 'pages',
          pageCount: null,
          sizeBytes: nestedFile.size,
          mtimeMs: nestedFile.mtimeMs,
          index: 0,
        });
      }
    }

    // Sub-case C3: Direct images inside book dir (excluding standalone cover image when other chapters exist)
    const contentImages =
      chapters.length > 0
        ? level1.directImages.filter((img) => !isCoverFilename(img.name))
        : level1.directImages;

    if (contentImages.length > 0) {
      const rel = sub.name;
      const maxMtime = Math.max(...contentImages.map((i) => i.mtimeMs), sub.mtimeMs);
      const totalSize = contentImages.reduce((sum, i) => sum + i.size, 0);
      formats.add('folder');
      chapters.push({
        id: stableId([bookId, rel]),
        bookId,
        rootId: root.id,
        rootRealPath,
        title: chapters.length > 0 ? `${sub.name} (散页)` : sub.name,
        relativePath: rel,
        sourcePath: sub.realPath,
        format: 'folder',
        contentKind: 'pages',
        pageCount: contentImages.length,
        sizeBytes: totalSize,
        mtimeMs: maxMtime,
        index: 0,
        coverImagePath: contentImages[0]?.fullPath,
      });
    }

    if (chapters.length === 0) continue;

    chapters.sort((a, b) => compareNatural(a.relativePath, b.relativePath));
    chapters.forEach((chapter, idx) => {
      chapter.index = idx;
    });

    const latestMtime = Math.max(...chapters.map((c) => c.mtimeMs), sub.mtimeMs);
    const firstChapter = chapters[0];
    const coverFilePath = explicitCover?.fullPath ?? firstChapter.coverImagePath ?? null;
    const coverSig = explicitCover
      ? `${explicitCover.size}:${Math.round(explicitCover.mtimeMs)}`
      : `${firstChapter.sizeBytes}:${Math.round(firstChapter.mtimeMs)}`;

    books.push({
      id: bookId,
      rootId: root.id,
      rootRealPath,
      kind: 'comic',
      title: sub.name,
      relativePath: sub.name,
      sourcePath: sub.realPath,
      formats: [...formats],
      chapters,
      updatedAt: Math.round(latestMtime),
      coverFilePath,
      coverSignature: coverSig,
    });
  }

  return { books, warnings, unsupportedCount };
}

export async function scanLibraryRoots(roots: LibraryRoot[]): Promise<ScanResult> {
  const books: IndexedBook[] = [];
  const warnings: ScanWarning[] = [];
  let unsupportedCount = 0;

  for (const root of roots) {
    const partial = await scanSingleRoot(root);
    books.push(...partial.books);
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
    warnings,
    unsupportedCount,
    scannedAt: Date.now(),
  };
}
