/**
 * A small ZIP reader for sds-build-tokens, built on Node's zlib so the package needs no
 * unzip dependency.
 *
 * It reads what Subliminal Relay's "Download All (.zip)" produces, and what the usual OS
 * "Compress" commands produce: entries that are stored or deflated, with no encryption and no
 * ZIP64 (a token export is far below 4 GB and 65,535 files). Anything else fails with a clear
 * message instead of producing wrong files.
 *
 * Every entry is written as a plain file or folder: symlink entries are not recreated as links,
 * and no path may leave the extract folder.
 *
 * Layout used (APPNOTE.TXT): the End of Central Directory record at the end of the file points at
 * the central directory, which lists every entry and the offset of its local header; the
 * compressed data follows each local header.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, isAbsolute, join, normalize, relative, sep } from 'path';
import { inflateRawSync } from 'zlib';

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;
const EOCD_MIN_SIZE = 22;
const MAX_COMMENT = 0xffff;
/**
 * Largest entry we will decompress. A real token file is well under 1 MB; the cap stops a crafted
 * ZIP ("zip bomb") from making the build allocate gigabytes.
 */
const MAX_ENTRY_SIZE = 64 * 1024 * 1024;

const METHOD_STORED = 0;
const METHOD_DEFLATED = 8;
const FLAG_ENCRYPTED = 0x1;
const FLAG_UTF8 = 0x800;

// ─── CRC-32 (zlib.crc32 needs Node ≥ 22.2; the package supports Node 20) ─────

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// ─── Reading ──────────────────────────────────────────────────────────────────

class ZipError extends Error {
  constructor(zipPath, message) {
    super(`${zipPath}: ${message}`);
    this.name = 'ZipError';
  }
}

function findEndOfCentralDirectory(buf, fail) {
  // The record is 22 bytes plus a comment of up to 65,535 bytes, so it starts somewhere in the
  // file's last 65,557 bytes. Search backwards for its signature.
  const stop = Math.max(0, buf.length - EOCD_MIN_SIZE - MAX_COMMENT);
  for (let i = buf.length - EOCD_MIN_SIZE; i >= stop; i--) {
    if (buf.readUInt32LE(i) === EOCD_SIGNATURE) return i;
  }
  fail('not a ZIP file (no end-of-central-directory record).');
}

/**
 * Lists a ZIP's entries and reads their contents.
 * @param {string} zipPath
 * @returns {{ name: string, isDirectory: boolean, data: Buffer }[]}
 */
export function readZip(zipPath) {
  const fail = (message) => {
    throw new ZipError(zipPath, message);
  };
  const buf = readFileSync(zipPath);
  if (buf.length < EOCD_MIN_SIZE) fail('not a ZIP file (too small).');

  const eocd = findEndOfCentralDirectory(buf, fail);
  const entryCount = buf.readUInt16LE(eocd + 10);
  const centralSize = buf.readUInt32LE(eocd + 12);
  const centralOffset = buf.readUInt32LE(eocd + 16);
  if (entryCount === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) {
    fail('ZIP64 archives are not supported. Re-export it from Relay.');
  }
  if (centralOffset + centralSize > eocd) fail('the central directory is out of bounds.');

  const entries = [];
  let p = centralOffset;
  for (let i = 0; i < entryCount; i++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== CENTRAL_SIGNATURE) {
      fail(`entry ${i + 1} of ${entryCount} has a corrupt central directory header.`);
    }
    const flags = buf.readUInt16LE(p + 8);
    const method = buf.readUInt16LE(p + 10);
    const expectedCrc = buf.readUInt32LE(p + 16);
    const compressedSize = buf.readUInt32LE(p + 20);
    const size = buf.readUInt32LE(p + 24);
    const nameLength = buf.readUInt16LE(p + 28);
    const extraLength = buf.readUInt16LE(p + 30);
    const commentLength = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    const rawName = buf.subarray(p + 46, p + 46 + nameLength);
    // Names are CP437 unless flagged UTF-8; token file names are ASCII, where the two agree.
    const name = rawName.toString(flags & FLAG_UTF8 ? 'utf8' : 'latin1');
    p += 46 + nameLength + extraLength + commentLength;

    if (size > MAX_ENTRY_SIZE) {
      fail(`"${name}" is ${size} bytes uncompressed, over the ${MAX_ENTRY_SIZE}-byte limit.`);
    }
    if (flags & FLAG_ENCRYPTED) fail(`"${name}" is encrypted, which is not supported.`);
    const isDirectory = name.endsWith('/');
    if (isDirectory) {
      entries.push({ name, isDirectory, data: Buffer.alloc(0) });
      continue;
    }

    if (localOffset + 30 > buf.length || buf.readUInt32LE(localOffset) !== LOCAL_SIGNATURE) {
      fail(`"${name}" has a corrupt local header.`);
    }
    // The local header's name and extra field can differ in length from the central copy.
    const dataStart =
      localOffset + 30 + buf.readUInt16LE(localOffset + 26) + buf.readUInt16LE(localOffset + 28);
    if (dataStart + compressedSize > buf.length) fail(`"${name}" is truncated.`);
    const raw = buf.subarray(dataStart, dataStart + compressedSize);

    let data;
    if (method === METHOD_STORED) data = Buffer.from(raw);
    else if (method === METHOD_DEFLATED) {
      try {
        // Never inflate past the declared size, whatever the data says.
        data = inflateRawSync(raw, { maxOutputLength: Math.max(size, 1) });
      } catch (err) {
        fail(`"${name}" could not be decompressed (${err.message}).`);
      }
    } else
      fail(`"${name}" uses compression method ${method}; only stored and deflate are supported.`);

    if (data.length !== size) fail(`"${name}" decompressed to the wrong size.`);
    if (crc32(data) !== expectedCrc) fail(`"${name}" failed its CRC check; the file is corrupt.`);
    entries.push({ name, isDirectory, data });
  }
  return entries;
}

/**
 * Extracts every entry into `destDir`. Entries whose path would land outside `destDir`
 * (absolute paths or `..`, "zip slip") fail the extraction rather than being written.
 * @param {string} zipPath
 * @param {string} destDir
 */
export function extractZip(zipPath, destDir) {
  const entries = readZip(zipPath);
  for (const { name, isDirectory } of entries) {
    const target = normalize(join(destDir, name));
    const rel = relative(destDir, target);
    if (
      isAbsolute(name) ||
      rel.startsWith('..') ||
      isAbsolute(rel) ||
      rel.split(sep).includes('..')
    ) {
      throw new ZipError(zipPath, `"${name}" would be written outside the extract folder.`);
    }
    if (isDirectory) mkdirSync(target, { recursive: true });
  }
  for (const { name, isDirectory, data } of entries) {
    if (isDirectory) continue;
    const target = join(destDir, name);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, data);
  }
}
