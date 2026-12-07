import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { deflateRawSync } from 'zlib';
// @ts-expect-error — a plain ESM build script, no type declarations.
import { readZip, extractZip } from '../../unzip.mjs';

/**
 * sds-build-tokens reads Relay's "Download All (.zip)" with its own ZIP reader (unzip.mjs)
 * instead of a dependency. These tests build small ZIPs by hand, so they cover the format
 * itself: stored and deflated entries, folders, and the failures that must not write files.
 */

// ─── A minimal ZIP writer, the counterpart of unzip.mjs ──────────────────────

function crc32(buf: Buffer) {
  let c = 0xffffffff;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return (c ^ 0xffffffff) >>> 0;
}

interface Entry {
  name: string;
  content?: string;
  method?: 0 | 8 | 12;
  flags?: number;
  /** Overrides the stored CRC, to simulate corruption. */
  crc?: number;
}

function makeZip(entries: Entry[]) {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.name, 'utf8');
    const data = Buffer.from(e.content ?? '', 'utf8');
    const method = e.name.endsWith('/') ? 0 : (e.method ?? 8);
    const body = method === 8 ? deflateRawSync(data) : data;
    const crc = e.crc ?? crc32(data);
    const flags = (e.flags ?? 0) | 0x800;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, body);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(flags, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);

    offset += local.length + name.length + body.length;
  }
  const central = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(central.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, central, eocd]);
}

// ─── Tests ────────────────────────────────────────────────────────────────────

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'sds-unzip-'));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

const write = (entries: Entry[]) => {
  const path = join(dir, 'tokens.zip');
  writeFileSync(path, makeZip(entries));
  return path;
};

describe('unzip.mjs', () => {
  it('reads deflated and stored entries', () => {
    const json = JSON.stringify({ Colors: { Light: { Primary: '#3e5cff' } } }, null, 2);
    const zip = write([
      { name: 'Brand.Subliminal.tokens.json', content: json },
      { name: 'text-styles.json', content: '[]', method: 0 },
    ]);
    const entries = readZip(zip);
    expect(entries.map((e: { name: string }) => e.name)).toEqual([
      'Brand.Subliminal.tokens.json',
      'text-styles.json',
    ]);
    expect(entries[0].data.toString()).toBe(json);
    expect(entries[1].data.toString()).toBe('[]');
  });

  it('extracts files, including inside a wrapping folder', () => {
    const zip = write([
      { name: 'subliminal-tokens/' },
      { name: 'subliminal-tokens/Color mode.Lightmode.tokens.json', content: '{"a":1}' },
    ]);
    const out = join(dir, 'out');
    extractZip(zip, out);
    expect(
      readFileSync(join(out, 'subliminal-tokens', 'Color mode.Lightmode.tokens.json'), 'utf8'),
    ).toBe('{"a":1}');
  });

  it('refuses entries that would land outside the extract folder, writing nothing', () => {
    const zip = write([
      { name: 'ok.json', content: '{}' },
      { name: '../escaped.json', content: '{}' },
    ]);
    const out = join(dir, 'out');
    expect(() => extractZip(zip, out)).toThrow(/outside the extract folder/);
    expect(existsSync(join(dir, 'escaped.json'))).toBe(false);
    expect(existsSync(join(out, 'ok.json'))).toBe(false);
  });

  it('refuses an entry that inflates past its declared size (zip bomb)', () => {
    const path = join(dir, 'bomb.zip');
    const zip = makeZip([{ name: 'a.json', content: 'x'.repeat(100_000) }]);
    // Shrink the declared uncompressed size in both headers; the data still inflates to 100 kB.
    const central = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
    zip.writeUInt32LE(10, 22);
    zip.writeUInt32LE(10, central + 24);
    writeFileSync(path, zip);
    expect(() => readZip(path)).toThrow();
  });

  it('fails on a corrupt entry (CRC mismatch)', () => {
    const zip = write([{ name: 'a.json', content: '{}', crc: 0x12345678 }]);
    expect(() => readZip(zip)).toThrow(/CRC/);
  });

  it('fails on an unsupported compression method', () => {
    const zip = write([{ name: 'a.json', content: '{}', method: 12 }]);
    expect(() => readZip(zip)).toThrow(/compression method 12/);
  });

  it('fails on encrypted entries', () => {
    const zip = write([{ name: 'a.json', content: '{}', method: 0, flags: 0x1 }]);
    expect(() => readZip(zip)).toThrow(/encrypted/);
  });

  it('fails on a file that is not a ZIP', () => {
    const path = join(dir, 'not.zip');
    writeFileSync(path, JSON.stringify({ hello: 'world', padding: 'x'.repeat(64) }));
    expect(() => readZip(path)).toThrow(/not a ZIP file/);
  });
});
