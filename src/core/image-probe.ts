import { open } from 'node:fs/promises';
import { detectImageMime } from '../shared/mime.ts';

export interface ImageDimensions {
  width: number;
  height: number;
  mime: string;
}

function readUint16BE(buf: Uint8Array, offset: number): number {
  return (buf[offset] << 8) | buf[offset + 1];
}

function readUint16LE(buf: Uint8Array, offset: number): number {
  return buf[offset] | (buf[offset + 1] << 8);
}

function readUint32BE(buf: Uint8Array, offset: number): number {
  return (
    ((buf[offset] << 24) >>> 0) +
    ((buf[offset + 1] << 16) >>> 0) +
    ((buf[offset + 2] << 8) >>> 0) +
    buf[offset + 3]
  );
}

function readUint32LE(buf: Uint8Array, offset: number): number {
  return (
    buf[offset] +
    (buf[offset + 1] << 8) +
    (buf[offset + 2] << 16) +
    ((buf[offset + 3] << 24) >>> 0)
  );
}

function readInt32LE(buf: Uint8Array, offset: number): number {
  return (
    buf[offset] |
    (buf[offset + 1] << 8) |
    (buf[offset + 2] << 16) |
    (buf[offset + 3] << 24)
  );
}

function probePng(buf: Uint8Array): ImageDimensions | null {
  if (buf.length < 24) return null;
  // IHDR chunk starts at offset 12
  if (buf[12] !== 0x49 || buf[13] !== 0x48 || buf[14] !== 0x44 || buf[15] !== 0x52) {
    return null;
  }
  const width = readUint32BE(buf, 16);
  const height = readUint32BE(buf, 20);
  if (width <= 0 || height <= 0) return null;
  return { width, height, mime: 'image/png' };
}

function probeGif(buf: Uint8Array): ImageDimensions | null {
  if (buf.length < 10) return null;
  const width = readUint16LE(buf, 6);
  const height = readUint16LE(buf, 8);
  if (width <= 0 || height <= 0) return null;
  return { width, height, mime: 'image/gif' };
}

function probeBmp(buf: Uint8Array): ImageDimensions | null {
  if (buf.length < 26) return null;
  const dibSize = readUint32LE(buf, 14);
  if (dibSize < 12) return null;
  if (dibSize === 12) {
    const width = readUint16LE(buf, 18);
    const height = readUint16LE(buf, 20);
    if (width <= 0 || height <= 0) return null;
    return { width, height, mime: 'image/bmp' };
  }
  const width = Math.abs(readInt32LE(buf, 18));
  const height = Math.abs(readInt32LE(buf, 22));
  if (width <= 0 || height <= 0) return null;
  return { width, height, mime: 'image/bmp' };
}

function probeWebp(buf: Uint8Array): ImageDimensions | null {
  if (buf.length < 30) return null;
  const chunk = String.fromCharCode(buf[12], buf[13], buf[14], buf[15]);
  if (chunk === 'VP8X') {
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    if (width > 0 && height > 0) return { width, height, mime: 'image/webp' };
  } else if (chunk === 'VP8L') {
    if (buf[20] !== 0x2f) return null;
    const bits = readUint32LE(buf, 21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    if (width > 0 && height > 0) return { width, height, mime: 'image/webp' };
  } else if (chunk === 'VP8 ') {
    if (buf[23] !== 0x9d || buf[24] !== 0x01 || buf[25] !== 0x2a) return null;
    const width = readUint16LE(buf, 26) & 0x3fff;
    const height = readUint16LE(buf, 28) & 0x3fff;
    if (width > 0 && height > 0) return { width, height, mime: 'image/webp' };
  }
  return null;
}

function probeJpeg(buf: Uint8Array): ImageDimensions | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 3 < buf.length) {
    while (offset < buf.length && buf[offset] !== 0xff) {
      offset += 1;
    }
    while (offset < buf.length && buf[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= buf.length) break;
    const marker = buf[offset];
    offset += 1;

    // Standalone markers without length
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (marker === 0xda) {
      // Start of Scan: dimensions should have appeared before SOS
      break;
    }
    if (offset + 2 > buf.length) break;
    const segLen = readUint16BE(buf, offset);
    if (segLen < 2) break;

    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof) {
      if (offset + 7 > buf.length) return null;
      const height = readUint16BE(buf, offset + 3);
      const width = readUint16BE(buf, offset + 5);
      if (width > 0 && height > 0) {
        return { width, height, mime: 'image/jpeg' };
      }
      return null;
    }
    offset += segLen;
  }
  return null;
}

export function probeImageBytes(buf: Uint8Array): ImageDimensions | null {
  const mime = detectImageMime(buf);
  switch (mime) {
    case 'image/png':
      return probePng(buf);
    case 'image/jpeg':
      return probeJpeg(buf);
    case 'image/webp':
      return probeWebp(buf);
    case 'image/gif':
      return probeGif(buf);
    case 'image/bmp':
      return probeBmp(buf);
    default:
      return null;
  }
}

export async function probeImageFile(
  filePath: string,
  maxBytes: number = 65_536,
): Promise<ImageDimensions | null> {
  const handle = await open(filePath, 'r');
  try {
    const buffer = Buffer.allocUnsafe(maxBytes);
    const { bytesRead } = await handle.read(buffer, 0, maxBytes, 0);
    return probeImageBytes(buffer.subarray(0, bytesRead));
  } finally {
    await handle.close();
  }
}
