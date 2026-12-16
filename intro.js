// ============================================================
//  BENTO — Opening cinematic: Squish's den, the empty bento, the call to adventure.
//  Also: speech bubbles (shared with gameplay) and the first-steps guide in the forest.
// ============================================================
(function () {
  const T = THREE;
  const $ = (id) => document.getElementById(id);
  const V = new T.Vector3(), V2 = new T.Vector3();
  const sm = (a, b, t) => B.smooth(B.clamp((t - a) / (b - a), 0, 1)); // 0→1 between a and b

  // ---------------- speech bubbles ----------------
  class Bubble {
    constructor(el) { this.el = el; this.txt = el.querySelector('.txt'); this.full = ''; this.t = 0; this.dur = 0; this.on = false; this.wait = false; this.waiting = false; }
    say(text, dur = 2.6, kind = '', who = 'Bento', wait = false) {
      this.el.querySelector('.who').textContent = who; this.full = text; this.t = 0; this.dur = dur; this.on = true; this.shown = -1; this.wait = wait; this.waiting = false;
      this.el.className = 'bubble on ' + kind + (wait ? ' waitable' : ''); this.txt.textContent = ''; B.activeBubble = this;
      const bc = this.el.querySelector('.bcont'); if (bc) bc.innerHTML = 'Continue ' + B.g('confirm');
      if (kind === 'shout') B.audio.play('parry'); else B.audio.play('click');
    }
    typed() { return this.t * 42 >= this.full.length; }
    next() { // Continue: finish the typing first, then dismiss
      if (!this.on) return false;
      if (!this.typed()) { this.t = this.full.length / 42 + 0.01; return true; }
      this.hide(); B.audio.play('click'); return true;
    }
    hide() { this.on = false; this.waiting = false; this.el.classList.remove('on'); }
    update(dt, worldPos, camera, W, H) {
      if (!this.on) return;
      this.t += dt;
      const n = Math.min(this.full.length, Math.floor(this.t * 42) + 1);
      if (n !== this.shown) { this.shown = n; this.txt.textContent = this.full.slice(0, n); }
      this.el.classList.toggle('done', this.typed());
      if (this.t > this.dur) { if (this.wait) this.waiting = true; else { this.hide(); return; } }
      V.copy(worldPos).project(camera);
      const bw = this.el.offsetWidth || 300, bh = this.el.offsetHeight || 80, top = Math.max(12, H * 0.09 + 26), mx = 12;
      let x = (V.x * 0.5 + 0.5) * W, y = (-V.y * 0.5 + 0.5) * H;
      if (V.z > 1) { x = W / 2; y = H * 0.75; }
      x = B.clamp(x, bw / 2 + mx, W - bw / 2 - mx); y = B.clamp(y, bh + top, H - H * 0.09 - 12);
      this.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    }
  }
  B.Bubble = Bubble;

  // ---------------- the den ----------------
  function buildDen(scene) {
    const P = (g, c, o) => B.part(g, c, Object.assign({ parent: scene }, o));
    const wood = 0x8a5a34, dark = 0x5a3820, plaster = 0xe8d6b4, beam = 0x4a2e1c;
    // floor & planks
    P(new T.BoxGeometry(14, 0.2, 10), 0x9a6a3e, { y: -0.1, outline: 0 });
    for (let i = 0; i < 13; i++) P(new T.BoxGeometry(0.03, 0.01, 10), 0x6a4426, { x: -6.5 + i * 1.08, y: 0.005, outline: 0, shadow: false });
    // walls with beams
    P(new T.BoxGeometry(14, 4.4, 0.2), plaster, { y: 2.2, z: -5, outline: 0.04 });
    P(new T.BoxGeometry(0.2, 4.4, 10), plaster, { x: -7, y: 2.2, outline: 0.04 });
    P(new T.BoxGeometry(0.2, 4.4, 4.2), plaster, { x: 7, y: 2.2, z: -2.9, outline: 0.04 });
    P(new T.BoxGeometry(0.2, 4.4, 3.2), plaster, { x: 7, y: 2.2, z: 3.4, outline: 0.04 });
    P(new T.BoxGeometry(0.2, 1.7, 1.6), plaster, { x: 7, y: 3.55, z: 0.8, outline: 0.04 });
    [-6.9, -3.5, 0, 3.5, 6.9].forEach((x) => P(new T.BoxGeometry(0.22, 4.4, 0.22), beam, { x, y: 2.2, z: -4.85, outline: 0.02 }));
    P(new T.BoxGeometry(14, 0.24, 0.24), beam, { y: 0.12, z: -4.85, outline: 0.02 }); P(new T.BoxGeometry(14, 0.24, 0.24), beam, { y: 3.4, z: -4.85, outline: 0.02 });
    P(new T.BoxGeometry(0.24, 0.24, 10), beam, { x: -6.85, y: 3.4, outline: 0.02 });
    for (let i = 0; i < 4; i++) P(new T.BoxGeometry(0.3, 0.3, 10.4), beam, { x: -5 + i * 3.4, y: 4.3, outline: 0.02 });
    // rug
    P(new T.CylinderGeometry(2.4, 2.4, 0.03, 28), 0xc85a5a, { x: 1.2, y: 0.02, z: -1.4, outline: 0, sz: 0.7 });
    P(new T.CylinderGeometry(2.0, 2.0, 0.035, 28), 0xe8b060, { x: 1.2, y: 0.025, z: -1.4, outline: 0, sz: 0.7 });
    // futon
    P(new T.BoxGeometry(2.4, 0.25, 3.4), 0xf3ead8, { x: -4.2, y: 0.12, z: -1.6 });
    P(new T.BoxGeometry(2.5, 0.16, 2.2), 0xff9ab8, { x: -4.2, y: 0.32, z: -0.9, ry: 0.05 });
    for (let i = 0; i < 5; i++) P(new T.CylinderGeometry(0.09, 0.09, 0.02, 8), 0xfff0f4, { x: -5 + (i % 3) * 0.7, y: 0.41, z: -1.5 + Math.floor(i / 2) * 0.7, outline: 0 });
    P(new T.BoxGeometry(1.0, 0.24, 0.55), 0xffffff, { x: -4.2, y: 0.36, z: -2.9 });
    // low table + cushion
    const tg = new T.Group(); tg.position.set(1.5, 0, -1.9); scene.add(tg);
    B.part(new T.BoxGeometry(2.4, 0.12, 1.5), 0x7a2a22, { y: 0.55, parent: tg });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => B.part(new T.BoxGeometry(0.12, 0.5, 0.12), 0x4a1e18, { x: a * 1.05, y: 0.25, z: b * 0.6, parent: tg, outline: 0.02 }));
    P(new T.BoxGeometry(1.2, 0.18, 1.2), 0x5a7ab0, { x: 1.5, y: 0.09, z: -0.4, ry: 0.1 });
    // teacup & tea pot
    B.part(new T.CylinderGeometry(0.1, 0.08, 0.14, 10), 0xe8f0e0, { x: -0.8, y: 0.68, z: 0.3, parent: tg, outline: 0.015 });
    B.part(new T.SphereGeometry(0.2, 10, 8), 0x3a6a5a, { x: -0.8, y: 0.78, z: -0.3, parent: tg, outline: 0.02 });
    // chopsticks on a little rest
    const sticks = new T.Group(); sticks.position.set(0.75, 0.64, 0.35); sticks.rotation.y = 0.35; tg.add(sticks);
    B.part(new T.BoxGeometry(0.1, 0.06, 0.1), 0xd8a840, { x: -0.45, parent: sticks, outline: 0.01 });
    [-0.05, 0.05].forEach((z) => B.part(new T.CylinderGeometry(0.02, 0.03, 1.1, 6), 0x8a2620, { z, rz: Math.PI / 2, y: 0.03, parent: sticks, outline: 0.012 }));
    // lantern (andon)
    const lg = new T.Group(); lg.position.set(-1.6, 0, -4.1); scene.add(lg);
    B.part(new T.BoxGeometry(0.6, 1.0, 0.6), 0xfff0c8, { y: 0.75, parent: lg, emissive: 0xffb060, ei: 0.9 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => B.part(new T.BoxGeometry(0.05, 1.3, 0.05), beam, { x: a * 0.31, y: 0.65, z: b * 0.31, parent: lg, outline: 0 }));
    const lgl = B.glow(0xffb060, 3.5, 0.6); lgl.position.y = 0.8; lg.add(lgl);
    // shelves & jars, scroll, plant
    for (let k = 0; k < 2; k++) P(new T.BoxGeometry(0.5, 0.08, 2.4), dark, { x: -6.65, y: 1.4 + k * 0.9, z: -2.2 });
    [[0xd86a4a, 1.6, -3.0], [0x6aa0d0, 1.62, -2.4], [0xe8c060, 1.58, -1.7], [0x8ac06a, 2.5, -2.8], [0xd8a0c8, 2.52, -2.0]].forEach(([c, y, z]) => P(new T.CylinderGeometry(0.16, 0.18, 0.36, 10), c, { x: -6.6, y: y + 0.1, z }));
    P(new T.BoxGeometry(1.0, 1.9, 0.04), 0xf6ecd8, { x: -2.6, y: 2.3, z: -4.86 }); P(new T.BoxGeometry(1.15, 0.08, 0.08), beam, { x: -2.6, y: 3.27, z: -4.84, outline: 0 });
    P(new T.CircleGeometry(0.3, 16), 0xd84a3a, { x: -2.6, y: 2.5, z: -4.83, outline: 0, mat: B.basic(0xd84a3a) });
    P(new T.CylinderGeometry(0.3, 0.24, 0.5, 8), 0xb8743a, { x: 6, y: 0.25, z: -4.2 });
    for (let i = 0; i < 6; i++) P(new T.ConeGeometry(0.1, 0.9, 4), 0x4a8a3a, { x: 6 + Math.cos(i) * 0.12, y: 0.85, z: -4.2 + Math.sin(i) * 0.12, rx: Math.sin(i) * 0.4, rz: Math.cos(i) * 0.4, outline: 0.015 });
    // round moon window with a living canvas behind the lattice
    const wc = document.createElement('canvas'); wc.width = wc.height = 256; const wtex = new T.CanvasTexture(wc); wtex.colorSpace = T.SRGBColorSpace;
    const win = new T.Mesh(new T.CircleGeometry(1.0, 40), new T.MeshBasicMaterial({ map: wtex })); win.position.set(3.8, 2.4, -4.88); scene.add(win);
    P(new T.TorusGeometry(1.02, 0.08, 6, 40), beam, { x: 3.8, y: 2.4, z: -4.86, outline: 0 });
    [-0.35, 0.35].forEach((d) => { P(new T.BoxGeometry(0.05, 2.0, 0.05), beam, { x: 3.8 + d, y: 2.4, z: -4.84, outline: 0 }); P(new T.BoxGeometry(2.0, 0.05, 0.05), beam, { x: 3.8, y: 2.4 + d, z: -4.84, outline: 0 }); });
    // sliding shoji door + the night outside
    const door = new T.Group(); door.position.set(6.86, 0, 0.8); scene.add(door);
    B.part(new T.BoxGeometry(0.08, 2.7, 1.6), 0xf8f0dc, { y: 1.35, parent: door, emissive: 0x6a8ac8, ei: 0.25 });
    for (let i = 0; i < 4; i++) B.part(new T.BoxGeometry(0.1, 0.05, 1.6), beam, { y: 0.3 + i * 0.75, parent: door, outline: 0 });
    for (let i = 0; i < 3; i++) B.part(new T.BoxGeometry(0.1, 2.7, 0.05), beam, { y: 1.35, z: -0.78 + i * 0.78, parent: door, outline: 0 });
    const oc = document.createElement('canvas'); oc.width = 128; oc.height = 256; const ox = oc.getContext('2d');
    const gr = ox.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3a5a8a'); gr.addColorStop(1, '#1a2a2a'); ox.fillStyle = gr; ox.fillRect(0, 0, 128, 256);
    ox.fillStyle = '#0e1a16'; for (let i = 0; i < 7; i++) { const x = i * 22 - 10, h = 120 + (i % 3) * 30; ox.beginPath(); ox.moveTo(x, 256); ox.lineTo(x + 14, 256 - h); ox.lineTo(x + 28, 256); ox.fill(); }
    const outside = new T.Mesh(new T.PlaneGeometry(1.6, 3.2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(oc) })); outside.position.set(7.15, 1.6, 0.8); outside.rotation.y = -Math.PI / 2; scene.add(outside);
    // lights
    scene.add(new T.HemisphereLight(0xffd8b0, 0x3a2418, 1.1));
    const lamp = new T.PointLight(0xffaa60, 22, 14, 2); lamp.position.set(-1.6, 1.4, -3.6); scene.add(lamp);
    const fill = new T.PointLight(0xffc890, 10, 12, 2); fill.position.set(1.5, 2.6, 1.5); scene.add(fill);
    const moon = new T.DirectionalLight(0x9ab8ff, 0.9); moon.position.set(4, 6, -8); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
    const c = moon.shadow.camera; c.left = c.bottom = -8; c.right = c.top = 8; c.near = 1; c.far = 30; scene.add(moon, moon.target);
    const doorLight = new T.PointLight(0x8ab0ff, 0, 10, 2); doorLight.position.set(6.4, 1.6, 0.8); scene.add(doorLight);
    // window drawing: moon + a Shade drifting past
    const wx = wc.getContext('2d');
    const drawWindow = (shadeK) => {
      const g2 = wx.createRadialGradient(128, 110, 10, 128, 128, 180); g2.addColorStop(0, '#dfe8ff'); g2.addColorStop(0.25, '#8aa8e0'); g2.addColorStop(1, '#1e2e50'); wx.fillStyle = g2; wx.fillRect(0, 0, 256, 256);
      wx.fillStyle = '#fffbe8'; wx.beginPath(); wx.arc(150, 90, 28, 0, 7); wx.fill();
      wx.fillStyle = '#16241e'; for (let i = 0; i < 6; i++) { wx.beginPath(); wx.moveTo(i * 50 - 20, 256); wx.lineTo(i * 50 + 5, 150 + (i % 2) * 20); wx.lineTo(i * 50 + 30, 256); wx.fill(); }
      if (shadeK > 0 && shadeK < 1) {
        const sx = -60 + shadeK * 380, sy = 150 + Math.sin(shadeK * 12) * 8;
        wx.fillStyle = 'rgba(20,10,34,.92)'; wx.beginPath(); wx.ellipse(sx, sy, 34, 48, 0, 0, 7); wx.fill();
        wx.beginPath(); wx.moveTo(sx - 26, sy - 34); wx.lineTo(sx - 16, sy - 70); wx.lineTo(sx - 6, sy - 40); wx.moveTo(sx + 26, sy - 34); wx.lineTo(sx + 16, sy - 70); wx.lineTo(sx + 6, sy - 40); wx.fill();
        wx.fillStyle = '#fff'; [-12, 12].forEach((d) => { wx.beginPath(); wx.ellipse(sx + d, sy - 18, 7, 4, d > 0 ? -0.4 : 0.4, 0, 7); wx.fill(); });
      }
      wtex.needsUpdate = true;
    };
    drawWindow(0);
    return { tg, sticks, door, doorLight, drawWindow, lgl };
  }

  // ---------------- the cinematic ----------------
  const LINES = [
    [0.7, 2.6, 'Zzz… mmm… tamagoyaki…', 'sleep'],
    [4.1, 2.0, '*Yaaawn~* …Breakfast time!', ''],
    [9.6, 1.3, 'Good morning, everyone~!', ''],
    [11.1, 1.2, '…Huh?', ''],
    [12.45, 1.2, 'EMPTY?!', 'shout'],
    [13.7, 1.9, 'My bento buddies… they’re all GONE!', ''],
    [16.3, 2.0, 'Shades! They took Harumaki… Umeboshi… Mochi… everyone!', ''],
    [19.4, 1.7, 'Hang on, buddies — I’m coming!', ''],
    [22.1, 2.4, 'Bento, keeper of the Bento Box — chopsticks ready! ✦', 'hero'],
    [24.8, 1.6, 'Here goes nothing…!', ''],
  ];
  const END = 28.6;

  const I = (B.intro = {
    active: false,
    start(onDone) {
      const G = B.game; this.onDone = onDone; this.t = 0; this.active = true; this.li = 0; this.flags = {};
      const scene = (this.scene = new T.Scene()); scene.background = new T.Color(0x1a120e);
      this.cam = new T.PerspectiveCamera(42, G.W / G.H, 0.1, 100);
      this.den = buildDen(scene);
      const p = (this.p = new B.Squish(scene)); p.pos.set(-4.3, 0.38, -1.7); p.yaw = 0.3;
      p.arms.forEach((a) => (a.stick.visible = false));
      // the empty bento sits on the table at first (with a lid)
      this.packHome = { pos: p.pack.position.clone() };
      this.den.tg.add(p.pack); p.pack.position.set(-0.15, 1.1, -0.15); p.pack.rotation.set(0, Math.PI, 0); p.pack.scale.setScalar(0.95);
      this.lid = B.part(new T.BoxGeometry(1.08, 0.08, 0.66), 0xb0302a, { parent: p.pack, y: 0.52 });
      B.part(new T.BoxGeometry(0.3, 0.06, 0.1), 0xd8a840, { parent: this.lid, y: 0.07, outline: 0.01 });
      this.fg = { time: 0 };
      this.sparks = []; for (let i = 0; i < 14; i++) { const s = B.glow(i % 2 ? 0xffe070 : 0xff9ac0, 0.6, 0); scene.add(s); this.sparks.push(s); }
      this.bubble = new Bubble($('say'));
      $('cine').classList.add('on'); $('cineFade').style.opacity = 1;
      B.audio.unlock();
    },
    skip() { if (this.active) this.finish(); },
    finish() {
      this.active = false; this.bubble.hide(); $('cine').classList.remove('on'); $('speed').classList.remove('on');
      this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      this.scene = null; const cb = this.onDone; this.onDone = null; cb && cb();
    },
    shot(from, to, k, lookFrom, lookTo) { this.cam.position.lerpVectors(from, to, k); V2.lerpVectors(lookFrom, lookTo, k); this.cam.lookAt(V2); },
    update(rdt) {
      const G = B.game, t = (this.t += this.bubble.waiting ? 0 : rdt), p = this.p, d = this.den, cam = this.cam, v3 = (x, y, z) => new T.Vector3(x, y, z);
      if (cam.aspect !== G.W / G.H) { cam.aspect = G.W / G.H; cam.updateProjectionMatrix(); }
      this.fg.time = t;
      if (t > END) return this.finish();
      // fade in / out
      $('cineFade').style.opacity = t < 1.2 ? 1 - t / 1.2 : t > 27.6 ? (t - 27.6) / 0.9 : 0;
      // dialogue
      while (this.li < LINES.length && t >= LINES[this.li][0]) { const L = LINES[this.li++]; this.bubble.say(L[2], L[1], L[3], 'Bento', true); }
      let moving = false, lying = 0, eyes = null, custom = null;
      p.vel.set(0, 0, 0); p.onGround = true; p.state = 'move';
      // ---- Squish's performance ----
      if (t < 3.2) { lying = 1; eyes = 0.1; if (t % 1.3 < rdt) B.fx && 0; }
      else if (t < 6.2) {
        lying = 1 - sm(3.2, 3.9, t); p.pos.y = 0.38 - sm(3.6, 3.9, t) * 0.0; eyes = t < 3.6 ? 0.1 : (t % 1.6 < 0.1 ? 0.15 : 1);
        if (t > 4.0 && t < 5.3) { custom = 'stretch'; if (!this.flags.st) { this.flags.st = 1; p.sq.v += 9; B.audio.play('wake'); } }
        p.yaw = B.lerp(0.3, 0.9, sm(3.9, 6.0, t));
      } else if (t < 9.4) {
        const path = [v3(-4.3, 0.38, -1.7), v3(-2.7, 0, -0.5), v3(1.5, 0, -0.35)], k = sm(6.3, 9.3, t) * 2;
        const seg = Math.min(1, Math.floor(k)), f = k - seg, a = path[seg], b = path[Math.min(2, seg + 1)];
        p.pos.lerpVectors(a, b, f >= 1 && seg === 1 ? 1 : f); p.yaw = Math.atan2(b.x - a.x, b.z - a.z); moving = k < 2;
        if (moving) p.vel.set(Math.sin(p.yaw) * 3.4, 0, Math.cos(p.yaw) * 3.4);
      } else if (t < 12.4) {
        p.pos.set(1.5, 0, -0.35); p.yaw = B.dampAngle(p.yaw, Math.PI, 8, rdt); custom = t > 9.5 && t < 10.9 ? 'wave' : 'peek';
      } else if (t < 15.6) {
        const jt = t - 12.4, h = jt < 0.55 ? Math.sin((jt / 0.55) * Math.PI) * 0.9 : 0;
        p.pos.set(1.5, h, -0.35); p.onGround = h <= 0.01; eyes = 1.45; custom = t < 13.6 ? 'shock' : 'sad';
        if (!this.flags.j) { this.flags.j = 1; p.sq.v += 12; }
        if (!this.flags.l && jt > 0.55) { this.flags.l = 1; p.sq.v -= 10; B.audio.play('land'); }
        p.yaw = Math.PI;
      } else if (t < 18.2) {
        p.yaw = B.dampAngle(p.yaw, Math.atan2(3.8 - 1.5, -4.9 + 0.35), 6, rdt); custom = 'point'; eyes = 1.2;
      } else if (t < 21) {
        p.yaw = B.dampAngle(p.yaw, Math.PI, 10, rdt); custom = t < 19.0 ? 'reach' : 'ready';
        if (t > 18.9 && !this.flags.g) { this.flags.g = 1; p.arms.forEach((a) => (a.stick.visible = true)); d.sticks.visible = false; B.audio.play('swish'); p.sq.v += 4; }
        if (t > 19.3 && !this.flags.pk) { // sling the bento box onto her back
          this.flags.pk = 1; p.torso.add(p.pack); p.pack.position.copy(this.packHome.pos); p.pack.rotation.set(0, 0, 0); p.pack.scale.setScalar(1); this.lid.visible = false; p.sq.v += 8; B.audio.play('jump');
        }
      } else if (t < 24.6) {
        const toCam = Math.atan2(2.9 - 1.5, 3.2 + 0.35), jt = t - 21;
        p.yaw = toCam; const h = jt < 0.7 ? Math.sin((jt / 0.7) * Math.PI) * 1.2 : 0; p.pos.set(1.5, h, -0.35); p.onGround = h <= 0.01;
        if (!this.flags.sp) { this.flags.sp = 1; p.sq.v += 12; B.audio.play('swishBig'); }
        if (jt > 0.7 && !this.flags.pose) { this.flags.pose = 1; p.sq.v -= 9; B.audio.play('recruit'); $('speed').classList.add('on'); $('cineFlash').classList.remove('go'); void $('cineFlash').offsetWidth; $('cineFlash').classList.add('go'); }
        custom = jt < 0.7 ? 'spin' : 'hero'; if (t > 24.3) $('speed').classList.remove('on');
      } else {
        const a = v3(1.5, 0, -0.35), b = v3(6.4, 0, 0.8), c = v3(9, 0, 0.8);
        const k1 = sm(24.7, 26.6, t), k2 = sm(26.9, 28.4, t);
        if (k2 > 0) { p.pos.lerpVectors(b, c, k2); p.yaw = Math.PI / 2; moving = k2 < 1; } else { p.pos.lerpVectors(a, b, k1); p.yaw = Math.atan2(b.x - a.x, b.z - a.z); moving = k1 > 0 && k1 < 1; }
        if (k1 >= 1 && k2 <= 0) p.yaw = Math.PI / 2;
        if (moving) p.vel.set(Math.sin(p.yaw) * 3.6, 0, Math.cos(p.yaw) * 3.6);
      }
      // door + window events
      const dk = sm(25.9, 26.7, t); d.door.position.z = 0.8 + dk * 1.55; d.doorLight.intensity = dk * 7; if (dk > 0 && !this.flags.door) { this.flags.door = 1; B.audio.play('dash'); }
      d.drawWindow(sm(15.7, 17.6, t) * (t < 17.7 ? 1 : 0) || (t > 15.7 && t < 17.7 ? 0.001 : 0));
      if (t > 16 && !this.flags.hiss) { this.flags.hiss = 1; B.audio.play('shadeHiss'); }
      // lid lifts to reveal the empty box
      if (this.lid.visible) { const lk = sm(10.9, 11.7, t); this.lid.position.set(lk * 0.85, 0.52 + Math.sin(lk * Math.PI) * 0.45 - lk * 0.97, 0); this.lid.rotation.z = Math.sin(lk * Math.PI) * 0.9; }

      p.animate(rdt, this.fg, moving);
      const arm = (i, x, y, z) => { const s = p.arms[i].sh; s.rotation.set(x, y, z); };
      // ---- pose overrides on top of the base animation ----
      if (lying > 0) { p.root.rotation.z = (Math.PI / 2) * lying; p.root.position.y = p.pos.y + 0.45 * lying; p.rig.rotation.x = 0; if (lying > 0.5) { arm(0, 0.1, 0, 0.15); arm(1, 0.1, 0, -0.15); } }
      switch (custom) {
        case 'stretch': { const k = Math.sin(sm(4.0, 5.3, t) * Math.PI); arm(0, 0, 0, -2.6 * k); arm(1, 0, 0, 2.6 * k); p.rig.scale.y *= 1 + k * 0.12; eyes = 0.15; break; }
        case 'wave': arm(1, -2.6, 0, -0.4 + Math.sin(t * 14) * 0.35); break;
        case 'peek': p.head.rotation.x = 0.35; break;
        case 'shock': arm(0, -2.4, 0, 1.0); arm(1, -2.4, 0, -1.0); p.head.rotation.x = -0.2; p.ears.forEach((e) => (e.rotation.x = -0.4)); break;
        case 'sad': arm(0, -0.3, 0, 0.5); arm(1, -0.3, 0, -0.5); p.head.rotation.x = 0.3; p.ears.forEach((e, i) => (e.rotation.z = (i ? -1 : 1) * 0.9)); eyes = 0.7; break;
        case 'point': arm(1, -1.6, 0.4, 0); arm(0, -0.2, 0, 0.3); break;
        case 'reach': arm(0, -1.2, 0, 0.2); arm(1, -1.2, 0, -0.2); p.head.rotation.x = 0.25; break;
        case 'ready': arm(0, -1.25, -0.55, 0); arm(1, -1.25, 0.55, 0); break;
        case 'spin': arm(0, -1.5, -1.5, 0); arm(1, -1.5, 1.5, 0); p.rig.rotation.y = sm(21, 21.7, t) * Math.PI * 2; break;
        case 'hero': { // cute anime pose: one chopstick thrust forward, the other raised high behind, a wink
          arm(0, -1.6, -0.15, 0); arm(1, -2.75, 0.7, -0.5); p.rig.rotation.z = -0.12; p.rig.rotation.x = 0.05; p.head.rotation.z = 0.2;
          p.eyes[1].scale.y = 0.12; p.eyes[0].scale.y = 1.15; p.arms[0].tip.material.opacity = 0.9; p.arms[1].tip.material.opacity = 0.9;
          this.sparks.forEach((s, i) => { const a = i * 0.9 + t * 2, r = 1.2 + (i % 3) * 0.35; s.position.set(p.pos.x + Math.cos(a) * r, 1.2 + Math.sin(a * 1.3) * 0.8, p.pos.z + Math.sin(a) * r * 0.5 + 0.3); s.material.opacity = 0.9 * (1 - sm(23.8, 24.5, t)); s.scale.setScalar(0.4 + Math.abs(Math.sin(t * 6 + i)) * 0.5); });
          break;
        }
      }
      if (eyes !== null) p.eyes.forEach((e, i) => { if (!(custom === 'hero' && i === 1)) e.scale.set(eyes > 1 ? eyes : 1, eyes, 1); });
      else p.eyes.forEach((e) => (e.scale.x = 1));
      // ---- camera shots ----
      const sp = p.pos;
      if (t < 3.2) this.shot(v3(-1.6, 2.1, 1.6), v3(-2.1, 1.8, 1.1), t / 3.2, v3(-4.2, 0.5, -1.7), v3(-4.2, 0.6, -1.7));
      else if (t < 6.2) this.shot(v3(-2.7, 1.4, 0.4), v3(-1.6, 2.0, 1.8), sm(3.2, 6.2, t), v3(-4.2, 0.8, -1.7), v3(-4, 1.1, -1.6));
      else if (t < 9.4) { cam.position.set(B.lerp(-1.6, 0.6, sm(6.2, 9.4, t)), 3.0, 4.6); cam.lookAt(sp.x, 0.9, sp.z - 0.4); }
      else if (t < 12.4) this.shot(v3(2.9, 1.9, -3.9), v3(2.4, 1.7, -3.5), sm(9.4, 12.2, t), v3(1.5, 1.0, -1.0), v3(1.45, 1.0, -1.4));
      else if (t < 15.6) { const k = sm(12.4, 15.6, t); cam.position.set(B.lerp(3.5, 3.3, k), B.lerp(1.5, 1.7, k), B.lerp(-1.9, -1.6, k)); cam.lookAt(1.5, 1.15 + sp.y * 0.6, -0.35); if (t < 13) cam.position.x += Math.sin(t * 70) * 0.04 * (13 - t); }
      else if (t < 18.2) this.shot(v3(0.2, 1.7, 1.4), v3(0.6, 1.8, 0.9), sm(15.6, 18.2, t), v3(3.6, 2.3, -4.9), v3(3.8, 2.4, -4.9));
      else if (t < 21) this.shot(v3(4.2, 2.3, 2.6), v3(3.7, 2.0, 2.1), sm(18.2, 21, t), v3(1.5, 0.9, -0.6), v3(1.5, 1.0, -0.4));
      else if (t < 24.6) { const k = sm(21, 24.6, t); cam.position.set(B.lerp(3.0, 2.6, k), B.lerp(0.5, 0.7, k), B.lerp(3.4, 2.6, k)); cam.lookAt(1.5, 1.15, -0.35); }
      else this.shot(v3(2.6, 2.4, 4.4), v3(4.0, 2.0, 4.0), sm(24.6, 28.5, t), v3(sp.x, 1.0, sp.z), v3(sp.x, 1.0, sp.z));
      this.bubble.update(rdt, V.copy(p.pos).setY(p.root.position.y + 2.25), cam, G.W, G.H);
    },
  });

})();
