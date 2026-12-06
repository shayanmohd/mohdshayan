#!/usr/bin/env node
// Touch up the homepage cutouts by hand.
//
//   npm run hero:touchup
//
// Opens an editor at http://127.0.0.1:4747/ with the two portraits from assets/hero. Erase or restore
// the cutout with a brush or a lasso, then Save writes shayan-{a,b}-1400.webp, the 800 px copy and the
// dock thumbnail straight back into assets/hero. Restore brings back what the file had when the editor
// opened; to go back further, `git checkout -- assets/hero`.
//
// Saving needs a browser that can write WebP from a canvas (Chrome, Edge, Firefox). On a Mac the
// script opens Chrome if it is installed.
import http from 'node:http';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { execFile } from 'node:child_process';

const HERO = fileURLToPath(new URL('../assets/hero/', import.meta.url));
const FILES = new Set(['a', 'b'].flatMap((k) => [`shayan-${k}-1400.webp`, `shayan-${k}-800.webp`, `face-${k}.webp`]));
const PORT = Number(process.env.PORT) || 4747;
const HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);

const server = http.createServer(async (req, res) => {
  // this server writes into the repo: answer only a tab on this machine, never another site
  if (!HOSTS.has(req.headers.host || '')) return void res.writeHead(403).end();
  const { pathname } = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (pathname === '/favicon.ico') return void res.writeHead(204).end();
    if (req.method === 'GET' && pathname === '/') {
      return void res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(PAGE);
    }
    const name = pathname.startsWith('/hero/') ? pathname.slice(6) : '';
    if (!FILES.has(name)) return void res.writeHead(404).end();
    if (req.method === 'GET') {
      const body = await readFile(join(HERO, name));
      return void res.writeHead(200, { 'content-type': 'image/webp', 'cache-control': 'no-store' }).end(body);
    }
    if (req.method === 'PUT') {
      const origin = req.headers.origin;
      if (origin && !HOSTS.has(origin.replace(/^https?:\/\//, ''))) return void res.writeHead(403).end();
      const body = await readBody(req, 8 << 20);
      if (body.length < 12 || body.toString('latin1', 0, 4) !== 'RIFF' || body.toString('latin1', 8, 12) !== 'WEBP') {
        return void res.writeHead(400).end('not a WebP file');
      }
      const tmp = join(HERO, `.${name}.tmp`);
      await writeFile(tmp, body);
      await rename(tmp, join(HERO, name));
      console.log(`saved assets/hero/${name}  ${(body.length / 1024).toFixed(1)} KB`);
      return void res.writeHead(204).end();
    }
    res.writeHead(405).end();
  } catch (err) {
    console.error(err);
    res.writeHead(500).end(String(err.message || err));
  }
});

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) { reject(new Error('file too large')); req.destroy(); } else chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${PORT}/`;
  console.log(`Hero touch-up: ${url}\nSave writes into assets/hero. Ctrl+C to stop.`);
  if (process.platform === 'darwin' && !process.env.NO_OPEN) {
    execFile('open', ['-a', 'Google Chrome', url], (err) => { if (err) execFile('open', [url], () => {}); });
  }
});

// The editor. Kept free of backticks and dollar-brace so it can sit in this String.raw literal.
const PAGE = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hero touch-up</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; overflow: hidden; background: #000; color: #e6e6e6;
    font: 13px/1.35 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; }
  #view { position: fixed; inset: 0; width: 100vw; height: 100vh; display: block; touch-action: none; }
  .bar { position: fixed; z-index: 2; top: 10px; left: 10px; right: 10px; display: flex; flex-wrap: wrap;
    align-items: center; gap: 6px 12px; padding: 7px 10px; background: rgba(17, 17, 17, .94);
    border: 1px solid #2f2f2f; border-radius: 6px; }
  .seg { display: inline-flex; border: 1px solid #3b3b3b; border-radius: 5px; overflow: hidden; }
  .seg button { border: 0; border-radius: 0; }
  .seg button + button { border-left: 1px solid #3b3b3b; }
  button { font: inherit; color: inherit; background: #212121; border: 1px solid #3b3b3b; border-radius: 5px;
    padding: 4px 9px; cursor: pointer; }
  button:hover:not(:disabled) { background: #2c2c2c; }
  button[aria-pressed="true"], button[aria-pressed="true"]:hover { background: #e6e6e6; color: #000; }
  button.primary { background: #e6e6e6; color: #000; border-color: #e6e6e6; font-weight: 600; }
  button.primary:hover:not(:disabled) { background: #fff; }
  button:disabled { opacity: .4; cursor: default; }
  button:focus-visible, input:focus-visible { outline: 2px solid #8fb3ff; outline-offset: 1px; }
  .field { display: inline-flex; align-items: center; gap: 6px; color: #b3b3b3; }
  .field input[type=range] { width: 76px; accent-color: #e6e6e6; }
  .history { display: inline-flex; gap: 6px; margin-left: auto; }
  .field output { min-width: 3ch; color: #e6e6e6; font-variant-numeric: tabular-nums; }
  .status { position: fixed; z-index: 2; left: 10px; right: 10px; bottom: 10px; display: flex; flex-wrap: wrap;
    gap: 4px 16px; padding: 5px 10px; color: #8f8f8f; background: rgba(17, 17, 17, .9); border: 1px solid #2f2f2f;
    border-radius: 6px; font-variant-numeric: tabular-nums; pointer-events: none; }
  #msg { color: #e6e6e6; }
  #msg.warn { color: #ffb2a6; }
  #help { margin-left: auto; }
</style>
</head>
<body>
<canvas id="view" aria-label="Portrait cutout"></canvas>
<div class="bar" role="toolbar" aria-label="Touch-up tools">
  <div class="seg" role="group" aria-label="Portrait">
    <button type="button" data-key="a" aria-pressed="true">Jacket</button>
    <button type="button" data-key="b" aria-pressed="false">Sunglasses</button>
  </div>
  <div class="seg" role="group" aria-label="What the tool does">
    <button type="button" data-mode="erase" aria-pressed="true" title="E, or X to swap">Erase</button>
    <button type="button" data-mode="restore" aria-pressed="false" title="R, or X to swap">Restore</button>
  </div>
  <div class="seg" role="group" aria-label="Tool shape">
    <button type="button" data-shape="brush" aria-pressed="true" title="B">Brush</button>
    <button type="button" data-shape="lasso" aria-pressed="false" title="L">Lasso</button>
  </div>
  <label class="field">Size <input id="size" type="range" min="2" max="240" value="28"><output id="size-out">28</output></label>
  <label class="field">Soft edge <input id="soft" type="range" min="0" max="100" value="50"><output id="soft-out">50</output></label>
  <label class="field">Strength <input id="strength" type="range" min="5" max="100" value="100"><output id="strength-out">100</output></label>
  <div class="seg" role="group" aria-label="Background">
    <button type="button" data-bg="black" aria-pressed="true">Black</button>
    <button type="button" data-bg="white" aria-pressed="false">White</button>
    <button type="button" data-bg="blue" aria-pressed="false">Blue</button>
  </div>
  <label class="field"><input id="lift" type="checkbox"> Lift shadows</label>
  <div class="history">
    <button type="button" id="undo" disabled>Undo</button>
    <button type="button" id="redo" disabled>Redo</button>
    <button type="button" id="save" class="primary" disabled>Save</button>
  </div>
</div>
<div class="status">
  <span id="zoom"></span>
  <span id="pos"></span>
  <span id="msg" role="status"></span>
  <span id="help"></span>
</div>
<script>
'use strict';
const $ = (id) => document.getElementById(id);
const view = $('view');
const vctx = view.getContext('2d');
const bar = document.querySelector('.bar');
const NAMES = { a: 'shayan-a', b: 'shayan-b' };
const SMALL_H = 800;
// the dock thumbnail: the face, cropped from the 913 x 1400 portrait the way the asset build crops it
const THUMB = { x: 243.4, y: 158.3, s: 204.9, out: 96, ref: 913 };
const BG = { black: '#000000', white: '#ffffff', blue: '#1b2f78' };
const HELP = {
  brush: 'Space-drag or two-finger scroll to pan, pinch or ⌘-scroll to zoom, 0 fits. [ and ] change the size. Hold Option to flip erase and restore. Hold \\ to see the original.',
  lasso: 'Click or drag to draw. Click the first point, double-click or press Enter to apply, Esc cancels, Delete removes the last point. Hold Option when closing to flip erase and restore.'
};
const LIFT = new Uint8ClampedArray(256);
for (let i = 0; i < 256; i++) LIFT[i] = Math.round(255 * Math.sqrt(i / 255));

const st = { key: 'a', mode: 'erase', shape: 'brush', size: 28, soft: 0.5, strength: 1, bg: 'black', lift: false,
  z: 1, ox: 0, oy: 0, cursor: null, space: false, comparing: false };
const docs = {};
let doc = null, stroke = null, panning = null, lasso = [], lassoDrag = false, raf = 0;

const encodes = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 1;
  return c.toDataURL('image/webp').indexOf('data:image/webp') === 0;
})();

function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

async function load(key) {
  if (docs[key]) return docs[key];
  const name = NAMES[key] + '-1400.webp';
  const res = await fetch('/hero/' + name, { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not load ' + name);
  const bmp = await createImageBitmap(await res.blob());
  const w = bmp.width, h = bmp.height;
  const c = canvasOf(w, h), cx = c.getContext('2d', { willReadFrequently: true });
  cx.drawImage(bmp, 0, 0);
  const src = cx.getImageData(0, 0, w, h).data;
  const alpha0 = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) alpha0[i] = src[i * 4 + 3];
  const work = canvasOf(w, h);
  const d = { key, w, h, src, alpha0, alpha: alpha0.slice(), saved: alpha0.slice(), undo: [], redo: [],
    work, wctx: work.getContext('2d'), img: new ImageData(w, h) };
  docs[key] = d;
  paintRect(d, 0, 0, w, h);
  return d;
}

// copy a rectangle of the edited cutout into the canvas that is drawn on screen
function paintRect(d, x0, y0, x1, y1) {
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
  x1 = Math.min(d.w, Math.ceil(x1)); y1 = Math.min(d.h, Math.ceil(y1));
  if (x1 <= x0 || y1 <= y0) return;
  const out = d.img.data, src = d.src, a = st.comparing ? d.alpha0 : d.alpha, lut = st.lift ? LIFT : null;
  for (let y = y0; y < y1; y++) {
    for (let x = x0, i = y * d.w + x0; x < x1; x++, i++) {
      const p = i * 4;
      if (lut) { out[p] = lut[src[p]]; out[p + 1] = lut[src[p + 1]]; out[p + 2] = lut[src[p + 2]]; }
      else { out[p] = src[p]; out[p + 1] = src[p + 1]; out[p + 2] = src[p + 2]; }
      out[p + 3] = a[i];
    }
  }
  d.wctx.putImageData(d.img, 0, 0, x0, y0, x1 - x0, y1 - y0);
}
const paintAll = (d) => paintRect(d, 0, 0, d.w, d.h);

function draw() {
  const dpr = window.devicePixelRatio || 1;
  vctx.setTransform(1, 0, 0, 1, 0, 0);
  vctx.fillStyle = BG[st.bg];
  vctx.fillRect(0, 0, view.width, view.height);
  if (!doc) return;
  vctx.setTransform(dpr * st.z, 0, 0, dpr * st.z, dpr * st.ox, dpr * st.oy);
  vctx.imageSmoothingEnabled = st.z < 2;
  vctx.imageSmoothingQuality = 'high';
  vctx.drawImage(doc.work, 0, 0);
  vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  vctx.lineWidth = 1;
  vctx.strokeStyle = st.bg === 'white' ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.16)';
  vctx.strokeRect(st.ox - 0.5, st.oy - 0.5, doc.w * st.z + 1, doc.h * st.z + 1);
  if (lasso.length) {
    const pts = lasso.map(toScreen);
    if (st.cursor && !lassoDrag) pts.push(st.cursor);
    vctx.beginPath();
    pts.forEach((p, i) => (i ? vctx.lineTo(p.x, p.y) : vctx.moveTo(p.x, p.y)));
    vctx.setLineDash([]); vctx.lineWidth = 3; vctx.strokeStyle = 'rgba(0,0,0,.7)'; vctx.stroke();
    vctx.setLineDash([5, 4]); vctx.lineWidth = 1; vctx.strokeStyle = '#fff'; vctx.stroke();
    vctx.setLineDash([]);
    const f = toScreen(lasso[0]);
    vctx.beginPath(); vctx.arc(f.x, f.y, 4, 0, Math.PI * 2);
    vctx.fillStyle = '#fff'; vctx.fill(); vctx.lineWidth = 1.5; vctx.strokeStyle = '#000'; vctx.stroke();
  }
  if (st.cursor && st.shape === 'brush' && !st.space && !panning) {
    const r = Math.max(1, st.size / 2 * st.z);
    vctx.beginPath(); vctx.arc(st.cursor.x, st.cursor.y, r, 0, Math.PI * 2);
    vctx.lineWidth = 3; vctx.strokeStyle = 'rgba(0,0,0,.6)'; vctx.stroke();
    vctx.lineWidth = 1; vctx.strokeStyle = st.mode === 'erase' ? '#fff' : '#9fd0ff'; vctx.stroke();
    if (st.soft > 0.02 && r * (1 - st.soft) > 2) {
      vctx.beginPath(); vctx.arc(st.cursor.x, st.cursor.y, r * (1 - st.soft), 0, Math.PI * 2);
      vctx.setLineDash([2, 3]); vctx.strokeStyle = 'rgba(255,255,255,.55)'; vctx.stroke(); vctx.setLineDash([]);
    }
  }
}
function redraw() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }

function resize() {
  const dpr = window.devicePixelRatio || 1;
  view.width = Math.round(innerWidth * dpr); view.height = Math.round(innerHeight * dpr);
  redraw();
}
function fit() {
  if (!doc) return;
  const top = bar.getBoundingClientRect().bottom + 12, bottom = document.querySelector('.status').offsetHeight + 22, pad = 24;
  const z = Math.min((innerWidth - pad * 2) / doc.w, (innerHeight - top - bottom) / doc.h);
  st.z = z; st.ox = (innerWidth - doc.w * z) / 2; st.oy = top + (innerHeight - top - bottom - doc.h * z) / 2;
  status(); redraw();
}
function zoomAt(sx, sy, factor) {
  const z = Math.min(40, Math.max(0.05, st.z * factor)), k = z / st.z;
  st.ox = sx - (sx - st.ox) * k; st.oy = sy - (sy - st.oy) * k; st.z = z;
  status(); redraw();
}
const toImage = (e) => ({ x: (e.clientX - st.ox) / st.z, y: (e.clientY - st.oy) / st.z });
const toScreen = (p) => ({ x: p.x * st.z + st.ox, y: p.y * st.z + st.oy });

// ---- brush
function beginStroke(p, flip) {
  pushUndo();
  stroke = { base: doc.alpha.slice(), mask: new Float32Array(doc.w * doc.h), last: null,
    restore: (st.mode === 'restore') !== flip };
  strokeTo(p);
}
function strokeTo(p) {
  if (!stroke.last) { dab(p.x, p.y); stroke.last = p; return; }
  const step = Math.max(0.5, st.size * 0.08);
  const dx = p.x - stroke.last.x, dy = p.y - stroke.last.y, n = Math.floor(Math.hypot(dx, dy) / step);
  if (!n) return;
  for (let i = 1; i <= n; i++) dab(stroke.last.x + dx * i / n, stroke.last.y + dy * i / n);
  stroke.last = p;
}
function dab(cx, cy) {
  const d = doc, r = st.size / 2, inner = r * (1 - st.soft), k = st.strength;
  const x0 = Math.max(0, Math.floor(cx - r - 1)), x1 = Math.min(d.w, Math.ceil(cx + r + 1));
  const y0 = Math.max(0, Math.floor(cy - r - 1)), y1 = Math.min(d.h, Math.ceil(cy + r + 1));
  const a = d.alpha, a0 = d.alpha0, base = stroke.base, mask = stroke.mask, restore = stroke.restore;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const dist = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      let f;
      if (r - inner < 1) f = Math.min(1, Math.max(0, r + 0.5 - dist));
      else { const t = Math.min(1, Math.max(0, (r - dist) / (r - inner))); f = t * t * (3 - 2 * t); }
      const i = y * d.w + x;
      if (f <= mask[i]) continue;
      mask[i] = f;
      const m = f * k, b = base[i];
      a[i] = restore ? Math.round(b + (a0[i] - b) * m) : Math.round(b * (1 - m));
    }
  }
  paintRect(d, x0, y0, x1, y1);
}
function endStroke() { stroke = null; updateButtons(); }

// ---- lasso
function closeLasso(flip) {
  const pts = lasso; lasso = []; lassoDrag = false;
  if (pts.length < 3 || !doc) { redraw(); return; }
  const d = doc, feather = st.soft * 8, pad = Math.ceil(feather * 2) + 2;
  let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
  for (const p of pts) { minx = Math.min(minx, p.x); miny = Math.min(miny, p.y); maxx = Math.max(maxx, p.x); maxy = Math.max(maxy, p.y); }
  const x0 = Math.max(0, Math.floor(minx) - pad), y0 = Math.max(0, Math.floor(miny) - pad);
  const x1 = Math.min(d.w, Math.ceil(maxx) + pad), y1 = Math.min(d.h, Math.ceil(maxy) + pad);
  const w = x1 - x0, h = y1 - y0;
  if (w <= 0 || h <= 0) { redraw(); return; }
  const c = canvasOf(w, h), cx = c.getContext('2d', { willReadFrequently: true });
  cx.fillStyle = '#fff';
  cx.beginPath();
  pts.forEach((p, i) => (i ? cx.lineTo(p.x - x0, p.y - y0) : cx.moveTo(p.x - x0, p.y - y0)));
  cx.closePath(); cx.fill();
  const raw = cx.getImageData(0, 0, w, h).data;
  let m = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = raw[i * 4 + 3] / 255;
  if (feather >= 0.75) m = blur(m, w, h, feather / 2.5);
  pushUndo();
  const a = d.alpha, a0 = d.alpha0, k = st.strength, restore = (st.mode === 'restore') !== flip;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const f = m[y * w + x] * k;
      if (f <= 0) continue;
      const i = (y + y0) * d.w + x + x0, b = a[i];
      a[i] = restore ? Math.round(b + (a0[i] - b) * f) : Math.round(b * (1 - f));
    }
  }
  paintRect(d, x0, y0, x1, y1);
  updateButtons(); redraw();
}
// three box blurs make a Gaussian of the given sigma
function blur(m, w, h, sigma) {
  const r = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2));
  let a = m, b = new Float32Array(w * h);
  for (let pass = 0; pass < 3; pass++) { box(a, b, w, h, r, 1, w); box(b, a, h, w, r, w, 1); }
  return a;
}
// one box blur along lines of length n (index step: along), for count lines (index step: across)
function box(src, dst, n, count, r, across, along) {
  const width = 2 * r + 1;
  for (let line = 0; line < count; line++) {
    const o = line * across;
    let s = 0;
    for (let j = -r; j <= r; j++) s += src[o + Math.min(n - 1, Math.max(0, j)) * along];
    for (let j = 0; j < n; j++) {
      dst[o + j * along] = s / width;
      s += src[o + Math.min(n - 1, j + r + 1) * along] - src[o + Math.max(0, j - r) * along];
    }
  }
}

// ---- history
function pushUndo() {
  doc.undo.push(doc.alpha.slice());
  if (doc.undo.length > 30) doc.undo.shift();
  doc.redo.length = 0;
}
function undo() {
  if (!doc || !doc.undo.length || stroke) return;
  doc.redo.push(doc.alpha); doc.alpha = doc.undo.pop();
  paintAll(doc); updateButtons(); redraw();
}
function redo() {
  if (!doc || !doc.redo.length || stroke) return;
  doc.undo.push(doc.alpha); doc.alpha = doc.redo.pop();
  paintAll(doc); updateButtons(); redraw();
}
function isDirty(d) {
  const a = d.alpha, s = d.saved;
  for (let i = 0; i < a.length; i++) if (a[i] !== s[i]) return true;
  return false;
}

// ---- save
const blobOf = (c, q) => new Promise((resolve, reject) =>
  c.toBlob((b) => (b ? resolve(b) : reject(new Error('could not encode WebP'))), 'image/webp', q));
async function put(name, blob) {
  const res = await fetch('/hero/' + name, { method: 'PUT', body: blob, headers: { 'content-type': 'image/webp' } });
  if (!res.ok) throw new Error(name + ': ' + res.status + ' ' + (await res.text()));
}
async function save() {
  if (!encodes) { say('This browser can preview but cannot write WebP. Open this page in Chrome to save.', true); return; }
  const dirty = Object.values(docs).filter(isDirty);
  if (!dirty.length || stroke) return;
  $('save').disabled = true;
  say('Saving');
  try {
    const written = [];
    for (const d of dirty) {
      const full = canvasOf(d.w, d.h);
      const img = new ImageData(d.w, d.h), o = img.data, s = d.src, a = d.alpha;
      for (let i = 0, n = d.w * d.h; i < n; i++) {
        const p = i * 4; o[p] = s[p]; o[p + 1] = s[p + 1]; o[p + 2] = s[p + 2]; o[p + 3] = a[i];
      }
      full.getContext('2d').putImageData(img, 0, 0);
      const sw = Math.round(d.w * SMALL_H / d.h), small = canvasOf(sw, SMALL_H), sc = small.getContext('2d');
      sc.imageSmoothingEnabled = true; sc.imageSmoothingQuality = 'high';
      sc.drawImage(full, 0, 0, sw, SMALL_H);
      const k = d.w / THUMB.ref, thumb = canvasOf(THUMB.out, THUMB.out), tc = thumb.getContext('2d');
      tc.fillStyle = '#000'; tc.fillRect(0, 0, THUMB.out, THUMB.out);
      tc.imageSmoothingEnabled = true; tc.imageSmoothingQuality = 'high';
      tc.drawImage(full, THUMB.x * k, THUMB.y * k, THUMB.s * k, THUMB.s * k, 0, 0, THUMB.out, THUMB.out);
      const name = NAMES[d.key];
      await put(name + '-1400.webp', await blobOf(full, 0.86));
      await put(name + '-800.webp', await blobOf(small, 0.86));
      await put('face-' + d.key + '.webp', await blobOf(thumb, 0.85));
      d.saved = d.alpha.slice();
      written.push(name + '-1400.webp', name + '-800.webp', 'face-' + d.key + '.webp');
    }
    say('Saved ' + written.join(', ') + ' to assets/hero. Reload the site to see it.');
  } catch (err) {
    say('Save failed: ' + err.message, true);
  }
  updateButtons();
}

// ---- UI state
function say(text, warn) { const m = $('msg'); m.textContent = text; m.className = warn ? 'warn' : ''; }
function status() {
  $('zoom').textContent = Math.round(st.z * 100) + '%';
  let pos = '';
  if (doc && st.cursor) {
    const x = Math.floor((st.cursor.x - st.ox) / st.z), y = Math.floor((st.cursor.y - st.oy) / st.z);
    if (x >= 0 && y >= 0 && x < doc.w && y < doc.h) pos = 'x ' + x + ', y ' + y + ', alpha ' + doc.alpha[y * doc.w + x];
  }
  $('pos').textContent = pos;
}
function updateButtons() {
  document.querySelectorAll('[data-key]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.key === st.key));
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === st.mode));
  document.querySelectorAll('[data-shape]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.shape === st.shape));
  document.querySelectorAll('[data-bg]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.bg === st.bg));
  $('undo').disabled = !doc || !doc.undo.length;
  $('redo').disabled = !doc || !doc.redo.length;
  const dirty = Object.values(docs).filter(isDirty);
  $('save').disabled = !dirty.length;
  $('save').textContent = dirty.length > 1 ? 'Save both' : 'Save';
  $('help').textContent = HELP[st.shape];
  view.style.cursor = st.space ? (panning ? 'grabbing' : 'grab') : st.shape === 'lasso' ? 'crosshair' : 'none';
}
async function setDoc(key) {
  if (stroke) return;
  lasso = [];
  st.key = key;
  try {
    const first = !doc, d = await load(key);
    if (st.key !== key) return;
    doc = d;
    updateButtons();   // fills the help line first, so the fit knows how tall the status bar is
    if (first) fit();
  } catch (err) { say(err.message, true); }
  updateButtons(); status(); redraw();
}
function setSize(v) { st.size = Math.round(Math.min(240, Math.max(2, v))); $('size').value = st.size; $('size-out').textContent = st.size; redraw(); }
function setSoft(v) { st.soft = Math.min(1, Math.max(0, v)); $('soft').value = Math.round(st.soft * 100); $('soft-out').textContent = Math.round(st.soft * 100); redraw(); }
function setStrength(v) { st.strength = Math.min(1, Math.max(0.05, v)); $('strength').value = Math.round(st.strength * 100); $('strength-out').textContent = Math.round(st.strength * 100); }
function setLift(on) { st.lift = on; $('lift').checked = on; Object.values(docs).forEach(paintAll); redraw(); }
function setCompare(on) { if (!doc || st.comparing === on) return; st.comparing = on; paintAll(doc); redraw(); }

// ---- events
bar.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (e.detail) b.blur();   // a mouse click: give the keys back to the canvas
  if (b.dataset.key) setDoc(b.dataset.key);
  else if (b.dataset.mode) { st.mode = b.dataset.mode; updateButtons(); redraw(); }
  else if (b.dataset.shape) { st.shape = b.dataset.shape; lasso = []; updateButtons(); redraw(); }
  else if (b.dataset.bg) { st.bg = b.dataset.bg; updateButtons(); redraw(); }
  else if (b.id === 'undo') undo();
  else if (b.id === 'redo') redo();
  else if (b.id === 'save') save();
});
$('size').addEventListener('input', (e) => setSize(+e.target.value));
$('soft').addEventListener('input', (e) => setSoft(e.target.value / 100));
$('strength').addEventListener('input', (e) => setStrength(e.target.value / 100));
$('lift').addEventListener('change', (e) => setLift(e.target.checked));

view.addEventListener('pointerdown', (e) => {
  if (!doc) return;
  view.setPointerCapture(e.pointerId);
  if (st.space || e.button === 1) { panning = { x: e.clientX, y: e.clientY, ox: st.ox, oy: st.oy }; updateButtons(); return; }
  if (e.button !== 0) return;
  const p = toImage(e);
  if (st.shape === 'brush') { beginStroke(p, e.altKey); redraw(); return; }
  if (lasso.length > 2) {
    const f = toScreen(lasso[0]);
    if (Math.hypot(e.clientX - f.x, e.clientY - f.y) < 9) { closeLasso(e.altKey); return; }
  }
  lasso.push(p); lassoDrag = true; redraw();
});
view.addEventListener('pointermove', (e) => {
  st.cursor = { x: e.clientX, y: e.clientY };
  if (panning) { st.ox = panning.ox + e.clientX - panning.x; st.oy = panning.oy + e.clientY - panning.y; }
  else if (stroke) { const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (evs.length ? evs : [e]).forEach((ev) => strokeTo(toImage(ev))); }
  else if (lassoDrag) {
    const p = toImage(e), q = lasso[lasso.length - 1];
    if (Math.hypot(p.x - q.x, p.y - q.y) * st.z >= 3) lasso.push(p);
  }
  status(); redraw();
});
function pointerEnd() {
  if (panning) { panning = null; updateButtons(); }
  if (stroke) endStroke();
  lassoDrag = false;
  redraw();
}
view.addEventListener('pointerup', pointerEnd);
view.addEventListener('pointercancel', pointerEnd);
view.addEventListener('pointerleave', () => { if (!stroke && !panning) { st.cursor = null; status(); redraw(); } });
view.addEventListener('dblclick', (e) => { if (st.shape === 'lasso' && lasso.length > 2) closeLasso(e.altKey); });
view.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)));
  else { st.ox -= e.deltaX; st.oy -= e.deltaY; status(); redraw(); }
}, { passive: false });

addEventListener('keydown', (e) => {
  const typing = e.target.matches && e.target.matches('input[type=range]') && /^Arrow|^Page|^Home$|^End$/.test(e.key);
  if (typing) return;
  const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && k === 'y') { e.preventDefault(); redo(); return; }
  if (mod && k === 's') { e.preventDefault(); save(); return; }
  if (mod && (k === '=' || k === '+')) { e.preventDefault(); zoomAt(innerWidth / 2, innerHeight / 2, 1.25); return; }
  if (mod && k === '-') { e.preventDefault(); zoomAt(innerWidth / 2, innerHeight / 2, 0.8); return; }
  if (mod || e.altKey && k !== 'alt') return;
  switch (e.key) {
    case ' ': e.preventDefault(); if (!st.space) { st.space = true; updateButtons(); redraw(); } break;
    case '[': setSize(st.size / 1.2); break;
    case ']': setSize(st.size * 1.2); break;
    case '{': setSoft(st.soft - 0.1); break;
    case '}': setSoft(st.soft + 0.1); break;
    case 'x': case 'X': st.mode = st.mode === 'erase' ? 'restore' : 'erase'; updateButtons(); redraw(); break;
    case 'e': case 'E': st.mode = 'erase'; updateButtons(); redraw(); break;
    case 'r': case 'R': st.mode = 'restore'; updateButtons(); redraw(); break;
    case 'b': case 'B': st.shape = 'brush'; lasso = []; updateButtons(); redraw(); break;
    case 'l': case 'L': st.shape = 'lasso'; updateButtons(); redraw(); break;
    case 'g': case 'G': setLift(!st.lift); break;
    case '0': fit(); break;
    case '1': zoomAt(st.cursor ? st.cursor.x : innerWidth / 2, st.cursor ? st.cursor.y : innerHeight / 2, 1 / st.z); break;
    case '+': case '=': zoomAt(st.cursor ? st.cursor.x : innerWidth / 2, st.cursor ? st.cursor.y : innerHeight / 2, 1.25); break;
    case '-': zoomAt(st.cursor ? st.cursor.x : innerWidth / 2, st.cursor ? st.cursor.y : innerHeight / 2, 0.8); break;
    case 'Enter': if (lasso.length > 2) closeLasso(false); break;
    case 'Escape': lasso = []; lassoDrag = false; redraw(); break;
    case 'Backspace': case 'Delete': if (lasso.length) { lasso.pop(); redraw(); } break;
    case '\\': setCompare(true); break;
  }
});
addEventListener('keyup', (e) => {
  if (e.key === ' ') { e.preventDefault(); st.space = false; panning = null; updateButtons(); redraw(); }
  if (e.key === '\\') setCompare(false);
});
addEventListener('blur', () => { st.space = false; setCompare(false); updateButtons(); });
addEventListener('resize', resize);
addEventListener('beforeunload', (e) => {
  if (Object.values(docs).some(isDirty)) { e.preventDefault(); e.returnValue = ''; }
});

resize();
setSize(st.size); setSoft(st.soft); setStrength(st.strength);
setDoc('a').then(() => {
  if (!encodes) say('This browser can preview but cannot write WebP. Open this page in Chrome to save.', true);
});
</script>
</body>
</html>
`;
