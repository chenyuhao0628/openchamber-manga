import { deflateRawSync, deflateSync } from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

/**
 * Generates a valid RGB PNG image with subtle gradient variation so encoders
 * (cwebp/sips) produce realistic compressed output.
 */
export function makePng(width: number, height: number, seed = 1): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB color type
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 3 + 1;
  const raw = Buffer.allocUnsafe(stride * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < width; x += 1) {
      const p = rowStart + 1 + x * 3;
      raw[p] = (x * 7 + y * 3 + seed * 41) & 0xff;
      raw[p + 1] = (x * 5 + y * 11 + seed * 73) & 0xff;
      raw[p + 2] = ((x ^ y) * 3 + seed * 19) & 0xff;
    }
  }

  const idat = deflateSync(raw, { level: 1 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export interface SyntheticZipEntry {
  name: string;
  data: Buffer;
  method?: 0 | 8;
  encrypted?: boolean;
  /** Override uncompressedSize header (for Zip Bomb testing) */
  fakeUncompressedSize?: number;
}

export function makeZipBuffer(entries: SyntheticZipEntry[]): Buffer {
  const localParts: Buffer[] = [];
  const cdParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const method = entry.method ?? 8;
    const compData = method === 8 ? deflateRawSync(entry.data) : entry.data;
    const crc = crc32(entry.data);
    const flags = 0x0800 | (entry.encrypted ? 0x0001 : 0);
    const uncompSize = entry.fakeUncompressedSize ?? entry.data.length;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compData.length, 18);
    local.writeUInt32LE(uncompSize, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);

    localParts.push(local, nameBuf, compData);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(flags, 8);
    cd.writeUInt16LE(method, 10);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(compData.length, 20);
    cd.writeUInt32LE(uncompSize, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt32LE(offset, 42);

    cdParts.push(cd, nameBuf);
    offset += local.length + nameBuf.length + compData.length;
  }

  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, cdBuf, eocd]);
}

export interface SyntheticRarEntry {
  name: string;
  data: Buffer;
  encrypted?: boolean;
}

/**
 * Generates a valid RAR4 archive (Store method 0x30) readable by official UnRAR / node-unrar-js.
 */
export function makeRar4Buffer(
  entries: SyntheticRarEntry[],
  options: { solid?: boolean } = {},
): Buffer {
  const parts: Buffer[] = [];
  // RAR4 signature marker block
  parts.push(Buffer.from([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00]));

  // Main archive header (type 0x73, size 13)
  const mainBody = Buffer.alloc(11);
  mainBody[0] = 0x73;
  const mainFlags = options.solid ? 0x0008 : 0x0000;
  mainBody.writeUInt16LE(mainFlags, 1);
  mainBody.writeUInt16LE(13, 3);
  const mainCrc = Buffer.alloc(2);
  mainCrc.writeUInt16LE(crc32(mainBody) & 0xffff, 0);
  parts.push(mainCrc, mainBody);

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const headSize = 32 + nameBuf.length;
    const body = Buffer.alloc(headSize - 2);
    body[0] = 0x74; // FILE_HEAD
    let flags = 0x8000; // LONG_BLOCK (ADD_SIZE present)
    if (options.solid && i > 0) flags |= 0x0010;
    if (entry.encrypted) flags |= 0x0004;
    body.writeUInt16LE(flags, 1);
    body.writeUInt16LE(headSize, 3);
    body.writeUInt32LE(entry.data.length, 5); // PACK_SIZE
    body.writeUInt32LE(entry.data.length, 9); // UNP_SIZE
    body[13] = 3; // Unix OS
    body.writeUInt32LE(crc32(entry.data), 14); // FILE_CRC
    body.writeUInt32LE(0x55210000, 18); // FTIME (DOS)
    body[22] = 20; // UNP_VER (2.0)
    body[23] = 0x30; // METHOD = Store
    body.writeUInt16LE(nameBuf.length, 24);
    body.writeUInt32LE(0x000081a4, 26); // ATTR
    nameBuf.copy(body, 30);

    const headCrc = Buffer.alloc(2);
    headCrc.writeUInt16LE(crc32(body) & 0xffff, 0);
    parts.push(headCrc, body, entry.data);
  }

  // ENDARC block (0x7b)
  const endBody = Buffer.from([0x7b, 0x00, 0x40, 0x07, 0x00]);
  const endCrc = Buffer.alloc(2);
  endCrc.writeUInt16LE(crc32(endBody) & 0xffff, 0);
  parts.push(endCrc, endBody);

  return Buffer.concat(parts);
}

/**
 * Generates a valid multi-page PDF with distinct page dimensions and vector strokes
 * suitable for Poppler pdfinfo & pdftoppm integration tests.
 */
export function makePdfBuffer(pages: Array<{ width: number; height: number }>): Buffer {
  const objects: string[] = [];
  const pageObjIds: number[] = [];

  // 1: Catalog, 2: Pages
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push(''); // placeholder for Pages object

  let nextId = 3;
  for (let i = 0; i < pages.length; i += 1) {
    const p = pages[i];
    const pageId = nextId++;
    const contentId = nextId++;
    pageObjIds.push(pageId);

    const stream = `0.15 0.25 0.45 rg 20 20 ${Math.max(10, p.width - 40)} ${Math.max(10, p.height - 40)} re f\n`;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.width} ${p.height}] /Contents ${contentId} 0 R /Resources << >> >>`,
    );
    objects.push(`<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}endstream`);
  }

  objects[1] = `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;

  let out = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(Buffer.byteLength(out, 'ascii'));
    out += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefPos = Buffer.byteLength(out, 'ascii');
  out += `xref\n0 ${objects.length + 1}\n`;
  out += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    out += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(out, 'ascii');
}
