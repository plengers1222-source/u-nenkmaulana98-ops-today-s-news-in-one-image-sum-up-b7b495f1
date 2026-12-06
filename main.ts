import * as fs from 'node:fs';
import * as path from 'node:path';
import * as zlib from 'node:zlib';

const WIDTH = 1024;
const HEIGHT = 1024;

// Colors
const COLOR_PAPER: [number, number, number] = [247, 242, 231]; // #f7f2e7
const COLOR_INK: [number, number, number] = [22, 19, 14];     // #16130e
const COLOR_RED: [number, number, number] = [179, 0, 27];     // #b3001b
const COLOR_MUTED: [number, number, number] = [107, 98, 82];   // #6b6252
const COLOR_WHITE: [number, number, number] = [255, 255, 255];
const COLOR_CARD_BG: [number, number, number] = [242, 237, 224];

const FONT: Record<string, string[]> = {
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  'B': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  'C': ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  'D': ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  'E': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  'F': ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  'G': ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.####'],
  'H': ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  'I': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  'J': ['..###', '....#', '....#', '....#', '#...#', '#...#', '.###.'],
  'K': ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  'L': ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  'M': ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#', '#...#'],
  'N': ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  'O': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  'P': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  'Q': ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  'R': ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  'S': ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  'T': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  'U': ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  'V': ['#...#', '#...#', '#...#', '#...#', '#.#.#', '.#.#.', '..#..'],
  'W': ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  'X': ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  'Y': ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  'Z': ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#..##', '#.#.#', '##..#', '#...#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '#####'],
  '2': ['.###.', '#...#', '....#', '.###.', '#....', '#....', '#####'],
  '3': ['.###.', '#...#', '....#', '.###.', '....#', '#...#', '.###.'],
  '4': ['#....', '#...#', '#...#', '#####', '....#', '....#', '....#'],
  '5': ['#####', '#....', '#....', '####.', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '#...#', '.###.'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.###.', '.###.'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '.##..', '..#..'],
  ';': ['.....', '..#..', '.....', '..#..', '.##..', '.##..', '..#..'],
  ':': ['.....', '..#..', '.....', '.....', '..#..', '.....', '.....'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '..#..', '..#..', '.....', '..#..'],
  "'": ['..#..', '..#..', '..#..', '.....', '.....', '.....', '.....'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '/': ['....#', '...#.', '..#..', '.#...', '#....', '.....', '.....'],
  '%': ['##..#', '##..#', '...#.', '..#..', '.#...', '#..##', '#..##'],
  '&': ['.##..', '#.#..', '#.#..', '.##.#', '#...#', '#...#', '.###.'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '·': ['.....', '.....', '..#..', '.....', '.....', '.....', '.....'],
};

function fillRect(buf: Uint8Array, x: number, y: number, w: number, h: number, color: [number, number, number]) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(WIDTH, Math.floor(x + w));
  const y1 = Math.min(HEIGHT, Math.floor(y + h));
  const [r, g, b] = color;
  for (let py = y0; py < y1; py++) {
    const rowOffset = py * WIDTH * 3;
    for (let px = x0; px < x1; px++) {
      const idx = rowOffset + px * 3;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
    }
  }
}

function hline(buf: Uint8Array, x: number, y: number, w: number, color: [number, number, number]) {
  fillRect(buf, x, y, w, 1, color);
}

function vline(buf: Uint8Array, x: number, y: number, h: number, color: [number, number, number]) {
  fillRect(buf, x, y, 1, h, color);
}

function drawDisc(buf: Uint8Array, cx: number, cy: number, radius: number, color: [number, number, number]) {
  const r2 = radius * radius;
  const x0 = Math.max(0, Math.floor(cx - radius));
  const x1 = Math.min(WIDTH, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const y1 = Math.min(HEIGHT, Math.ceil(cy + radius));
  const [r, g, b] = color;
  for (let py = y0; py < y1; py++) {
    const dy = py - cy;
    const rowOffset = py * WIDTH * 3;
    for (let px = x0; px < x1; px++) {
      const dx = px - cx;
      if (dx * dx + dy * dy <= r2) {
        const idx = rowOffset + px * 3;
        buf[idx] = r;
        buf[idx + 1] = g;
        buf[idx + 2] = b;
      }
    }
  }
}

function drawTriangle(buf: Uint8Array, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, color: [number, number, number]) {
  const minX = Math.max(0, Math.floor(Math.min(x1, x2, x3)));
  const maxX = Math.min(WIDTH, Math.ceil(Math.max(x1, x2, x3)));
  const minY = Math.max(0, Math.floor(Math.min(y1, y2, y3)));
  const maxY = Math.min(HEIGHT, Math.ceil(Math.max(y1, y2, y3)));

  const sign = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number) => {
    return (p1x - p3x) * (p2y - p3y) - (p2x - p3x) * (p1y - p3y);
  };

  const [r, g, b] = color;
  for (let py = minY; py < maxY; py++) {
    const rowOffset = py * WIDTH * 3;
    for (let px = minX; px < maxX; px++) {
      const d1 = sign(px, py, x1, y1, x2, y2);
      const d2 = sign(px, py, x2, y2, x3, y3);
      const d3 = sign(px, py, x3, y3, x1, y1);
      const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
      const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
      if (!(hasNeg && hasPos)) {
        const idx = rowOffset + px * 3;
        buf[idx] = r;
        buf[idx + 1] = g;
        buf[idx + 2] = b;
      }
    }
  }
}

function wrap(text: string, maxChars: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';
  for (const word of words) {
    if (currentLine === '') {
      currentLine = word;
    } else if ((currentLine + ' ' + word).length <= maxChars) {
      currentLine += ' ' + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine !== '') {
    lines.push(currentLine);
  }
  return lines;
}

function drawText(buf: Uint8Array, text: string, startX: number, startY: number, scale: number, color: [number, number, number]) {
  const upper = text.toUpperCase();
  let cx = startX;
  let cy = startY;
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    if (ch === '\n') {
      cx = startX;
      cy += 10 * scale;
      continue;
    }
    const glyph = FONT[ch] || FONT['?'];
    if (glyph) {
      for (let gy = 0; gy < 7; gy++) {
        const row = glyph[gy];
        for (let gx = 0; gx < 5; gx++) {
          if (row[gx] === '#') {
            fillRect(buf, cx + gx * scale, cy + gy * scale, scale, scale, color);
          }
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextBlock(buf: Uint8Array, text: string, x: number, startY: number, scale: number, innerWidth: number, color: [number, number, number]): { endY: number, lines: string[] } {
  const maxChars = Math.floor(innerWidth / (6 * scale));
  const lines = wrap(text, maxChars);
  const lineHeight = scale === 5 ? 45 : scale === 3 ? 27 : scale === 2 ? 17 : 9 * scale;
  let cy = startY;
  for (const line of lines) {
    drawText(buf, line, x, cy, scale, color);
    cy += lineHeight;
  }
  return { endY: cy, lines };
}

// Scene Drawing Helpers
function drawSeaScene(buf: Uint8Array, x: number, y: number, w: number, h: number) {
  fillRect(buf, x, y, w, h, COLOR_CARD_BG);
  // Sun disc top-right
  drawDisc(buf, x + w - 45, y + 45, 20, COLOR_RED);
  // Wavy sea lines
  for (let sy = y + 130; sy < y + h - 20; sy += 16) {
    for (let sx = x + 10; sx < x + w - 10; sx += 22) {
      hline(buf, sx, sy, 12, COLOR_MUTED);
    }
  }
  // Larger clearer jet silhouette tilted nose-down
  drawTriangle(buf, x + 70, y + 70, x + 130, y + 95, x + 85, y + 110, COLOR_INK);
  fillRect(buf, x + 60, y + 85, 36, 10, COLOR_INK);

  // Simple boat hull with a small cabin block
  const boatY = y + h - 55;
  fillRect(buf, x + 50, boatY, 130, 18, COLOR_INK);
  fillRect(buf, x + 75, boatY - 16, 70, 16, COLOR_PAPER);
  for (let bx = x + 60; bx < x + w - 60; bx += 10) {
    hline(buf, bx, boatY + 22, 6, COLOR_RED);
  }
}

function drawTunnelScene(buf: Uint8Array, x: number, y: number, w: number, h: number) {
  fillRect(buf, x, y, w, h, COLOR_CARD_BG);
  fillRect(buf, x + 10, y + 6, w - 20, h - 12, COLOR_PAPER);
  fillRect(buf, x + 18, y + 12, w - 36, h - 20, COLOR_CARD_BG);
  drawTriangle(buf, x + w / 2, y + 12, x + w / 2 - 10, y + h - 12, x + w / 2 + 10, y + h - 12, COLOR_RED);
  drawDisc(buf, x + w / 2, y + 25, 6, COLOR_RED);
}

function drawSatelliteScene(buf: Uint8Array, x: number, y: number, w: number, h: number) {
  fillRect(buf, x, y, w, h, COLOR_CARD_BG);
  fillRect(buf, x + 10, y + 8, 2, 2, COLOR_MUTED);
  fillRect(buf, x + w - 15, y + 12, 2, 2, COLOR_MUTED);
  fillRect(buf, x + 25, y + h - 12, 2, 2, COLOR_MUTED);
  const satX = x + w / 2 - 12;
  const satY = y + h / 2 - 6;
  fillRect(buf, satX, satY, 24, 12, COLOR_INK);
  fillRect(buf, satX - 18, satY + 3, 16, 6, COLOR_MUTED);
  fillRect(buf, satX + 24, satY + 3, 16, 6, COLOR_MUTED);
}

function drawFactoryScene(buf: Uint8Array, x: number, y: number, w: number, h: number) {
  fillRect(buf, x, y, w, h, COLOR_CARD_BG);
  fillRect(buf, x + 12, y + h - 35, w - 24, 25, COLOR_INK);
  fillRect(buf, x + 25, y + h - 55, 8, 20, COLOR_INK);
  fillRect(buf, x + w - 33, y + h - 50, 8, 15, COLOR_INK);
  const droneX = x + w / 2;
  const droneY = y + 12;
  hline(buf, droneX - 8, droneY, 16, COLOR_RED);
}

function drawFlagScene(buf: Uint8Array, x: number, y: number, w: number, h: number) {
  fillRect(buf, x, y, w, h, COLOR_CARD_BG);
  vline(buf, x + 18, y + 8, h - 16, COLOR_INK);
  const flagX = x + 19;
  const flagY = y + 10;
  const flagW = w - 26;
  const flagH = h - 20;
  fillRect(buf, flagX, flagY, flagW, flagH, COLOR_PAPER);
  hline(buf, flagX, flagY + flagH / 3, flagW, COLOR_RED);
  hline(buf, flagX, flagY + (flagH * 2) / 3, flagW, COLOR_RED);
  fillRect(buf, flagX, flagY, flagW / 3, flagH / 2, COLOR_INK);
}

function drawMountainScene(buf: Uint8Array, x: number, y: number, w: number, h: number) {
  fillRect(buf, x, y, w, h, COLOR_CARD_BG);
  drawDisc(buf, x + w - 25, y + 18, 10, COLOR_RED);
  drawTriangle(buf, x + 8, y + h - 6, x + 35, y + 15, x + 65, y + h - 6, COLOR_MUTED);
  drawTriangle(buf, x + 45, y + h - 6, x + 80, y + 10, x + 115, y + h - 6, COLOR_INK);
}

// PNG & CRC32
function crc32(buf: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createChunk(type: string, data: Uint8Array): Uint8Array {
  const len = data.length;
  const chunk = new Uint8Array(12 + len);
  chunk[0] = (len >>> 24) & 0xff;
  chunk[1] = (len >>> 16) & 0xff;
  chunk[2] = (len >>> 8) & 0xff;
  chunk[3] = len & 0xff;

  chunk[4] = type.charCodeAt(0);
  chunk[5] = type.charCodeAt(1);
  chunk[6] = type.charCodeAt(2);
  chunk[7] = type.charCodeAt(3);

  chunk.set(data, 8);

  const typeAndData = chunk.subarray(4, 8 + len);
  const c = crc32(typeAndData);
  chunk[8 + len] = (c >>> 24) & 0xff;
  chunk[8 + len + 1] = (c >>> 16) & 0xff;
  chunk[8 + len + 2] = (c >>> 8) & 0xff;
  chunk[8 + len + 3] = c & 0xff;

  return chunk;
}

function encodePNG(rgbBuf: Uint8Array, width: number, height: number): Uint8Array {
  const rowSize = 1 + width * 3;
  const scanlines = new Uint8Array(height * rowSize);
  for (let y = 0; y < height; y++) {
    scanlines[y * rowSize] = 0; // Filter None
    scanlines.set(rgbBuf.subarray(y * width * 3, (y + 1) * width * 3), y * rowSize + 1);
  }

  const compressed = zlib.deflateSync(scanlines);

  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrData = new Uint8Array(13);
  ihdrData[0] = (width >>> 24) & 0xff;
  ihdrData[1] = (width >>> 16) & 0xff;
  ihdrData[2] = (width >>> 8) & 0xff;
  ihdrData[3] = width & 0xff;
  ihdrData[4] = (height >>> 24) & 0xff;
  ihdrData[5] = (height >>> 16) & 0xff;
  ihdrData[6] = (height >>> 8) & 0xff;
  ihdrData[7] = height & 0xff;
  ihdrData[8] = 8;
  ihdrData[9] = 2;
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  const ihdrChunk = createChunk('IHDR', ihdrData);
  const idatChunk = createChunk('IDAT', compressed);
  const iendChunk = createChunk('IEND', new Uint8Array(0));

  const totalLen = signature.length + ihdrChunk.length + idatChunk.length + iendChunk.length;
  const out = new Uint8Array(totalLen);
  let offset = 0;
  out.set(signature, offset); offset += signature.length;
  out.set(ihdrChunk, offset); offset += ihdrChunk.length;
  out.set(idatChunk, offset); offset += idatChunk.length;
  out.set(iendChunk, offset); offset += iendChunk.length;

  return out;
}

function main() {
  const buf = new Uint8Array(WIDTH * HEIGHT * 3);
  fillRect(buf, 0, 0, WIDTH, HEIGHT, COLOR_PAPER);

  // --- MASTHEAD ---
  drawText(buf, "THE WORLD TODAY", 107, 28, 9, COLOR_INK);
  hline(buf, 32, 118, 960, COLOR_INK);
  hline(buf, 32, 122, 960, COLOR_INK);
  drawText(buf, "SUNDAY, 6 DECEMBER 2026", 32, 132, 3, COLOR_MUTED);
  drawText(buf, "THE DAY ON ONE PAGE", 650, 132, 3, COLOR_MUTED);
  hline(buf, 32, 145, 960, COLOR_MUTED);

  // --- LEAD REGION (y 156..518) ---
  let leadY = 150;
  drawText(buf, "LEAD STORY", 28, leadY, 3, COLOR_RED);
  leadY += 27;

  const leadHeadline = "U.S. F-16 DOWN NEAR HORMUZ, PILOT SAVED BY DRONE BOAT";
  const hRes = drawTextBlock(buf, leadHeadline, 28, leadY, 5, 640, COLOR_INK);
  leadY = hRes.endY;

  const leadBody = "A U.S. Air Force F-16 crashed near the Strait of Hormuz off Oman. The pilot ejected and was rescued by an unmanned boat, U.S. Central Command said, and investigators are examining whether friendly fire brought the jet down.";
  const bRes = drawTextBlock(buf, leadBody, 28, leadY, 3, 640, COLOR_INK);
  leadY = bRes.endY;

  const leadSource = "SOURCE: CNN - 6 DECEMBER 2026";
  const sRes = drawTextBlock(buf, leadSource, 28, leadY, 2, 640, COLOR_RED);
  leadY = sRes.endY;

  if (leadY > 518) {
    throw new Error(`Lead region overflowed bottom bound 518 (cursor at ${leadY})`);
  }

  // Draw Lead Scene box at x 692..996, y 186..470
  drawSeaScene(buf, 692, 186, 304, 284);

  // Horizontal rule at y ~530
  hline(buf, 28, 526, 968, COLOR_INK);

  // --- CARD ROWS ---
  // Row A: y 542..784 with three cards (x 28, 356, 684; each 312 wide, inner width 288)
  const rowAY = 534;
  const rowABottom = 796;
  const cardAWidth = 312;
  const innerAWidth = 288;
  const colAGap = 16;

  const cardsA = [
    {
      word: "ASIA",
      scene: (b: Uint8Array, x: number, y: number, w: number, h: number) => drawTunnelScene(b, x, y, w, h),
      headline: "TUNNEL FIRE IN CHINA KILLS 26",
      body: "A truck caught fire inside the Jikeng tunnel on the Shenyang-Haikou expressway in Fujian. State media said 26 people died in the smoke.",
      source: "SOURCE: XINHUA - 6 DECEMBER 2026"
    },
    {
      word: "SPACE",
      scene: (b: Uint8Array, x: number, y: number, w: number, h: number) => drawSatelliteScene(b, x, y, w, h),
      headline: "CHINA SPACE MISSILE TEST",
      body: "Reuters revealed China used a satellite in orbit to fire a projectile at a missile from the ground, testing space-based interception in late October.",
      source: "SOURCE: REUTERS - 6 DECEMBER 2026"
    },
    {
      word: "EUROPE",
      scene: (b: Uint8Array, x: number, y: number, w: number, h: number) => drawFactoryScene(b, x, y, w, h),
      headline: "UKRAINE HITS RUSSIAN PLANT",
      body: "Ukrainian missiles and drones struck the Redkino plant in Russia's Tver region. Kyiv says the sanctioned facility makes fuel for cruise missiles.",
      source: "SOURCE: THE KYIV INDEPENDENT - 6 DECEMBER 2026"
    }
  ];

  let currentCardX = 28;
  for (const card of cardsA) {
    hline(buf, currentCardX, rowAY, cardAWidth, COLOR_MUTED);
    let cardY = rowAY + 2;

    const sceneW = 92;
    card.scene(buf, currentCardX, cardY, sceneW, 30);

    const wordWidth = card.word.length * 6 * 2;
    const wordX = currentCardX + cardAWidth - wordWidth - 4;
    const wordY = cardY + (30 - 14) / 2;
    drawText(buf, card.word, wordX, wordY, 2, COLOR_RED);

    cardY += 30;

    const hRes = drawTextBlock(buf, card.headline, currentCardX, cardY, 3, innerAWidth, COLOR_INK);
    cardY = hRes.endY;

    const bRes = drawTextBlock(buf, card.body, currentCardX, cardY, 2, innerAWidth, COLOR_INK);
    cardY = bRes.endY;

    const sRes = drawTextBlock(buf, card.source, currentCardX, cardY, 2, innerAWidth, COLOR_RED);
    cardY = sRes.endY;

    if (cardY > rowABottom) {
      throw new Error(`Card region A overflowed bottom bound ${rowABottom} (cursor at ${cardY})`);
    }

    currentCardX += cardAWidth + colAGap;
  }

  hline(buf, 28, 792, 968, COLOR_MUTED);

  // Row B: y 784..1000 with two cards (x 28 and 520; each 476 wide, inner width 452)
  const rowBY = 794;
  const rowBBottom = 1000;
  const cardBWidth = 476;
  const innerBWidth = 452;
  const colBGap = 16;

  const cardsB = [
    {
      word: "AMERICAS",
      scene: (b: Uint8Array, x: number, y: number, w: number, h: number) => drawFlagScene(b, x, y, w, h),
      headline: "U.S. MILITARY EXECUTES FORT HOOD GUNMAN",
      body: "Former Army major Nidal Hasan, who killed 13 at Fort Hood in 2009, was executed by firing squad in Texas - the first U.S. military execution in 65 years.",
      source: "SOURCE: NBC NEWS - 6 DECEMBER 2026"
    },
    {
      word: "ASIA",
      scene: (b: Uint8Array, x: number, y: number, w: number, h: number) => drawMountainScene(b, x, y, w, h),
      headline: "MILITANTS STORM PAKISTAN MINE; EIGHT DEAD",
      body: "Baloch militants attacked the Reko Diq copper-gold camp in Balochistan. Eight workers, including an Australian and two South Africans, died before troops killed all the attackers.",
      source: "SOURCE: DAWN - 6 DECEMBER 2026"
    }
  ];

  currentCardX = 28;
  for (const card of cardsB) {
    hline(buf, currentCardX, rowBY, cardBWidth, COLOR_MUTED);
    let cardY = rowBY + 2;

    const sceneW = 100;
    card.scene(buf, currentCardX, cardY, sceneW, 30);

    const wordWidth = card.word.length * 6 * 2;
    const wordX = currentCardX + cardBWidth - wordWidth - 4;
    const wordY = cardY + (30 - 14) / 2;
    drawText(buf, card.word, wordX, wordY, 2, COLOR_RED);

    cardY += 30;

    const hRes = drawTextBlock(buf, card.headline, currentCardX, cardY, 3, innerBWidth, COLOR_INK);
    cardY = hRes.endY;

    const bRes = drawTextBlock(buf, card.body, currentCardX, cardY, 2, innerBWidth, COLOR_INK);
    cardY = bRes.endY;

    const sRes = drawTextBlock(buf, card.source, currentCardX, cardY, 2, innerBWidth, COLOR_RED);
    cardY = sRes.endY;

    if (cardY > rowBBottom) {
      throw new Error(`Card region B overflowed bottom bound ${rowBBottom} (cursor at ${cardY})`);
    }

    currentCardX += cardBWidth + colBGap;
  }

  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'entry.png');

  const pngData = encodePNG(buf, WIDTH, HEIGHT);
  fs.writeFileSync(outPath, pngData);
  console.log(`Successfully generated newspaper image at ${outPath}`);
}

main();
