export const IMAGE_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.avif',
  '.bmp',
]);

export const ARCHIVE_EXTENSIONS = new Set(['.cbz', '.zip', '.cbr', '.rar']);
export const PDF_EXTENSIONS = new Set(['.pdf']);
export const UNSUPPORTED_BOOK_EXTENSIONS = new Set(['.cb7', '.7z', '.epub', '.mobi', '.azw3', '.djvu']);

const IGNORED_BASENAMES = new Set(['.ds_store', 'thumbs.db', 'desktop.ini', '@eadir', '__macosx']);

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function compareNatural(a: string, b: string): number {
  return collator.compare(a, b);
}

export function extLower(filename: string): string {
  const normalized = filename.replace(/\\/g, '/');
  const slash = normalized.lastIndexOf('/');
  const base = slash >= 0 ? normalized.slice(slash + 1) : normalized;
  const dot = base.lastIndexOf('.');
  if (dot <= 0) return '';
  return base.slice(dot).toLowerCase();
}

export function isIgnoredEntryName(entryPath: string): boolean {
  const normalized = entryPath.replace(/\\/g, '/');
  const segments = normalized.split('/').filter(Boolean);
  if (segments.length === 0) return true;
  for (const segment of segments) {
    const lower = segment.toLowerCase();
    if (segment.startsWith('.') || IGNORED_BASENAMES.has(lower)) {
      return true;
    }
  }
  return false;
}

export function isImageFilename(filename: string): boolean {
  if (isIgnoredEntryName(filename)) return false;
  return IMAGE_EXTENSIONS.has(extLower(filename));
}

export function mimeFromExtension(filename: string): string {
  switch (extLower(filename)) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.webp':
      return 'image/webp';
    case '.gif':
      return 'image/gif';
    case '.avif':
      return 'image/avif';
    case '.bmp':
      return 'image/bmp';
    default:
      return 'application/octet-stream';
  }
}

export function detectImageMime(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return 'image/gif';
  }
  if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return 'image/bmp';
  }
  if (
    bytes.length >= 12 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (brand === 'avif' || brand === 'avis' || brand === 'mif1') {
      return 'image/avif';
    }
  }
  return null;
}

export function isAnimatedGif(bytes: Uint8Array): boolean {
  if (detectImageMime(bytes) !== 'image/gif') return false;
  let frames = 0;
  let i = 10;
  if (i >= bytes.length) return false;
  const packed = bytes[10];
  i = 13;
  if ((packed & 0x80) !== 0) {
    i += 3 * (1 << ((packed & 0x07) + 1));
  }
  while (i < bytes.length) {
    const block = bytes[i++];
    if (block === 0x2c) {
      frames += 1;
      if (frames >= 2) return true;
      if (i + 9 > bytes.length) break;
      const imgPacked = bytes[i + 8];
      i += 9;
      if ((imgPacked & 0x80) !== 0) {
        i += 3 * (1 << ((imgPacked & 0x07) + 1));
      }
      i += 1; // LZW minimum code size
      while (i < bytes.length) {
        const subLen = bytes[i++];
        if (subLen === 0) break;
        i += subLen;
      }
    } else if (block === 0x21) {
      i += 1; // label
      while (i < bytes.length) {
        const subLen = bytes[i++];
        if (subLen === 0) break;
        i += subLen;
      }
    } else if (block === 0x3b) {
      break;
    } else {
      break;
    }
  }
  return false;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
