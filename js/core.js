// ============================================================
//  BENTO — core: namespace, RNG, noise, cel-shading kit, input, audio
// ============================================================
window.B = window.B || {};
(function () {
  const T = THREE;

  // ---------- math / rng ----------
  B.rng = function (seed) {
    let a = seed >>> 0;
    const f = () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.range = (a, b) => a + f() * (b - a);
    f.int = (a, b) => Math.floor(a + f() * (b - a + 1));
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    f.shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
    return f;
  };
  B.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  B.lerp = (a, b, t) => a + (b - a) * t;
  B.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  B.smooth = (t) => t * t * (3 - 2 * t);
  B.angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  B.dampAngle = (a, b, k, dt) => a + B.angDiff(a, b) * (1 - Math.exp(-k * dt));

  B.makeNoise = function (seed) {
    const r = B.rng(seed), p = new Uint8Array(512), v = new Float32Array(256);
    for (let i = 0; i < 256; i++) { p[i] = i; v[i] = r(); }
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
    for (let i = 0; i < 256; i++) p[i + 256] = p[i];
    const h = (x, y) => v[p[(x & 255) + p[y & 255]]];
    const n2 = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const u = B.smooth(xf), w = B.smooth(yf);
      const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
      return B.lerp(B.lerp(a, b, u), B.lerp(c, d, u), w);
    };
    n2.fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += n2(x * f, y * f) * a; n += a; a *= 0.5; f *= 2.03; } return s / n; };
    return n2;
  };

  // ---------- cel shading kit ----------
  const ramp = new T.DataTexture(new Uint8Array([60, 60, 60, 255, 140, 140, 140, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 4, 1, T.RGBAFormat);
  ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
  B.ramp = ramp;
  // ---- camera cut-away: hides whatever stands between the camera and Squish ----
  B.windU = { value: 0 };
  B.cut = { t: { value: new T.Vector3() }, on: { value: 0 }, r: { value: 4 }, k: { value: 1.9 }, all: { value: 0 } };
  // cut: trees/buildings always fade; gated: everything else fades only while B.cut.all is on (cutscenes)
  B.patch = function (mat, sway = 0, cut = false, gated = false) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = B.windU; sh.uniforms.uCutT = B.cut.t; sh.uniforms.uCutOn = B.cut.on; sh.uniforms.uCutR = B.cut.r; sh.uniforms.uCutK = B.cut.k; sh.uniforms.uCutAll = B.cut.all;
      let vs = 'uniform float uTime;\nvarying vec3 vCutW;\n' + sh.vertexShader;
      if (sway) vs = vs.replace('#include <begin_vertex>', [
        '#include <begin_vertex>', '#ifdef USE_INSTANCING',
        'float hh = max(0., position.y - 1.0); vec4 ip = instanceMatrix[3];',
        'transformed.x += sin(uTime*1.3 + ip.x*.31 + ip.z*.17) * hh * ' + sway.toFixed(3) + ';',
        'transformed.z += cos(uTime*1.07 + ip.x*.19 - ip.z*.23) * hh * ' + (sway * 0.7).toFixed(3) + ';', '#endif'].join('\n'));
      vs = vs.replace('#include <project_vertex>', ['#include <project_vertex>', 'vec4 cw = vec4(transformed, 1.0);', '#ifdef USE_INSTANCING', 'cw = instanceMatrix * cw;', '#endif', 'vCutW = (modelMatrix * cw).xyz;'].join('\n'));
      sh.vertexShader = vs;
      if (!cut) return;
      // dithered (screen-door) fade so the cut-away has soft edges instead of a hard hole
      sh.fragmentShader = [
        'uniform vec3 uCutT; uniform float uCutOn; uniform float uCutR; uniform float uCutK; uniform float uCutAll; varying vec3 vCutW;',
        'float cutBayer(vec2 p){ ivec2 i = ivec2(mod(p, 4.0)); int k = i.x + i.y * 4;',
        ' float b[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (b[k] + 0.5) / 16.0; }',
        sh.fragmentShader].join('\n').replace('#include <clipping_planes_fragment>', [
        '#include <clipping_planes_fragment>',
        'if (uCutOn > 0.5) { vec3 sg = uCutT - cameraPosition; float tt = clamp(dot(vCutW - cameraPosition, sg) / dot(sg, sg), 0., 1.);',
        ' float dd = length(vCutW - (cameraPosition + sg * tt)); float rr = uCutR * (0.3 + 0.7 * smoothstep(0., 1., tt * 1.1));',
        ' float f = (1.0 - smoothstep(rr * 0.45, rr, dd)) * (1.0 - smoothstep(0.9, 0.99, tt))',
        '   * smoothstep(uCutK, uCutK + 0.9, length(vCutW - uCutT)) * mix(smoothstep(uCutT.y - 1.3, uCutT.y - 0.5, vCutW.y), smoothstep(-0.2, 0.25, vCutW.y - (uCutT.y - 1.6)), uCutAll)' + (gated ? ' * uCutAll' : '') + ';',
        ' if (f > cutBayer(gl_FragCoord.xy)) discard; }'].join('\n'));
    };
    mat.customProgramCacheKey = () => 'cut' + sway + (cut ? 'c' : '') + (gated ? 'g' : '');
    return mat;
  };
  const matCache = new Map();
  B.toon = function (color, opts) {
    const key = opts ? null : color;
    if (key !== null && matCache.has(key)) return matCache.get(key);
    const m = B.patch(new T.MeshToonMaterial(Object.assign({ color, gradientMap: ramp }, opts || {})), 0, true, true);
    if (key !== null) matCache.set(key, m);
    return m;
  };
  // variant used by trees & buildings: fades away when it stands between the camera and Squish
  const cutCache = new Map();
  B.toonCut = function (color, opts) {
    const key = opts ? null : color; if (key !== null && cutCache.has(key)) return cutCache.get(key);
    const m = B.patch(new T.MeshToonMaterial(Object.assign({ color, gradientMap: ramp }, opts || {})), 0, true);
    if (key !== null) cutCache.set(key, m); return m;
  };
  B.CUT = false;
  B.inkMat = B.patch(new T.MeshBasicMaterial({ color: 0x120a16, side: T.BackSide }), 0, true, true);
  B.inkMatSoft = new T.MeshBasicMaterial({ color: 0x0c1410, side: T.BackSide });
  // ink is patched once B.patch exists (below)

  B.inkCut = B.patch(new T.MeshBasicMaterial({ color: 0x120a16, side: T.BackSide }), 0, true);
  // give a character warm self-light so it pops against the cool night
  B.warm = function (root, k = 0.3) {
    root.traverse((o) => {
      if (!o.isMesh || o.userData.outline || !o.material.isMeshToonMaterial) return;
      if (!o.material.userData.warm) { const m = o.material.clone(); m.userData.warm = true; m.emissive.copy(m.color).multiplyScalar(k); if (m.map) { m.emissiveMap = m.map; m.emissive.setScalar(k); } o.material = m; }
    });
  };
  // flat-shaded (faceted) copy of a geometry — gives the low-poly look under toon ramps
  B.facet = (g) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };

  // Inverted-hull outline, added as a child so it follows animation/scale
  B.outline = function (mesh, w = 0.035, mat = B.inkMat) {
    const g = mesh.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const r = Math.max(0.05, g.boundingSphere.radius);
    const o = new T.Mesh(g, mat); o.scale.setScalar(1 + w / r);
    o.position.copy(g.boundingSphere.center).multiplyScalar(-(w / r));
    o.castShadow = false; o.receiveShadow = false; o.userData.outline = true;
    mesh.add(o); return o;
  };
  // part(): build a toon mesh with transform + outline in one call
  B.part = function (geo, color, o = {}) {
    const tf = B.CUT ? B.toonCut : B.toon; const mat = o.mat || (o.emissive ? tf(color, { emissive: o.emissive, emissiveIntensity: o.ei || 1 }) : tf(color));
    const m = new T.Mesh(o.facet ? B.facet(geo) : geo, mat);
    m.position.set(o.x || 0, o.y || 0, o.z || 0);
    m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    if (o.s !== undefined) m.scale.setScalar(o.s); else m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
    m.castShadow = o.shadow !== false; m.receiveShadow = o.receive !== false;
    if (o.outline !== 0) B.outline(m, o.outline === undefined ? 0.03 : o.outline, o.ink || (B.CUT ? B.inkCut : B.inkMat));
    if (o.parent) o.parent.add(m);
    return m;
  };
  B.basic = (color, o = {}) => new T.MeshBasicMaterial(Object.assign({ color }, o));

  // soft radial texture for glows
  B.glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); return t;
  })();
  B.glow = (color, size, opacity = 0.8) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: B.glowTex, color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    s.scale.setScalar(size); return s;
  };

  // ---------- input ----------
  const I = B.input = { keys: new Set(), pressed: new Set(), mouse: { x: 0, y: 0, nx: 0, ny: 0, l: false, r: false, m: false, dx: 0, lp: false, rp: false, rr: false }, wheel: 0 };
  addEventListener('keydown', (e) => {
    const k = e.code; if (!I.keys.has(k)) I.pressed.add(k); I.keys.add(k);
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(k)) e.preventDefault();
  });
  addEventListener('keyup', (e) => I.keys.delete(e.code));
  addEventListener('blur', () => { I.keys.clear(); I.mouse.l = I.mouse.r = false; });
  I.bind = (el) => {
    el.addEventListener('mousemove', (e) => { if (I.mouse.m) I.mouse.dx += e.movementX || 0; const r = el.getBoundingClientRect(); I.mouse.x = e.clientX - r.left; I.mouse.y = e.clientY - r.top; I.mouse.nx = (I.mouse.x / r.width) * 2 - 1; I.mouse.ny = -(I.mouse.y / r.height) * 2 + 1; });
    el.addEventListener('mousedown', (e) => { if (e.button === 0) { I.mouse.l = true; I.mouse.lp = true; } if (e.button === 2) { I.mouse.r = true; I.realR = true; I.mouse.rp = true; } if (e.button === 1) { I.mouse.m = true; e.preventDefault(); } B.audio.unlock(); });
    addEventListener('mouseup', (e) => { if (e.button === 0) I.mouse.l = false; if (e.button === 2) { I.mouse.r = false; I.realR = false; I.mouse.rr = true; } if (e.button === 1) I.mouse.m = false; });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { I.wheel += Math.sign(e.deltaY) * Math.min(3, Math.abs(e.deltaY) / 60 + 0.5); e.preventDefault(); }, { passive: false });
  };
  I.down = (k) => I.keys.has(k);
  I.hit = (k) => I.pressed.has(k);
  // ---------- Xbox / standard gamepad ----------
  // A jump · B dodge · X/RT attack · Y interact · RB parry · D-pad & LB/LT skills · View map · Menu pause · RS backpack
  const PADMAP = { 0: 'Space', 1: 'ShiftLeft', 8: 'KeyM', 9: 'Escape' };
  I.mode = 'kb'; I.pad = { on: false, lx: 0, ly: 0, rx: 0, ry: 0, prev: [], hitIdx: new Set() }; I.realR = false; I.onMode = null;
  const setMode = (m) => { if (I.mode !== m) { I.mode = m; document.body.classList.toggle('padmode', m === 'pad'); I.onMode && I.onMode(m); } };
  addEventListener('keydown', () => setMode('kb')); addEventListener('mousedown', () => setMode('kb'));
  addEventListener('gamepadconnected', () => { I.pad.on = true; I.onPadConnect && I.onPadConnect(); });
  const dz = (v) => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82);
  I.pollPad = () => {
    const P = I.pad; P.hitIdx.clear(); let gp = null;
    try { const all = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of all) if (g && g.connected) { gp = g; break; } } catch (e) { }
    P.gp = gp; if (!gp) { P.lx = P.ly = P.rx = P.ry = 0; return; }
    P.lx = dz(gp.axes[0] || 0); P.ly = dz(gp.axes[1] || 0); P.rx = dz(gp.axes[2] || 0); P.ry = dz(gp.axes[3] || 0);
    let any = Math.abs(P.lx) + Math.abs(P.ly) + Math.abs(P.rx) + Math.abs(P.ry) > 0.3;
    gp.buttons.forEach((b, i) => {
      const down = b.pressed || b.value > 0.5, was = !!P.prev[i]; P.prev[i] = down;
      if (down) any = true;
      const code = PADMAP[i];
      if (down && !was) { P.hitIdx.add(i); if (code) { I.pressed.add(code); I.keys.add(code); } if (i === 2) { I.mouse.lp = true; } if (i === 5) I.mouse.rp = true; B.audio.unlock(); }
      if (!down && was) { if (code) I.keys.delete(code); if (i === 5 && !I.realR) I.mouse.rr = true; }
    });
    I.mouse.r = I.realR || !!P.prev[5];
    if (any) setMode('pad');
  };
  I.padHit = (i) => I.pad.hitIdx.has(i);
  I.rumble = (strong, weak, ms) => { try { const a = I.pad.gp && I.pad.gp.vibrationActuator; if (a && I.mode === 'pad') a.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); } catch (e) { } };

  I.endFrame = () => { I.pressed.clear(); I.mouse.lp = I.mouse.rp = I.mouse.rr = false; I.mouse.dx = 0; I.wheel = 0; };

  // ---------- audio (fully synthesized) ----------
  const A = B.audio = { ctx: null, muted: false, master: null };
  A.unlock = () => {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    try {
      A.ctx = new (window.AudioContext || window.webkitAudioContext)();
      A.master = A.ctx.createGain(); A.master.gain.value = 0.5; A.master.connect(A.ctx.destination);
      const len = A.ctx.sampleRate; A.noise = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
      const d = A.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      A.ambient();
    } catch (e) { A.ctx = null; }
  };
  A.setMuted = (m) => { A.muted = m; if (A.master) A.master.gain.value = m ? 0 : 0.5; };
  function tone(type, f0, f1, dur, vol, delay = 0) {
    const c = A.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(A.master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, fType, f0, f1, q = 1, delay = 0) {
    const c = A.ctx, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = A.noise; f.type = fType; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(A.master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  const lib = {
    swish: () => noise(0.14, 0.25, 'bandpass', 2400, 5200, 2.5),
    swishBig: () => { noise(0.3, 0.32, 'bandpass', 900, 4200, 1.5); tone('sine', 300, 600, 0.2, 0.06); },
    hit: () => { tone('square', 420, 120, 0.08, 0.12); noise(0.08, 0.3, 'lowpass', 3000, 400); },
    heavy: () => { tone('square', 220, 50, 0.22, 0.2); noise(0.2, 0.4, 'lowpass', 2000, 120); },
    parry: () => { tone('triangle', 1400, 1350, 0.35, 0.18); tone('sine', 2100, 2000, 0.3, 0.1); noise(0.05, 0.25, 'highpass', 4000, 6000); },
    hurt: () => { tone('sawtooth', 500, 180, 0.18, 0.12); tone('sine', 900, 600, 0.12, 0.08, 0.04); },
    dash: () => noise(0.22, 0.25, 'bandpass', 600, 2400, 1.2),
    jump: () => tone('sine', 320, 640, 0.14, 0.12),
    land: () => tone('sine', 160, 70, 0.1, 0.12),
    ignite: () => { noise(0.5, 0.3, 'lowpass', 400, 3000); tone('sine', 200, 420, 0.4, 0.06); },
    snuff: () => noise(0.4, 0.25, 'highpass', 3000, 800),
    shadeDie: () => { noise(0.5, 0.25, 'bandpass', 1200, 200, 3); tone('sine', 700, 180, 0.45, 0.06); },
    shadeHiss: () => noise(0.35, 0.08, 'bandpass', 1800, 900, 6),
    wave: () => { [0, 0.18, 0.36].forEach((d, i) => tone('triangle', 220 * (i + 2), 220 * (i + 2), 0.35, 0.12, d)); noise(0.8, 0.1, 'lowpass', 300, 100); },
    recruit: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone('triangle', f, f, 0.32, 0.12, i * 0.09)),
    skill: () => { tone('sine', 500, 1200, 0.25, 0.12); noise(0.3, 0.15, 'bandpass', 1500, 3000, 2); },
    fail: () => [392, 330, 262].forEach((f, i) => tone('triangle', f, f * 0.97, 0.4, 0.12, i * 0.18)),
    click: () => tone('sine', 880, 880, 0.06, 0.08),
    wake: () => { tone('sine', 660, 990, 0.18, 0.1); tone('sine', 990, 1320, 0.18, 0.1, 0.12); },
    step: () => tone('sine', 120 + Math.random() * 30, 60, 0.05, 0.04),
  };
  A.play = (name) => { if (!A.ctx || A.muted || A.ctx.state !== 'running') return; try { lib[name] && lib[name](); } catch (e) { } };
  A.ambient = () => {
    const c = A.ctx;
    // night wind
    const s = c.createBufferSource(); s.buffer = A.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const g = c.createGain(); g.gain.value = 0.05; s.connect(f); f.connect(g); g.connect(A.master); s.start();
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 160; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    // soft drone pad
    [110, 164.8, 220].forEach((fr, i) => { const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = fr; og.gain.value = 0.012 / (i + 1); o.connect(og); og.connect(A.master); o.start(); });
    // crickets
    setInterval(() => { if (!A.muted && Math.random() < 0.6) for (let i = 0; i < 3; i++) tone('sine', 4200 + Math.random() * 300, 4100, 0.03, 0.012, i * 0.07); }, 900);
  };
})();
