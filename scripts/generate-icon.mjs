import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const BUILD_DIR = path.join(ROOT_DIR, 'build');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, crcInput, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function blendPixel(buf, size, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= size || y >= size || a <= 0) return;
  const idx = (y * size + x) * 4;
  const sa = a / 255;
  const da = buf[idx + 3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  buf[idx] = Math.round((r * sa + buf[idx] * da * (1 - sa)) / outA);
  buf[idx + 1] = Math.round((g * sa + buf[idx + 1] * da * (1 - sa)) / outA);
  buf[idx + 2] = Math.round((b * sa + buf[idx + 2] * da * (1 - sa)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

function roundedRectMask(u, v, half, radius) {
  const dx = Math.max(0, Math.abs(u) - (half - radius));
  const dy = Math.max(0, Math.abs(v) - (half - radius));
  return Math.hypot(dx, dy) - radius;
}

/**
 * Renders a crisp 2.5D Cozy Tech Studio Isometric Cube & AI Spark emblem.
 */
function renderIconRgba(size) {
  const buf = Buffer.alloc(size * size * 4);
  const s = size;

  // Isometric cube faces in normalized coordinates [-1, 1]
  const topPoly = [
    [0.0, -0.58],
    [0.5, -0.29],
    [0.0, 0.0],
    [-0.5, -0.29],
  ];
  const leftPoly = [
    [-0.5, -0.29],
    [0.0, 0.0],
    [0.0, 0.58],
    [-0.5, 0.29],
  ];
  const rightPoly = [
    [0.0, 0.0],
    [0.5, -0.29],
    [0.5, 0.29],
    [0.0, 0.58],
  ];
  // Outer bevel plate beneath cube
  const basePlate = [
    [0.0, -0.08],
    [0.64, 0.28],
    [0.0, 0.68],
    [-0.64, 0.28],
  ];

  // Sub-sampling (2x2) for crisp anti-aliased edges at every ICO resolution
  const samples = [
    [0.25, 0.25],
    [0.75, 0.25],
    [0.25, 0.75],
    [0.75, 0.75],
  ];

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      let accR = 0;
      let accG = 0;
      let accB = 0;
      let accA = 0;

      for (const [sx, sy] of samples) {
        const nx = ((x + sx) / s) * 2 - 1;
        const ny = ((y + sy) / s) * 2 - 1;

        const dCard = roundedRectMask(nx, ny, 0.9, 0.24);
        if (dCard > 0.02) continue;

        let r = 246;
        let g = 242;
        let b = 234;
        let a = 255;

        // Warm graphite rounded-square outline ring
        if (dCard > -0.075) {
          r = 51;
          g = 61;
          b = 75;
        } else {
          // Subtle studio sage-cream gradient background
          const grad = (ny + 0.9) / 1.8;
          r = Math.round(252 - grad * 20);
          g = Math.round(249 - grad * 16);
          b = Math.round(240 - grad * 22);

          // Soft shadow under isometric machine
          if (pointInPolygon(nx, ny, basePlate)) {
            r = 212;
            g = 219;
            b = 205;
          }

          // Isometric AI Factory Core cube faces
          if (pointInPolygon(nx, ny, topPoly)) {
            r = 123;
            g = 206;
            b = 212; // Teal top light
          } else if (pointInPolygon(nx, ny, leftPoly)) {
            r = 85;
            g = 174;
            b = 181; // Teal mid-tone
          } else if (pointInPolygon(nx, ny, rightPoly)) {
            r = 52;
            g = 125;
            b = 131; // Deep teal shadow face
          }

          // Amber glowing AI node core on top face
          const distSpark = Math.hypot(nx - 0.0, ny + 0.29);
          if (distSpark < 0.16) {
            r = 251;
            g = 240;
            b = 225;
          }
          if (distSpark < 0.115) {
            r = 231;
            g = 164;
            b = 91; // Cozy amber LED core
          }

          // Clean graphite circuit line accents on left/right panels
          const onLeftBar =
            nx > -0.34 && nx < -0.14 && Math.abs(ny - (nx * 0.58 + 0.28)) < 0.032;
          const onRightBars =
            nx > 0.14 &&
            nx < 0.36 &&
            (Math.abs(ny - (-nx * 0.58 + 0.22)) < 0.025 ||
              Math.abs(ny - (-nx * 0.58 + 0.33)) < 0.025);
          if (onLeftBar || onRightBars) {
            r = 252;
            g = 250;
            b = 245;
          }
        }

        if (dCard > 0) {
          const edgeAlpha = Math.max(0, Math.min(1, 1 - dCard / 0.02));
          a = Math.round(255 * edgeAlpha);
        }

        accR += r * (a / 255);
        accG += g * (a / 255);
        accB += b * (a / 255);
        accA += a;
      }

      const avgA = Math.round(accA / 4);
      if (avgA > 0) {
        blendPixel(
          buf,
          s,
          x,
          y,
          Math.round(accR / (accA / 255)),
          Math.round(accG / (accA / 255)),
          Math.round(accB / (accA / 255)),
          avgA
        );
      }
    }
  }
  return buf;
}

function buildIco(entries) {
  const count = entries.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = 1 (ICO)
  header.writeUInt16LE(count, 4);

  const dir = Buffer.alloc(16 * count);
  let offset = 6 + 16 * count;
  const chunks = [header, dir];

  entries.forEach((entry, idx) => {
    const pos = idx * 16;
    dir[pos] = entry.size >= 256 ? 0 : entry.size;
    dir[pos + 1] = entry.size >= 256 ? 0 : entry.size;
    dir[pos + 2] = 0; // palette colors
    dir[pos + 3] = 0; // reserved
    dir.writeUInt16LE(1, pos + 4); // planes
    dir.writeUInt16LE(32, pos + 6); // bpp
    dir.writeUInt32LE(entry.png.length, pos + 8);
    dir.writeUInt32LE(offset, pos + 12);
    chunks.push(entry.png);
    offset += entry.png.length;
  });

  return Buffer.concat(chunks);
}

fs.mkdirSync(BUILD_DIR, { recursive: true });

const mainPng = encodePng(512, 512, renderIconRgba(512));
fs.writeFileSync(path.join(BUILD_DIR, 'icon.png'), mainPng);

const icoSizes = [16, 32, 48, 64, 128, 256];
const icoEntries = icoSizes.map((sz) => ({
  size: sz,
  png: encodePng(sz, sz, renderIconRgba(sz)),
}));
fs.writeFileSync(path.join(BUILD_DIR, 'icon.ico'), buildIco(icoEntries));

console.log('Generated build/icon.png and build/icon.ico successfully.');
