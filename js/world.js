// ============================================================
//  BENTO — Open world: regions/biomes, roads, 28 grove slots (driven by B.GROVE_ORDER, js/progression.js),
//  lakes, cliffs, explorable caves (interiors live in a sealed strip at the far edge of the height grid),
//  random Shade camps, hidden buddies, golden lids, viewpoints, rest benches, travel stones, foliage.
//  The debug room ("arena") keeps the old small trail layout.
// ============================================================
(function () {
  const T = THREE;
  const RADIUS = { camp: 13, village: 20, cave: 16, fort: 18, grove: 21 };
  const TILE = 40, QUAD = 2;
  const CAVE_Z = 276, CAVE_ROCK = 8, CAVE_X = [-225, -135, -45, 45, 135];
  const ss = (a, b, x) => { const t = B.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

  // ---------- regions (biomes) ----------
  const REGIONS = [
    { id: 'forest', name: 'Whispering Woods', c: [0, 10], g: [0x34522c, 0x4c6e34], grove: ['Mossy Glade', 'Fernlight Grove', 'Owl Hollow', 'Acorn Dell'] },
    { id: 'highlands', name: 'Craghorn Highlands', c: [-40, -178], g: [0x55663a, 0x6b7446], grove: ['Craghorn Steps', 'Eagle Rest', 'Windcut Pass', 'Stonecrown'] },
    { id: 'bamboo', name: 'Bamboo Vale', c: [160, -150], g: [0x4a7a30, 0x669040], grove: ['Rustling Vale', 'Green Stalk Hollow', 'Panda Steps', 'Whisperbamboo'] },
    { id: 'lakes', name: 'Mirror Lakes', c: [185, 20], g: [0x3c6a3c, 0x568040], grove: ['Mirror Shore', 'Heron Point', 'Lily Basin', 'Stillwater'] },
    { id: 'maple', name: 'Maple Ridge', c: [120, 178], g: [0x6e6432, 0x8a6c36], grove: ['Amber Ridge', 'Redleaf Terrace', 'Ember Maples', 'Autumn Gate'] },
    { id: 'marsh', name: 'Misty Marsh', c: [-100, 178], g: [0x3c4834, 0x4c5438], grove: ['Foglight Fen', 'Croaking Bog', 'Willowisp Mire', 'Murkwater'] },
    { id: 'ruins', name: 'Old Ruins', c: [-185, -10], g: [0x5e6640, 0x72704c], grove: ['Broken Colonnade', 'Sunken Court', 'Fallen Spire', 'Old Gatehouse'] },
  ];
  B.REGIONS = REGIONS;

  // ---------- caves: interiors in local (u, v) around (CAVE_X[i], CAVE_Z); shapes: c=chamber, t=tunnel, b=box; pit → chasm floor ----------
  // spec uses the Puzzle element format (walls/water/ghosts/blocks/soils/pinwheels/bridges/squeeze/signs), local = (u, v), y0 = 0
  const CAVES = [
    { name: 'Glimmer Cave', region: 'forest', want: [55, -30], hint: 'Something small is squeaking deep inside… past the brambles and the cold water.',
      shapes: [['c', -34, 0, 6], ['t', -41, 0, -34, 0, 2.6], ['t', -34, 0, -17, 8, 3], ['c', -16, 8, 6.5], ['t', -14, 8, 1, -4, 3.2], ['c', 2, -5, 7], ['t', 5, -5, 19, 3, 3], ['c', 20, 3, 4.5],
        ['t', 20, 3, 37, 3, 3], ['c', 38, 3, 3.8], ['t', -16, 7, -20, -9, 2.6], ['c', -20, -10, 4.5]],
      spec: { blocks: [], cage: [39, 3, 0.4, 2.8, 3.4], walls: [['thorn', 12, -1, 9, 'z', null]], water: [[23, 35.5, -1.2, 7.2]] },
      nest: [39, 3], chests: [[-21, -12, 'matcha']], lids: [[4, -10]], crystals: [[-16, 13], [6, 1], [-3, -9], [21, 6], [-23, -6], [35, 6]], exitU: -40 },
    { name: 'Echo Cave', region: 'highlands', want: [-60, -120], hint: 'Wind howls through here. A tiny voice echoes from beyond the deep chasm.',
      shapes: [['c', -34, 0, 6], ['t', -41, 0, -34, 0, 2.6], ['t', -34, 0, -16, -4, 3], ['c', -14, -4, 7.5], ['t', -10, -4, 16, -4, 3.4], ['b', -6, 10, -7.6, -0.4, 'pit'], ['t', 14, -4, 24, 6, 3], ['c', 25, 7, 6], ['t', 27, 7, 37, 7, 2.8], ['c', 38, 7, 3.8],
        ['t', -15, -6, -14, -15, 2.4], ['c', -13, -15, 3.2]],
      spec: { blocks: [['L1', -8.2, -4, 4.4, 7, 3.4], ['L2', 12.2, -4, 4.4, 7, 3.4]], cage: [39, 7, 0.4, 2.8, 3.4], pinwheels: [['pw', 'L1', 0.6, 2.4, 'BR']], bridges: [['BR', -6, -4, 10, -4, 2.4, 3.4]] },
      nest: [39, 7], chests: [[-13, -16, 'matcha']], lids: [[25, 12]], crystals: [[-14, 2], [-19, -8], [25, 2], [30, 9], [-10, -14]], exitU: -40 },
    { name: 'Moonstone Cave', region: 'ruins', want: [-150, 40], dark: true, hint: 'Pitch dark. Old stones rumble behind cracked rock. A fox mask glints far inside…',
      shapes: [['c', -34, 0, 6], ['t', -41, 0, -34, 0, 2.6], ['t', -34, 0, -16, 4, 3], ['c', -15, 4, 6], ['t', -12, 3, 6, 0, 3], ['c', 6, 0, 5.5], ['t', 6, 0, 28, 0, 3.2], ['b', 9, 24, -3.4, 3.4, 'pit'], ['c', 30, 0, 5], ['t', 31, 0, 37, -6, 2.8], ['c', 38, -7, 3.8]],
      spec: { blocks: [], cage: [39, -7, 0.4, 2.8, 3.4], walls: [['crack', -4, 1.5, 8, 'z', null]], ghosts: [['G1', 10.6, 0, 2.2, 2.6, 0], ['G2', 14.4, 0.4, 2.2, 2.6, 0], ['G3', 18.2, -0.3, 2.2, 2.6, 0], ['G4', 22.2, 0.2, 2.4, 2.6, 0]] },
      nest: [39, -7], fox: true, chests: [], lids: [[30, 4]], crystals: [[-15, 9], [4, 4], [30, -4], [-19, 0]], exitU: -40 },
    { name: 'Fermenting Cave', region: 'marsh', want: [-120, 120], hint: 'Something sticky bubbles up on the high shelf… a stone guardian watches the way.',
      shapes: [['c', -34, 0, 6], ['t', -41, 0, -34, 0, 2.6], ['t', -34, 0, -14, 2, 3], ['c', -10, 2, 8], ['t', -4, 2, 16, 2, 3.4], ['c', 18, 2, 6], ['t', 20, 2, 37, 2, 2.8], ['c', 38, 2, 3.8]],
      // the shelf is ≥5.2 high (beyond Double Jump); grapple ring + guardian specs use the powers agent's element keys
      spec: { blocks: [['SH', 2, 2, 8, 9, 6]], cage: [39, 2, 0.4, 2.8, 3.4], rings: [['R1', -2.5, 2, 7.6, 'SH']], guardians: [['GD', 17, 2, '-x', 6, 3]] },
      nest: [39, 2], chests: [[-12, 8, 'matcha']], lids: [[-14, -4]], crystals: [[-10, 8], [-6, -4], [18, 6], [30, 4]], exitU: -40 },
    { name: 'Crystal Depths', region: 'bamboo', want: [120, -90], hint: 'Crystals hum in the deep. Something glows behind cracked stone up on the ledge.',
      shapes: [['c', -34, 0, 6], ['t', -41, 0, -34, 0, 2.6], ['t', -34, 0, -16, -6, 3], ['c', -14, -6, 7], ['t', -12, -6, 8, 4, 3], ['c', 10, 4, 6.5], ['t', 12, 4, 30, -4, 3], ['c', 32, -5, 5.5], ['t', -14, -2, -10, 12, 2.4], ['c', -8, 13, 3.5]],
      spec: { blocks: [['UP', 31, -5, 10, 9, 3.8]], cage: [34.5, -8.4, 3.8, 1.2, 1.2], walls: [['crack', 29.5, -5, 9, 'z', 3.8]], squeeze: [[-12.2, 6, 6.5, 'x', 0]] },
      nest: null, chests: [[33.5, -4.5, 'heart', 3.8], [-8, 14, 'lid']], lids: [[10, 9], [-14, -11]], crystals: [[-14, -1], [10, -1], [8, 9], [32, -10], [-18, -9], [20, 2]], exitU: -40 },
  ];
  B.CAVES = CAVES;

  // ---------- geometry helpers ----------
  const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
  // merge parts into a single vertex-colored faceted geometry + matching outline hull
  function mergeParts(parts) {
    const P = [], N = [], C = [], H = [], col = new T.Color();
    for (const p of parts) {
      let g = p.g.index ? p.g.toNonIndexed() : p.g.clone(); g.computeVertexNormals();
      const gg = g.clone().applyMatrix4(p.m); const pa = gg.attributes.position.array, na = gg.attributes.normal.array;
      col.set(p.c); const j = p.j ? 1 + (hash2(pa[0] * 3.1, pa[2] * 1.7) - 0.5) * p.j : 1;
      for (let i = 0; i < pa.length; i++) { P.push(pa[i]); N.push(na[i]); }
      for (let i = 0; i < pa.length / 3; i++) C.push(col.r * j, col.g * j, col.b * j);
      if (p.w) {
        const h = g.clone(); h.computeBoundingSphere(); const bs = h.boundingSphere, k = 1 + p.w / Math.max(0.05, bs.radius);
        h.translate(-bs.center.x, -bs.center.y, -bs.center.z); h.scale(k, k, k); h.translate(bs.center.x, bs.center.y, bs.center.z); h.applyMatrix4(p.m);
        const ha = h.attributes.position.array; for (let i = 0; i < ha.length; i++) H.push(ha[i]);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    let hull = null; if (H.length) { hull = new T.BufferGeometry(); hull.setAttribute('position', new T.Float32BufferAttribute(H, 3)); }
    return { geo, hull };
  }
  function prismGeo(w, h, l) { // triangular roof prism, apex up, length along x
    const a = [-l / 2, 0, -w / 2], b = [-l / 2, 0, w / 2], c = [-l / 2, h, 0], d = [l / 2, 0, -w / 2], e = [l / 2, 0, w / 2], f = [l / 2, h, 0];
    const tri = [a, c, b, d, e, f, a, b, e, a, e, d, b, c, f, b, f, e, a, d, f, a, f, c];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tri.flat(), 3)); g.computeVertexNormals(); return g;
  }
  // unit shapes, scaled by the part matrix
  const GEO = {
    box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(0.5, 0.5, 1, 7), cylT: new T.CylinderGeometry(0.4, 0.5, 1, 7), cyl5: new T.CylinderGeometry(0.5, 0.5, 1, 5),
    cone4: new T.ConeGeometry(0.5, 1, 4), cone6: new T.ConeGeometry(0.5, 1, 6), cone5: new T.ConeGeometry(0.5, 1, 5), dode: new T.DodecahedronGeometry(0.5, 0), ico: new T.IcosahedronGeometry(0.5, 0),
    sph: new T.SphereGeometry(0.5, 8, 6), torus: new T.TorusGeometry(0.5, 0.12, 5, 14), oct: new T.OctahedronGeometry(0.5, 0), prism: prismGeo(1, 1, 1),
  };
  // ---------- static prop batches: merged per 64-unit chunk (few draw calls, frustum culled per chunk) ----------
  class Batch {
    constructor(world, cut) { this.w = world; this.cut = cut; this.ch = new Map(); }
    add(geo, color, x, y, z, rx, ry, rz, sx, sy, sz, w = 0.03, jit = 0) {
      sy = sy ?? sx; sz = sz ?? sx; const k = Math.floor(x / 64) + ',' + Math.floor(z / 64); let a = this.ch.get(k); if (!a) this.ch.set(k, (a = []));
      a.push({ g: GEO[geo] || geo, c: color, m: mtx(x, y, z, rx, ry, rz, sx, sy, sz), w: w ? w / Math.max(0.05, (sx + sy + sz) / 3) : 0, j: jit });
    }
    build() {
      const mat = this.cut ? B.patch(new T.MeshToonMaterial({ vertexColors: true, gradientMap: B.ramp }), 0, true) : B.vcMat();
      for (const parts of this.ch.values()) {
        const { geo, hull } = mergeParts(parts); const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; this.w.root.add(m);
        if (hull) { const h = new T.Mesh(hull, this.cut ? B.inkCut : B.inkMat); this.w.root.add(h); }
      }
      this.ch.clear();
    }
  }

  // ---------- Lantern (named Torch in code) ----------
  class Torch {
    constructor(world, x, z, lm, y0) {
      this.world = world; this.lm = lm; this.lit = false; this.fuel = 1; this.flick = Math.random() * 10; this.emberT = Math.random();
      const y = y0 ?? world.heightAt(x, z); this.pos = new T.Vector3(x, y, z);
      const g = (this.group = new T.Group()); g.position.copy(this.pos); g.rotation.y = Math.random() * 6; world.scene.add(g);
      B.part(new T.CylinderGeometry(0.11, 0.15, 2.5, 6), 0x5a3a22, { y: 1.25, parent: g, outline: 0.025 });
      B.part(new T.CylinderGeometry(0.28, 0.34, 0.22, 6), 0x6e6a64, { y: 0.11, parent: g, facet: true, outline: 0.02 });
      B.part(new T.BoxGeometry(0.9, 0.09, 0.09), 0x4a2e1c, { y: 2.45, x: 0.35, parent: g, outline: 0.015 });
      B.part(new T.CylinderGeometry(0.01, 0.01, 0.22, 3), 0x2a1a10, { x: 0.68, y: 2.3, parent: g, outline: 0 });
      const lan = (this.lan = new T.Group()); lan.position.set(0.68, 1.85, 0); g.add(lan);
      this.paper = new T.Mesh(new T.SphereGeometry(0.3, 12, 10), new T.MeshToonMaterial({ color: 0xfff0d0, gradientMap: B.ramp, emissive: 0xff9a40, emissiveIntensity: 0 }));
      this.paper.scale.set(1, 1.2, 1); lan.add(this.paper); B.outline(this.paper, 0.03);
      [0.33, -0.33].forEach((yy) => B.part(new T.CylinderGeometry(0.17, 0.17, 0.07, 10), 0x2a1a14, { y: yy, parent: lan, outline: 0.015 }));
      for (let i = 0; i < 3; i++) B.part(new T.TorusGeometry(0.3 - Math.abs(i - 1) * 0.06, 0.008, 3, 18), 0xc8302a, { y: (i - 1) * 0.15, rx: Math.PI / 2, parent: lan, outline: 0 });
      this.glow = B.glow(0xffa040, 3.4, 0.85); lan.add(this.glow);
      this.zone = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ map: B.glowTex, color: 0xffa050, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
      this.zone.rotation.x = -Math.PI / 2; this.zone.position.y = 0.12; this.zone.renderOrder = 1; world.scene.add(this.zone); this.zone.position.set(x, y + 0.12, z);
      world.addCircle(x, z, 0.35);
      this.top = new T.Vector3(); this.updTop();
      this.light = { pos: this.top.clone(), color: 0xff9a40, intensity: 24, range: 15, torch: this }; world.lights.push(this.light);
      this.setLit(false, true);
    }
    updTop() { this.lan.getWorldPosition(this.top); }
    get radius() { return 7 * (B.game ? B.game.mods.torchRadius : 1); }
    setLit(v, silent) {
      this.lit = v; this.glow.visible = v; this.zone.visible = v; this.paper.material.emissiveIntensity = v ? 1 : 0; this.paper.material.color.setHex(v ? 0xfff0d0 : 0xb8b0a0);
      if (v) { this.fuel = 1; if (!silent) { this.updTop(); B.fx.burst(this.top, 0xffb050, 18, 4, 0.3, 0.5); B.fx.ring(this.pos, 0xffa040, this.radius, 0.5); B.audio.play('ignite'); } }
      else if (!silent) { this.updTop(); B.fx.smoke(this.top, 10, 0x3a3440, 0.7); B.audio.play('snuff'); }
    }
    update(dt, t, defending, near) {
      if (!this.lit) return;
      if (defending) { this.fuel -= dt / (42 * (B.game ? B.game.mods.torchBurn : 1)); if (this.fuel <= 0) { this.fuel = 0; this.setLit(false); return; } }
      const k = 0.55 + 0.45 * this.fuel, fl = 1 + Math.sin(t * 13 + this.flick) * 0.06 + Math.sin(t * 29 + this.flick * 2) * 0.04;
      const low = this.fuel < 0.3 ? 0.5 + 0.5 * Math.sin(t * 14) : 1;
      this.paper.material.emissive.setHex(this.fuel < 0.3 && low < 0.5 ? 0x7a6aff : 0xff9a40); this.paper.material.emissiveIntensity = k * fl;
      this.lan.rotation.z = Math.sin(t * 1.3 + this.flick) * 0.05;
      this.glow.material.opacity = 0.75 * k * fl * (0.6 + 0.4 * low); this.glow.scale.setScalar(3.4 * k);
      this.zone.scale.setScalar(this.radius * 2.1); this.zone.material.opacity = (0.15 + 0.04 * fl) * (0.4 + 0.6 * this.fuel);
      this.light.intensity = 24 * k * fl;
      if (near && Math.random() < dt * 2) { this.updTop(); B.fx.ember(this.top); }
    }
    remove() { this.world.scene.remove(this.group); this.world.scene.remove(this.zone); }
  }
  B.Torch = Torch;

  // ---------- relic props (a cage can hold one instead of a buddy; same interface as B.Creature) ----------
  const RELIC = {
    heart: { id: 'relic_heart', name: 'Heart Relic', kind: 'Relic', desc: '+20 max HP' },
    lid: { id: 'relic_lid', name: 'Golden Lid', kind: 'Relic', desc: 'a shining collectible' },
  };
  B.RELIC = RELIC;
  B.buildRelic = (kind, parent) => {
    const g = new T.Group(); parent.add(g); const body = new T.Group(); g.add(body);
    if (kind === 'heart') {
      [-1, 1].forEach((s) => B.part(new T.SphereGeometry(0.26, 12, 10), 0xff4a6a, { x: s * 0.17, y: 0.86, parent: body, emissive: 0xff2a50, ei: 0.5, outline: 0.03 }));
      B.part(new T.ConeGeometry(0.36, 0.5, 12), 0xff4a6a, { y: 0.6, rx: Math.PI, parent: body, emissive: 0xff2a50, ei: 0.5, outline: 0.03, sz: 0.75 });
      B.part(new T.TorusGeometry(0.55, 0.05, 6, 24), 0xffd050, { y: 0.78, parent: body, emissive: 0xffa020, ei: 0.6, outline: 0.015 });
      const gl = B.glow(0xff6a8a, 2.4, 0.6); gl.position.y = 0.8; body.add(gl);
    } else {
      B.part(new T.BoxGeometry(0.85, 0.12, 0.62), 0xffd04a, { y: 0.8, parent: body, emissive: 0xffa020, ei: 0.55, outline: 0.03 });
      B.part(new T.BoxGeometry(0.75, 0.06, 0.52), 0xfff0a0, { y: 0.88, parent: body, emissive: 0xffc040, ei: 0.5, outline: 0 });
      B.part(new T.SphereGeometry(0.09, 8, 6), 0xc83a2a, { y: 0.95, parent: body, outline: 0.012 });
      const gl = B.glow(0xffe070, 2.4, 0.6); gl.position.y = 0.85; body.add(gl);
    }
    return { g, body };
  };
  class RelicProp {
    constructor(kind, lm, scene) {
      this.kind = kind; this.lm = lm; this.def = RELIC[kind]; this.hp = 100; this.state = 'caged'; this.t = 0; this.relic = true;
      this.g = new T.Group(); this.g.position.copy(lm.top); scene.add(this.g); this.scene = scene;
      const r = B.buildRelic(kind, this.g); this.m = { body: r.body, eyes: [] }; this.base = this.g.position.clone(); this.bang = { material: { opacity: 0 } };
    }
    hurt() {}
    update(dt) { this.t += dt; this.m.body.rotation.y += dt * 1.4; this.m.body.position.y = Math.sin(this.t * 2) * 0.08 + (this.state === 'awake' ? 0.25 : 0); }
    blink() {}
    remove() { this.scene.remove(this.g); }
  }
  B.RelicProp = RelicProp;

  // ============================================================
  class World {
    constructor(scene, seed, opts = {}) {
      this.scene = scene; this.seed = seed; this.rng = B.rng(seed); this.noise = B.makeNoise(seed * 7 + 3);
      this.root = new T.Group(); scene.add(this.root);
      this.cells = new Map(); this.boxes = []; this.platforms = []; this.timed = []; this.lights = []; this.landmarks = []; this.torches = []; this.pois = []; this.animated = [];
      this.paths = []; this.segs = []; this.slots = []; this.caves = []; this.camps = []; this.lakes = []; this.lids = []; this.interact = []; this.hidden = []; this.stones = []; this.viewpoints = []; this.chests = [];
      this.signs = []; this.near = []; // near: {pos, r, f(t, dt)} things only animated when close
      const t0 = performance.now();
      this.arena = !!opts.arena;
      this.HALF = this.arena ? 110 : 300; this.GN = this.HALF * 2 + 1; this.bound = this.arena ? 100 : 232;
      this.campSeed = opts.campSeed ?? ((Math.random() * 1e9) | 0);
      this.bS = new Batch(this, false); this.bC = new Batch(this, true);
      if (this.arena) { this.layoutArena(); this.buildPaths(); this.buildFields(); }
      else { this.layoutOpen(); this.buildRoads(); this.placeLakes(); this.buildOpenFields(); }
      this.buildGround();
      if (this.arena) this.buildArena();
      else {
        this.buildSpawn(); this.landmarks.forEach((L) => this.buildLandmark(L)); this.slots.forEach((s) => { if (!s.L) this.buildSealedSlot(s); });
        this.buildLakes(); this.buildCaveMouths(); this.buildCaveInteriors(); this.buildCamps(); this.buildRegionProps(); this.buildRoadProps(); this.buildLids(); this.buildExtras();
      }
      this.bS.build(); this.bC.build();
      this.buildFoliage(); this.buildAmbience(); this.buildLightZones();
      this.torches.forEach((t) => t.setLit(true, true));
      this.genMs = performance.now() - t0;
    }

    // ---------- grid helpers ----------
    gi(x, z) { const H = this.HALF, GN = this.GN; return B.clamp(Math.round(z) + H, 0, GN - 1) * GN + B.clamp(Math.round(x) + H, 0, GN - 1); }
    sample(arr, x, z) {
      const H = this.HALF, GN = this.GN;
      const fx = B.clamp(x + H, 0, GN - 1.001), fz = B.clamp(z + H, 0, GN - 1.001), ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, w = fz - iz, i = iz * GN + ix;
      return B.lerp(B.lerp(arr[i], arr[i + 1], u), B.lerp(arr[i + GN], arr[i + GN + 1], u), w);
    }
    heightAt(x, z) { return this.sample(this.hgrid, x, z); }
    openAt(x, z) { return this.sample(this.open, x, z); }
    blkAt(x, z) { return this.sample(this.blk, x, z); }
    regionAt(x, z) { return this.reg ? REGIONS[this.reg[this.gi(x, z)]] : REGIONS[0]; }
    inCave(p) { return !this.arena && p.z > this.bound + 12 ? this.caves.find((c) => Math.abs(p.x - c.cx) < 48) || null : null; }
    reachable(x, z) { return !this.reach || this.reach[this.gi(x, z)] === 1; }
    // ground under a walker: terrain, or the top of a platform they are above
    groundAt(x, z, y) {
      let g = this.heightAt(x, z);
      this.lastPlat = null;
      for (const b of this.platforms) { if (b.off || y < b.top - (b.step || 0.6)) continue; const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz > (b.R + 0.4) * (b.R + 0.4)) continue; const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; if (Math.abs(lx) <= b.hx + 0.25 && Math.abs(lz) <= b.hz + 0.25 && b.top > g) { g = b.top; this.lastPlat = b; } }
      return g;
    }
    addPlatform(x, z, hx, hz, rot, top, o = {}) { const b = { x, z, hx, hz, c: Math.cos(rot), s: Math.sin(rot), R: Math.hypot(hx, hz), top, step: o.step }; if (!o.noWall) this.boxes.push(b); this.platforms.push(b); return b; }
    addIceTile(x, z, wy, life = 30) {
      const g = new T.Group(); g.position.set(x, wy - 0.4, z); g.rotation.y = Math.random() * 6; this.root.add(g);
      B.part(new T.CylinderGeometry(0.98, 0.86, 0.26, 6, 1), 0, { mat: B.iceMat(), parent: g, facet: true, outline: 0.03 });
      B.part(new T.OctahedronGeometry(0.22, 0), 0, { mat: B.iceMat(), x: 0.4, y: 0.16, z: 0.2, sy: 0.6, parent: g, outline: 0 });
      const b = this.addPlatform(x, z, 0.78, 0.78, 0, wy + 0.12, { noWall: true, step: 1.1 }); let t = 0;
      B.fx.burst(new T.Vector3(x, wy + 0.2, z), 0xd8f4ff, 6, 2, 0.25, 0.4);
      this.timed.push((dt) => { t += dt; g.position.y = wy - 0.12 + 0.12 * Math.min(1, t / 0.15) - (t > life - 1 ? (t - life + 1) * 0.5 : 0); if (t > life - 3) g.scale.setScalar(Math.max(0.2, (life - t) / 3) * (0.9 + 0.1 * Math.abs(Math.sin(t * 9))));
        if (t > life) { b.off = true; this.root.remove(g); this.platforms.splice(this.platforms.indexOf(b), 1); return true; } return false; });
      return b;
    }
    raisePillar(x, z, h, life) {
      const y = this.heightAt(x, z), g = new T.Group(); g.position.set(x, y - h, z); g.rotation.y = Math.random() * 6; this.root.add(g);
      B.part(new T.CylinderGeometry(0.95, 1.15, h, 7), 0x8a8270, { y: h / 2, parent: g, facet: true, outline: 0.04 });
      B.part(new T.CylinderGeometry(1.0, 0.95, 0.18, 7), 0x6a8a40, { y: h, parent: g, facet: true, outline: 0 });
      const b = this.addPlatform(x, z, 0.85, 0.85, 0, y + h); let t = 0;
      this.timed.push((dt) => { t += dt; const k = Math.min(1, t / 0.25), out = t > life ? Math.min(1, (t - life) / 0.4) : 0; g.position.y = y - h + h * B.smooth(k) - h * out; b.top = g.position.y + h;
        if (out >= 1) { b.off = true; this.root.remove(g); this.platforms.splice(this.platforms.indexOf(b), 1); this.boxes.splice(this.boxes.indexOf(b), 1); return true; } return false; });
    }

    // ============================================================
    //  DEBUG ROOM (arena): the old small trail layout
    // ============================================================
    layoutArena() {
      const P = []; for (let x = -64; x <= -41; x += 1) P.push({ x, z: 0 });
      const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z));
      this.trail = { P, S, len: S[S.length - 1] }; this.spawn = { x: -62, z: 0 }; this.spawnDir = { x: 1, z: 0 }; this.endPt = P[P.length - 1];
      this.arenaC = { x: -53, z: 0, R: 12 }; this.veils = [];
      this.landmarks.push({ id: 0, order: 0, tier: 0, type: 'grove', puzzle: 'mega', name: 'The Gauntlet', x: 0, z: 0, R: 38, s: 0, entry: { x: -41, z: 0 }, dist: 0, state: 'guarded', discovered: true, torches: [], guards: [], rot: Math.PI, reward: 'buddy' });
    }
    buildArena() {
      this.landmarks.forEach((L) => this.buildLandmark(L));
      [[-57, -7], [-57, 7], [-48, -7], [-48, 7]].forEach(([x, z]) => this.stoneLantern(x, z, true));
      for (let i = 0; i < 8; i++) { const a = this.rng() * 6.28, r = 10 + this.rng() * 3; this.rock(-53 + Math.cos(a) * r, Math.sin(a) * r, this.rng.range(0.5, 1.2)); }
    }
    buildPaths() {
      const addLine = (pts, width) => { this.paths.push({ pts, width }); for (let k = 0; k < pts.length - 1; k++) this.segs.push([pts[k], pts[k + 1], width]); };
      addLine(this.trail.P, 2.7);
      const spur = (a, b, w) => { const n = Math.max(3, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 3)), pts = []; for (let k = 0; k <= n; k++) pts.push({ x: B.lerp(a.x, b.x, k / n), z: B.lerp(a.z, b.z, k / n) }); addLine(pts, w); };
      this.landmarks.forEach((L) => spur(L.entry, { x: L.x, z: L.z }, 2.4));
    }
    buildFields() {
      const HALF = this.HALF, GN = this.GN, BOUND = this.bound;
      const pd = (this.pathDist = new Float32Array(GN * GN).fill(99));
      for (const [a, b, w] of this.segs) {
        const x0 = Math.floor(Math.min(a.x, b.x) - 8) + HALF, x1 = Math.ceil(Math.max(a.x, b.x) + 8) + HALF;
        const z0 = Math.floor(Math.min(a.z, b.z) - 8) + HALF, z1 = Math.ceil(Math.max(a.z, b.z) + 8) + HALF;
        const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
        for (let iz = Math.max(0, z0); iz <= Math.min(GN - 1, z1); iz++) for (let ix = Math.max(0, x0); ix <= Math.min(GN - 1, x1); ix++) {
          const x = ix - HALF, z = iz - HALF; let t = ((x - a.x) * dx + (z - a.z) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t) - w; const i = iz * GN + ix; if (d < pd[i]) pd[i] = d;
        }
      }
      const clear = [this.arenaC, { x: this.spawn.x, z: this.spawn.z, R: 9 }, { x: this.endPt.x, z: this.endPt.z, R: 7 }, ...this.landmarks.map((L) => ({ x: L.x, z: L.z, R: L.R }))];
      const og = (this.open = new Float32Array(GN * GN)), hg = (this.hgrid = new Float32Array(GN * GN)), bk = (this.blk = new Float32Array(GN * GN));
      this.reg = new Uint8Array(GN * GN);
      for (let iz = 0; iz < GN; iz++) for (let ix = 0; ix < GN; ix++) {
        const x = ix - HALF, z = iz - HALF, i = iz * GN + ix; let o = pd[i];
        for (const c of clear) { const d = Math.hypot(x - c.x, z - c.z) - c.R; if (d < o) o = d; }
        og[i] = o; bk[i] = o - 1.25; // the forest is a wall here: same limit as the old trail confine
        let h = (this.noise.fbm(x * 0.028 + 50, z * 0.028 + 50, 3) - 0.5) * 6;
        h *= 0.15 + 0.85 * B.clamp((o + 1) / 9, 0, 1);
        const edge = Math.max(Math.abs(x), Math.abs(z)) - (BOUND - 4); if (edge > 0) h += edge * 0.55;
        hg[i] = h;
      }
    }

    // ============================================================
    //  OPEN WORLD LAYOUT
    // ============================================================
    regW(x, z, w) { // smooth region weights (noise-warped Voronoi); returns argmax
      const n = this.noise, wx = x + (n(x * 0.011 + 3.1, z * 0.011 + 7.7) - 0.5) * 70, wz = z + (n(x * 0.011 + 41, z * 0.011 + 13) - 0.5) * 70;
      let dmin = 1e9, best = 0; const d = this._rd || (this._rd = new Float32Array(REGIONS.length));
      for (let i = 0; i < REGIONS.length; i++) { const c = REGIONS[i].c; d[i] = Math.hypot(wx - c[0], wz - c[1]); if (d[i] < dmin) { dmin = d[i]; best = i; } }
      if (w) { let s = 0; for (let i = 0; i < REGIONS.length; i++) { w[i] = Math.exp(-(d[i] - dmin) / 11); s += w[i]; } for (let i = 0; i < REGIONS.length; i++) w[i] /= s; }
      return best;
    }
    rawAt(x, z, w) {
      const n = this.noise, n1 = n.fbm(x * 0.022 + 50, z * 0.022 + 50, 3); let h = 0;
      for (let i = 0; i < REGIONS.length; i++) { const k = w[i]; if (k < 0.004) continue; let p;
        switch (REGIONS[i].id) {
          case 'forest': p = (n1 - 0.5) * 6; break;
          case 'highlands': { const q = n.fbm(x * 0.012 + 9, z * 0.012 + 3, 3), v = B.clamp((q - 0.3) / 0.4, 0, 1) * 3.6, st = Math.floor(v), f = v - st; p = (st + ss(0.72, 0.9, f)) * 4.2 + (n1 - 0.5) * 3 + 1; break; }
          case 'bamboo': p = (n1 - 0.5) * 10 + 1.5; break;
          case 'lakes': p = (n1 - 0.5) * 4 - 0.4; break;
          case 'maple': p = (n.fbm(x * 0.028 + 70, z * 0.028, 3) - 0.42) * 13; break;
          case 'marsh': p = (n1 - 0.5) * 1.6 - 0.5; break;
          case 'ruins': { const q = n.fbm(x * 0.016 + 30, z * 0.016 + 60, 2); p = (n1 - 0.5) * 4 + ss(0.56, 0.6, q) * 3.6; break; }
        }
        h += p * k; }
      return h;
    }
    layoutOpen() {
      const r = this.rng, Rg = RADIUS.grove;
      const S = (this.spawn = { x: 0, z: 12 }); this.spawnDir = { x: 0, z: -1 }; this.endPt = null;
      // 28 grove slots on an outward spiral around spawn: slot 1 next to spawn, later slots further out
      const pts = []; let th = -Math.PI / 2; const r0 = 54, b = 9.7;
      for (let k = 0; k < 28; k++) { const rad = r0 + b * (th + Math.PI / 2);
        pts.push({ x: S.x + Math.cos(th) * rad + (this.noise(k * 1.7, 3) - 0.5) * 10, z: S.z + Math.sin(th) * rad + (this.noise(5, k * 1.3) - 0.5) * 10 }); th += 60 / Math.hypot(rad, b); }
      const lim = this.bound - Rg - 12;
      for (let it = 0; it < 60; it++) { for (let i = 0; i < 28; i++) for (let j = i + 1; j < 28; j++) { const a = pts[i], c = pts[j], dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz) || 1; if (d < 2 * Rg + 14) { const k = (2 * Rg + 14 - d) / d * 0.5; a.x -= dx * k; a.z -= dz * k; c.x += dx * k; c.z += dz * k; } }
        for (const p of pts) { p.x = B.clamp(p.x, -lim, lim); p.z = B.clamp(p.z, -lim, lim); const d = Math.hypot(p.x - S.x, p.z - S.z); if (d < 50) { p.x = S.x + (p.x - S.x) / d * 50; p.z = S.z + (p.z - S.z) / d * 50; } } }
      const W = new Float32Array(REGIONS.length), used = {};
      const order = B.GROVE_ORDER || [];
      pts.forEach((p, k) => {
        const ent = order[k] || { course: null }, rot = Math.atan2(S.z - p.z, S.x - p.x), ri = this.regW(p.x, p.z, W), reg = REGIONS[ri];
        const slot = { order: k, x: p.x, z: p.z, R: Rg, rot, region: reg, ent, entry: { x: p.x + Math.cos(rot) * (Rg + 8), z: p.z + Math.sin(rot) * (Rg + 8) } };
        this.slots.push(slot);
        if (!(B.COURSES && ent.course && B.COURSES[ent.course])) { console.log('[world] grove slot ' + (k + 1) + ': course "' + ent.course + '" not found — slot skipped'); return; }
        used[reg.id] = (used[reg.id] || 0) + 1;
        const name = ent.name || reg.grove[(used[reg.id] - 1) % reg.grove.length];
        const L = { id: k, order: k, tier: k, type: 'grove', puzzle: ent.course, reward: ent.reward || 'buddy', buddy: ent.buddy, relic: ent.relic || 'heart', name, region: reg.name,
          x: p.x, z: p.z, R: Rg, entry: slot.entry, dist: Math.hypot(p.x - S.x, p.z - S.z), state: 'guarded', discovered: false, torches: [], guards: [], rot };
        slot.L = L; this.landmarks.push(L);
      });
      // cave mouths, each in its region, away from groves and spawn
      CAVES.forEach((C, i) => {
        let best = null, bs = 1e9;
        for (let a = 0; a < 400; a++) {
          const x = C.want[0] + r.range(-40, 40), z = C.want[1] + r.range(-40, 40); if (Math.max(Math.abs(x), Math.abs(z)) > this.bound - 24) continue;
          if (this.slots.some((s) => Math.hypot(s.x - x, s.z - z) < s.R + 22) || Math.hypot(x - S.x, z - S.z) < 45 || this.caves.some((c) => Math.hypot(c.x - x, c.z - z) < 50)) continue;
          const sc = Math.hypot(x - C.want[0], z - C.want[1]); if (sc < bs) { bs = sc; best = { x, z }; }
        }
        if (!best) best = { x: C.want[0], z: C.want[1] };
        // face the nearest grove entry / spawn so the road comes in from the front
        let tgt = S, td = Math.hypot(S.x - best.x, S.z - best.z); for (const s of this.slots) { const d = Math.hypot(s.entry.x - best.x, s.entry.z - best.z); if (d < td) { td = d; tgt = s.entry; } }
        const rot = Math.atan2(tgt.z - best.z, tgt.x - best.x);
        this.caves.push({ i, def: C, name: C.name, x: best.x, z: best.z, rot, front: { x: best.x + Math.cos(rot) * 10, z: best.z + Math.sin(rot) * 10 }, cx: CAVE_X[i], cz: CAVE_Z, discovered: false, R: 8 });
      });
    }
    // roads: MST over spawn, grove entries and cave fronts (+ a few loops), never through craters
    buildRoads() {
      const S = this.spawn, nodes = [{ x: S.x, z: S.z, sp: true }, ...this.slots.map((s) => ({ x: s.entry.x, z: s.entry.z, slot: s })), ...this.caves.map((c) => ({ x: c.front.x, z: c.front.z, cave: c }))];
      const obst = [...this.slots.map((s) => ({ x: s.x, z: s.z, r: s.R + 4.5 })), ...this.caves.map((c) => ({ x: c.x, z: c.z, r: 8 }))];
      const segOK = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
        for (const o of obst) { let t = ((o.x - a.x) * dx + (o.z - a.z) * dz) / L2; t = B.clamp(t, 0, 1); if (Math.hypot(a.x + dx * t - o.x, a.z + dz * t - o.z) < o.r) return false; } return true; };
      const E = [];
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].z - nodes[j].z); if (d > 170) continue; E.push({ i, j, d, ok: segOK(nodes[i], nodes[j]) }); }
      E.sort((a, b) => (a.ok ? a.d : a.d * 4 + 500) - (b.ok ? b.d : b.d * 4 + 500));
      const par = nodes.map((_, i) => i), find = (i) => (par[i] === i ? i : (par[i] = find(par[i]))), adj = nodes.map(() => []), chosen = [];
      for (const e of E) { const a = find(e.i), b = find(e.j); if (a === b) continue; par[a] = b; chosen.push(e); adj[e.i].push([e.j, e.d]); adj[e.j].push([e.i, e.d]); }
      // loops: short valid edges whose graph detour is long
      const gdist = (s, t) => { const D = nodes.map(() => 1e9); D[s] = 0; const q = [s]; while (q.length) { q.sort((a, b) => D[b] - D[a]); const u = q.pop(); if (u === t) break; for (const [v, w] of adj[u]) if (D[u] + w < D[v]) { D[v] = D[u] + w; q.push(v); } } return D[t]; };
      let extra = 0; for (const e of E) { if (extra >= 9 || !e.ok || e.d > 95 || chosen.includes(e)) continue; if (gdist(e.i, e.j) > e.d * 2.2) { chosen.push(e); adj[e.i].push([e.j, e.d]); adj[e.j].push([e.i, e.d]); extra++; } }
      this.roadEdges = chosen.length;
      const addLine = (pts, width) => { this.paths.push({ pts, width }); for (let k = 0; k < pts.length - 1; k++) this.segs.push([pts[k], pts[k + 1], width]); };
      chosen.forEach((e, ei) => {
        const a = nodes[e.i], b = nodes[e.j], n = Math.max(3, Math.ceil(e.d / 3)), nx = -(b.z - a.z) / e.d, nz = (b.x - a.x) / e.d;
        for (const amp of [Math.min(12, e.d * 0.12), 4, 0]) {
          const pts = []; for (let k = 0; k <= n; k++) { const t = k / n, o = Math.sin(t * Math.PI) * (this.noise(t * 2.2 + ei * 3.7, ei * 1.3) - 0.5) * 2 * amp + Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI) * amp * 0.4 * (ei % 2 ? 1 : -1);
            pts.push({ x: B.lerp(a.x, b.x, t) + nx * o, z: B.lerp(a.z, b.z, t) + nz * o }); }
          let ok = !e.ok || amp === 0; if (!ok) { ok = true; for (let k = 0; k < pts.length - 1 && ok; k++) ok = segOK(pts[k], pts[k + 1]); }
          if (ok) { addLine(pts, 2.6); break; }
        }
      });
      // short spurs: grove gate → road, cave mouth → road
      const spur = (a, b, w) => { const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2)), pts = []; for (let k = 0; k <= n; k++) pts.push({ x: B.lerp(a.x, b.x, k / n), z: B.lerp(a.z, b.z, k / n) }); addLine(pts, w); };
      this.slots.forEach((s) => spur({ x: s.x + Math.cos(s.rot) * (s.R - 1), z: s.z + Math.sin(s.rot) * (s.R - 1) }, s.entry, 2.2));
      this.caves.forEach((c) => spur({ x: c.x + Math.cos(c.rot) * 3.5, z: c.z + Math.sin(c.rot) * 3.5 }, c.front, 1.8));
    }
    nearRoad(x, z, d) { for (const [a, b] of this.segs) { const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1; let t = ((x - a.x) * dx + (z - a.z) * dz) / L2; t = B.clamp(t, 0, 1); if (Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < d) return true; } return false; }
    placeLakes() {
      const r = B.rng(this.seed * 3 + 11), S = this.spawn, want = [['lakes', 4, 16, 30, 3.2], ['marsh', 4, 9, 16, 0.35], ['forest', 1, 9, 13, 2.2], ['maple', 1, 9, 14, 2.2], ['highlands', 1, 8, 12, 2.4]];
      for (const [rid, n, rmin, rmax, deep] of want) {
        const R = REGIONS.find((q) => q.id === rid); let made = 0;
        for (let a = 0; a < 600 && made < n; a++) {
          const ra = r.range(rmin, rmax), rb = ra * r.range(0.6, 0.95), x = R.c[0] + r.range(-75, 75), z = R.c[1] + r.range(-75, 75), mr = Math.max(ra, rb);
          if (Math.max(Math.abs(x), Math.abs(z)) > this.bound - mr - 10) continue;
          if (this.regW(x, z) !== REGIONS.indexOf(R)) continue;
          if (Math.hypot(x - S.x, z - S.z) < mr + 30 || this.slots.some((s) => Math.hypot(s.x - x, s.z - z) < s.R + mr + 12) || this.caves.some((c) => Math.hypot(c.x - x, c.z - z) < mr + 16)) continue;
          if (this.lakes.some((l) => Math.hypot(l.x - x, l.z - z) < Math.max(l.a, l.b) + mr + 8) || this.nearRoad(x, z, mr * 1.5 + 6)) continue;
          this.lakes.push({ x, z, a: ra, b: rb, ang: r() * 3, deep, region: rid, level: 0 }); made++;
        }
      }
    }
    lakeQ(l, x, z) { const c = Math.cos(l.ang), s = Math.sin(l.ang), dx = x - l.x, dz = z - l.z, u = (dx * c + dz * s) / l.a, v = (-dx * s + dz * c) / l.b; return (u * u + v * v) * (1 + (this.noise(x * 0.09 + 5, z * 0.09) - 0.5) * 0.35); }
    waterAt(x, z) { for (const l of this.lakes) if (Math.abs(x - l.x) < l.a * 1.3 + 2 && Math.abs(z - l.z) < l.a * 1.3 + 2 && this.lakeQ(l, x, z) < 1.05) return l; return null; }

    buildOpenFields() {
      const H = this.HALF, GN = this.GN, N = GN * GN, BD = this.bound, n = this.noise;
      const hg = (this.hgrid = new Float32Array(N)), reg = (this.reg = new Uint8Array(N)), W = new Float32Array(REGIONS.length);
      // 1. raw biome heights, mountains past the edge, solid rock in the cave strip
      for (let iz = 0; iz < GN; iz++) for (let ix = 0; ix < GN; ix++) {
        const x = ix - H, z = iz - H, i = iz * GN + ix, e = Math.max(Math.abs(x), Math.abs(z)) - (BD - 4);
        if (z > BD + 18) { hg[i] = CAVE_ROCK + (n(x * 0.15, z * 0.15) - 0.5) * 3; reg[i] = 0; continue; }
        if (e > 30) { hg[i] = Math.min(46, 36 + e * 0.3) + (n(x * 0.05, z * 0.05) - 0.5) * 8; reg[i] = this.regW(x, z); continue; }
        reg[i] = this.regW(x, z, W); let h = this.rawAt(x, z, W);
        if (e > 0) h += e * 1.15 + e * e * 0.03 + (n(x * 0.08, z * 0.08) - 0.5) * e * 0.3;
        hg[i] = h;
      }
      const bbox = (x, z, r, f) => { for (let iz = Math.max(0, Math.floor(z - r) + H); iz <= Math.min(GN - 1, Math.ceil(z + r) + H); iz++) for (let ix = Math.max(0, Math.floor(x - r) + H); ix <= Math.min(GN - 1, Math.ceil(x + r) + H); ix++) f(ix - H, iz - H, iz * GN + ix); };
      // 2. flat pads: groves (base + gate path), spawn, cave mouths
      const avgH = (x, z, r) => { let s = 0, c = 0; for (let a = 0; a < 6.28; a += 0.5) for (const d of [0, r * 0.5, r]) { s += this.sample(hg, x + Math.cos(a) * d, z + Math.sin(a) * d); c++; } return s / c; };
      const flat = [{ x: this.spawn.x, z: this.spawn.z, r0: 11, r1: 24 }, ...this.slots.map((s) => ({ x: s.x, z: s.z, r0: s.R + 9, r1: s.R + 19 })), ...this.caves.map((c) => ({ x: c.x, z: c.z, r0: 11, r1: 19 }))];
      flat.forEach((f) => (f.h = avgH(f.x, f.z, f.r0 * 0.7)));
      for (const f of flat) bbox(f.x, f.z, f.r1, (x, z, i) => { const k = 1 - ss(f.r0, f.r1, Math.hypot(x - f.x, z - f.z)); if (k > 0) hg[i] = B.lerp(hg[i], f.h, k); });
      // 3. roads: smooth height profile along each road, blended into the terrain (cuts through hills)
      const pd = (this.pathDist = new Float32Array(N).fill(99)), rh = new Float32Array(N);
      for (const path of this.paths) {
        const P = path.pts; let prof = P.map((q) => this.sample(hg, q.x, q.z));
        for (let pass = 0; pass < 4; pass++) prof = prof.map((h, k) => { let s = 0, c = 0; for (let j = Math.max(0, k - 4); j <= Math.min(prof.length - 1, k + 4); j++) { s += prof[j]; c++; } return s / c; });
        path.prof = prof;
        for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], w = path.width, dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
          bbox((a.x + b.x) / 2, (a.z + b.z) / 2, Math.hypot(dx, dz) / 2 + w + 9, (x, z, i) => { let t = ((x - a.x) * dx + (z - a.z) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
            const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t) - w; if (d < pd[i]) { pd[i] = d; rh[i] = B.lerp(prof[k], prof[k + 1], t); } }); }
      }
      for (let i = 0; i < N; i++) if (pd[i] < 8) { const k = 1 - ss(0.4, 8, pd[i]); hg[i] = B.lerp(hg[i], rh[i], k); }
      // 4. lakes & ponds
      for (const l of this.lakes) { let mn = 1e9; for (let a = 0; a < 6.28; a += 0.2) { const c = Math.cos(l.ang), s = Math.sin(l.ang), u = Math.cos(a) * l.a * 1.1, v = Math.sin(a) * l.b * 1.1; mn = Math.min(mn, this.sample(hg, l.x + u * c - v * s, l.z + u * s + v * c)); }
        l.level = mn - 0.25;
        bbox(l.x, l.z, l.a * 1.45 + 3, (x, z, i) => { const q = this.lakeQ(l, x, z); if (q < 1) hg[i] = Math.min(hg[i], l.level - 0.15 - l.deep * Math.pow(1 - q, 0.55)); else if (q < 1.7) hg[i] = Math.min(hg[i], B.lerp(l.level - 0.12, hg[i], (q - 1) / 0.7)); }); }
      // 5. cave interiors: tunnels and chambers carved into the rock strip
      this.caveCell = new Int8Array(N).fill(-1);
      this.caves.forEach((cv) => { const C = cv.def, pools = (C.spec.water || []);
        bbox(cv.cx, CAVE_Z, 46, (x, z, i) => { const u = x - cv.cx, v = z - CAVE_Z, sd = this.caveSD(C, u, v); if (sd.d > 2.2) return;
          let fl = sd.pit ? -9 : (n(x * 0.2, z * 0.2) - 0.5) * 0.35; for (const p of pools) if (u > p[0] - 0.6 && u < p[1] + 0.6 && v > p[2] - 0.6 && v < p[3] + 0.6) fl = -1.4;
          hg[i] = sd.d < 0 ? fl : B.lerp(fl, CAVE_ROCK, ss(0, 2.2, sd.d)); if (sd.d < 0.35) this.caveCell[i] = cv.i; }); });
      // 6. what you can't walk on: cliffs, deep water, the world's edge, cave rock → signed distance field
      const solid = new Uint8Array(N), og = (this.open = new Float32Array(N));
      const grove = new Uint8Array(N); for (const s of this.slots) bbox(s.x, s.z, s.R + 3, (x, z, i) => { if (Math.hypot(x - s.x, z - s.z) < s.R + 3) grove[i] = 1; });
      for (let iz = 1; iz < GN - 1; iz++) for (let ix = 1; ix < GN - 1; ix++) {
        const i = iz * GN + ix, x = ix - H, z = iz - H;
        if (z > BD + 6) { solid[i] = this.caveCell[i] >= 0 ? 0 : 1; continue; }
        if (Math.max(Math.abs(x), Math.abs(z)) > BD) { solid[i] = 1; continue; }
        if (grove[i]) continue;
        const sl = Math.max(Math.abs(hg[i + 1] - hg[i - 1]), Math.abs(hg[i + GN] - hg[i - GN])) * 0.5;
        if (sl > 1.0 && pd[i] > 0.6) solid[i] = 1;
      }
      for (const l of this.lakes) if (l.deep > 1) bbox(l.x, l.z, l.a * 1.3, (x, z, i) => { if (hg[i] < l.level - 0.6) solid[i] = 1; });
      for (let k = 0; k < GN; k++) solid[k] = solid[N - 1 - k] = solid[k * GN] = solid[k * GN + GN - 1] = 1;
      this.blk = this.sdf(solid);
      // open: distance to roads and clearings (thins out foliage)
      og.set(pd); const clear = [{ x: this.spawn.x, z: this.spawn.z, R: 10 }, ...this.slots.map((s) => ({ x: s.x, z: s.z, R: s.R + 2 })), ...this.caves.map((c) => ({ x: c.x, z: c.z, R: 9 }))];
      for (const c of clear) bbox(c.x, c.z, c.R + 12, (x, z, i) => { const d = Math.hypot(x - c.x, z - c.z) - c.R; if (d < og[i]) og[i] = d; });
      // reachability from spawn (flood fill over walkable cells)
      const rc = (this.reach = new Uint8Array(N)), st = [this.gi(this.spawn.x, this.spawn.z)]; rc[st[0]] = 1;
      while (st.length) { const i = st.pop(); for (const j of [i + 1, i - 1, i + GN, i - GN]) if (!rc[j] && this.blk[j] < -0.3) { rc[j] = 1; st.push(j); } }
      this.slots.forEach((s) => { if (!this.reachable(s.entry.x, s.entry.z)) console.warn('[world] grove slot ' + (s.order + 1) + ' entry unreachable'); });
      this.caves.forEach((c) => { if (!this.reachable(c.front.x, c.front.z)) console.warn('[world] cave ' + c.name + ' mouth unreachable'); });
    }
    caveSD(C, u, v) { // signed distance to the cave's open space (+ whether the closest open shape is a chasm)
      let d = 1e9, pit = false;
      for (const s of C.shapes) { let e;
        if (s[0] === 'c') e = Math.hypot(u - s[1], v - s[2]) - s[3];
        else if (s[0] === 't') { const dx = s[3] - s[1], dz = s[4] - s[2], L2 = dx * dx + dz * dz || 1; let t = ((u - s[1]) * dx + (v - s[2]) * dz) / L2; t = B.clamp(t, 0, 1); e = Math.hypot(u - s[1] - dx * t, v - s[2] - dz * t) - s[5]; }
        else { const qx = Math.max(s[1] - u, u - s[2], 0), qz = Math.max(s[3] - v, v - s[4], 0); e = qx || qz ? Math.hypot(qx, qz) : -Math.min(u - s[1], s[2] - u, v - s[3], s[4] - v); }
        if (s[0] === 'b' && s[5] === 'pit') { if (e < 0) return { d: Math.min(e, d), pit: true }; continue; }
        if (e < d) { d = e; }
      }
      return { d, pit };
    }
    // two-pass chamfer distance transform → signed distance (+ inside solid, − outside)
    sdf(solid) {
      const GN = this.GN, N = GN * GN, a = new Float32Array(N), b = new Float32Array(N), INF = 1e6, D = 1.4142;
      const pass = (m, want) => { for (let i = 0; i < N; i++) m[i] = solid[i] === want ? 0 : INF;
        for (let iz = 1; iz < GN - 1; iz++) for (let ix = 1; ix < GN - 1; ix++) { const i = iz * GN + ix; let v = m[i]; if (!v) continue; v = Math.min(v, m[i - 1] + 1, m[i - GN] + 1, m[i - GN - 1] + D, m[i - GN + 1] + D); m[i] = v; }
        for (let iz = GN - 2; iz > 0; iz--) for (let ix = GN - 2; ix > 0; ix--) { const i = iz * GN + ix; let v = m[i]; if (!v) continue; v = Math.min(v, m[i + 1] + 1, m[i + GN] + 1, m[i + GN + 1] + D, m[i + GN - 1] + D); m[i] = v; } };
      pass(a, 1); pass(b, 0); // a: distance to solid, b: distance to free
      const out = new Float32Array(N); for (let i = 0; i < N; i++) out[i] = solid[i] ? Math.min(b[i], 50) - 0.5 : 0.5 - Math.min(a[i], 50);
      return out;
    }

    // ---------- ground: tiles of faceted, vertex-coloured terrain ----------
    buildGround() {
      const H = this.HALF, lo = -H + (this.arena ? 6 : 20), span = 2 * H - (this.arena ? 12 : 40), nT = Math.ceil(span / TILE), seg = TILE / QUAD;
      const mat = (this.groundMat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: B.ramp })); this.tiles = [];
      const c = new T.Color(), W = new Float32Array(REGIONS.length);
      for (let tz = 0; tz < nT; tz++) for (let tx = 0; tx < nT; tx++) {
        const x0 = lo + tx * TILE, z0 = lo + tz * TILE;
        if (!this.arena && z0 > this.bound + 30 && !this.caves.some((cv) => x0 + TILE > cv.cx - 48 && x0 < cv.cx + 48)) continue;
        const g = new T.PlaneGeometry(TILE, TILE, seg, seg); g.rotateX(-Math.PI / 2); g.translate(x0 + TILE / 2, 0, z0 + TILE / 2);
        const p = g.attributes.position, cols = [];
        for (let i = 0; i < p.count; i++) {
          const gx = Math.round(p.getX(i) / QUAD), gz = Math.round(p.getZ(i) / QUAD);
          const x = p.getX(i) + (hash2(gx, gz) - 0.5) * 0.7, z = p.getZ(i) + (hash2(gz + 7, gx) - 0.5) * 0.7, y = this.heightAt(x, z);
          p.setXYZ(i, x, y, z); this.colorAt(x, z, y, c, W); cols.push(c.r, c.g, c.b);
        }
        g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
        const m = new T.Mesh(B.facet(g), mat); m.receiveShadow = true; this.root.add(m);
        this.tiles.push({ m, x0, z0, x1: x0 + TILE, z1: z0 + TILE });
      }
      this.ground = this.tiles[0] && this.tiles[0].m;
    }
    colorAt(x, z, y, c, W) {
      const C2c = this._c4 || (this._c4 = new T.Color());
      const n = this.noise, nn = n.fbm(x * 0.08, z * 0.08, 2), n2 = n(x * 0.3 + 9, z * 0.3);
      const e = 0.8, sl = Math.max(Math.abs(this.heightAt(x + e, z) - this.heightAt(x - e, z)), Math.abs(this.heightAt(x, z + e) - this.heightAt(x, z - e))) / (2 * e);
      if (!this.arena && z > this.bound + 19) { // caves: dark rock, dusty floor
        const fl = y < 1.2; c.setHex(fl ? 0x7a6e7e : y > CAVE_ROCK - 1.5 ? 0x26222e : 0x4a4258); c.multiplyScalar(0.85 + nn * 0.3); if (fl && n2 > 0.6) c.lerp(C2c.setHex(0x5a7a8a), 0.35); if (!fl && y < CAVE_ROCK - 1.5 && n2 > 0.5) c.lerp(C2c.setHex(0x5a4a6a), 0.4); if (y < -2) c.lerp(new T.Color(0x0c0a12), B.clamp((-2 - y) / 5, 0, 1)); return c;
      }
      const C2 = this._c2 || (this._c2 = new T.Color()), C3 = this._c3 || (this._c3 = new T.Color());
      if (this.arena) { c.setHex(0x34522c).lerp(C2.setHex(0x4c6e34), nn); }
      else { this.regW(x, z, W); c.setRGB(0, 0, 0); for (let i = 0; i < REGIONS.length; i++) { if (W[i] < 0.01) continue; C2.setHex(REGIONS[i].g[0]).lerp(C3.setHex(REGIONS[i].g[1]), nn); c.r += C2.r * W[i]; c.g += C2.g * W[i]; c.b += C2.b * W[i]; } }
      if (n2 > 0.62) c.lerp(C2.setHex(0x5a4a2e), (n2 - 0.62) * 2.2); if (nn < 0.35) c.lerp(C2.setHex(0x5f7c3a), 0.3);
      const o = this.openAt(x, z), pdist = this.sample(this.pathDist, x, z);
      if (o < 2) c.lerp(C2.setHex(0x4c6e34).lerp(C3.setHex(0x5f7c3a), n2), B.clamp((2 - o) / 3, 0, 1) * 0.6);
      if (!this.arena) {
        const lk = this.lakes.length ? this.waterAt(x, z) || this.lakes.find((l) => Math.abs(x - l.x) < l.a * 1.8 && Math.abs(z - l.z) < l.a * 1.8 && this.lakeQ(l, x, z) < 1.7) : null;
        if (lk) { const dy = y - lk.level; c.lerp(C2.setHex(lk.deep > 1 ? 0x9a8a62 : 0x4a4030), B.clamp(1 - dy / 0.9, 0, 1) * 0.85); if (dy < -0.4) c.lerp(C2.setHex(0x2a3a3a), 0.5); }
        if (sl > 0.55) c.lerp(C2.setHex(y > 22 ? 0x8a8a92 : 0x77736a).multiplyScalar(0.85 + nn * 0.3), B.clamp((sl - 0.55) * 2.2, 0, 1));
        if (y > 30) c.lerp(C2.setHex(0xc8d0dc), B.clamp((y - 30) / 8, 0, 0.8));
      }
      if (pdist < 0.6) c.lerp(C2.setHex(0x8a6a44).lerp(C3.setHex(0x6e5636), n2), B.clamp((0.6 - pdist) / 1.4, 0, 1) * (0.75 + nn * 0.25));
      return c;
    }
    // carve a crater into the ground and the height grid; f(x, z, h) returns the new height or null
    sculpt(cx, cz, rad, f, colorOf) {
      const H = this.HALF, GN = this.GN, hg = this.hgrid;
      for (let iz = Math.max(0, Math.floor(cz - rad) + H); iz <= Math.min(GN - 1, Math.ceil(cz + rad) + H); iz++) for (let ix = Math.max(0, Math.floor(cx - rad) + H); ix <= Math.min(GN - 1, Math.ceil(cx + rad) + H); ix++) {
        const i = iz * GN + ix, nh = f(ix - H, iz - H, hg[i]); if (nh !== null) hg[i] = nh; }
      const c = new T.Color();
      for (const tl of this.tiles) { if (tl.x1 < cx - rad || tl.x0 > cx + rad || tl.z1 < cz - rad || tl.z0 > cz + rad) continue;
        const g = tl.m.geometry, pos = g.attributes.position, col = g.attributes.color; let any = false;
        for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); if (Math.abs(x - cx) > rad || Math.abs(z - cz) > rad) continue;
          const nh = f(x, z, pos.getY(i)); if (nh === null) continue; pos.setY(i, nh); colorOf(x, z, nh, c); col.setXYZ(i, c.r, c.g, c.b); any = true; }
        if (any) { pos.needsUpdate = true; col.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); } }
    }

    // ---------- colliders ----------
    addCircle(x, z, r) { const k = Math.floor(x / 4) + ',' + Math.floor(z / 4); let a = this.cells.get(k); if (!a) this.cells.set(k, (a = [])); const c = { x, z, r }; a.push(c); return c; }
    addBox(x, z, hx, hz, rot) { const b = { x, z, hx, hz, c: Math.cos(rot), s: Math.sin(rot), R: Math.hypot(hx, hz) }; this.boxes.push(b); return b; }
    // keep a walker off cliffs, deep water, cave rock and the world's edge
    confine(p, lim = -0.3) {
      const o = this.blkAt(p.x, p.z);
      if (o > lim) { const e = 0.6, gx = this.blkAt(p.x + e, p.z) - this.blkAt(p.x - e, p.z), gz = this.blkAt(p.x, p.z + e) - this.blkAt(p.x, p.z - e), gl = Math.hypot(gx, gz) || 1; p.x -= (gx / gl) * (o - lim); p.z -= (gz / gl) * (o - lim); }
    }
    collide(p, r, confine) {
      if (confine) this.confine(p);
      const cx = Math.floor(p.x / 4), cz = Math.floor(p.z / 4);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const a = this.cells.get(cx + i + ',' + (cz + j)); if (!a) continue;
        for (const c of a) { if (c.off) continue; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + (dx / d) * m; p.z = c.z + (dz / d) * m; } }
      }
      for (const b of this.boxes) {
        if (b.off || (b.top !== undefined && p.y >= b.top - 0.35) || (b.bot !== undefined && p.y + (r < 0.4 ? 0.75 : 1.45) <= b.bot)) continue; // [playtest] b.bot: ceiling rock side faces block only what's level with the rock
        const dx = p.x - b.x, dz = p.z - b.z; if (dx * dx + dz * dz > (b.R + r) ** 2) continue;
        const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
        const qx = B.clamp(lx, -b.hx, b.hx), qz = B.clamp(lz, -b.hz, b.hz); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
        let nx, nz;
        if (d < 1e-4) {
          const px = b.hx - Math.abs(lx), pz = b.hz - Math.abs(lz);
          if (px < pz) { nx = Math.sign(lx) * (px + r); nz = 0; } else { nx = 0; nz = Math.sign(lz) * (pz + r); }
          const wx = nx * b.c + nz * b.s, wz = -nx * b.s + nz * b.c; p.x += wx; p.z += wz; continue;
        }
        if (d < r) { const k = (r - d) / d; ex *= k; ez *= k; p.x += ex * b.c + ez * b.s; p.z += -ex * b.s + ez * b.c; }
      }
      const lim = this.HALF - 3; p.x = B.clamp(p.x, -lim, lim); p.z = B.clamp(p.z, -lim, lim);
    }

    // ---------- small builders ----------
    P(geo, color, o) { o = o || {}; if (!o.parent) o.parent = this.root; return B.part(geo, color, o); }
    at(lx, lz, L, rot) { const c = Math.cos(rot), s = Math.sin(rot); const x = L.x + lx * c - lz * s, z = L.z + lx * s + lz * c; return { x, z, y: this.heightAt(x, z) }; }
    crate(x, z, s = 1, rot = 0, bt = this.bS) { const y = this.heightAt(x, z);
      bt.add('box', 0x8a6238, x, y + 0.45 * s, z, 0, rot, 0, 0.9 * s); bt.add('box', 0x5e3f22, x, y + 0.75 * s, z, 0, rot, 0, 0.95 * s, 0.12 * s, 0.95 * s, 0); bt.add('box', 0x5e3f22, x, y + 0.15 * s, z, 0, rot, 0, 0.95 * s, 0.12 * s, 0.95 * s, 0);
      this.addCircle(x, z, 0.55 * s); }
    barrel(x, z, bt = this.bS) { const y = this.heightAt(x, z); bt.add('cyl', 0x7a5232, x, y + 0.5, z, 0, 0, 0, 0.84, 1, 0.84); [0.2, 0.8].forEach((h) => bt.add('cyl', 0x3a3430, x, y + h, z, 0, 0, 0, 0.9, 0.08, 0.9, 0)); this.addCircle(x, z, 0.5); }
    rock(x, z, s, color = 0x6c6c74, mossy = true, bt = this.bS) { const y = this.heightAt(x, z), r = this.rng;
      bt.add('dode', color, x, y + s * 0.3, z, r() * 0.4, r() * 6, 0, s * 2, s * 1.5, s * 2, 0.04, 0.12);
      if (mossy) bt.add('dode', 0x5a7a34, x, y + s * 0.62, z, 0, r() * 6, 0, s * 1.56, s * 0.55, s * 1.56, 0);
      if (s > 0.7) this.addCircle(x, z, s * 0.85); }
    stoneLantern(x, z, lit = true) { const y = this.heightAt(x, z), g = new T.Group(); g.position.set(x, y, z); this.root.add(g); const c = 0x8d8a84;
      B.part(new T.CylinderGeometry(0.4, 0.5, 0.25, 6), c, { y: 0.12, parent: g, facet: true }); B.part(new T.CylinderGeometry(0.14, 0.18, 0.8, 6), c, { y: 0.65, parent: g, facet: true });
      B.part(new T.CylinderGeometry(0.34, 0.3, 0.14, 6), c, { y: 1.1, parent: g, facet: true });
      B.part(new T.BoxGeometry(0.4, 0.4, 0.4), lit ? 0xffd890 : 0x3a3834, { y: 1.37, parent: g, emissive: lit ? 0xffa040 : 0, ei: lit ? 0.9 : 0 });
      B.part(new T.ConeGeometry(0.55, 0.42, 6), c, { y: 1.78, parent: g, facet: true }); B.part(new T.SphereGeometry(0.09, 6, 4), c, { y: 2.04, parent: g });
      if (lit) { const gl = B.glow(0xffb060, 2.2, 0.7); gl.position.y = 1.4; g.add(gl); this.lights.push({ pos: new T.Vector3(x, y + 1.5, z), color: 0xffb060, intensity: 9, range: 10 }); }
      this.addCircle(x, z, 0.45); }
    // the same lantern, merged into a batch (roads have lots of them)
    lanternB(x, z, lit = true, y) { y = y ?? this.heightAt(x, z); const c = 0x8d8a84, b = this.bS, ry = this.rng() * 3;
      b.add('cylT', c, x, y + 0.12, z, 0, ry, 0, 1.0, 0.25, 1.0); b.add('cylT', c, x, y + 0.65, z, 0, ry, 0, 0.34, 0.8, 0.34); b.add('cylT', c, x, y + 1.1, z, Math.PI, ry, 0, 0.7, 0.14, 0.7);
      b.add('box', lit ? 0xffe0a0 : 0x3a3834, x, y + 1.37, z, 0, ry, 0, 0.4, 0.4, 0.4); b.add('cone6', c, x, y + 1.78, z, 0, ry, 0, 1.1, 0.42, 1.1); b.add('sph', c, x, y + 2.04, z, 0, 0, 0, 0.18);
      if (lit) { const gl = B.glow(0xffb060, 2.2, 0.7); gl.position.set(x, y + 1.4, z); this.root.add(gl); this.lights.push({ pos: new T.Vector3(x, y + 1.5, z), color: 0xffb060, intensity: 9, range: 10 }); }
      this.addCircle(x, z, 0.45); }
    fence(x1, z1, x2, z2, broken, bt = this.bS) { const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 1.6)), ang = Math.atan2(z2 - z1, x2 - x1);
      for (let k = 0; k <= n; k++) { if (broken && this.rng() < 0.25) continue; const t = k / n, x = B.lerp(x1, x2, t), z = B.lerp(z1, z2, t), y = this.heightAt(x, z);
        bt.add('cyl5', 0x6a4c30, x, y + 0.6, z, 0, 0, broken ? (this.rng() - 0.5) * 0.5 : 0, 0.2, 1.3, 0.2, 0.025); }
      for (let k = 0; k < n; k++) { if (broken && this.rng() < 0.35) continue; const t = (k + 0.5) / n, x = B.lerp(x1, x2, t), z = B.lerp(z1, z2, t), y = this.heightAt(x, z);
        [0.45, 0.95].forEach((h) => bt.add('box', 0x7a5a38, x, y + h, z, 0, -ang, broken ? (this.rng() - 0.5) * 0.3 : 0, len / n + 0.2, 0.09, 0.07, 0.02)); }
    }
    torii(x, z, rot, s = 1, color = 0xc4382c) { B.CUT = true; const y = this.heightAt(x, z), g = new T.Group(); g.position.set(x, y, z); g.rotation.y = rot; g.scale.setScalar(s); this.root.add(g);
      [-1.3, 1.3].forEach((dx) => { B.part(new T.CylinderGeometry(0.17, 0.2, 3.6, 8), color, { x: dx, y: 1.8, parent: g }); B.part(new T.CylinderGeometry(0.25, 0.25, 0.3, 8), 0x222222, { x: dx, y: 0.15, parent: g }); });
      B.part(new T.BoxGeometry(3.6, 0.22, 0.32), color, { y: 2.9, parent: g }); B.part(new T.BoxGeometry(4.3, 0.24, 0.42), 0x221a1a, { y: 3.55, parent: g });
      B.part(new T.BoxGeometry(4.0, 0.2, 0.4), color, { y: 3.38, parent: g }); B.part(new T.BoxGeometry(0.2, 0.55, 0.24), color, { y: 3.12, parent: g, outline: 0.02 });
      const c = Math.cos(rot), sn = Math.sin(rot); [-1.3, 1.3].forEach((dx) => this.addCircle(x + dx * s * c, z - dx * s * sn, 0.3 * s)); B.CUT = false; }
    toriiB(x, z, rot, s = 1, color = 0xc4382c, y) { // batched torii (no collider)
      y = y ?? this.heightAt(x, z); const b = this.bC, c = Math.cos(rot), sn = Math.sin(rot), P = (lx, ly) => [x + lx * c * s, y + ly * s, z - lx * sn * s];
      [-1.3, 1.3].forEach((dx) => { b.add('cyl', color, ...P(dx, 1.8), 0, rot, 0, 0.38 * s, 3.6 * s, 0.38 * s); b.add('cyl', 0x222222, ...P(dx, 0.15), 0, rot, 0, 0.5 * s, 0.3 * s, 0.5 * s); this.addCircle(...[P(dx, 0)[0], P(dx, 0)[2]], 0.3 * s); });
      b.add('box', color, ...P(0, 2.9), 0, rot, 0, 3.6 * s, 0.22 * s, 0.32 * s); b.add('box', 0x221a1a, ...P(0, 3.55), 0, rot, 0, 4.3 * s, 0.24 * s, 0.42 * s); b.add('box', color, ...P(0, 3.38), 0, rot, 0, 4.0 * s, 0.2 * s, 0.4 * s);
    }
    shrine(L) {
      const cx = L.cx ?? L.x, cz = L.cz ?? L.z, y = L.cy ?? this.heightAt(cx, cz), g = new T.Group(); g.position.set(cx, y, cz); this.root.add(g);
      B.part(new T.CylinderGeometry(1.7, 1.9, 0.3, 8), 0x7c7a76, { y: 0.15, parent: g, facet: true });
      B.part(new T.CylinderGeometry(1.15, 1.35, 0.7, 6), 0x8f8b84, { y: 0.6, parent: g, facet: true });
      B.part(new T.BoxGeometry(1.6, 0.16, 1.6), 0xb0302a, { y: 1.02, parent: g });
      B.part(new T.BoxGeometry(1.7, 0.08, 1.7), 0x1e1414, { y: 0.92, parent: g, outline: 0 });
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; B.part(new T.SphereGeometry(0.12, 6, 4), 0xf3eee4, { x: Math.cos(a) * 1.5, y: 0.38, z: Math.sin(a) * 1.5, parent: g, sy: 0.6 }); }
      const glow = B.glow(0xffe0a0, 2.6, 0.0); glow.position.y = 1.3; g.add(glow);
      this.addCircle(cx, cz, 1.4);
      L.shrine = g; L.shrineGlow = glow; L.top = new T.Vector3(cx, y + 1.1, cz);
      const zone = new T.Mesh(new T.CircleGeometry(5.5, 40), new T.MeshBasicMaterial({ map: B.glowTex, color: 0xffd080, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
      zone.rotation.x = -Math.PI / 2; zone.position.set(cx, y + 0.13, cz); zone.scale.setScalar(1.2); this.root.add(zone); L.shrineZone = zone; L.lightOn = false;
    }
    torchRing(L, n, rad, off = 0) { for (let i = 0; i < n; i++) { const a = off + (i / n) * Math.PI * 2; const t = new Torch(this, L.x + Math.cos(a) * rad, L.z + Math.sin(a) * rad, L); L.torches.push(t); this.torches.push(t); } }
    sign(x, z, ry, title, text, y) { if (!B.buildSign) return; y = y ?? this.heightAt(x, z); const o = B.buildSign(this.root, x, y, z, ry); this.addCircle(x, z, 0.25); this.signs.push({ title, text, pos: new T.Vector3(x, y, z), g: o.g, gl: o.gl }); }

    buildSpawn() {
      const S = this.spawn, t = this.spawnDir, n = { x: -t.z, z: t.x }, rot = Math.atan2(-t.x, -t.z);
      const at = (f, s) => ({ x: S.x + t.x * f + n.x * s, z: S.z + t.z * f + n.z * s });
      let q = at(8, 0); this.torii(q.x, q.z, rot, 1.0);
      q = at(5.5, -3); this.stoneLantern(q.x, q.z); q = at(5.5, 3); this.stoneLantern(q.x, q.z);
      q = at(-4.5, 0); const y = this.heightAt(q.x, q.z), g = new T.Group(); g.position.set(q.x, y, q.z); g.rotation.y = Math.atan2(t.x, t.z); this.root.add(g);
      B.part(new T.CylinderGeometry(0.9, 1.1, 0.4, 7), 0x8a8780, { y: 0.2, parent: g, facet: true });
      B.part(new T.BoxGeometry(0.7, 1.2, 0.5), 0x9a968e, { y: 1.0, parent: g, facet: true });
      B.part(new T.SphereGeometry(0.42, 8, 6), 0x9a968e, { y: 1.85, parent: g });
      B.part(new T.ConeGeometry(0.5, 0.5, 4), 0xc4382c, { y: 1.42, parent: g, rx: Math.PI, sy: 0.6, ry: Math.PI / 4, outline: 0.02 });
      this.addCircle(q.x, q.z, 0.9);
      q = at(1, 6); this.rock(q.x, q.z, 1.1); q = at(-1, -6.5); this.rock(q.x, q.z, 0.9); q = at(-3, 5.5); this.crate(q.x, q.z, 0.9, 0.3);
      q = at(2, -6); this.sign(q.x, q.z, rot + Math.PI / 2, 'The Whispering Woods', 'Groves of sealed buddies lie all around, the nearest just up the road. Roads link the groves, caves and shrines — but you can wander anywhere. Press M for the map.');
      q = at(-2.5, -5); this.travelStone(q.x, q.z, 'Bento’s Den', true);
    }

    buildLandmark(L) {
      const r = this.rng;
      if (L.type === 'grove') {
        let mx = -1e9; for (let a = 0; a < 6.28; a += 0.2) for (let d = 0; d <= L.R + 1.5; d += 1.5) mx = Math.max(mx, this.heightAt(L.x + Math.cos(a) * d, L.z + Math.sin(a) * d));
        L.y0 = mx + 0.1; const cg = B.COURSES[L.puzzle].cage, c = this.at(cg[0], cg[1], L, L.rot); L.cx = c.x; L.cz = c.z; L.cy = L.y0 + cg[2]; L.cageL = cg;
      }
      this.shrine(L);
      const f = this['b_' + L.type]; f.call(this, L, r);
      L.creatureSpot = L.top;
      L.guardSpots = []; for (let i = 0; i < 8; i++) { const a = r() * Math.PI * 2, d = r.range(4, L.R - 2); L.guardSpots.push(new T.Vector3(L.x + Math.cos(a) * d, 0, L.z + Math.sin(a) * d)); }
      if (!this.arena) { const p = this.at(L.R + 6, -4.4, L, L.rot); this.travelStone(p.x, p.z, L.name, false, L); this.buildSeal(L); }
    }
    b_grove(L, r) { // the gate sits in the short path between the road and the crater; the path stays clear
      const o = L.R - 21, at = (x, z) => this.at(x + o, z, L, L.rot);
      const gp = at(23.2, 0); this.torii(gp.x, gp.z, -L.rot + Math.PI / 2, 1.1, L.reward === 'relic' ? 0xd8b040 : L.order % 3 === 2 ? 0xe8e0d0 : 0xc4382c);
      [-1, 1].forEach((sd) => { const p = at(23.2, sd * 2.75); this.stoneLantern(p.x, p.z, true); });
      const spots = []; [-1, 1].forEach((sd) => { [[23.4, 4.7], [22.0, 5.2], [20.6, 6.9], [23.0, 6.7], [21.6, 8.6], [19.4, 9.4]].forEach(([x, z]) => spots.push([x, sd * z])); });
      spots.forEach(([x, z], i) => { const p = at(x + (r() - 0.5) * 0.3, z), kind = (i + L.order) % 3 ? 'pine' : 'broad', s = r.range(0.8, 1.05), m = B.vcMesh(B.treeGeo(kind, L.order * 50 + i), 0.04);
        m.position.set(p.x, p.y - 0.1, p.z); m.scale.setScalar(s); m.rotation.y = r() * 6; this.root.add(m); this.addCircle(p.x, p.z, 0.5);
        this.bS.add('ico', r.pick([0x3e6a30, 0x4a7a38]), p.x + r.range(-0.8, 0.8), p.y + 0.3, p.z + Math.sign(z) * r.range(0.3, 0.9), 0, r() * 3, 0, r.range(0.9, 1.4), r.range(0.6, 1.0), r.range(0.9, 1.4), 0.02); });
      L.gateSpots = spots.map(([x, z]) => at(x, z));
    }
    // a slot whose course doesn't exist yet: an overgrown, sealed gate in a quiet clearing
    buildSealedSlot(s) {
      const L = { x: s.x, z: s.z }, at = (x, z) => this.at(x, z, L, s.rot), gp = at(23.2, 0); this.toriiB(gp.x, gp.z, -s.rot + Math.PI / 2, 1.1, 0x6a5a5a);
      for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + 0.3, p = at(Math.cos(a) * 7, Math.sin(a) * 7); this.bS.add('box', 0x76747a, p.x, p.y + 0.9, p.z, 0, -a, (this.rng() - 0.5) * 0.2, 0.7, 2, 0.5, 0.03, 0.1); this.addCircle(p.x, p.z, 0.45); }
      const c = at(0, 0); this.bS.add('dode', 0x5a3a7a, c.x, c.y + 0.8, c.z, 0, 0, 0, 2.2, 1.6, 2.2, 0.04);
      const gl = B.glow(0x9a6ae0, 4, 0.5); gl.position.set(c.x, c.y + 1.6, c.z); this.root.add(gl); this.addCircle(c.x, c.z, 1.1);
      const q = at(25.5, 3.2); this.sign(q.x, q.z, -s.rot + Math.PI / 2, 'A sealed grove', 'Thick shadow seals this grove shut. Maybe it will open some other day…');
    }

    // ---------- lakes: shimmering water planes over the carved basins ----------
    buildLakes() {
      const r = this.rng;
      for (const l of this.lakes) {
        const R = l.a * 1.35 + 2, segs = Math.max(8, Math.round(R / 1.6)), g = new T.PlaneGeometry(R * 2, R * 2, segs, segs); g.rotateX(-Math.PI / 2);
        const p = g.attributes.position, E = [], keep = [];
        for (let i = 0; i < p.count; i++) { const x = l.x + p.getX(i), z = l.z + p.getZ(i); p.setXYZ(i, x, l.level, z); E.push(B.clamp((l.level - this.heightAt(x, z)) / (l.deep > 1 ? 1.3 : 0.35), 0, 1)); }
        g.setAttribute('edge', new T.Float32BufferAttribute(E, 1));
        // drop triangles that are fully under the shore
        const idx = g.index.array, ni = []; for (let k = 0; k < idx.length; k += 3) { const a = idx[k], b = idx[k + 1], c = idx[k + 2]; const lo = (i) => this.heightAt(p.getX(i), p.getZ(i)) > l.level + 0.25; if (lo(a) && lo(b) && lo(c)) continue; ni.push(a, b, c); }
        g.setIndex(ni);
        const m = new T.Mesh(g, B.waterMat()); m.renderOrder = 2; this.root.add(m);
        // lily pads, reeds and shore stones
        for (let k = 0; k < Math.round(l.a * 0.8); k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.8, x = l.x + Math.cos(a) * l.a * d, z = l.z + Math.sin(a) * l.b * d; if (this.heightAt(x, z) > l.level - 0.2) continue;
          this.bS.add('cyl', 0x4a9a3a, x, l.level + 0.03, z, 0, r() * 6, 0, r.range(0.9, 1.6), 0.06, r.range(0.9, 1.6), 0.015); if (r() < 0.25) this.bS.add('cone5', 0xffb8d8, x + 0.2, l.level + 0.2, z, 0, 0, 0, 0.3, 0.3, 0.3, 0.01); }
        for (let k = 0; k < Math.round(l.a * 1.2); k++) { const a = r() * 6.28, x = l.x + Math.cos(a) * l.a * r.range(1.0, 1.25), z = l.z + Math.sin(a) * l.b * r.range(1.0, 1.25), y = this.heightAt(x, z); if (Math.abs(y - l.level) > 0.6 || this.sample(this.pathDist, x, z) < 1) continue;
          if (r() < 0.6) for (let j = 0; j < 4; j++) this.bS.add('cone4', j % 2 ? 0x6a8a3a : 0x587a34, x + r.range(-0.4, 0.4), y + 0.7, z + r.range(-0.4, 0.4), r.range(-0.15, 0.15), 0, r.range(-0.15, 0.15), 0.12, r.range(1.2, 1.9), 0.12, 0);
          else this.bS.add('dode', 0x6c6a72, x, y + 0.1, z, r() * 3, r() * 3, 0, r.range(0.6, 1.3), 0.6, r.range(0.6, 1.3), 0.02); }
      }
    }

    // ---------- caves: a rocky mound with a dark mouth; walking in takes you to the interior ----------
    buildCaveMouths() {
      const r = this.rng;
      for (const cv of this.caves) {
        const L = { x: cv.x, z: cv.z }, at = (x, z) => this.at(x, z, L, cv.rot), hy = this.heightAt(cv.x, cv.z); cv.y = hy;
        const big = [[-3, 0, 5.4], [-1, -4.2, 3.8], [-1, 4.2, 3.8], [-5.5, -3, 3.6], [-5.5, 3, 3.6], [-7, 0, 4], [-3.5, 0, 3.2, 3.6], [1.5, -5.3, 2.4], [1.5, 5.3, 2.4]];
        big.forEach(([a, b, s, lift = 0]) => { const p = at(a, b); this.bC.add('dode', r() < 0.5 ? 0x5e5e68 : 0x6c6a72, p.x, hy + s * 0.42 + lift, p.z, r() * 0.5, r() * 6, 0, s * 2, s * 1.6, s * 2, 0.08, 0.12);
          this.bC.add('dode', 0x4d6c2e, p.x, hy + s * 0.95 + lift, p.z, 0, r() * 6, 0, s * 1.6, s * 0.6, s * 1.6, 0); if (!lift) this.addCircle(p.x, p.z, s * 0.85); });
        const mp = at(1.6, 0), mg = new T.Group(); mg.position.set(mp.x, hy, mp.z); mg.rotation.y = -cv.rot + Math.PI / 2; this.root.add(mg);
        B.part(new T.CircleGeometry(2.0, 12, 0, Math.PI), 0, { parent: mg, mat: B.basic(0x05030a, { side: T.DoubleSide }), outline: 0, shadow: false });
        for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; B.part(new T.DodecahedronGeometry(0.7, 0), 0x55535c, { x: Math.cos(a) * 2.25, y: Math.sin(a) * 2.25, z: 0.2, parent: mg, facet: true, ry: i }); }
        const inner = B.glow(cv.def.dark ? 0x6a4aaa : 0x4ae0e0, 3.5, 0.3); inner.position.set(0, 1, -0.5); mg.add(inner);
        this.animated.push((t) => (inner.material.opacity = 0.22 + Math.sin(t * 1.7 + cv.i) * 0.1));
        [-1, 1].forEach((sd) => { const p = at(4.2, sd * 3); this.lanternB(p.x, p.z, true); });
        const sp = at(6, -3.2); this.sign(sp.x, sp.z, -cv.rot + Math.PI / 2, cv.name, cv.def.hint);
        cv.mouth = new T.Vector3(mp.x, hy, mp.z); cv.out = at(4.5, 0); cv.inside = { x: cv.cx - 33, z: CAVE_Z };
        this.buildCaveSeal(cv, mg, at, hy);
      }
    }
    // [quest] caves stay shut behind a shadow curtain with a lantern per needed power until Bento owns them all
    buildCaveSeal(cv, mg, at, hy) {
      const needs = (B.CAVE_NEEDS && B.CAVE_NEEDS[cv.i]) || []; const S = (cv.seal = { needs, open: false, lanterns: [], cl: [], mats: [], burnT: -1, seenT: -99 });
      const cur = (S.curtain = new T.Group()); mg.add(cur); const tex = this.veilTex();
      for (let k = 0; k < 3; k++) { const m = new T.MeshBasicMaterial({ map: tex, color: k ? 0x8a4ad0 : 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide, blending: k ? T.AdditiveBlending : T.NormalBlending });
        const pl = new T.Mesh(new T.CircleGeometry(2.05, 14, 0, Math.PI), m); pl.position.z = 0.25 + k * 0.12; cur.add(pl); S.mats.push(m); }
      needs.forEach((k, i) => { const lx = needs.length > 1 ? -0.7 + (i / (needs.length - 1)) * 1.4 : 0, lg = new T.Group(); lg.position.set(lx, 3.05, 0.6); mg.add(lg);
        const sp = new T.Sprite(new T.SpriteMaterial({ map: this.lanternTex(k, 'dark'), transparent: true, depthWrite: false })); sp.scale.setScalar(0.7); lg.add(sp);
        const gl = B.glow((B.POWER && B.POWER[k]) ? new T.Color(B.POWER[k].col).getHex() : 0xffd080, 1.4, 0); lg.add(gl); S.lanterns.push({ k, g: lg, sp, gl, lit: false }); });
      for (let k = -1; k <= 1; k++) { const p = at(2.6, k * 1.1); S.cl.push(this.addCircle(p.x, p.z, 0.6)); }
      const shaft = (S.shaft = new T.Sprite(new T.SpriteMaterial({ map: this.shaftTex(), color: 0xffd070, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false, fog: false })));
      shaft.scale.set(2.6, 26, 1); shaft.position.set(cv.mouth ? cv.mouth.x : mg.position.x, hy + 13, mg.position.z); shaft.visible = false; this.root.add(shaft);
    }
    // owned: Set of powers → light lanterns; open the cave (burn the curtain) once every lantern is lit
    refreshCaveSeal(cv, owned, met, burn) {
      const S = cv.seal; if (!S) return false; S.lanterns.forEach((l) => this.paintLantern(l, owned, met));
      if (S.open || !S.needs.every((k) => owned.has(k))) return false;
      S.open = true; S.cl.forEach((c) => (c.off = true)); S.shaft.visible = !(cv.hidden && cv.hidden.found);
      if (!burn) { S.curtain.visible = false; return true; }
      S.burnT = 0; const p = cv.mouth.clone().setY(cv.mouth.y + 1.2); B.fx.smoke(p, 24, 0x3a1a5a, 1.4, 5, 0.7); B.fx.burst(p, 0xc8a0ff, 24, 5, 0.4, 0.8);
      this.timed.push((dt) => { S.burnT += dt; const k = Math.min(1, S.burnT / 1.2); S.mats.forEach((m, i) => (m.opacity = (i ? 0.35 : 0.85) * (1 - k))); if (k >= 1) { S.curtain.visible = false; return true; } return false; });
      return true;
    }
    buildCaveInteriors() {
      const r = this.rng;
      for (const cv of this.caves) {
        const C = cv.def, X = (u) => cv.cx + u, Z = (v) => CAVE_Z + v;
        // stalagmites & stalactite-ish spikes on the walls, glowing crystals, lanterns at the entrance
        for (let k = 0; k < 140; k++) { const u = r.range(-44, 44), v = r.range(-20, 20), sd = this.caveSD(C, u, v).d; if (sd < 0.6 || sd > 3.5) continue; const x = X(u), z = Z(v), y = this.heightAt(x, z), h = r.range(1.2, 3.6);
          this.bS.add('cone5', r() < 0.5 ? 0x4a4652 : 0x3c3844, x, y + h * 0.4, z, r.range(-0.2, 0.2), r() * 3, r.range(-0.2, 0.2), h * 0.5, h, h * 0.5, 0.03, 0.15); }
        for (let k = 0; k < 40; k++) { const u = r.range(-44, 44), v = r.range(-20, 20), sd = this.caveSD(C, u, v); if (sd.d > -1.2 || sd.d < -3 || sd.pit) continue; const x = X(u), z = Z(v), y = this.heightAt(x, z);
          this.bS.add('dode', 0x55505c, x, y + 0.15, z, r() * 3, r() * 3, 0, r.range(0.3, 0.9), 0.4, r.range(0.3, 0.9), 0.02); }
        C.crystals.forEach(([u, v], j) => { const x = X(u), z = Z(v), y = this.heightAt(x, z), col = (j + cv.i) % 2 ? 0x4ae0e0 : 0x9a7aff, g = new T.Group(); g.position.set(x, y, z); this.root.add(g);
          for (let q = 0; q < 4; q++) B.part(new T.OctahedronGeometry(0.35, 0), col, { x: (r() - 0.5) * 0.7, y: 0.4 + r() * 0.3, z: (r() - 0.5) * 0.7, rx: (r() - 0.5) * 0.6, rz: (r() - 0.5) * 0.6, sy: 2 + r() * 1.5, parent: g, emissive: col, ei: 0.8, outline: 0.02 });
          const gl = B.glow(col, 3, 0.5); gl.position.y = 0.8; g.add(gl); this.lights.push({ pos: new T.Vector3(x, y + 1, z), color: col, intensity: C.dark ? 6 : 12, range: 11, cave: true });
          const ph = r() * 6; this.animated.push((t) => (gl.material.opacity = 0.35 + Math.sin(t * 2 + ph) * 0.15)); this.addCircle(x, z, 0.5); });
        [-1, 1].forEach((sd) => this.lanternB(X(-36), Z(sd * 3.8), true));
        // wall lanterns along the tunnels (fewer in the dark caves)
        C.shapes.forEach((sh, j) => { if (sh[0] !== 't' || j < 2 || (C.dark && j % 2)) return; const u = (sh[1] + sh[3]) / 2, v = (sh[2] + sh[4]) / 2, dx = sh[3] - sh[1], dz = sh[4] - sh[2], l = Math.hypot(dx, dz) || 1, o = sh[5] - 0.7;
          const lu = u - dz / l * o, lv = v + dx / l * o; if (this.caveSD(C, lu, lv).pit || this.caveSD(C, lu, lv).d > -0.4) return; this.lanternB(X(lu), Z(lv), true); });
        // exit: a shaft of daylight at the back of the first chamber
        const ex = new T.Vector3(X(C.exitU), 0, Z(0)); const sh = B.glow(0xdfe8ff, 6, 0.5); sh.position.set(ex.x, 2.5, ex.z); this.root.add(sh); sh.scale.set(4, 8, 1);
        this.lights.push({ pos: new T.Vector3(ex.x + 2, 2, ex.z), color: 0xbfd0ff, intensity: 14, range: 12, cave: true }); cv.exit = ex;
        this.sign(X(-31), Z(-3.6), Math.PI / 2, cv.name, cv.def.hint, this.heightAt(X(-31), Z(-3.6)));
        (C.lids || []).forEach(([u, v]) => this.lid(X(u), Z(v)));
        (C.chests || []).forEach(([u, v, kind, h]) => this.chest(X(u), Z(v), kind, null, h));
      }
    }
    // builds the power-gated pieces of each cave with the real Puzzle element code (called from main once G exists)
    buildCaveCourses(G) {
      const out = [], Pp = B.Puzzle && B.Puzzle.prototype; if (!Pp) return out;
      for (const cv of this.caves) {
        const C = cv.def, key = '_cave' + cv.i, cg = C.spec.cage, L = { x: cv.cx, z: CAVE_Z, R: 46, rot: 0, order: 100 + cv.i, puzzle: key, name: cv.name, y0: 0, cave: true, torches: [] };
        L.top = new T.Vector3(cv.cx + cg[0], cg[2], CAVE_Z + cg[1]); L.cx = L.top.x; L.cz = L.top.z;
        const spec = Object.assign({ blocks: [] }, C.spec); B.COURSES[key] = spec;
        const saved = { carve: Pp.carve, buildRim: Pp.buildRim, buildCage: Pp.buildCage };
        Pp.carve = function () { this.pit = { kind: 'pit', y: this.y0 }; this.mist = []; };
        Pp.buildRim = function () {};
        Pp.buildCage = function () { this.cage = new T.Group(); this.bars = []; this.roof = new T.Object3D(); this.lock = new T.Object3D(); this.cageGlow = { material: { opacity: 0 } }; };
        let P = null; try { P = new B.Puzzle(G, L); } catch (e) { console.warn('[world] cave course failed', cv.name, e); } finally { Object.assign(Pp, saved); delete B.COURSES[key]; }
        if (!P) continue; P.cave = cv; P.openT = 99; cv.course = P; L.puzzleObj = null; out.push(P);
        // hidden buddy nest on the reward ledge
        const hb = (B.HIDDEN_BUDDIES || []).find((h) => h.cave === cv.i);
        if (hb && C.nest) { const def = B.bentoById && B.bentoById(hb.id); if (!def) console.log('[world] hidden buddy "' + hb.id + '" not in B.BENTO yet — nest in ' + cv.name + ' left empty'); else this.nest(def, cv.cx + C.nest[0], CAVE_Z + C.nest[1], (C.nestH ?? cg[2]) + 0.0, cv, C.fox); }
        (C.signs2 || []).forEach(() => {});
      }
      return out;
    }
    nest(def, x, z, y, cv, fox) {
      const g = new T.Group(); g.position.set(x, y, z); this.root.add(g);
      B.part(new T.TorusGeometry(0.75, 0.28, 6, 14), 0xb08a4a, { y: 0.2, rx: Math.PI / 2, parent: g, outline: 0.03 });
      for (let k = 0; k < 10; k++) B.part(new T.BoxGeometry(0.06, 0.06, 0.7), 0xd0aa60, { x: Math.cos(k) * 0.7, y: 0.32, z: Math.sin(k) * 0.7, ry: k * 1.3, parent: g, outline: 0 });
      const cage = new T.Group(); g.add(cage);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; B.part(new T.CylinderGeometry(0.05, 0.05, 1.5, 5), 0x6a4a2a, { x: Math.cos(a) * 0.85, y: 0.95, z: Math.sin(a) * 0.85, parent: cage, outline: 0.012 }); }
      B.part(new T.ConeGeometry(1.05, 0.6, 8), fox ? 0xc4382c : 0x7a5a30, { y: 1.95, parent: cage, outline: 0.03, facet: true });
      if (fox) { B.part(new T.BoxGeometry(0.5, 0.36, 0.08), 0xfff4f0, { y: 1.5, z: 0.92, parent: cage, outline: 0.015 }); [-1, 1].forEach((s) => B.part(new T.ConeGeometry(0.1, 0.22, 4), 0xfff4f0, { x: s * 0.17, y: 1.76, z: 0.92, parent: cage, outline: 0.01 })); }
      const gl = B.glow(0xffe0a0, 2.4, 0.5); gl.position.y = 0.9; g.add(gl);
      const lm = { top: new T.Vector3(x, y + 0.35, z), rot: 0, order: 200 + cv.i, name: cv.name, state: 'caged', hidden: true, x, z, R: 2 };
      const c = new B.Creature(def, lm, this.scene); c.state = 'caged'; c.g.scale.setScalar(0.8); lm.creature = c;
      const h = { def, lm, creature: c, g, cage, pos: new T.Vector3(x, y, z), found: false, cave: cv }; this.hidden.push(h); cv.hidden = h;
      this.interact.push({ pos: h.pos, r: 2.6, dy: 2.5, label: () => (h.found ? null : 'Free ' + def.name), use: (G) => { h.found = true; B.fx.burst(h.pos.clone().setY(y + 1.2), 0xffe080, 30, 5, 0.35, 0.7); cage.visible = false; B.audio.play('wave'); G.startRecruitCS && G.startRecruitCS(c); } });
    }

    // ---------- Shade camps: tents, banners, a violet bonfire, a totem, guards and a reward chest (re-rolled every run) ----------
    buildCamps() {
      const r = B.rng(this.campSeed), S = this.spawn, n = 6;
      for (let a = 0; a < 3000 && this.camps.length < n; a++) {
        const x = r.range(-this.bound + 20, this.bound - 20), z = r.range(-this.bound + 20, this.bound - 20);
        if (this.blkAt(x, z) > -7 || !this.reachable(x, z) || this.sample(this.pathDist, x, z) < 9) continue;
        if (Math.hypot(x - S.x, z - S.z) < 60 || this.slots.some((s) => Math.hypot(s.x - x, s.z - z) < s.R + 18) || this.caves.some((c) => Math.hypot(c.x - x, c.z - z) < 26) || this.camps.some((c) => Math.hypot(c.x - x, c.z - z) < 70)) continue;
        if (this.waterAt(x, z) || this.lakes.some((l) => Math.hypot(l.x - x, l.z - z) < l.a * 1.4 + 10)) continue;
        let mn = 1e9, mx = -1e9; for (let k = 0; k < 16; k++) { const h = this.heightAt(x + Math.cos(k) * 8, z + Math.sin(k) * 8); mn = Math.min(mn, h); mx = Math.max(mx, h); } if (mx - mn > 1.6) continue;
        this.buildCamp({ x, z, R: 9, rot: r() * 6.28, dist: Math.hypot(x - S.x, z - S.z), discovered: false, cleared: false, guards: [], region: this.regionAt(x, z).name }, r);
      }
    }
    buildCamp(cp, r) {
      this.camps.push(cp); const b = this.bC, at = (lx, lz) => this.at(lx, lz, cp, cp.rot), tc = [0x4a3a5a, 0x3a2e48, 0x5a3a4a];
      [0.4, 1.9, 3.5, 4.9].forEach((a, i) => { if (i === 3 && r() < 0.4) return; const p = at(Math.cos(a) * 6.5, Math.sin(a) * 6.5), face = Math.atan2(cp.z - p.z, cp.x - p.x), s = r.range(0.9, 1.15);
        b.add('cone4', tc[i % 3], p.x, p.y + 1.2 * s, p.z, 0, -face + Math.PI / 4, 0, 4.2 * s, 2.4 * s, 4.2 * s, 0.05, 0.1);
        b.add('cone4', 0x140c18, p.x + Math.cos(face) * 1.1, p.y + 0.6, p.z + Math.sin(face) * 1.1, 0, -face + Math.PI / 4, 0, 1.4, 1.2, 0.6, 0);
        b.add('cyl5', 0x3a2a1e, p.x, p.y + 1.6 * s, p.z, 0, 0, 0, 0.1, 3.4 * s, 0.1, 0); this.addCircle(p.x, p.z, 1.7 * s); });
      // banners with a Shade eye
      [[2, -7.5], [-7.5, -1.5]].forEach(([lx, lz]) => { const p = at(lx, lz); b.add('cyl5', 0x2a1e18, p.x, p.y + 2, p.z, 0, 0, 0, 0.14, 4, 0.14, 0.02);
        b.add('box', 0x5a2a8a, p.x + 0.5, p.y + 3.1, p.z, 0, cp.rot, 0, 1.0, 1.6, 0.06, 0.02); b.add('sph', 0xe0c0ff, p.x + 0.5, p.y + 3.2, p.z, 0, cp.rot, 0, 0.36, 0.2, 0.12, 0); this.addCircle(p.x, p.z, 0.25); });
      // totem
      const tp = at(-3.5, 4.2); [0, 1, 2].forEach((k) => b.add(k === 1 ? 'box' : 'cyl', [0x3a2a22, 0x4a2e3a, 0x2e2420][k], tp.x, tp.y + 0.7 + k * 1.15, tp.z, 0, cp.rot + k, 0, 1.0, 1.15, 1.0, 0.04));
      b.add('cone4', 0x2a1a2a, tp.x, tp.y + 4.0, tp.z, 0, cp.rot, 0, 1.6, 0.9, 1.6, 0.03); this.addCircle(tp.x, tp.z, 0.7);
      [-0.18, 0.18].forEach((d) => { const e = B.glow(0xd060ff, 0.6, 0.9); e.position.set(tp.x + d * Math.cos(cp.rot + 1.6), tp.y + 2.0, tp.z + d * Math.sin(cp.rot + 1.6)); this.root.add(e); });
      // violet bonfire
      const cf = at(0, 0), g = new T.Group(); g.position.set(cf.x, cf.y, cf.z); this.root.add(g);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; b.add('dode', 0x55525a, cf.x + Math.cos(a) * 0.8, cf.y + 0.12, cf.z + Math.sin(a) * 0.8, 0, i, 0, 0.45, 0.4, 0.45, 0.02); }
      for (let i = 0; i < 4; i++) b.add('cyl5', 0x2a1c14, cf.x, cf.y + 0.25, cf.z, 0, i * 0.8, 1.2, 0.18, 1.1, 0.18, 0.02);
      const fl = new T.Mesh(new T.ConeGeometry(0.42, 1.2, 6), B.basic(0x9a4aff, { transparent: true, opacity: 0.9 })); fl.position.y = 0.65; g.add(fl);
      const fl2 = new T.Mesh(new T.ConeGeometry(0.22, 0.75, 6), B.basic(0xe8c8ff)); fl2.position.y = 0.48; g.add(fl2);
      const gl = B.glow(0xa060ff, 4.5, 0.85); gl.position.y = 0.9; g.add(gl);
      this.lights.push({ pos: new T.Vector3(cf.x, cf.y + 1.2, cf.z), color: 0xa060ff, intensity: 22, range: 15, dark: true });
      this.near.push({ pos: new T.Vector3(cf.x, cf.y, cf.z), r: 70, f: (t) => { const k = 1 + Math.sin(t * 13) * 0.1 + Math.sin(t * 23) * 0.07; fl.scale.set(2 - k, k, 2 - k); fl2.scale.set(1, k * 1.1, 1); gl.material.opacity = 0.75 + Math.sin(t * 17) * 0.1; } });
      this.addCircle(cf.x, cf.z, 0.9);
      for (let k = 0; k < 7; k++) { const a = r() * 6.28, d = r.range(9.5, 12), p = at(Math.cos(a) * d, Math.sin(a) * d); b.add('cone5', 0x3a2a24, p.x, p.y + 0.6, p.z, r.range(-0.4, 0.4), 0, r.range(-0.4, 0.4), 0.3, 1.5, 0.3, 0.02); }
      const crt = at(4.5, 3.5); this.crate(crt.x, crt.z, 0.9, cp.rot, b); const br = at(5.6, 2.2); this.barrel(br.x, br.z, b);
      const ch = at(-1.5, -4.5); cp.chestPos = new T.Vector3(ch.x, ch.y, ch.z);
      cp.chest = this.chest(ch.x, ch.z, 'camp', cp, null, Math.atan2(cp.z - ch.z, cp.x - ch.x));
      cp.pos = new T.Vector3(cp.x, this.heightAt(cp.x, cp.z), cp.z);
    }
    // a reward chest; kind: camp | matcha | heart | lid. A camp's chest stays sealed until its guards are gone
    chest(x, z, kind, camp, h, face) {
      const y = h != null ? h : this.heightAt(x, z), g = new T.Group(); g.position.set(x, y, z); g.rotation.y = face != null ? -face + Math.PI / 2 : this.rng() * 6; this.root.add(g);
      const gold = kind === 'heart' ? 0xffd050 : 0xd8a838;
      B.part(new T.BoxGeometry(1.0, 0.55, 0.66), 0x8a5a30, { y: 0.28, parent: g, outline: 0.03 });
      [-0.36, 0.36].forEach((dx) => B.part(new T.BoxGeometry(0.1, 0.58, 0.7), gold, { x: dx, y: 0.29, parent: g, outline: 0 }));
      const lid = new T.Group(); lid.position.set(0, 0.55, -0.33); g.add(lid);
      B.part(new T.CylinderGeometry(0.33, 0.33, 1.0, 10, 1, false, 0, Math.PI), 0x9a6a38, { y: 0, z: 0.33, rz: Math.PI / 2, ry: 0, parent: lid, outline: 0.03 });
      B.part(new T.BoxGeometry(0.16, 0.2, 0.06), gold, { y: 0.02, z: 0.68, parent: lid, outline: 0.01 });
      const seal = B.glow(camp ? 0xa060ff : 0xffe080, 2.2, camp ? 0.7 : 0.35); seal.position.y = 0.7; g.add(seal);
      this.addCircle(x, z, 0.6);
      const c = { kind, camp, g, lid, seal, pos: new T.Vector3(x, y, z), opened: false, t: 0 }; this.chests.push(c);
      this.interact.push({ pos: c.pos, r: 2.3, dy: 2, label: () => (c.opened ? null : camp && !camp.cleared ? 'Sealed by the Shades' : 'Open chest'),
        use: (G) => { if (camp && !camp.cleared) { G.hud.toast('Shadow seals the lid — drive off the Shades guarding this camp!', 2.4); return; } this.openChest(c, G); } });
      return c;
    }
    openChest(c, G) {
      c.opened = true; c.seal.visible = false; B.audio.play('recruit'); B.fx.burst(c.pos.clone().setY(c.pos.y + 0.9), 0xffe080, 26, 5, 0.3, 0.7);
      this.timed.push((dt) => { c.t += dt; c.lid.rotation.x = -Math.min(1, c.t / 0.35) * 1.9; return c.t > 0.4; });
      let kind = c.kind; if (kind === 'camp') { const q = Math.random(); kind = q < 0.1 ? 'heart' : q < 0.4 ? 'lid' : 'matcha'; }
      G.grantReward && G.grantReward(kind, c.pos.clone().setY(c.pos.y + 0.8), c.camp);
    }

    // ---------- golden lids: spinning collectibles tucked around the world ----------
    lid(x, z, y) {
      y = y ?? this.heightAt(x, z); const g = new T.Group(); g.position.set(x, y + 0.6, z); this.root.add(g);
      const r = B.buildRelic('lid', g); r.body.position.y = -0.8; r.body.scale.setScalar(0.85);
      const l = { g, body: r.body, pos: new T.Vector3(x, y, z), taken: false, ph: this.rng() * 6 }; this.lids.push(l); return l;
    }
    buildLids() {
      const r = B.rng(this.seed * 5 + 1), S = this.spawn, want = 22; let n = 0;
      // a lid at every viewpoint-worthy spot: hilltops, ruins, lake shores, odd corners
      for (let a = 0; a < 8000 && n < want; a++) {
        const x = r.range(-this.bound + 15, this.bound - 15), z = r.range(-this.bound + 15, this.bound - 15);
        if (this.blkAt(x, z) > -1.2 || !this.reachable(x, z) || this.sample(this.pathDist, x, z) < 5 || this.waterAt(x, z)) continue;
        if (Math.hypot(x - S.x, z - S.z) < 30 || this.slots.some((s) => Math.hypot(s.x - x, s.z - z) < s.R + 6) || this.lids.some((l) => Math.hypot(l.pos.x - x, l.pos.z - z) < 40) || this.camps.some((c) => Math.hypot(c.x - x, c.z - z) < 14)) continue;
        // prefer high or tucked-away spots
        const h = this.heightAt(x, z), around = (this.heightAt(x + 6, z) + this.heightAt(x - 6, z) + this.heightAt(x, z + 6) + this.heightAt(x, z - 6)) / 4; if (a < 6000 && h - around < 0.4 && this.blkAt(x, z) < -4) continue;
        this.lid(x, z); n++;
      }
      this.lidTotal = this.lids.length;
    }

    // ---------- viewpoints, rest benches, travel stones ----------
    buildExtras() {
      const r = B.rng(this.seed * 9 + 4), S = this.spawn;
      // viewpoints: the highest reachable spots in a few regions
      for (const rid of ['highlands', 'maple', 'bamboo', 'ruins']) {
        const R = REGIONS.find((q) => q.id === rid), ri = REGIONS.indexOf(R); let best = null, bh = -1e9;
        for (let a = 0; a < 1500; a++) { const x = R.c[0] + r.range(-80, 80), z = R.c[1] + r.range(-80, 80); if (Math.max(Math.abs(x), Math.abs(z)) > this.bound - 12) continue; if (this.reg[this.gi(x, z)] !== ri || this.blkAt(x, z) > -3 || !this.reachable(x, z) || this.sample(this.pathDist, x, z) < 4) continue;
          if (this.slots.some((s) => Math.hypot(s.x - x, s.z - z) < s.R + 8) || this.camps.some((c) => Math.hypot(c.x - x, c.z - z) < 20)) continue; const h = this.heightAt(x, z); if (h > bh) { bh = h; best = { x, z }; } }
        if (best) this.viewpoint(best.x, best.z, R);
      }
      // rest benches by the road
      let nb = 0; for (const path of this.paths) { if (nb >= 8 || path.width < 2.5 || path.pts.length < 20) continue; const k = Math.floor(path.pts.length / 2), q = path.pts[k], q2 = path.pts[k + 1], dx = q2.x - q.x, dz = q2.z - q.z, l = Math.hypot(dx, dz) || 1, x = q.x - dz / l * 4.2, z = q.z + dx / l * 4.2;
        if (this.blkAt(x, z) > -1.5 || Math.hypot(x - S.x, z - S.z) < 30 || this.slots.some((s) => Math.hypot(s.x - x, s.z - z) < s.R + 8) || this.camps.some((c) => Math.hypot(c.x - x, c.z - z) < 20)) continue;
        this.bench(x, z, Math.atan2(dx, dz)); nb++; }
    }
    viewpoint(x, z, R) {
      const y = this.heightAt(x, z), b = this.bC;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => b.add('cyl5', 0x5a3c24, x + a * 1.3, y + 0.6, z + c * 1.3, 0, 0, 0, 0.22, 1.4, 0.22, 0.02));
      b.add('box', 0x8a6a40, x, y + 1.3, z, 0, 0, 0, 3.2, 0.2, 3.2, 0.03); [-1, 1].forEach((s) => { b.add('box', 0x6a4a2c, x + s * 1.55, y + 1.9, z, 0, 0, 0, 0.1, 0.1, 3.2, 0.015); b.add('box', 0x6a4a2c, x, y + 1.9, z + s * 1.55, 0, 0, 0, 3.2, 0.1, 0.1, 0.015); });
      for (let k = 0; k < 4; k++) b.add('box', 0x7a5a38, x - 2.2, y + 0.2 + k * 0.33, z, 0, 0, 0, 0.9, 0.08, 0.5, 0);
      b.add('cylT', 0xc8a040, x + 0.6, y + 2.0, z + 0.4, 0, 0.6, 1.2, 0.22, 0.9, 0.22, 0.015); b.add('cyl5', 0x3a2a1e, x + 0.6, y + 1.65, z + 0.4, 0, 0, 0, 0.08, 0.7, 0.08, 0);
      this.addPlatform(x, z, 1.6, 1.6, 0, y + 1.4); const v = { pos: new T.Vector3(x, y + 1.4, z), region: R, used: false }; this.viewpoints.push(v);
      this.interact.push({ pos: v.pos, r: 2.4, dy: 2, label: () => 'Look out', use: (G) => { v.used = true; G.revealAround && G.revealAround(v.pos, 130, R.name); } });
    }
    bench(x, z, ry) {
      const y = this.heightAt(x, z), b = this.bC, c = Math.cos(ry), s = Math.sin(ry);
      b.add('box', 0x8a6238, x, y + 0.55, z, 0, ry, 0, 2.2, 0.12, 0.6, 0.03); b.add('box', 0x7a5232, x - s * 0.28, y + 0.95, z - c * 0.28, 0.2, ry, 0, 2.2, 0.5, 0.08, 0.02);
      [-0.9, 0.9].forEach((d) => b.add('box', 0x5a3c24, x + c * d, y + 0.27, z - s * d, 0, ry, 0, 0.12, 0.55, 0.55, 0.015));
      const jx = x + c * 1.8, jz = z - s * 1.8, jy = this.heightAt(jx, jz); b.add('cylT', 0x8e8b86, jx, jy + 0.3, jz, 0, 0, 0, 0.6, 0.6, 0.6); b.add('sph', 0x8e8b86, jx, jy + 0.8, jz, 0, 0, 0, 0.45); b.add('cone6', 0xc4382c, jx, jy + 0.5, jz, Math.PI, 0, 0, 0.7, 0.25, 0.7, 0.015);
      this.addBox(x, z, 1.1, 0.3, -ry + Math.PI / 2); this.addCircle(jx, jz, 0.35);
      const p = new T.Vector3(x, y, z);
      this.interact.push({ pos: p, r: 2.2, dy: 2, label: () => 'Rest', use: (G) => { const pl = G.player; pl.hp = pl.maxHp; B.audio.play('recruit'); B.fx.burst(pl.pos.clone().setY(pl.pos.y + 1), 0x9aff7a, 20, 3, 0.3, 0.6); G.hud.toast('Bento rests a moment on the bench… fully healed!', 2.5); } });
    }
    travelStone(x, z, name, attuned, L) {
      const y = this.heightAt(x, z), b = this.bC;
      b.add('cylT', 0x7c7a80, x, y + 0.15, z, 0, 0, 0, 1.4, 0.3, 1.4, 0.03); b.add('box', 0x8a8890, x, y + 1.2, z, 0, 0.3, 0, 0.7, 2.0, 0.45, 0.04, 0.08); b.add('cone4', 0x8a8890, x, y + 2.45, z, 0, 0.3 + Math.PI / 4, 0, 0.75, 0.5, 0.75, 0.02);
      const rune = B.glow(0x6ac8ff, 1.4, attuned ? 0.8 : 0.15); rune.position.set(x, y + 1.5, z); this.root.add(rune); this.addCircle(x, z, 0.5);
      const st = { name, pos: new T.Vector3(x, y, z), rune, attuned: !!attuned, L }; this.stones.push(st);
      this.interact.push({ pos: st.pos, r: 2.2, dy: 2, label: () => 'Travel', use: (G) => { if (!st.attuned) { st.attuned = true; } G.openTravel && G.openTravel(st); } });
    }

    // ---------- region set dressing (merged) ----------
    freeSpot(r, R, pad = 3, tries = 200, rad = 75) {
      for (let a = 0; a < tries; a++) { const x = R.c[0] + r.range(-rad, rad), z = R.c[1] + r.range(-rad, rad); if (Math.max(Math.abs(x), Math.abs(z)) > this.bound - 10) continue;
        if (this.reg[this.gi(x, z)] !== REGIONS.indexOf(R) || this.blkAt(x, z) > -pad || this.sample(this.pathDist, x, z) < pad + 1 || this.waterAt(x, z)) continue;
        if (this.slots.some((s) => Math.hypot(s.x - x, s.z - z) < s.R + 6 + pad) || this.camps.some((c) => Math.hypot(c.x - x, c.z - z) < 14 + pad) || this.caves.some((c) => Math.hypot(c.x - x, c.z - z) < 12 + pad) || Math.hypot(x - this.spawn.x, z - this.spawn.z) < 16 + pad) continue;
        return { x, z }; }
      return null;
    }
    buildRegionProps() {
      const r = B.rng(this.seed * 17 + 3), R = (id) => REGIONS.find((q) => q.id === id), b = this.bC, bs = this.bS;
      // Old Ruins: broken walls, pillars and paving
      for (let k = 0; k < 16; k++) { const p = this.freeSpot(r, R('ruins'), 5, 200, 85); if (!p) break; const rot = r() * 3.14, c = Math.cos(rot), s = Math.sin(rot);
        for (let w = 0; w < 3; w++) { if (r() < 0.3) continue; const len = r.range(3, 6), off = (w - 1) * 4.5, cx = p.x + c * off, cz = p.z - s * off, hh = r.range(1.2, 3.6), y = this.heightAt(cx, cz);
          for (let q = 0; q < 3; q++) { const seg = len / 3, sx = cx + s * (q - 1) * seg, sz = cz + c * (q - 1) * seg, h2 = hh * r.range(0.5, 1.1); b.add('box', r() < 0.5 ? 0x9a9488 : 0x8a8478, sx, y + h2 / 2 - 0.1, sz, 0, rot, (r() - 0.5) * 0.05, 0.8, h2, seg + 0.05, 0.04, 0.1); }
          this.addBox(cx, cz, 0.45, len / 2, -rot); }
        for (let q = 0; q < 4; q++) { const a = r() * 6.28, d = r.range(4, 8), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (this.blkAt(x, z) > -1) continue; const y = this.heightAt(x, z);
          if (r() < 0.6) { const h = r.range(2, 5); b.add('cyl', 0xa8a296, x, y + h / 2, z, 0, 0, 0, 1.0, h, 1.0, 0.04, 0.08); b.add('box', 0x9a9488, x, y + h + 0.12, z, 0, r() * 3, 0, 1.3, 0.25, 1.3, 0.03); this.addCircle(x, z, 0.55); }
          else { b.add('cyl', 0xa8a296, x, y + 0.45, z, 0, r() * 3, Math.PI / 2, 0.9, r.range(2.5, 4), 0.9, 0.03); this.addCircle(x, z, 0.6); } }
        for (let q = 0; q < 6; q++) { const x = p.x + r.range(-4, 4), z = p.z + r.range(-4, 4); bs.add('box', 0x8e8a80, x, this.heightAt(x, z) + 0.02, z, 0, r() * 3, 0, r.range(0.9, 1.6), 0.12, r.range(0.9, 1.6), 0); } }
      // Highlands: cairns, boulders and prayer-flag lines
      for (let k = 0; k < 14; k++) { const p = this.freeSpot(r, R('highlands'), 3, 200, 85); if (!p) break; const y = this.heightAt(p.x, p.z);
        if (k % 2) { let yy = y; for (let q = 0; q < 5; q++) { const s = 1.0 - q * 0.16; bs.add('dode', q % 2 ? 0x8a8890 : 0x7a7880, p.x, yy + s * 0.3, p.z, 0, r() * 3, 0, s, s * 0.6, s, 0.03); yy += s * 0.55; } this.addCircle(p.x, p.z, 0.5); }
        else this.rock(p.x, p.z, r.range(1.2, 2.2), 0x7a7880, true, bs);
        if (k % 3 === 0) { const a = r() * 3, x2 = p.x + Math.cos(a) * 7, z2 = p.z + Math.sin(a) * 7; [[p.x, p.z], [x2, z2]].forEach(([x, z]) => { b.add('cyl5', 0x5a3c24, x, this.heightAt(x, z) + 1.6, z, 0, 0, 0, 0.12, 3.2, 0.12, 0.02); this.addCircle(x, z, 0.2); });
          for (let q = 1; q < 9; q++) { const t = q / 9, x = B.lerp(p.x, x2, t), z = B.lerp(p.z, z2, t), yy = B.lerp(this.heightAt(p.x, p.z), this.heightAt(x2, z2), t) + 3.0 - Math.sin(t * Math.PI) * 0.6; b.add('box', [0xd04a3a, 0xf0d050, 0x4a8ad0, 0x5ab04a, 0xf0f0e8][q % 5], x, yy, z, 0, -a, 0, 0.05, 0.5, 0.4, 0); } } }
      // Bamboo Vale: stone lanterns, little shrines, fences
      for (let k = 0; k < 10; k++) { const p = this.freeSpot(r, R('bamboo'), 3, 200, 85); if (!p) break;
        if (k % 2) { const y = this.heightAt(p.x, p.z), ry = r() * 6; b.add('box', 0x8a6238, p.x, y + 0.9, p.z, 0, ry, 0, 1.4, 1.2, 1.1, 0.03); b.add('prism', 0x3a3a3a, p.x, y + 1.5, p.z, 0, ry, 0, 1.8, 0.8, 1.7, 0.03); b.add('box', 0xc4382c, p.x, y + 0.2, p.z, 0, ry, 0, 1.6, 0.4, 1.3, 0.02); this.addCircle(p.x, p.z, 0.9); }
        else this.lanternB(p.x, p.z, r() < 0.7); }
      // Maple Ridge: rows of small torii and stone lanterns
      for (let k = 0; k < 6; k++) { const p = this.freeSpot(r, R('maple'), 4, 200, 85); if (!p) break; const a = r() * 6.28;
        for (let q = 0; q < 4; q++) { const x = p.x + Math.cos(a) * q * 2.6, z = p.z + Math.sin(a) * q * 2.6; if (this.blkAt(x, z) > -1) break; this.toriiB(x, z, -a + Math.PI / 2, 0.75); } }
      // Misty Marsh: dead stumps, boardwalk planks and will-o'-wisps
      for (let k = 0; k < 14; k++) { const p = this.freeSpot(r, R('marsh'), 2, 200, 85); if (!p) break; const y = this.heightAt(p.x, p.z);
        if (k % 3 === 0) { const wg = B.glow(0x7ad8ff, 1.2, 0.8); this.root.add(wg); const ph = r() * 6; this.near.push({ pos: new T.Vector3(p.x, y, p.z), r: 60, f: (t) => { wg.position.set(p.x + Math.sin(t * 0.5 + ph) * 3, y + 1.4 + Math.sin(t * 1.7 + ph) * 0.4, p.z + Math.cos(t * 0.4 + ph) * 3); wg.material.opacity = 0.5 + Math.sin(t * 3 + ph) * 0.3; } }); this.lights.push({ pos: new T.Vector3(p.x, y + 1.5, p.z), color: 0x7ad8ff, intensity: 6, range: 8 }); }
        else if (k % 3 === 1) { const a = r() * 3; for (let q = 0; q < 6; q++) { const x = p.x + Math.cos(a) * q * 1.1, z = p.z + Math.sin(a) * q * 1.1; bs.add('box', 0x6a5236, x, this.heightAt(x, z) + 0.12, z, 0, -a, (r() - 0.5) * 0.08, 0.5, 0.1, 1.6, 0.015); } }
        else { bs.add('cylT', 0x4a3e36, p.x, y + 0.5, p.z, 0, r() * 3, 0, 1.0, 1.0, 1.0, 0.03); this.addCircle(p.x, p.z, 0.55); } }
      // Whispering Woods: the old roadside curiosities
      const kinds = ['jizo', 'stones', 'mushrooms', 'cart', 'jizo', 'mushrooms', 'stones'];
      for (let k = 0; k < kinds.length; k++) { const p = this.freeSpot(r, R('forest'), 4, 200, 90); if (p) this.buildPOI({ x: p.x, z: p.z, kind: kinds[k] }); }
    }
    buildPOI(p) {
      const r = this.rng, b = this.bS;
      if (p.kind === 'jizo') {
        for (let k = 0; k < 3; k++) { const x = p.x - 1.2 + k * 1.2, z = p.z, y = this.heightAt(x, z);
          b.add('cyl', 0x8e8b86, x, y + 0.35, z, 0, 0, 0, 0.7, 0.7, 0.7); b.add('sph', 0x8e8b86, x, y + 0.92, z, 0, 0, 0, 0.52); b.add('cone6', 0xc4382c, x, y + 0.55, z, Math.PI, 0, 0, 0.8, 0.25, 0.8, 0.02); this.addCircle(x, z, 0.4); }
        this.lanternB(p.x + 2.4, p.z + 1, true);
      } else if (p.kind === 'stones') {
        for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, x = p.x + Math.cos(a) * 3.2, z = p.z + Math.sin(a) * 3.2, h = r.range(1.4, 2.6);
          this.bC.add('box', 0x76747a, x, this.heightAt(x, z) + h / 2 - 0.1, z, 0, -a, (r() - 0.5) * 0.15, 0.7, h, 0.5, 0.03, 0.1); this.addCircle(x, z, 0.45); }
        const gl = B.glow(0x7affc0, 3, 0.4); gl.position.set(p.x, this.heightAt(p.x, p.z) + 0.6, p.z); this.root.add(gl);
        this.lights.push({ pos: new T.Vector3(p.x, this.heightAt(p.x, p.z) + 1, p.z), color: 0x7affc0, intensity: 8, range: 9 });
      } else if (p.kind === 'mushrooms') {
        for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, x = p.x + Math.cos(a) * 2.6, z = p.z + Math.sin(a) * 2.6, y = this.heightAt(x, z), s = r.range(0.6, 1.3);
          b.add('cyl5', 0xe8e0d0, x, y + 0.25 * s, z, 0, 0, 0, 0.18 * s, 0.5 * s, 0.18 * s, 0.015); b.add('sph', 0x5ad0ff, x, y + 0.55 * s, z, 0, 0, 0, 0.6 * s, 0.3 * s, 0.6 * s, 0.02); }
        const gl = B.glow(0x5ad0ff, 5, 0.45); gl.position.set(p.x, this.heightAt(p.x, p.z) + 0.5, p.z); this.root.add(gl);
        this.lights.push({ pos: new T.Vector3(p.x, this.heightAt(p.x, p.z) + 1, p.z), color: 0x5ad0ff, intensity: 9, range: 9 });
      } else {
        const y = this.heightAt(p.x, p.z), ry = r() * 6;
        this.bC.add('box', 0x6a4a2c, p.x, y + 0.7, p.z, 0, ry, 0.25, 2.6, 0.5, 1.5, 0.03); this.bC.add('torus', 0x4a3020, p.x, y + 0.55, p.z, 0, ry, 0, 1.2, 1.2, 1.2, 0.02);
        for (let k = 0; k < 3; k++) this.bC.add('sph', [0xd04a3a, 0xe0a040, 0x7aa040][k], p.x + (k - 1) * 0.5, y + 1.15, p.z, 0, 0, 0, 0.56, 0.56, 0.56, 0.02);
        this.addCircle(p.x, p.z, 1.5); this.lanternB(p.x + 2.5, p.z - 1.5, true);
      }
    }
    buildRoadProps() {
      const r = this.rng; let acc = 0;
      for (const path of this.paths) {
        if (path.width < 2.5) continue;
        for (let k = 1; k < path.pts.length - 1; k++) {
          const a = path.pts[k - 1], b = path.pts[k]; acc += Math.hypot(b.x - a.x, b.z - a.z);
          if (acc > 34) {
            acc = 0; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, s = r() < 0.5 ? 1 : -1, x = b.x + (-dz / l) * 3.3 * s, z = b.z + (dx / l) * 3.3 * s;
            if (this.slots.some((L) => Math.hypot(L.x - x, L.z - z) < L.R + 6) || Math.hypot(x - this.spawn.x, z - this.spawn.z) < 14 || this.blkAt(x, z) > -0.5 || this.waterAt(x, z) || this.camps.some((c) => Math.hypot(c.x - x, c.z - z) < 14)) continue;
            r() < 0.7 ? this.lanternB(x, z, r() < 0.8) : this.rock(x, z, r.range(0.8, 1.3));
          }
        }
      }
    }

    // ---------- instanced foliage ----------
    buildFoliage() {
      const r = this.rng, N = this.noise;
      const tpl = {
        pine: mergeParts([
          { g: new T.CylinderGeometry(0.16, 0.28, 1.8, 6), c: 0x5a3c26, m: mtx(0, 0.9, 0), w: 0.06 },
          { g: new T.ConeGeometry(1.7, 2.3, 7), c: 0x2c5232, m: mtx(0, 2.2, 0), w: 0.09 },
          { g: new T.ConeGeometry(1.3, 2.0, 7), c: 0x335c36, m: mtx(0, 3.3, 0, 0, 0.4), w: 0.08 },
          { g: new T.ConeGeometry(0.85, 1.7, 7), c: 0x3a663a, m: mtx(0, 4.3, 0, 0, 0.9), w: 0.07 }]),
        broad: mergeParts([
          { g: new T.CylinderGeometry(0.2, 0.34, 2.4, 6), c: 0x5e4028, m: mtx(0, 1.2, 0), w: 0.06 },
          { g: new T.CylinderGeometry(0.08, 0.12, 1.4, 5), c: 0x5e4028, m: mtx(0.5, 2.3, 0, 0, 0, -0.7), w: 0.04 },
          { g: new T.IcosahedronGeometry(1.7, 0), c: 0x3e6a34, m: mtx(0, 3.4, 0), w: 0.09 },
          { g: new T.IcosahedronGeometry(1.15, 0), c: 0x467238, m: mtx(1.1, 3.0, 0.4, 0.5, 0.3), w: 0.07 },
          { g: new T.IcosahedronGeometry(1.05, 0), c: 0x37603a, m: mtx(-0.9, 3.1, -0.5, 0.2, 1.2), w: 0.07 }]),
        maple: mergeParts([
          { g: new T.CylinderGeometry(0.2, 0.34, 2.4, 6), c: 0x5e4028, m: mtx(0, 1.2, 0), w: 0.06 },
          { g: new T.IcosahedronGeometry(1.6, 0), c: 0xd8742c, m: mtx(0, 3.3, 0), w: 0.09 },
          { g: new T.IcosahedronGeometry(1.1, 0), c: 0xe39a3a, m: mtx(1.0, 2.9, 0.4, 0.5, 0.3), w: 0.07 },
          { g: new T.IcosahedronGeometry(1.0, 0), c: 0xc4502a, m: mtx(-0.9, 3.0, -0.5, 0.2, 1.2), w: 0.07 }]),
        dead: mergeParts([
          { g: new T.CylinderGeometry(0.1, 0.3, 3.4, 5), c: 0x4a3e36, m: mtx(0, 1.7, 0), w: 0.05 },
          { g: new T.CylinderGeometry(0.04, 0.09, 1.6, 4), c: 0x4a3e36, m: mtx(0.5, 2.6, 0, 0, 0, -0.9), w: 0.04 },
          { g: new T.CylinderGeometry(0.04, 0.08, 1.3, 4), c: 0x4a3e36, m: mtx(-0.4, 2.2, 0.2, 0.3, 0, 0.8), w: 0.04 }]),
        bamboo: mergeParts([0, 1, 2, 3].flatMap((k) => { const x = Math.cos(k * 1.9) * 0.45, z = Math.sin(k * 1.9) * 0.45, h = 5.5 + k * 0.6, lean = (k - 1.5) * 0.04, out = [{ g: new T.CylinderGeometry(0.09, 0.11, h, 6), c: k % 2 ? 0x7aa84a : 0x8ab858, m: mtx(x, h / 2, z, lean, 0, -lean), w: 0.03 }];
          for (let y = 1.1; y < h; y += 1.1) out.push({ g: new T.CylinderGeometry(0.12, 0.12, 0.08, 6), c: 0x5a8a34, m: mtx(x + lean * y, y, z - lean * y * 0.1) });
          out.push({ g: new T.ConeGeometry(0.7, 1.6, 5), c: 0x4a8a30, m: mtx(x + lean * h, h - 0.2, z, 0.3, k, 0.2, 1, 1, 0.4), w: 0.03 }); return out; })),
        bush: mergeParts([{ g: new T.IcosahedronGeometry(0.9, 0), c: 0x355a30, m: mtx(0, 0.45, 0, 0, 0, 0, 1, 0.7, 1), w: 0.06 }, { g: new T.IcosahedronGeometry(0.6, 0), c: 0x3e6634, m: mtx(0.6, 0.35, 0.2, 0, 0, 0, 1, 0.75, 1), w: 0.05 }]),
        fern: mergeParts([0, 1, 2, 3, 4].map((k) => ({ g: new T.ConeGeometry(0.16, 1.2, 4), c: k % 2 ? 0x4a7a3a : 0x3e6c32, m: mtx(Math.cos(k * 1.26) * 0.35, 0.3, Math.sin(k * 1.26) * 0.35, Math.sin(k * 1.26) * 1.05, 0, -Math.cos(k * 1.26) * 1.05, 1, 1, 0.35) }))),
        grass: mergeParts([0, 1, 2].map((k) => ({ g: new T.ConeGeometry(0.06, 0.6, 3, 1, true), c: k ? 0x5a8a3a : 0x6a9a44, m: mtx((k - 1) * 0.1, 0.28, 0, 0, k, (k - 1) * 0.35) }))),
        reed: mergeParts([0, 1, 2, 3, 4].flatMap((k) => { const x = Math.cos(k * 2.3) * 0.25, z = Math.sin(k * 2.3) * 0.25, h = 1.3 + (k % 3) * 0.3; const o = [{ g: new T.ConeGeometry(0.04, h, 3), c: k % 2 ? 0x6a8a3a : 0x7a9a44, m: mtx(x, h / 2, z, (k - 2) * 0.08, 0, 0) }]; if (k % 2 === 0) o.push({ g: new T.CylinderGeometry(0.06, 0.06, 0.3, 5), c: 0x5a3a22, m: mtx(x, h - 0.25, z) }); return o; })),
        flower: mergeParts([{ g: new T.CylinderGeometry(0.02, 0.02, 0.4, 3), c: 0x4a7a3a, m: mtx(0, 0.2, 0) }, { g: new T.IcosahedronGeometry(0.1, 0), c: 0xffffff, m: mtx(0, 0.42, 0) }, { g: new T.CylinderGeometry(0.02, 0.02, 0.3, 3), c: 0x4a7a3a, m: mtx(0.15, 0.15, 0.1) }, { g: new T.IcosahedronGeometry(0.08, 0), c: 0xffffff, m: mtx(0.15, 0.32, 0.1) }]),
        rockS: mergeParts([{ g: new T.DodecahedronGeometry(0.5, 0), c: 0x6a6a70, m: mtx(0, 0.15, 0, 0, 0, 0, 1, 0.6, 1), w: 0.04 }, { g: new T.DodecahedronGeometry(0.38, 0), c: 0x557a34, m: mtx(0, 0.38, 0, 0, 0, 0, 1, 0.3, 1) }]),
        mush: mergeParts([{ g: new T.CylinderGeometry(0.05, 0.07, 0.3, 5), c: 0xeae2d2, m: mtx(0, 0.15, 0), w: 0.02 }, { g: new T.SphereGeometry(0.18, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), c: 0xc8402c, m: mtx(0, 0.3, 0), w: 0.025 }]),
        log: mergeParts([{ g: new T.CylinderGeometry(0.4, 0.45, 4, 7), c: 0x5a3e28, m: mtx(0, 0.35, 0, 0, 0, Math.PI / 2), w: 0.05 }, { g: new T.IcosahedronGeometry(0.5, 0), c: 0x4d6c2e, m: mtx(0.6, 0.7, 0, 0, 0, 0, 1.2, 0.4, 0.9) }]),
      };
      const conf = {
        pine: { shadow: true, sway: 0.025 }, broad: { shadow: true, sway: 0.03 }, maple: { shadow: true, sway: 0.03 }, dead: { shadow: true }, bamboo: { shadow: true, sway: 0.035 }, bush: { shadow: true, sway: 0.04 },
        fern: { sway: 0.08 }, grass: { sway: 0.15 }, reed: { sway: 0.12 }, flower: { sway: 0.12 }, rockS: { shadow: true }, mush: {}, log: { shadow: true },
      };
      // per-region tree mix: [chance, [kind, weight]…]
      const MIX = { forest: [0.62, [['pine', 0.55], ['broad', 0.4], ['dead', 0.05]]], highlands: [0.22, [['pine', 0.85], ['dead', 0.15]]], bamboo: [0.7, [['bamboo', 0.82], ['broad', 0.18]]],
        lakes: [0.32, [['broad', 0.55], ['pine', 0.35], ['maple', 0.1]]], maple: [0.55, [['maple', 0.72], ['pine', 0.2], ['broad', 0.08]]], marsh: [0.3, [['dead', 0.6], ['broad', 0.4]]], ruins: [0.26, [['broad', 0.5], ['dead', 0.3], ['pine', 0.2]]] };
      const lists = {}; Object.keys(tpl).forEach((k) => (lists[k] = []));
      const add = (k, x, z, s, ry, col, sy) => lists[k].push({ x, z, s, ry, col, sy: sy || s });
      const col = new T.Color(), H = this.HALF - (this.arena ? 6 : 24), BD = this.bound, open = !this.arena;
      const pick = (arr) => { let q = r(); for (const [k, w] of arr) { if ((q -= w) <= 0) return k; } return arr[0][0]; };
      const step = 3.2;
      for (let gx = -H; gx < H; gx += step) for (let gz = -H; gz < (open ? BD + 24 : H); gz += step) {
        const x = gx + r.range(-1.3, 1.3), z = gz + r.range(-1.3, 1.3), o = this.openAt(x, z);
        if (o < 1.6 + r() * 2.2) continue;
        const inside = Math.max(Math.abs(x), Math.abs(z)) < BD, dens = N.fbm(x * 0.02 + 3, z * 0.02 + 7, 2);
        let type, s = r.range(0.85, 1.55) * (o > 8 ? 1.15 : 1);
        if (!open) { if (inside && dens < 0.38 && r() < 0.55) continue; const k = r(); type = k < 0.06 ? 'dead' : k < 0.62 ? 'pine' : 'broad'; }
        else {
          const bk = this.blkAt(x, z); if (inside && bk > -0.4) continue; if (!inside && (z > BD + 14 || this.heightAt(x, z) > 30 || r() < 0.5)) continue;
          if (this.waterAt(x, z) || this.lakes.some((l) => Math.abs(x - l.x) < l.a * 1.6 && Math.abs(z - l.z) < l.a * 1.6 && this.lakeQ(l, x, z) < 1.35)) continue;
          if (this.camps.some((c) => Math.hypot(c.x - x, c.z - z) < 11) || this.caves.some((c) => Math.hypot(c.x - x, c.z - z) < 10) || this.lids.some((l) => Math.hypot(l.pos.x - x, l.pos.z - z) < 2.5) || this.viewpoints.some((v) => Math.hypot(v.pos.x - x, v.pos.z - z) < 4)) continue;
          const M = MIX[REGIONS[this.reg[this.gi(x, z)]].id]; if (r() > M[0] * B.clamp((dens - 0.28) / 0.25, 0, 1.4) * (inside ? 1 : 1.6)) continue; type = pick(M[1]); if (type === 'bamboo') s = r.range(0.85, 1.2);
        }
        const b = 0.78 + r() * 0.4; col.setRGB(b * (0.92 + r() * 0.16), b * (0.95 + r() * 0.12), b * (0.85 + r() * 0.2));
        add(type, x, z, s, r() * 6.28, col.clone(), s * r.range(0.9, 1.2));
        if (inside) this.addCircle(x, z, (type === 'dead' ? 0.3 : type === 'bamboo' ? 0.55 : 0.4) * s);
      }
      // undergrowth
      const NU = open ? 62000 : 22000, UH = open ? BD + 6 : H;
      for (let i = 0; i < NU; i++) {
        const x = r.range(-UH, UH), z = r.range(-UH, UH), o = this.openAt(x, z), n = N(x * 0.15, z * 0.15), k = r();
        if (o < -0.6 && k > 0.12) continue;
        let rid = 'forest';
        if (open) { if (this.blkAt(x, z) > 0.5 || this.slots.some((s) => Math.abs(s.x - x) < s.R + 1 && Math.abs(s.z - z) < s.R + 1 && Math.hypot(s.x - x, s.z - z) < s.R + 1)) continue; rid = REGIONS[this.reg[this.gi(x, z)]].id;
          const lk = this.lakes.length && this.lakes.find((l) => Math.abs(x - l.x) < l.a * 1.5 && Math.abs(z - l.z) < l.a * 1.5 && this.lakeQ(l, x, z) < 1.5);
          if (lk) { const q = this.lakeQ(lk, x, z); if (q < 1 && lk.deep > 1) continue; if (k < 0.5) { add('reed', x, z, r.range(0.8, 1.3), r() * 6, new T.Color(1, 1, 1)); continue; } } }
        const b = 0.75 + r() * 0.45; col.setRGB(b * (0.9 + r() * 0.2), b, b * (0.85 + r() * 0.2));
        if (rid === 'marsh' && k < 0.25) add('reed', x, z, r.range(0.8, 1.4), r() * 6, col.clone());
        else if (k < 0.08 && o > 0.8) add('bush', x, z, r.range(0.7, 1.5), r() * 6, col.clone());
        else if (k < 0.2 && o > 0 && rid !== 'highlands') add('fern', x, z, r.range(0.7, 1.3), r() * 6, col.clone());
        else if (k < 0.75) add('grass', x, z, r.range(0.7, 1.4), r() * 6, rid === 'maple' ? col.clone().multiply(new T.Color(1.25, 1.0, 0.6)) : col.clone());
        else if (k < 0.82 && n > 0.45) { const fc = r.pick(rid === 'maple' ? [0xffb040, 0xff8040, 0xffe070] : [0xffffff, 0xffb0c8, 0xffe070, 0xb0c8ff]); add('flower', x, z, r.range(0.8, 1.2), r() * 6, new T.Color(fc)); }
        else if (k < (rid === 'highlands' || rid === 'ruins' ? 0.9 : 0.87)) add('rockS', x, z, r.range(0.5, 1.6), r() * 6, new T.Color(1, 1, 1));
        else if (k < 0.91 && o > 0.5) add('mush', x, z, r.range(0.7, 1.4), r() * 6, new T.Color(1, 1, 1));
        else if (k < 0.912 && o > 2.5 && this.blkAt(x, z) < -2) add('log', x, z, r.range(0.8, 1.2), r() * 6, new T.Color(1, 1, 1));
      }
      const CH = 56, chunks = {};
      for (const kind in lists) for (const it of lists[kind]) { const key = kind + '|' + Math.floor(it.x / CH) + ',' + Math.floor(it.z / CH); (chunks[key] = chunks[key] || []).push(it); }
      const mats = {}, hullMats = {};
      for (const kind in tpl) {
        const cut = ['pine', 'broad', 'maple', 'dead', 'bamboo'].includes(kind);
        mats[kind] = B.patch(new T.MeshToonMaterial({ vertexColors: true, gradientMap: B.ramp }), conf[kind].sway || 0, true, !cut);
        hullMats[kind] = B.patch(new T.MeshBasicMaterial({ color: 0x0c140e, side: T.BackSide }), conf[kind].sway || 0, true, !cut);
      }
      let total = 0; this.fol = [];
      for (const key in chunks) {
        const kind = key.split('|')[0], items = chunks[key], t = tpl[kind], n = items.length; total += n;
        const im = new T.InstancedMesh(t.geo, mats[kind], n); im.castShadow = !!conf[kind].shadow; im.receiveShadow = true;
        const ih = t.hull ? new T.InstancedMesh(t.hull, hullMats[kind], n) : null;
        items.forEach((it, i) => {
          const y = this.heightAt(it.x, it.z) - 0.05; const m = mtx(it.x, y, it.z, 0, it.ry, 0, it.s, it.sy, it.s);
          im.setMatrixAt(i, m); im.setColorAt(i, it.col); if (ih) ih.setMatrixAt(i, m);
          if (kind === 'log' && Math.max(Math.abs(it.x), Math.abs(it.z)) < BD) { const c = Math.cos(it.ry), s = Math.sin(it.ry); this.addCircle(it.x + c * 1.2 * it.s, it.z - s * 1.2 * it.s, 0.45); this.addCircle(it.x - c * 1.2 * it.s, it.z + s * 1.2 * it.s, 0.45); }
        });
        im.computeBoundingSphere(); this.root.add(im);
        if (ih) { ih.computeBoundingSphere(); this.root.add(ih); }
        // small stuff only draws near the camera
        const small = !conf[kind].shadow || kind === 'rockS'; if (small) this.fol.push({ c: im.boundingSphere.center, im, ih });
      }
      this.foliageCount = total;
    }

    buildAmbience() {
      const n = 260, pos = new Float32Array(n * 3); this.ffSeed = [];
      for (let i = 0; i < n; i++) { this.ffSeed.push({ x: (Math.random() - 0.5) * 80, z: (Math.random() - 0.5) * 80, h: 0.5 + Math.random() * 3, ph: Math.random() * 20, sp: 0.3 + Math.random() * 0.6 }); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
      this.ff = new T.Points(g, new T.PointsMaterial({ size: 0.35, map: B.glowTex, color: 0xd8ff7a, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false }));
      this.ff.frustumCulled = false; this.scene.add(this.ff);
      const mt = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
      this.mist = [];
      for (let i = 0; i < 46; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: mt, color: 0x9ab0c0, transparent: true, opacity: 0.1, depthWrite: false })); s.scale.set(18, 5, 1); s.userData = { x: (Math.random() - 0.5) * 120, z: (Math.random() - 0.5) * 120, ph: Math.random() * 10 }; this.scene.add(s); this.mist.push(s); }
    }
    // fixed pools of light (lanterns, crystals, glowing stones): Shades inside can be hurt. Shade bonfires don't count.
    buildLightZones() {
      this.lightZones = this.lights.filter((l) => !l.torch && !l.dark).map((l) => ({ pos: l.pos, r: Math.max(4.2, l.range * 0.45) }));
      const geo = new T.CircleGeometry(1, 24), mat = new T.MeshBasicMaterial({ map: B.glowTex, color: 0xffc070, transparent: true, opacity: 0.14, blending: T.AdditiveBlending, depthWrite: false, fog: false });
      for (const z of this.lightZones) {
        const y = this.heightAt(z.pos.x, z.pos.z), m = new T.Mesh(geo, mat);
        m.rotation.x = -Math.PI / 2; m.position.set(z.pos.x, y + 0.1, z.pos.z); m.scale.setScalar(z.r * 1.15); this.root.add(m);
      }
    }
    liftVeil() { return false; }

    // ============================================================
    //  LANTERN SEALS (director.md): lanterns under the torii (one per power the course needs), a shadow curtain
    //  in the gate, a translucent shadow wall round the crater, a gold light shaft once the grove can be opened
    // ============================================================
    buildSeal(L) {
      const needs = B.sealNeeds ? B.sealNeeds(L) : [], o = L.R - 21, gate = this.at(23.2 + o, 0, L, L.rot), y = this.heightAt(gate.x, gate.z), trot = -L.rot + Math.PI / 2;
      const S = (L.seal = { state: 'sealed', needs, lanterns: [], seen: false, gate: { x: gate.x, z: gate.z }, y, cl: [], t: 0, burnT: -1, momentT: -99, pushT: -99 });
      const g = (S.g = new T.Group()); g.position.set(gate.x, y, gate.z); g.rotation.y = trot; this.root.add(g);
      // lanterns: row 1 hangs from the crossbeam, row 2 (6+) on a cord between the stone lanterns
      const n = needs.length, row1 = Math.min(5, n), row2 = n - row1;
      needs.forEach((k, i) => { const r2 = i >= row1, m = r2 ? row2 : row1, j = r2 ? i - row1 : i, span = r2 ? 4.6 : 2.6, lx = m > 1 ? -span / 2 + (j / (m - 1)) * span : 0, ly = r2 ? 1.75 : 2.62;
        const lg = new T.Group(); lg.position.set(lx, ly, 0); g.add(lg);
        B.part(new T.CylinderGeometry(0.008, 0.008, r2 ? 0.25 : 0.5, 3), 0x2a1a10, { y: r2 ? 0.32 : 0.45, parent: lg, outline: 0 });
        [0.2, -0.2].forEach((yy) => B.part(new T.CylinderGeometry(0.11, 0.11, 0.05, 8), 0x2a1a14, { y: yy, parent: lg, outline: 0.012 }));
        const sp = new T.Sprite(new T.SpriteMaterial({ map: this.lanternTex(k, 'dark'), transparent: true, depthWrite: false })); sp.scale.setScalar(0.62); lg.add(sp);
        const gl = B.glow((B.POWER && B.POWER[k]) ? new T.Color(B.POWER[k].col).getHex() : 0xffd080, 1.3, 0); lg.add(gl);
        S.lanterns.push({ k, g: lg, sp, gl, lit: false, ph: i * 0.7 }); });
      if (row2) { const cord = B.part(new T.CylinderGeometry(0.01, 0.01, 5.5, 3), 0x2a1a10, { y: 2.08, rz: Math.PI / 2, parent: g, outline: 0 }); cord.scale.x = 1; }
      // curtain in the gate (the old Shade-veil art) + colliders
      const tex = this.veilTex(); S.mats = [];
      const cur = (S.curtain = new T.Group()); g.add(cur);
      for (let k = 0; k < 3; k++) { const m = new T.MeshBasicMaterial({ map: tex, color: k ? 0x8a4ad0 : 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide, blending: k ? T.AdditiveBlending : T.NormalBlending });
        const pl = new T.Mesh(new T.PlaneGeometry(2.9, 3.4), m); pl.position.set(0, 1.7, (k - 1) * 0.18); cur.add(pl); S.mats.push(m); }
      for (let k = 0; k < 4; k++) { const p = this.at(23.2 + o, -1.1 + k * 0.73, L, L.rot); S.cl.push(this.addCircle(p.x, p.z, 0.45)); }
      // shadow wall round the crater
      const rim = (S.rim = new T.Mesh(new T.CylinderGeometry(L.R + 1, L.R + 1, 7, 48, 1, true), new T.MeshBasicMaterial({ map: tex, color: 0x8a4ad0, transparent: true, opacity: 0.3, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })));
      rim.position.set(L.x, (L.y0 ?? y) + 2.4, L.z); this.root.add(rim);
      // gold light shaft (ready / open, unsolved) and a purple wisp (sealed, seen)
      const shaft = (S.shaft = new T.Sprite(new T.SpriteMaterial({ map: this.shaftTex(), color: 0xffd070, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, fog: false })));
      shaft.scale.set(3.2, 32, 1); shaft.position.set(gate.x, y + 16, gate.z); shaft.visible = false; this.root.add(shaft);
      const wisp = (S.wisp = B.glow(0xa060ff, 1.8, 0.7)); wisp.position.set(gate.x, y + 4.6, gate.z); wisp.visible = false; this.root.add(wisp);
      this.setSealVisual(L, 'sealed');
    }
    veilTex() { return this._veil || (this._veil = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, 'rgba(60,20,90,0)'); g.addColorStop(0.35, 'rgba(40,14,70,.75)'); g.addColorStop(1, 'rgba(20,6,36,.95)'); x.fillStyle = g; x.fillRect(0, 0, 64, 128); return new T.CanvasTexture(c); })()); }
    shaftTex() { return this._shaft || (this._shaft = (() => { const c = document.createElement('canvas'); c.width = 32; c.height = 128; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 32, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 128);
      const v = x.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.75, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = v; x.fillRect(0, 0, 32, 128); return new T.CanvasTexture(c); })()); }
    // lantern face: power icon on its colour disc (lit), a faint ink silhouette (dark) or "?" (never met)
    lanternTex(k, mode) {
      const key = k + '|' + mode, C = (World.ltex = World.ltex || {}); if (C[key]) return C[key];
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), P = (B.POWER && B.POWER[k]) || { ico: '✦', col: '#888' };
      x.beginPath(); x.ellipse(32, 32, 26, 30, 0, 0, 7); x.fillStyle = mode === 'lit' ? '#fff3d8' : '#3a3440'; x.fill(); x.lineWidth = 4; x.strokeStyle = mode === 'lit' ? P.col : '#1a1420'; x.stroke();
      if (mode === 'lit') { x.globalAlpha = 0.35; x.fillStyle = P.col; x.beginPath(); x.arc(32, 32, 18, 0, 7); x.fill(); x.globalAlpha = 1; }
      x.textAlign = 'center'; x.textBaseline = 'middle';
      if (mode === 'unknown') { x.font = 'bold 34px sans-serif'; x.fillStyle = '#c8b8ff'; x.fillText('?', 32, 35); }
      else { x.font = '28px sans-serif'; x.globalAlpha = mode === 'lit' ? 1 : 0.25; if (mode !== 'lit') x.filter = 'grayscale(1)'; x.fillText(P.ico, 32, 34); }
      return (C[key] = new T.CanvasTexture(c));
    }
    // owned: Set of powers; met: Set of powers Bento has heard of (everything but unfound hidden powers)
    paintLantern(l, owned, met) { const mode = owned.has(l.k) ? 'lit' : met.has(l.k) ? 'dark' : 'unknown'; l.sp.material.map = this.lanternTex(l.k, mode); l.sp.material.needsUpdate = true; l.lit = mode === 'lit'; l.gl.material.opacity = l.lit ? 0.75 : 0; }
    setSealVisual(L, state) {
      const S = L.seal; if (!S) return; S.state = state; const shut = state !== 'open';
      S.cl.forEach((c) => (c.off = !shut)); S.curtain.visible = shut && S.burnT < 0; S.rim.visible = shut;
      if (state === 'open') S.lanterns.forEach((l) => { l.sp.material.map = this.lanternTex(l.k, 'lit'); l.sp.material.needsUpdate = true; l.lit = true; l.gl.material.opacity = 0.75; });
    }
    // ready → open: the curtain burns away and the shadow wall fades
    burnSeal(L) {
      const S = L.seal; if (!S || S.burnT >= 0) return; S.burnT = 0; S.state = 'open'; S.cl.forEach((c) => (c.off = true));
      const p = new T.Vector3(S.gate.x, S.y + 1.6, S.gate.z); B.fx.smoke(p, 30, 0x3a1a5a, 1.6, 6, 0.7); B.fx.burst(p.clone().setY(p.y + 0.6), 0xc8a0ff, 30, 6, 0.4, 0.8); B.fx.burst(p, 0xffb050, 20, 5, 0.3, 0.6);
      this.timed.push((dt) => { S.burnT += dt; const k = Math.min(1, S.burnT / 1.2); S.mats.forEach((m, i) => (m.opacity = (i ? 0.35 : 0.8) * (1 - k))); S.curtain.scale.y = Math.max(0.01, 1 - k); S.curtain.position.y = k * 1.2; S.rim.material.opacity = 0.3 * (1 - k);
        if (Math.random() < 0.6) B.fx.raw(true, new T.Vector3(S.gate.x + (Math.random() - 0.5) * 3, S.y + Math.random() * 3, S.gate.z + (Math.random() - 0.5) * 3), { color: Math.random() < 0.5 ? 0xff8a2a : 0xc050ff, size: 0.5, size1: 0, life: 0.5, vy: 3 });
        if (k >= 1) { S.curtain.visible = false; S.rim.visible = false; return true; } return false; });
    }
    updateSeals(t, center) {
      for (const L of this.landmarks) { const S = L.seal; if (!S) continue; const d = Math.hypot(S.gate.x - center.x, S.gate.z - center.z), solved = L.state === 'recruited' || L.state === 'free';
        S.g.visible = d < 90; if (S.burnT < 0) S.rim.visible = S.state !== 'open' && d < 90;
        S.shaft.visible = !solved && S.state !== 'sealed' && d < 200 && d > 10; if (S.shaft.visible) S.shaft.material.opacity = 0.4 + Math.sin(t * 1.5 + L.order) * 0.12;
        S.wisp.visible = S.state === 'sealed' && S.seen && d < 60; if (S.wisp.visible) { S.wisp.position.y = S.y + 4.6 + Math.sin(t * 2 + L.order) * 0.3; S.wisp.material.opacity = 0.45 + Math.sin(t * 3) * 0.2; }
        if (d < 90) { if (S.curtain.visible) { S.mats.forEach((m, k) => { if (S.burnT < 0) m.opacity = (k ? 0.35 : 0.8) + Math.sin(t * 2 + k * 2) * 0.08; }); S.curtain.children[1].position.x = Math.sin(t * 0.7) * 0.2; S.curtain.children[2].position.x = Math.cos(t * 0.6) * 0.2; }
          for (const l of S.lanterns) { l.g.rotation.z = Math.sin(t * 1.3 + l.ph) * 0.08; if (l.lit) l.gl.material.opacity = 0.6 + Math.sin(t * 5 + l.ph) * 0.12; } } }
    }
    update(dt, t, center, defendingLm) {
      B.windU.value = t;
      for (let i = this.timed.length - 1; i >= 0; i--) if (this.timed[i](dt)) this.timed.splice(i, 1);
      for (const f of this.animated) f(t);
      for (const q of this.near) if (Math.abs(q.pos.x - center.x) < q.r && Math.abs(q.pos.z - center.z) < q.r) q.f(t, dt);
      for (const L of this.landmarks) { L.lightOn = L.torches.some((tc) => tc.lit); const z = L.shrineZone; if (z) z.material.opacity = B.damp(z.material.opacity, L.lightOn ? 0.22 + Math.sin(t * 2) * 0.03 : 0, 4, dt); }
      for (const tc of this.torches) { const near = Math.abs(tc.pos.x - center.x) < 40 && Math.abs(tc.pos.z - center.z) < 40; tc.update(dt, t, defendingLm === tc.lm, near); }
      for (const l of this.lids) { if (l.taken) continue; const d = Math.max(Math.abs(l.pos.x - center.x), Math.abs(l.pos.z - center.z)); l.g.visible = d < 75; if (!l.g.visible) continue; l.body.rotation.y += dt * 2; l.g.position.y = l.pos.y + 0.6 + Math.sin(t * 2 + l.ph) * 0.12; }
      this.updateSeals(t, center);
      for (const s of this.stones) s.rune.material.opacity = s.attuned ? 0.7 + Math.sin(t * 2.5) * 0.15 : 0.15;
      for (const f of this.fol || []) { const v = Math.abs(f.c.x - center.x) < 95 && Math.abs(f.c.z - center.z) < 95; f.im.visible = v; if (f.ih) f.ih.visible = v; }
      const pa = this.ff.geometry.attributes.position.array;
      this.ffSeed.forEach((s, i) => {
        let x = s.x + Math.sin(t * s.sp + s.ph) * 2, z = s.z + Math.cos(t * s.sp * 0.8 + s.ph) * 2;
        x = ((x - center.x + 40) % 80 + 80) % 80 - 40 + center.x; z = ((z - center.z + 40) % 80 + 80) % 80 - 40 + center.z;
        pa[i * 3] = x; pa[i * 3 + 1] = this.heightAt(x, z) + s.h + Math.sin(t * 1.3 + s.ph) * 0.4; pa[i * 3 + 2] = z;
      });
      this.ff.geometry.attributes.position.needsUpdate = true; this.ff.material.opacity = 0.6 + Math.sin(t * 3) * 0.3;
      for (const m of this.mist) { const u = m.userData; let x = u.x + t * 0.6, z = u.z + Math.sin(t * 0.1 + u.ph) * 3;
        x = ((x - center.x + 60) % 120 + 120) % 120 - 60 + center.x; z = ((z - center.z + 60) % 120 + 120) % 120 - 60 + center.z;
        m.position.set(x, this.heightAt(x, z) + 1.2, z); }
    }
    dispose() { this.scene.remove(this.root); this.scene.remove(this.ff); this.mist.forEach((m) => this.scene.remove(m)); for (const tc of this.torches) tc.remove(); this.hidden.forEach((h) => h.creature && h.creature.remove());
      this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  }
  B.World = World; B.BOUND = 232; B.TILE = TILE;
})();
