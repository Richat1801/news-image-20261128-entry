// news-image-20261128 entry: "The World in One Day — Saturday, 28 November 2026"
// A procedural newspaper front page summing up 28 November 2026 world news.
// Node 22, standard library only. No network, no clock, no randomness:
// two runs write byte-identical PNGs. Renders 1024x1024 to /output/entry.png.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// ---- palette ----
const PAPER: [number, number, number] = [246, 241, 227];
const WHITE: [number, number, number] = [255, 253, 247];
const INK: [number, number, number] = [20, 20, 20];
const NAVY: [number, number, number] = [20, 38, 74];
const RED: [number, number, number] = [179, 38, 30];
const GOLD: [number, number, number] = [200, 162, 74];
const GREY: [number, number, number] = [110, 110, 104];
const SKY: [number, number, number] = [58, 92, 140];
const GREEN: [number, number, number] = [34, 120, 70];
const ORANGE: [number, number, number] = [232, 120, 30];
const YELLOW: [number, number, number] = [245, 196, 60];
const BROWN: [number, number, number] = [146, 96, 58];
const LIGHTBLUE: [number, number, number] = [178, 205, 228];
const LIGHTGREY: [number, number, number] = [228, 228, 222];

// ---- framebuffer ----
const fb = Buffer.alloc(W * H * 3);
function fillAll(c: [number, number, number]): void {
  for (let i = 0; i < W * H; i++) {
    fb[i * 3] = c[0];
    fb[i * 3 + 1] = c[1];
    fb[i * 3 + 2] = c[2];
  }
}
function setPx(x: number, y: number, c: [number, number, number]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  fb[i] = c[0];
  fb[i + 1] = c[1];
  fb[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) setPx(xx, yy, c);
  }
}
function rect(x: number, y: number, w: number, h: number, c: [number, number, number], t: number): void {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}
function hline(x: number, y: number, w: number, c: [number, number, number]): void {
  fillRect(x, y, w, 1, c);
}
function vline(x: number, y: number, h: number, c: [number, number, number]): void {
  fillRect(x, y, 1, h, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: [number, number, number], t: number): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + (dx * i) / steps);
    const y = Math.round(y0 + (dy * i) / steps);
    fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
  }
}
function fillCircle(cx: number, cy: number, r: number, c: [number, number, number]): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) setPx(cx + x, cy + y, c);
  }
}
function fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: [number, number, number]): void {
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: [number, number, number, number][] = [
      [x0, y0, x1, y1],
      [x1, y1, x2, y2],
      [x2, y2, x0, y0],
    ];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
    }
    if (xs.length >= 2) {
      const a = Math.min(...xs);
      const b = Math.max(...xs);
      for (let x = Math.ceil(a); x <= Math.floor(b); x++) setPx(x, y, c);
    }
  }
}
// 8-point starburst centred at (cx,cy), outer radius ro, inner radius ri.
function burst(cx: number, cy: number, ro: number, ri: number, c: [number, number, number]): void {
  const pts: [number, number][] = [];
  const n = 16;
  for (let i = 0; i < n; i++) {
    const r = i % 2 === 0 ? ro : ri;
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    pts.push([Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))]);
  }
  for (let i = 1; i < pts.length - 1; i++) {
    fillTriangle(pts[0][0], pts[0][1], pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c);
  }
}

