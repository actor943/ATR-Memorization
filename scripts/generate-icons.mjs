import { mkdir, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';

const output = 'src-tauri/icons';

function crcTable() {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
}

const table = crcTable();

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) value = table[(value ^ byte) & 0xff] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function drawThickLine(pixels, size, from, to, thickness) {
  const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1])) * 2;
  const radius = Math.max(1, Math.round(thickness / 2));

  for (let step = 0; step <= steps; step += 1) {
    const progress = steps === 0 ? 0 : step / steps;
    const x = Math.round(from[0] + (to[0] - from[0]) * progress);
    const y = Math.round(from[1] + (to[1] - from[1]) * progress);

    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const px = x + dx;
        const py = y + dy;
        if (px < 0 || py < 0 || px >= size || py >= size) continue;
        const offset = py * (size * 4 + 1) + 1 + px * 4;
        pixels[offset] = 255;
        pixels[offset + 1] = 255;
        pixels[offset + 2] = 255;
        pixels[offset + 3] = 255;
      }
    }
  }
}

function png(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const background = [31, 77, 59, 255];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = y * (size * 4 + 1) + 1 + x * 4;
      raw[offset] = background[0];
      raw[offset + 1] = background[1];
      raw[offset + 2] = background[2];
      raw[offset + 3] = background[3];
    }
  }

  const point = (x, y) => [Math.round(x * size), Math.round(y * size)];
  const thickness = Math.max(2, Math.round(size * 0.07));
  const strokes = [
    [point(0.2, 0.72), point(0.5, 0.26)],
    [point(0.5, 0.26), point(0.8, 0.72)],
    [point(0.34, 0.56), point(0.66, 0.56)]
  ];
  for (const [from, to] of strokes) drawThickLine(raw, size, from, to, thickness);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function ico(pngData) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);

  const entry = Buffer.alloc(16);
  entry[0] = 32;
  entry[1] = 32;
  entry[4] = 1;
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngData.length, 8);
  entry.writeUInt32LE(22, 12);

  return Buffer.concat([header, entry, pngData]);
}

function icns(pngData) {
  const entryLength = 8 + pngData.length;
  const header = Buffer.alloc(8);
  header.write('icns', 0, 'ascii');
  header.writeUInt32BE(8 + entryLength, 4);
  const entry = Buffer.alloc(8);
  entry.write('ic09', 0, 'ascii');
  entry.writeUInt32BE(entryLength, 4);
  return Buffer.concat([header, entry, pngData]);
}

await mkdir(output, { recursive: true });

await writeFile(`${output}/32x32.png`, png(32));
await writeFile(`${output}/128x128.png`, png(128));
await writeFile(`${output}/128x128@2x.png`, png(256));
await writeFile(`${output}/icon.png`, png(512));
await writeFile(`${output}/icon.ico`, ico(png(32)));
await writeFile(`${output}/icon.icns`, icns(png(512)));

console.log('Generated Tauri icons in src-tauri/icons/');
