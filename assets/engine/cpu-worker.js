// Neural engine, CPU path: runs the digits network on one thread and reports how fast it goes.
// The main thread sends the model file once ({ type: 'init', buffer }), then 'run' / 'pause'.
// Every ~200 ms this posts { type: 'stats', n, ms, correct, recent } where n inferences took ms
// milliseconds of compute (idle time between slices is not counted), and recent holds
// [sampleIndex, predictedDigit] pairs for the tunnel to show.
'use strict';

let net = null;          // { dims, W: Float32Array[], B: Float32Array[] }
let samples = null;      // Float32Array(count * 64), pixels 0..1
let labels = null;       // Uint8Array(count)
let count = 0;
let running = false;
let cursor = 0;
let h1, h2, out;

function parse(buffer) {
  const dv = new DataView(buffer);
  const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== 'NE01') throw new Error('not a neural engine model');
  let o = 4;
  const nLayers = dv.getUint16(o, true); o += 2;
  const dims = [];
  for (let i = 0; i <= nLayers; i++) { dims.push(dv.getUint16(o, true)); o += 2; }
  while (o % 4) o++;
  const W = [], B = [];
  for (let l = 0; l < nLayers; l++) {
    const inN = dims[l], outN = dims[l + 1];
    const scale = new Float32Array(buffer.slice(o, o + outN * 4)); o += outN * 4;
    const bias = new Float32Array(buffer.slice(o, o + outN * 4)); o += outN * 4;
    const q = new Int8Array(buffer, o, outN * inN); o += outN * inN;
    while (o % 4) o++;
    const w = new Float32Array(outN * inN);
    for (let r = 0; r < outN; r++) for (let c = 0; c < inN; c++) w[r * inN + c] = q[r * inN + c] * scale[r];
    W.push(w); B.push(bias);
  }
  const n = dv.getUint32(o, true); o += 4;
  const px = new Float32Array(n * 64), lab = new Uint8Array(n);
  for (let s = 0; s < n; s++) {
    lab[s] = dv.getUint8(o); o += 1;
    for (let k = 0; k < 32; k++) {
      const byte = dv.getUint8(o + k);
      px[s * 64 + k * 2] = (byte >> 4) / 15;
      px[s * 64 + k * 2 + 1] = (byte & 15) / 15;
    }
    o += 32;
  }
  return { net: { dims, W, B }, samples: px, labels: lab, count: n };
}

// One forward pass: 64 -> 256 (ReLU) -> 256 (ReLU) -> 10, returns the predicted digit.
function infer(s) {
  const [d0, d1, d2, d3] = net.dims;
  const [W1, W2, W3] = net.W, [B1, B2, B3] = net.B;
  const x0 = s * d0;
  for (let r = 0; r < d1; r++) {
    let acc = B1[r]; const row = r * d0;
    for (let c = 0; c < d0; c++) acc += W1[row + c] * samples[x0 + c];
    h1[r] = acc > 0 ? acc : 0;
  }
  for (let r = 0; r < d2; r++) {
    let acc = B2[r]; const row = r * d1;
    for (let c = 0; c < d1; c++) acc += W2[row + c] * h1[c];
    h2[r] = acc > 0 ? acc : 0;
  }
  let best = 0, bestV = -Infinity;
  for (let r = 0; r < d3; r++) {
    let acc = B3[r]; const row = r * d2;
    for (let c = 0; c < d2; c++) acc += W3[row + c] * h2[c];
    out[r] = acc;
    if (acc > bestV) { bestV = acc; best = r; }
  }
  return best;
}

let acc = { n: 0, ms: 0, correct: 0, recent: [] };
let lastPost = 0;

function slice() {
  if (!running) return;
  const t0 = performance.now();
  let n = 0, correct = 0;
  // Work in ~12 ms slices so 'pause' is heard quickly and the thread is not pinned at 100%
  while (performance.now() - t0 < 12) {
    for (let k = 0; k < 16; k++) {
      const s = cursor; cursor = (cursor + 1) % count;
      const p = infer(s);
      if (p === labels[s]) correct++;
      n++;
      if (acc.recent.length < 48 && (n & 7) === 0) acc.recent.push([s, p]);
    }
  }
  const t1 = performance.now();
  acc.n += n; acc.ms += t1 - t0; acc.correct += correct;
  if (t1 - lastPost > 200) {
    postMessage({ type: 'stats', n: acc.n, ms: acc.ms, correct: acc.correct, recent: acc.recent });
    acc = { n: 0, ms: 0, correct: 0, recent: [] };
    lastPost = t1;
  }
  setTimeout(slice, 4);
}

onmessage = (e) => {
  const m = e.data;
  if (m.type === 'init') {
    try {
      const parsed = parse(m.buffer);
      net = parsed.net; samples = parsed.samples; labels = parsed.labels; count = parsed.count;
      h1 = new Float32Array(net.dims[1]); h2 = new Float32Array(net.dims[2]); out = new Float32Array(net.dims[3]);
      postMessage({ type: 'ready', count });
    } catch (err) {
      postMessage({ type: 'error', message: String(err && err.message || err) });
    }
  } else if (m.type === 'run') {
    if (!running && net) { running = true; lastPost = performance.now(); slice(); }
  } else if (m.type === 'pause') {
    running = false;
  }
};