// ---- 5x7 bitmap font (rows are 5-bit values, MSB = leftmost pixel) ----
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 17, 19, 21, 25, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31], "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2], "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14], "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 2, 12],
  " ": [0, 0, 0, 0, 0, 0, 0], ".": [0, 0, 0, 0, 0, 12, 12],
  ",": [0, 0, 0, 0, 12, 4, 8], ":": [0, 12, 12, 0, 12, 12, 0],
  "'": [4, 4, 8, 0, 0, 0, 0], "!": [4, 4, 4, 4, 4, 0, 4],
  "?": [14, 17, 1, 2, 4, 0, 4], "-": [0, 0, 0, 14, 0, 0, 0],
  "/": [1, 2, 2, 4, 8, 8, 16], "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8], "%": [25, 26, 2, 4, 8, 11, 19],
  $: [4, 15, 20, 14, 5, 30, 4], "+": [0, 4, 4, 14, 4, 4, 0],
  "=": [0, 0, 31, 0, 31, 0, 0], "&": [12, 18, 20, 8, 21, 18, 13],
};
function charWidth(scale: number): number {
  return 6 * scale;
}
function textWidth(s: string, scale: number): number {
  return s.length * charWidth(scale) - scale;
}
function drawText(s: string, x: number, y: number, scale: number, c: [number, number, number]): void {
  let cx = x;
  for (const ch of s) {
    const g = FONT[ch] ?? FONT[" "];
    for (let r = 0; r < 7; r++) {
      const row = g[r];
      for (let col = 0; col < 5; col++) {
        if (row & (16 >> col)) fillRect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += charWidth(scale);
  }
}
function drawTextCentered(s: string, cx: number, y: number, scale: number, c: [number, number, number]): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}
// Greedy word wrap to maxWidth pixels at scale; returns lines (never splits words).
function wrap(s: string, maxWidth: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur === "" ? w : cur + " " + w;
    if (textWidth(trial, scale) <= maxWidth || cur === "") cur = trial;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
function drawLines(lines: string[], x: number, y: number, scale: number, gap: number, c: [number, number, number]): void {
  lines.forEach((ln, i) => drawText(ln, x, y + i * (7 * scale + gap), scale, c));
}

// ---- PNG encoder (colour type 2, 8-bit, filter 0 per row) ----
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePng(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    fb.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- story drawings (each draws inside the given box, flat simple shapes) ----
function drawSchoolBlast(x: number, y: number, w: number, h: number): void {
  // sky wash
  fillRect(x, y, w, h, LIGHTBLUE);
  // ground
  fillRect(x, y + h - 18, w, 18, GREEN);
  // schoolhouse
  const sx = x + 14;
  const sy = y + h - 78;
  fillRect(sx, sy, 96, 60, WHITE);
  rect(sx, sy, 96, 60, INK, 2);
  fillTriangle(sx - 6, sy, sx + 48, sy - 26, sx + 102, sy, BROWN);
  fillRect(sx + 40, sy + 34, 18, 26, BROWN); // door
  fillRect(sx + 10, sy + 12, 16, 14, SKY);
  fillRect(sx + 70, sy + 12, 16, 14, SKY);
  rect(sx + 10, sy + 12, 16, 14, INK, 1);
  rect(sx + 70, sy + 12, 16, 14, INK, 1);
  // explosion burst behind the roof's right corner
  burst(x + w - 42, y + 34, 34, 16, ORANGE);
  burst(x + w - 42, y + 34, 22, 10, YELLOW);
  fillCircle(x + w - 42, y + 34, 7, RED);
}
function drawDrones(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, NAVY);
  // stars
  const stars: [number, number][] = [[12, 12], [52, 26], [96, 10], [108, 40], [30, 52], [78, 58]];
  for (const [sx, sy] of stars) fillRect(x + sx, y + sy, 2, 2, WHITE);
  // drone silhouettes
  const drones: [number, number, number][] = [[14, 66, 1], [58, 40, 1], [92, 78, 1]];
  for (const [dx, dy, s] of drones) {
    fillRect(x + dx, y + dy, 22 * s, 8, INK);
    line(x + dx - 6, y + dy - 4, x + dx + 28, y + dy - 4, GREY, 2);
    line(x + dx - 6, y + dy + 12, x + dx + 28, y + dy + 12, GREY, 2);
    fillCircle(x + dx + 11, y + dy + 4, 2, RED);
  }
  // one drone hit: burst top-right
  burst(x + w - 26, y + 24, 20, 9, ORANGE);
  burst(x + w - 26, y + 24, 12, 5, YELLOW);
}
function drawBallotPlane(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, LIGHTGREY);
  // warplane silhouette, top (kept clear of the ballot slip below)
  const px = x + 18;
  const py = y + 6;
  fillRect(px, py + 6, 84, 6, GREY); // fuselage
  fillTriangle(px + 84, py + 6, px + 100, py + 9, px + 84, py + 12, GREY);
  fillTriangle(px + 30, py + 6, px + 42, py - 4, px + 54, py + 6, GREY);
  fillTriangle(px + 34, py + 12, px + 46, py + 22, px + 58, py + 12, GREY);
  // ballot box
  const bx = x + 34;
  const by = y + h - 56;
  fillRect(bx, by, 76, 42, SKY);
  rect(bx, by, 76, 42, NAVY, 2);
  fillRect(bx + 18, by - 4, 40, 6, NAVY); // slot
  // ballot slip with a tick
  fillRect(bx + 22, by - 26, 30, 24, WHITE);
  rect(bx + 22, by - 26, 30, 24, INK, 1);
  line(bx + 26, by - 12, bx + 32, by - 6, GREEN, 3);
  line(bx + 32, by - 6, bx + 46, by - 20, GREEN, 3);
}
function drawSunTick(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [255, 236, 190]);
  // sun + rays
  const cx = x + 44;
  const cy = y + 46;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    line(cx, cy, Math.round(cx + 44 * Math.cos(a)), Math.round(cy + 44 * Math.sin(a)), GOLD, 3);
  }
  fillCircle(cx, cy, 24, YELLOW);
  // horizon
  fillRect(x, y + h - 34, w, 34, GREEN);
  // big green tick
  line(x + w - 78, y + 44, x + w - 58, y + 66, GREEN, 6);
  line(x + w - 58, y + 66, x + w - 14, y + 16, GREEN, 6);
}
function drawClinic(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, LIGHTGREY);
  // clinic building
  const bx = x + 22;
  const by = y + h - 72;
  fillRect(bx, by, 100, 58, WHITE);
  rect(bx, by, 100, 58, INK, 2);
  // red cross sign on the roof
  fillRect(bx + 42, by - 18, 16, 30, RED);
  fillRect(bx + 34, by - 10, 32, 14, RED);
  // door + windows
  fillRect(bx + 42, by + 30, 16, 28, NAVY);
  fillRect(bx + 10, by + 12, 16, 14, SKY);
  fillRect(bx + 74, by + 12, 16, 14, SKY);
  rect(bx + 10, by + 12, 16, 14, INK, 1);
  rect(bx + 74, by + 12, 16, 14, INK, 1);
  // two small candles of remembrance
  fillRect(x + w - 26, y + h - 40, 5, 26, WHITE);
  fillRect(x + w - 16, y + h - 40, 5, 26, WHITE);
  burst(x + w - 24, y + h - 46, 6, 3, YELLOW);
  burst(x + w - 14, y + h - 46, 6, 3, YELLOW);
}
function drawParliament(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, LIGHTGREY);
  // german flag bars
  fillRect(x + 12, y + 12, 44, 10, INK);
  fillRect(x + 12, y + 22, 44, 10, RED);
  fillRect(x + 12, y + 32, 44, 10, GOLD);
  // parliament building with dome
  const bx = x + 26;
  const by = y + h - 62;
  fillRect(bx, by, 96, 48, WHITE);
  rect(bx, by, 96, 48, INK, 2);
  fillCircle(bx + 48, by, 22, GREY);
  fillRect(bx + 26, by - 22, 44, 22, GREY);
  // columns
  for (let i = 0; i < 4; i++) fillRect(bx + 12 + i * 22, by + 8, 8, 40, GREY);
}

