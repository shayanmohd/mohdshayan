// Homepage only: the header over the stage, the liquid portrait reveal on the stage,
// and the neural engine (a small network benchmarked on the visitor's own device).
(function () {
  'use strict';
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var fmt = new Intl.NumberFormat('en-GB');

  /* ---------- Header: transparent while it sits over the stage ---------- */
  var head = document.getElementById('nav');
  var stage = document.getElementById('home');
  var themeMetas = document.querySelectorAll('meta[name="theme-color"], meta[name="msapplication-TileColor"]');
  if (head && stage) {
    var queued = false;
    var setHead = function () {
      queued = false;
      var over = stage.getBoundingClientRect().bottom > head.offsetHeight && !document.body.classList.contains('menu-open');
      head.classList.toggle('over-stage', over);
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      var colour = over || dark ? '#000000' : '#eef0f2';
      themeMetas.forEach(function (m) { if (m.getAttribute('content') !== colour) m.setAttribute('content', colour); });
    };
    var queue = function () { if (!queued) { queued = true; requestAnimationFrame(setHead); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    new MutationObserver(queue).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(queue).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    setHead();
  }

  /* ---------- Stage: liquid cursor reveal between two portraits ----------
     Both cutouts share one frame, aligned on the eyes. The pointer drags a metaball of
     liquid across the figure; inside it the other portrait shows through. */
  (function hero() {
    var fig = document.getElementById('hero-figure');
    var img = document.getElementById('hero-img');
    var canvas = document.getElementById('hero-canvas');
    if (!fig || !img || !canvas) return;
    var faces = Array.prototype.slice.call(document.querySelectorAll('.dock-face'));
    var ALTS = ['Mohd Shayan in a black denim jacket, hands in his pockets', 'Mohd Shayan in sunglasses, hands on his hips'];
    var BASES = ['/assets/hero/shayan-a', '/assets/hero/shayan-b'];
    var showing = 0;

    var markFaces = function (i) {
      faces.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-face') === i)); });
      img.alt = ALTS[i];
    };
    var plainSwap = function (i) {
      showing = i;
      img.srcset = BASES[i] + '-800.webp 522w, ' + BASES[i] + '-1400.webp 913w';
      img.src = BASES[i] + '-1400.webp';
      markFaces(i);
    };

    var gl = null;
    try { gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl) { faces.forEach(function (b) { b.addEventListener('click', function () { plainSwap(+b.getAttribute('data-face')); }); }); return; }

    var MAX = 16;
    var vs = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
    var fs = [
      'precision highp float;',
      'varying vec2 v;',
      'uniform sampler2D uA;uniform sampler2D uB;',
      'uniform vec2 uRes;uniform vec3 uBlob[' + MAX + '];uniform float uTime;uniform float uSwap;',
      'float field(vec2 p){float f=0.;for(int i=0;i<' + MAX + ';i++){vec3 b=uBlob[i];vec2 d=p-b.xy;f+=b.z*b.z/(dot(d,d)+1.);}return f;}',
      'void main(){',
      '  vec2 p=v*uRes; float s=uRes.x/600.;',
      // the edge wobbles a little, like liquid finding its level
      '  vec2 w=vec2(sin(p.y*.021/s+uTime*1.7),cos(p.x*.019/s-uTime*1.3))*7.*s;',
      '  float m=smoothstep(.82,1.12,field(p+w));',
      // and what shows through drifts slightly, as if seen through the liquid
      '  vec2 drift=vec2(sin(uTime*1.1+p.y*.01/s),cos(uTime*.9+p.x*.012/s))*.0035*m;',
      '  vec4 a0=texture2D(uA,v),b0=texture2D(uB,v),a1=texture2D(uA,v+drift),b1=texture2D(uB,v+drift);',
      '  vec4 base=mix(a0,b0,uSwap); vec4 top=mix(b1,a1,uSwap);',
      '  float rim=smoothstep(0.,.5,m)*smoothstep(1.,.5,m);',
      '  vec4 c=top*m+base*(1.-top.a*m);',
      '  c.rgb+=rim*.07*top.a;',
      '  gl_FragColor=c;',
      '}'
    ].join('\n');
    var compile = function (type, src) {
      var sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    var prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) {
      faces.forEach(function (b) { b.addEventListener('click', function () { plainSwap(+b.getAttribute('data-face')); }); });
      return;
    }
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    var aP = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(aP);
    gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ['uA', 'uB', 'uRes', 'uBlob', 'uTime', 'uSwap'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
    gl.clearColor(0, 0, 0, 0);

    var texFrom = function (unit, image) {
      var t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };

    var R = 80, ready = false, raf = 0, last = 0, clock = 0;
    var blobs = [];                       // trail: { x, y, r0, age, life }
    var lead = { x: 0, y: 0, r: 0 };      // the blob under the pointer
    var pointer = { x: 0, y: 0, inside: false, seen: false };
    var lastDrop = { x: -1e9, y: -1e9 };
    var wipe = null;                      // { t, to, x, y } while the dock swaps portraits
    var intro = null;                     // one scripted pass across the face on first load
    var swap = 0;
    var packed = new Float32Array(MAX * 3);

    var size = function () {
      var r = fig.getBoundingClientRect();
      if (!r.width) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      R = canvas.width * 0.15;
      if (ready) draw();
    };

    var draw = function () {
      packed.fill(0);
      var k = 0;
      var put = function (x, y, r) { if (k < MAX && r > 0.5) { packed[k * 3] = x; packed[k * 3 + 1] = y; packed[k * 3 + 2] = r; k++; } };
      if (wipe) {
        var e = wipe.t < 1 ? 1 - Math.pow(1 - wipe.t, 3) : 1;
        put(wipe.x, wipe.y, e * canvas.height * 1.25);
      }
      put(lead.x, lead.y, lead.r);
      for (var i = blobs.length - 1; i >= 0; i--) {
        var b = blobs[i];
        put(b.x, b.y, b.r0 * Math.pow(Math.max(0, 1 - b.age / b.life), 0.6));
      }
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform3fv(U.uBlob, packed);
      gl.uniform1f(U.uTime, clock);
      gl.uniform1f(U.uSwap, swap);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    var step = function (dt) {
      clock += dt;
      if (intro) {
        intro.t += dt / 1.8;
        var t = Math.min(1, intro.t);
        pointer.x = canvas.width * (0.16 + 0.5 * t);
        pointer.y = canvas.height * (0.19 - 0.03 * Math.sin(t * Math.PI));
        pointer.inside = t < 0.82;
        if (t >= 1 || pointer.seen) { intro = null; pointer.inside = pointer.seen && pointer.inside; }
      }
      var follow = 1 - Math.exp(-dt * 16);
      lead.x += (pointer.x - lead.x) * follow;
      lead.y += (pointer.y - lead.y) * follow;
      var target = pointer.inside ? R : 0;
      lead.r += (target - lead.r) * (1 - Math.exp(-dt * (pointer.inside ? 7 : 4)));
      if (pointer.inside && Math.hypot(lead.x - lastDrop.x, lead.y - lastDrop.y) > R * 0.32) {
        blobs.push({ x: lead.x, y: lead.y, r0: Math.max(lead.r, R * 0.4) * 0.92, age: 0, life: 0.95 });
        if (blobs.length > MAX - 2) blobs.shift();
        lastDrop.x = lead.x; lastDrop.y = lead.y;
      }
      for (var i = 0; i < blobs.length; i++) blobs[i].age += dt;
      blobs = blobs.filter(function (b) { return b.age < b.life; });
      if (wipe) {
        wipe.t += dt / 0.85;
        if (wipe.t >= 1) {
          swap = wipe.to; showing = wipe.to; wipe = null;
          blobs = []; lead.r = 0;
        }
      }
    };

    var busy = function () { return intro || wipe || lead.r > 0.5 || blobs.length || pointer.inside; };
    var frame = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      step(dt);
      draw();
      raf = busy() ? requestAnimationFrame(frame) : 0;
    };
    var wake = function () { if (!raf && ready) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    var toCanvas = function (e) {
      var r = canvas.getBoundingClientRect();
      pointer.x = (e.clientX - r.left) * (canvas.width / r.width);
      pointer.y = (e.clientY - r.top) * (canvas.height / r.height);
    };
    if (!reduceMotion) {
      stage.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch' && e.target !== canvas) return;
        toCanvas(e); pointer.inside = true; pointer.seen = true; wake();
      });
      stage.addEventListener('pointerleave', function () { pointer.inside = false; wake(); });
      canvas.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') { pointer.inside = false; wake(); } });
      canvas.addEventListener('pointercancel', function () { pointer.inside = false; wake(); });
    }

    faces.forEach(function (b) {
      b.addEventListener('click', function () {
        var to = +b.getAttribute('data-face');
        markFaces(to);
        if (!ready) { plainSwap(to); return; }
        if (to === showing && !wipe) return;
        if (reduceMotion) { swap = to; showing = to; draw(); return; }
        wipe = { t: 0, to: to, x: canvas.width / 2, y: canvas.height * 1.02 };
        wake();
      });
    });

    var load = function (src) {
      return new Promise(function (resolve, reject) {
        var im = new Image();
        im.decoding = 'async';
        im.onload = function () { (im.decode ? im.decode() : Promise.resolve()).then(function () { resolve(im); }, function () { resolve(im); }); };
        im.onerror = reject;
        im.src = src;
      });
    };
    var start = function () {
      size();
      var big = canvas.height > 900 ? '-1400.webp' : '-800.webp';
      Promise.all([load(BASES[0] + big), load(BASES[1] + big)]).then(function (pair) {
        if (showing === 1) { swap = 1; }
        texFrom(0, pair[0]); texFrom(1, pair[1]);
        ready = true;
        draw();
        fig.classList.add('gl');
        if (!reduceMotion && !pointer.seen) { intro = { t: 0 }; wake(); }
      }).catch(function () { /* the photograph stays */ });
    };
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(fig); else window.addEventListener('resize', size);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fig.classList.remove('gl'); ready = false; });
    if (img.complete) start(); else img.addEventListener('load', start, { once: true });
  })();

  /* ---------- Neural engine ----------
     Runs the digits network on the CPU (in a worker) or on the GPU (WebGPU), measures the rate,
     and flies every digit it reads past the camera: the faster the device, the faster the tunnel. */
  (function engine() {
    var panel = document.getElementById('engine-panel');
    if (!panel) return;
    var tunnel = document.getElementById('engine-tunnel');
    var ctx = tunnel.getContext('2d');
    var el = {
      rate: document.getElementById('engine-rate'), latest: document.getElementById('engine-latest'),
      device: document.getElementById('engine-device'), lat: document.getElementById('engine-lat'),
      total: document.getElementById('engine-total'), acc: document.getElementById('engine-acc'),
      note: document.getElementById('engine-note'), toggle: document.getElementById('engine-toggle'),
      spark: document.querySelector('#engine-spark path')
    };
    var engineBtns = Array.prototype.slice.call(panel.querySelectorAll('[data-engine]'));
    var S = {
      engine: 'cpu', userPaused: false, visible: false, loading: false, loaded: false, failed: false,
      ips: 0, shown: 0, total: 0, correct: 0, latencyMs: 0, history: [], queue: [], lastDigit: null, gpuBatch: 0
    };
    var model = null;     // { count, labels, pixels, atlas, atlasWrong }
    var worker = null, gpu = null, gpuLoop = false;

    // ---- data ----
    var parseSamples = function (buffer) {
      var dv = new DataView(buffer), o = 4;
      var nLayers = dv.getUint16(o, true); o += 2;
      var dims = [];
      for (var i = 0; i <= nLayers; i++) { dims.push(dv.getUint16(o, true)); o += 2; }
      while (o % 4) o++;
      var layers = [];
      for (var l = 0; l < nLayers; l++) {
        var inN = dims[l], outN = dims[l + 1];
        var scale = new Float32Array(buffer.slice(o, o + outN * 4)); o += outN * 4;
        var bias = new Float32Array(buffer.slice(o, o + outN * 4)); o += outN * 4;
        var q = new Int8Array(buffer, o, outN * inN); o += outN * inN;
        while (o % 4) o++;
        layers.push({ inN: inN, outN: outN, scale: scale, bias: bias, q: q });
      }
      var n = dv.getUint32(o, true); o += 4;
      var px = new Float32Array(n * 64), lab = new Uint8Array(n);
      for (var s = 0; s < n; s++) {
        lab[s] = dv.getUint8(o); o += 1;
        for (var k = 0; k < 32; k++) { var byte = dv.getUint8(o + k); px[s * 64 + k * 2] = (byte >> 4) / 15; px[s * 64 + k * 2 + 1] = (byte & 15) / 15; }
        o += 32;
      }
      return { dims: dims, layers: layers, count: n, labels: lab, pixels: px };
    };
    var buildAtlas = function (m, wrong) {
      var cols = 20, rows = Math.ceil(m.count / cols);
      var c = document.createElement('canvas'); c.width = cols * 8; c.height = rows * 8;
      var g = c.getContext('2d'), id = g.createImageData(c.width, c.height), d = id.data;
      for (var s = 0; s < m.count; s++) {
        var ox = (s % cols) * 8, oy = Math.floor(s / cols) * 8;
        for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
          var v = m.pixels[s * 64 + y * 8 + x], p = ((oy + y) * c.width + ox + x) * 4;
          if (wrong) { var k = 1 - v; d[p] = Math.round(255 * k); d[p + 1] = Math.round(210 * k); d[p + 2] = Math.round(31 * k); d[p + 3] = 255; }
          else { d[p] = 230; d[p + 1] = 234; d[p + 2] = 238; d[p + 3] = Math.round(255 * Math.min(1, v * 1.15)); }
        }
      }
      g.putImageData(id, 0, 0);
      return c;
    };

    // ---- reporting ----
    var report = function (n, ms, correct, recent) {
      if (!n || !ms) return;
      var ips = n / (ms / 1000);
      S.ips = S.ips ? S.ips * 0.6 + ips * 0.4 : ips;
      S.latencyMs = ms / n;
      S.total += n; S.correct += correct;
      S.history.push(S.ips); if (S.history.length > 60) S.history.shift();
      if (recent && recent.length) {
        for (var i = 0; i < recent.length; i++) S.queue.push(recent[i]);
        if (S.queue.length > 400) S.queue.splice(0, S.queue.length - 400);
        S.lastDigit = recent[recent.length - 1];
      }
    };
    var lastHud = 0;
    var hud = function (now) {
      if (now - lastHud < 120) return;
      lastHud = now;
      el.rate.textContent = fmt.format(Math.round(S.shown));
      el.total.textContent = fmt.format(S.total);
      if (S.total) el.acc.textContent = (S.correct / S.total * 100).toFixed(1) + '% correct';
      if (S.latencyMs) {
        var us = S.latencyMs * 1000;
        el.lat.textContent = (us >= 100 ? Math.round(us) : us >= 10 ? us.toFixed(1) : us.toFixed(2)) + ' microseconds' + (S.engine === 'gpu' && S.gpuBatch ? ', averaged over ' + fmt.format(S.gpuBatch) + ' digits at a time' : '');
      }
      if (S.lastDigit && model) {
        var ok = model.labels[S.lastDigit[0]] === S.lastDigit[1];
        el.latest.innerHTML = 'Last digit read<b>' + S.lastDigit[1] + '</b>' + (ok ? 'correct' : 'wrong, it was ' + model.labels[S.lastDigit[0]]);
      }
      if (S.history.length > 1 && el.spark) {
        var lo = Infinity, hi = -Infinity;
        S.history.forEach(function (v) { var l = Math.log10(v + 1); lo = Math.min(lo, l); hi = Math.max(hi, l); });
        if (hi - lo < 0.05) { hi += 0.05; lo -= 0.05; }
        var d = S.history.map(function (v, i) {
          var x = (i / (S.history.length - 1)) * 176, y = 36 - ((Math.log10(v + 1) - lo) / (hi - lo)) * 32;
          return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
        }).join('');
        el.spark.setAttribute('d', d);
      }
    };

    // ---- CPU (worker) ----
    var startCPU = function (buffer) {
      try { worker = new Worker('/assets/engine/cpu-worker.js'); } catch (e) { fail('This browser would not start a worker thread, so the benchmark cannot run here.'); return; }
      worker.onmessage = function (e) {
        var m = e.data;
        if (m.type === 'ready') { S.loaded = true; S.loading = false; sync(); }
        else if (m.type === 'stats' && S.engine === 'cpu') report(m.n, m.ms, m.correct, m.recent);
        else if (m.type === 'error') fail('The network could not be loaded: ' + m.message);
      };
      worker.postMessage({ type: 'init', buffer: buffer });
    };

    // ---- GPU (WebGPU) ----
    var initGPU = function (parsed) {
      if (!navigator.gpu) return Promise.reject(new Error('WebGPU is not available in this browser'));
      var adapter;
      return navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).then(function (a) {
        if (!a) throw new Error('No GPU adapter was offered');
        adapter = a;
        return a.requestDevice();
      }).then(function (device) {
        var info = adapter.info || {};
        var B = 8192;
        var mk = function (data, usage) {
          var b = device.createBuffer({ size: Math.max(16, data.byteLength), usage: usage, mappedAtCreation: true });
          new data.constructor(b.getMappedRange()).set(data); b.unmap(); return b;
        };
        var ST = GPUBufferUsage.STORAGE, CD = GPUBufferUsage.COPY_DST, CS = GPUBufferUsage.COPY_SRC, UN = GPUBufferUsage.UNIFORM;
        var samples = mk(parsed.pixels, ST);
        var labels = mk(new Uint32Array(parsed.labels), ST);
        var weights = parsed.layers.map(function (L) {
          var w = new Float32Array(L.inN * L.outN);
          for (var r = 0; r < L.outN; r++) for (var c = 0; c < L.inN; c++) w[r * L.inN + c] = L.q[r * L.inN + c] * L.scale[r];
          return { w: mk(w, ST), b: mk(L.bias, ST), inN: L.inN, outN: L.outN };
        });
        var acts = [device.createBuffer({ size: B * 256 * 4, usage: ST }), device.createBuffer({ size: B * 256 * 4, usage: ST }), device.createBuffer({ size: B * 16 * 4, usage: ST })];
        var preds = device.createBuffer({ size: B * 4, usage: ST | CS });
        var counter = device.createBuffer({ size: 16, usage: ST | CS | CD });
        var staging = device.createBuffer({ size: 16 + 64 * 4, usage: GPUBufferUsage.MAP_READ | CD });
        var layerCode = [
          'struct P { batch: u32, inN: u32, outN: u32, offset: u32, count: u32, relu: u32, fromSamples: u32, pad: u32 };',
          '@group(0) @binding(0) var<uniform> p: P;',
          '@group(0) @binding(1) var<storage, read> W: array<f32>;',
          '@group(0) @binding(2) var<storage, read> Bv: array<f32>;',
          '@group(0) @binding(3) var<storage, read> X: array<f32>;',
          '@group(0) @binding(4) var<storage, read_write> Y: array<f32>;',
          '@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g: vec3<u32>) {',
          '  let idx = g.x; if (idx >= p.batch * p.outN) { return; }',
          '  let s = idx / p.outN; let o = idx % p.outN;',
          '  var xb = s * p.inN; if (p.fromSamples == 1u) { xb = ((p.offset + s) % p.count) * p.inN; }',
          '  var acc = Bv[o]; let wb = o * p.inN;',
          '  for (var i = 0u; i < p.inN; i = i + 1u) { acc = acc + W[wb + i] * X[xb + i]; }',
          '  if (p.relu == 1u) { acc = max(acc, 0.0); }',
          '  Y[idx] = acc;',
          '}'
        ].join('\n');
        var argCode = [
          'struct P { batch: u32, inN: u32, outN: u32, offset: u32, count: u32, relu: u32, fromSamples: u32, pad: u32 };',
          '@group(0) @binding(0) var<uniform> p: P;',
          '@group(0) @binding(1) var<storage, read> Lg: array<f32>;',
          '@group(0) @binding(2) var<storage, read> labels: array<u32>;',
          '@group(0) @binding(3) var<storage, read_write> preds: array<u32>;',
          '@group(0) @binding(4) var<storage, read_write> hits: array<atomic<u32>>;',
          '@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g: vec3<u32>) {',
          '  let s = g.x; if (s >= p.batch) { return; }',
          '  var best = 0u; var bv = Lg[s * 10u];',
          '  for (var k = 1u; k < 10u; k = k + 1u) { let v = Lg[s * 10u + k]; if (v > bv) { bv = v; best = k; } }',
          '  preds[s] = best;',
          '  if (best == labels[(p.offset + s) % p.count]) { atomicAdd(&hits[0], 1u); }',
          '}'
        ].join('\n');
        var layerPipe = device.createComputePipeline({ layout: 'auto', compute: { module: device.createShaderModule({ code: layerCode }), entryPoint: 'main' } });
        var argPipe = device.createComputePipeline({ layout: 'auto', compute: { module: device.createShaderModule({ code: argCode }), entryPoint: 'main' } });
        var params = [], groups = [];
        var inputs = [samples, acts[0], acts[1]], outputs = [acts[0], acts[1], acts[2]];
        weights.forEach(function (L, i) {
          var pb = device.createBuffer({ size: 32, usage: UN | CD });
          device.queue.writeBuffer(pb, 0, new Uint32Array([B, L.inN, L.outN, 0, parsed.count, i < weights.length - 1 ? 1 : 0, i === 0 ? 1 : 0, 0]));
          params.push(pb);
          groups.push(device.createBindGroup({ layout: layerPipe.getBindGroupLayout(0), entries: [
            { binding: 0, resource: { buffer: pb } }, { binding: 1, resource: { buffer: L.w } }, { binding: 2, resource: { buffer: L.b } },
            { binding: 3, resource: { buffer: inputs[i] } }, { binding: 4, resource: { buffer: outputs[i] } }] }));
        });
        var argParams = device.createBuffer({ size: 32, usage: UN | CD });
        device.queue.writeBuffer(argParams, 0, new Uint32Array([B, 0, 10, 0, parsed.count, 0, 0, 0]));
        var argGroup = device.createBindGroup({ layout: argPipe.getBindGroupLayout(0), entries: [
          { binding: 0, resource: { buffer: argParams } }, { binding: 1, resource: { buffer: acts[2] } },
          { binding: 2, resource: { buffer: labels } }, { binding: 3, resource: { buffer: preds } }, { binding: 4, resource: { buffer: counter } }] });
        // Batch size and passes per submit adapt to the device: a phone GPU starts small, a desktop GPU grows
        // until each submit holds a few milliseconds of work, so the number reflects throughput, not overhead.
        var offset = 0, iters = 1, b = 512;
        var setBatch = function () {
          params.forEach(function (pb) { device.queue.writeBuffer(pb, 0, new Uint32Array([b])); });
          device.queue.writeBuffer(argParams, 0, new Uint32Array([b]));
        };
        setBatch();
        var run = function () {
          var off = offset;
          var t0 = performance.now();
          device.queue.writeBuffer(counter, 0, new Uint32Array([0, 0, 0, 0]));
          var enc = device.createCommandEncoder();
          for (var it = 0; it < iters; it++) {
            var o = (off + it * b) % parsed.count;
            params.forEach(function (pb) { device.queue.writeBuffer(pb, 12, new Uint32Array([o])); });
            device.queue.writeBuffer(argParams, 12, new Uint32Array([o]));
            // queue writes land in order with submits, so each pass is submitted before the next offset is written
            var pass = enc.beginComputePass();
            weights.forEach(function (L, i) { pass.setPipeline(layerPipe); pass.setBindGroup(0, groups[i]); pass.dispatchWorkgroups(Math.ceil(b * L.outN / 64)); });
            pass.setPipeline(argPipe); pass.setBindGroup(0, argGroup); pass.dispatchWorkgroups(Math.ceil(b / 64));
            pass.end();
            if (it < iters - 1) { device.queue.submit([enc.finish()]); enc = device.createCommandEncoder(); }
          }
          enc.copyBufferToBuffer(counter, 0, staging, 0, 16);
          enc.copyBufferToBuffer(preds, 0, staging, 16, 64 * 4);
          device.queue.submit([enc.finish()]);
          return device.queue.onSubmittedWorkDone().then(function () {
            var ms = performance.now() - t0;
            var n = b * iters, used = b;
            offset = (off + n) % parsed.count;
            if (ms < 4) { if (b < B) { b *= 2; setBatch(); } else if (iters < 16) iters++; }
            else if (ms > 14) { if (iters > 1) iters--; else if (b > 256) { b /= 2; setBatch(); } }
            S.gpuBatch = used * iters;
            return staging.mapAsync(GPUMapMode.READ).then(function () {
              var u = new Uint32Array(staging.getMappedRange().slice(0));
              staging.unmap();
              var start = (off + (iters - 1) * used) % parsed.count, recent = [];
              for (var k = 0; k < Math.min(64, used); k += 2) recent.push([(start + k) % parsed.count, u[4 + k]]);
              report(n, ms, u[0], recent);
            });
          });
        };
        return {
          info: info,
          loop: function () {
            if (!gpuLoop) return;
            run().then(function () { if (gpuLoop) requestAnimationFrame(gpu.loop); }, function (err) { gpuLoop = false; fail('The GPU stopped: ' + (err && err.message || err)); });
          }
        };
      });
    };

    var describe = function () {
      if (S.engine === 'gpu' && gpu) {
        var i = gpu.info || {};
        var name = [i.vendor, i.architecture].filter(Boolean).join(' ');
        return 'Your graphics processor' + (name ? ' (' + name + ')' : '') + ', through WebGPU';
      }
      var n = navigator.hardwareConcurrency;
      return 'Your processor, on one thread' + (n ? ' of the ' + n + ' it has' : '');
    };
    var fail = function (msg) { S.failed = true; el.note.textContent = msg; el.device.textContent = 'Not running'; sync(); };

    // ---- run / pause ----
    var running = false;
    var sync = function () {
      var want = S.visible && !document.hidden && !S.userPaused && !S.failed;
      if (want && !S.loaded && !S.loading) { load(); return; }
      var go = want && S.loaded;
      if (worker) worker.postMessage({ type: go && S.engine === 'cpu' ? 'run' : 'pause' });
      var gpuGo = go && S.engine === 'gpu' && !!gpu;
      if (gpuGo && !gpuLoop) { gpuLoop = true; gpu.loop(); }
      if (!gpuGo) gpuLoop = false;
      running = go;
      if (S.loaded) el.device.textContent = go ? describe() : (S.userPaused ? 'Paused' : 'Paused while this section is off screen');
      el.toggle.textContent = S.userPaused ? 'Resume' : 'Pause';
      engineBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-engine') === S.engine)); });
      wakeTunnel();
    };
    var load = function () {
      S.loading = true;
      el.device.textContent = 'Loading the network';
      fetch('/assets/engine/digits-mlp.bin').then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.arrayBuffer();
      }).then(function (buffer) {
        var parsed = parseSamples(buffer);
        model = { count: parsed.count, labels: parsed.labels, pixels: parsed.pixels, parsed: parsed };
        model.atlas = buildAtlas(model, false);
        model.atlasWrong = buildAtlas(model, true);
        seedTunnel();
        startCPU(buffer);
      }).catch(function (err) { S.loading = false; fail('The network could not be loaded (' + (err && err.message || err) + ').'); });
    };

    engineBtns.forEach(function (b) {
      var kind = b.getAttribute('data-engine');
      if (kind === 'gpu' && !navigator.gpu) { b.disabled = true; b.title = 'WebGPU is not available in this browser'; }
      b.addEventListener('click', function () {
        if (kind === S.engine) return;
        if (kind === 'gpu' && !gpu) {
          if (!model) return;
          b.disabled = true;
          initGPU(model.parsed).then(function (g) { gpu = g; b.disabled = false; S.engine = 'gpu'; S.ips = 0; S.history = []; sync(); },
            function (err) { b.disabled = true; b.title = String(err && err.message || err); el.note.textContent = 'The GPU could not run the network here: ' + (err && err.message || err) + '. The CPU keeps going.'; });
          return;
        }
        S.engine = kind; S.ips = 0; S.history = []; sync();
      });
    });
    el.toggle.addEventListener('click', function () { S.userPaused = !S.userPaused; sync(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { entries.forEach(function (e) { S.visible = e.isIntersecting; }); sync(); }, { threshold: 0.15 }).observe(panel);
    } else { S.visible = true; sync(); }
    document.addEventListener('visibilitychange', sync);

    // ---- the tunnel: hyperspace, at whatever speed this device reads digits ----
    var tiles = [], stars = [], tRaf = 0, tLast = 0, speed = 0;
    var Z_NEAR = 0.3, Z_FAR = 12, RING = 14;
    var nextSample = function () {
      if (S.queue.length) return S.queue.shift();
      var s = Math.floor(Math.random() * (model ? model.count : 360));
      return [s, model ? model.labels[s] : 0];
    };
    var seedTunnel = function () {
      tiles = []; stars = [];
      for (var z = Z_NEAR; z < Z_FAR; z += 0.55) {
        for (var k = 0; k < RING; k++) {
          if (Math.random() < 0.35) continue;
          var smp = nextSample();
          tiles.push({ th: (k + (z * 1.7) % 1) / RING * Math.PI * 2, z: z + Math.random() * 0.5, s: smp[0], wrong: model && model.labels[smp[0]] !== smp[1] });
        }
      }
      for (var i = 0; i < 140; i++) stars.push({ th: Math.random() * Math.PI * 2, r: 0.25 + Math.random() * 0.7, z: Z_NEAR + Math.random() * (Z_FAR - Z_NEAR) });
      drawTunnel(0);
    };
    var sizeTunnel = function () {
      var r = tunnel.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      tunnel.width = Math.max(1, Math.round(r.width * dpr)); tunnel.height = Math.max(1, Math.round(r.height * dpr));
      drawTunnel(0);
    };
    var drawTunnel = function (dt) {
      var w = tunnel.width, h = tunnel.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      if (!model) return;
      var cx = w * 0.62, cy = h * 0.5, f = Math.min(w, h) * 0.5;
      var travel = speed * dt;
      var len = Z_FAR - Z_NEAR;
      // stars first: streaks whose length is the distance travelled in a twentieth of a second
      ctx.lineCap = 'round';
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        st.z -= travel; if (st.z < Z_NEAR) { st.z += len; st.th = Math.random() * Math.PI * 2; }
        var z2 = st.z + Math.max(0.02, speed * 0.05);
        var c = Math.cos(st.th) * st.r, s = Math.sin(st.th) * st.r;
        var a = Math.max(0, Math.min(1, (Z_FAR - st.z) / 3)) * Math.min(1, st.z * 1.5);
        ctx.strokeStyle = 'rgba(214,220,228,' + (0.55 * a).toFixed(3) + ')';
        ctx.lineWidth = Math.max(0.6, 2.2 / st.z);
        ctx.beginPath(); ctx.moveTo(cx + c * f / st.z, cy + s * f / st.z); ctx.lineTo(cx + c * f / z2, cy + s * f / z2); ctx.stroke();
      }
      // tiles: far to near
      for (i = 0; i < tiles.length; i++) {
        var t = tiles[i];
        t.z -= travel;
        if (t.z < Z_NEAR) { t.z += len; var smp = nextSample(); t.s = smp[0]; t.wrong = model.labels[smp[0]] !== smp[1]; }
      }
      tiles.sort(function (p, q) { return q.z - p.z; });
      ctx.imageSmoothingEnabled = false;
      for (i = 0; i < tiles.length; i++) {
        t = tiles[i];
        var sc = f / t.z, size = 0.24 * sc;
        if (size < 1.2) continue;
        var x = cx + Math.cos(t.th) * sc, y = cy + Math.sin(t.th) * sc;
        var fade = Math.max(0, Math.min(1, (Z_FAR - t.z) / 4)) * Math.max(0, Math.min(1, (t.z - 0.55) * 2.2));
        if (fade <= 0.01) continue;
        var phi = t.th - Math.PI / 2, sx = size / 8, sy = size / 8 * 0.82;
        ctx.globalAlpha = fade;
        ctx.setTransform(Math.cos(phi) * sx, Math.sin(phi) * sx, -Math.sin(phi) * sy, Math.cos(phi) * sy, x, y);
        ctx.drawImage(t.wrong ? model.atlasWrong : model.atlas, (t.s % 20) * 8, Math.floor(t.s / 20) * 8, 8, 8, -4, -4, 8, 8);
      }
      ctx.globalAlpha = 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    };
    var tunnelFrame = function (now) {
      var dt = Math.min(0.05, (now - tLast) / 1000 || 0.016);
      tLast = now;
      // speed follows the measured rate on a log scale: ten times faster reads about 1.6 times faster flight
      var target = running && S.ips && !reduceMotion ? 0.35 * Math.pow(Math.log10(S.ips + 1), 1.55) : 0;
      speed += (target - speed) * (1 - Math.exp(-dt * 2.5));
      S.shown += ((running && S.ips ? S.ips : S.shown) - S.shown) * (1 - Math.exp(-dt * 4));
      drawTunnel(dt);
      hud(now);
      tRaf = (running || speed > 0.01) && S.visible ? requestAnimationFrame(tunnelFrame) : 0;
    };
    var wakeTunnel = function () { if (!tRaf && model && S.visible) { tLast = performance.now(); tRaf = requestAnimationFrame(tunnelFrame); } };
    if ('ResizeObserver' in window) new ResizeObserver(sizeTunnel).observe(tunnel); else window.addEventListener('resize', sizeTunnel);
    sizeTunnel();
  })();
})();