// ---- panel helpers ----
function kickerStrip(x: number, y: number, w: number, c: [number, number, number], label: string): void {
  fillRect(x, y, w, 26, c);
  drawText(label, x + 10, y + 5, 2, WHITE);
}
function storyPanel(
  x: number, y: number, w: number, h: number,
  kicker: string, kc: [number, number, number],
  headline: string, sub: string,
  draw: (x: number, y: number, w: number, h: number) => void,
): void {
  fillRect(x, y, w, h, WHITE);
  rect(x, y, w, h, INK, 2);
  kickerStrip(x + 2, y + 2, w - 4, kc, kicker);
  const imgX = x + 10;
  const imgY = y + 36;
  const imgW = 124;
  const imgH = h - 46;
  draw(imgX, imgY, imgW, imgH);
  rect(imgX, imgY, imgW, imgH, INK, 1);
  const tx = x + 144;
  const tw = w - 154;
  const headLines = wrap(headline, tw, 3);
  drawLines(headLines, tx, y + 38, 3, 4, INK);
  const subY = y + 38 + headLines.length * (7 * 3 + 4) + 6;
  const subLines = wrap(sub, tw, 2);
  drawLines(subLines, tx, subY, 2, 3, GREY);
}

// ---- composition ----
function main(): void {
  fillAll(PAPER);

  // Masthead
  fillRect(0, 0, W, 104, NAVY);
  drawTextCentered("THE WORLD IN ONE DAY", 512, 31, 6, WHITE);
  fillRect(0, 104, W, 4, GOLD);
  drawTextCentered("SATURDAY, 28 NOVEMBER 2026", 512, 120, 3, INK);

  // Lead story: Kunar school blast
  const lx = 16;
  const ly = 150;
  const lw = 992;
  const lh = 196;
  fillRect(lx, ly, lw, lh, WHITE);
  rect(lx, ly, lw, lh, INK, 2);
  kickerStrip(lx + 2, ly + 2, lw - 4, RED, "AFGHANISTAN - KUNAR");
  drawSchoolBlast(lx + 10, ly + 36, 220, 150);
  rect(lx + 10, ly + 36, 220, 150, INK, 1);
  const leadHead = wrap("BLAST BESIDE SCHOOL IN KUNAR KILLS 7 PUPILS", 730, 4);
  drawLines(leadHead, lx + 246, ly + 44, 4, 6, INK);
  const leadSubY = ly + 44 + leadHead.length * (7 * 4 + 6) + 10;
  const leadSub = wrap("EXPLOSIVES DEPOT BLAST INJURES ABOUT 99 - OFFICIALS BLAME NEGLIGENCE", 730, 2);
  drawLines(leadSub, lx + 246, leadSubY, 2, 4, GREY);

  // Grid: five more stories + one markets panel
  const gx = [16, 520];
  const gy = [356, 530, 704];
  const pw = 488;
  const ph = 166;
  storyPanel(gx[0], gy[0], pw, ph, "UKRAINE WAR", NAVY,
    "RUSSIA SAYS IT DOWNED 1,246 DRONES", "KYIV OFFERS BLACK SEA CEASEFIRE", drawDrones);
  storyPanel(gx[1], gy[0], pw, ph, "TAIWAN", SKY,
    "TAIWAN VOTES AS CHINA SENDS WARPLANES", "NUCLEAR REFERENDUM ON THE BALLOT", drawBallotPlane);
  storyPanel(gx[0], gy[1], pw, ph, "AUSTRALIA - VICTORIA", GREEN,
    "LIBERALS END 12 YEARS OF LABOR IN VICTORIA", "JESS WILSON TO BE PREMIER", drawSunTick);
  storyPanel(gx[1], gy[1], pw, ph, "GAZA", RED,
    "ISRAEL ADMITS STRIKE THAT KILLED 2 MSF STAFF", "GUARDS DIED OUTSIDE GAZA CLINIC", drawClinic);
  storyPanel(gx[0], gy[2], pw, ph, "GERMANY", NAVY,
    "GERMANY PASSES RECORD 556BN-EURO BUDGET", "12BN EURO FOR UKRAINE AID", drawParliament);

  // Markets panel (row 3, right)
  const mx = gx[1];
  const my = gy[2];
  fillRect(mx, my, pw, ph, NAVY);
  rect(mx, my, pw, ph, INK, 2);
  kickerStrip(mx + 2, my + 2, pw - 4, GOLD, "MARKETS - SATURDAY CLOSE");
  drawText("S&P 500  +1.6%", mx + 18, my + 42, 3, WHITE);
  drawText("GOLD $3,668  +3.8%", mx + 18, my + 78, 3, YELLOW);
  drawText("BRENT $90.84  -4.0%", mx + 18, my + 114, 3, WHITE);

  // Footer: also-ran stories + sources
  fillRect(0, 880, W, 3, GOLD);
  drawText("ALSO: US DISABLES SHIP IN GULF OF OMAN - SPAIN VOTES TOMORROW", 16, 894, 2, INK);
  drawText("KENYA CULT CHIEF GUILTY OF 123 DEATHS - UGANDA STARTS FIRST EBOLA MRNA TRIAL", 16, 916, 2, INK);
  drawTextCentered("SOURCES: AP AND REUTERS - SATURDAY 28 NOVEMBER 2026", 512, 952, 2, GREY);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "entry.png"), encodePng());
}

main();
