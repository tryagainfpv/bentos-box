// ============================================================
//  BENTO — Squish: model, Bento Box Backpack, squash & stretch, controller, dual-chopstick combat
// ============================================================
(function () {
  const T = THREE;
  const V = new T.Vector3(), V2 = new T.Vector3();

  // Every attack: dmg, reach, arc (radians, in front), timing (s), forward lunge, knockback, hitstop, cancel point
  const ATK = {
    c1: { name: 'Swipe', fx: 'h', dir: 1, dmg: 9, range: 2.7, arc: 2.7, dur: 0.24, hitAt: 0.07, lunge: 5.5, knock: 3.5, stop: 0.045 },
    c2: { name: 'Backhand', fx: 'h', dir: -1, dmg: 9, range: 2.7, arc: 2.7, dur: 0.24, hitAt: 0.07, lunge: 5.5, knock: 3.5, stop: 0.045 },
    c3: { name: 'Twin Chop', fx: 'v', dmg: 12, range: 2.9, arc: 1.9, dur: 0.28, hitAt: 0.1, lunge: 6.5, knock: 5, stop: 0.06 },
    c4: { name: 'Rising Cross', fx: 'x', dmg: 13, range: 2.9, arc: 2.5, dur: 0.3, hitAt: 0.1, lunge: 6, knock: 6, stop: 0.06 },
    c5: { name: 'Chopstick Cyclone', fx: 'spin', dmg: 22, range: 3.4, arc: 7, dur: 0.44, hitAt: 0.16, lunge: 3, knock: 12, stop: 0.1, fin: true },
    dash: { name: 'Dash Strike', fx: 'thrust', dmg: 16, range: 2.0, arc: 7, dur: 0.24, hitAt: 0, lunge: 0, knock: 9, stop: 0.05 },
    twirl: { name: 'Air Twirl', fx: 'twirl', dmg: 12, range: 2.9, arc: 7, dur: 0.3, hitAt: 0.09, lunge: 0, knock: 6, stop: 0.05, air: true },
    dive: { name: 'Dive Slam', fx: 'slam', dmg: 22, range: 3.6, arc: 7, dur: 0.2, hitAt: 0, lunge: 0, knock: 12, stop: 0.1, fin: true },
    counter: { name: 'Counter', fx: 'x', dmg: 30, range: 3.1, arc: 2.8, dur: 0.3, hitAt: 0.07, lunge: 8, knock: 13, stop: 0.12, fin: true },
  };
  const CHAIN = ['c1', 'c2', 'c3', 'c4', 'c5'];
  B.ATK = ATK; B.CHAIN = CHAIN; B.COMBO = CHAIN.map((k) => ATK[k]);

  function sakuraTex() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#f4a6bc'; x.fillRect(0, 0, 256, 256);
    const flower = (cx, cy, r, col) => { x.fillStyle = col; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.75, r * 0.5, a, 0, 7); x.fill(); } x.fillStyle = '#e0607a'; x.beginPath(); x.arc(cx, cy, r * 0.35, 0, 7); x.fill(); };
    for (let i = 0; i < 16; i++) flower((i * 67) % 256, (i * 113) % 256, 9 + (i % 3) * 3, i % 2 ? '#ffe0ea' : '#fff3f6');
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 1.5); t.colorSpace = T.SRGBColorSpace; return t;
  }

  class Squish {
    constructor(scene) {
      this.scene = scene; this.pos = new T.Vector3(); this.vel = new T.Vector3(); this.yaw = 0; this.vy = 0; this.onGround = true;
      this.hp = 100; this.maxHp = 100; this.state = 'move'; this.st = 0; this.combo = 0; this.chain = -1; this.atk = ATK.c1; this.clickBuf = 0; this.dashGrace = 0; this.comboWin = 0; this.queued = false; this.hitDone = false;
      this.dashCharges = 1; this.dashT = 0; this.dashRe = 0; this.iframes = 0; this.shield = 0; this.sinceHurt = 9; this.relightP = 0;
      this.sq = { y: 1, v: 0 }; this.stretch = 1; this.phase = 0; this.tilt = 0; this.blinkT = 2; this.aim = new T.Vector3(0, 0, 1);
      this.slots = []; this.build(); scene.add(this.root);
    }
    // ---------------- model ----------------
    build() {
      const root = (this.root = new T.Group()), rig = (this.rig = new T.Group()); root.add(rig);
      const kim = B.toon(0xffffff, { map: sakuraTex() }), cream = 0xf2d4a8, pink = 0xf28aa8;
      const torso = (this.torso = new T.Group()); rig.add(torso);
      B.part(new T.CylinderGeometry(0.42, 0.54, 0.58, 16), 0, { mat: kim, y: 0.33, parent: torso, outline: 0.04 });
      B.part(new T.SphereGeometry(0.5, 18, 14), 0, { mat: kim, y: 0.62, sx: 1.02, sy: 0.82, sz: 0.94, parent: torso, outline: 0.04 });
      B.part(new T.CylinderGeometry(0.545, 0.56, 0.07, 16), 0xe06a8a, { y: 0.06, parent: torso, outline: 0 });
      B.part(new T.TorusGeometry(0.47, 0.065, 6, 22), 0xc8a060, { y: 0.55, rx: Math.PI / 2, parent: torso, outline: 0.02 });
      [-1, 1].forEach((s) => B.part(new T.SphereGeometry(0.07, 6, 5), 0xc8a060, { x: s * 0.08, y: 0.55, z: 0.47, sx: 1.4, parent: torso, outline: 0.015 }));
      [-1, 1].forEach((s) => B.part(new T.CylinderGeometry(0.025, 0.02, 0.28, 4), 0xc8a060, { x: s * 0.07, y: 0.4, z: 0.49, rz: s * 0.2, parent: torso, outline: 0.01 }));
      [-1, 1].forEach((s) => B.part(new T.BoxGeometry(0.07, 0.36, 0.04), 0xfff0f4, { x: s * 0.07, y: 0.8, z: 0.4, rz: s * 0.55, rx: -0.35, parent: torso, outline: 0.012 }));
      // feet
      this.feet = [-1, 1].map((s) => B.part(new T.SphereGeometry(0.15, 10, 8), cream, { x: s * 0.22, y: 0.07, z: 0.12, sx: 0.95, sy: 0.6, sz: 1.3, parent: rig, outline: 0.025 }));
      // head
      const head = (this.head = new T.Group()); head.position.y = 1.13; rig.add(head);
      B.part(new T.SphereGeometry(0.5, 20, 16), cream, { sx: 1.14, sy: 0.93, sz: 1.0, parent: head, outline: 0.045 });
      B.part(new T.SphereGeometry(0.2, 12, 10), 0xfff4e4, { y: -0.14, z: 0.38, sx: 1.4, sy: 0.75, sz: 0.65, parent: head, outline: 0 });
      [-0.12, 0, 0.12].forEach((x, i) => B.part(new T.BoxGeometry(0.06, 0.02, 0.22), 0xd8945a, { x, y: 0.45, z: 0.12, rx: 0.3, rz: x * 0.6, sy: 1, parent: head, outline: 0 }));
      this.ears = [-1, 1].map((s) => { const e = new T.Group(); e.position.set(s * 0.33, 0.34, 0); e.rotation.z = -s * 0.32; head.add(e);
        B.part(new T.ConeGeometry(0.18, 0.34, 8), cream, { y: 0.14, parent: e, outline: 0.03 }); B.part(new T.ConeGeometry(0.1, 0.22, 8), 0xf7a0b4, { y: 0.11, z: 0.07, parent: e, outline: 0 }); return e; });
      this.eyes = [-1, 1].map((s) => { const e = new T.Group(); e.position.set(s * 0.19, 0.0, 0.445); e.rotation.y = s * 0.28; head.add(e);
        const m = new T.Mesh(new T.SphereGeometry(0.088, 12, 10), B.basic(0x1a1016)); m.scale.set(1, 1.22, 0.5); e.add(m);
        const h1 = new T.Mesh(new T.SphereGeometry(0.03, 6, 5), B.basic(0xffffff)); h1.position.set(-0.025, 0.04, 0.04); e.add(h1);
        const h2 = new T.Mesh(new T.SphereGeometry(0.014, 5, 4), B.basic(0xffffff)); h2.position.set(0.025, -0.035, 0.04); e.add(h2); return e; });
      const nose = new T.Mesh(new T.ConeGeometry(0.04, 0.035, 3), B.basic(0xf27a90)); nose.rotation.set(Math.PI / 2, 0, Math.PI); nose.position.set(0, -0.09, 0.53); head.add(nose);
      [-1, 1].forEach((s) => { const m = new T.Mesh(new T.TorusGeometry(0.035, 0.01, 4, 10, Math.PI), B.basic(0x3a1a1a)); m.position.set(s * 0.035, -0.14, 0.52); m.rotation.z = Math.PI; head.add(m);
        const bl = new T.Mesh(new T.CircleGeometry(0.075, 14), B.basic(0xff8aa4, { transparent: true, opacity: 0.6 })); bl.position.set(s * 0.33, -0.11, 0.4); bl.rotation.y = s * 0.6; bl.scale.y = 0.62; head.add(bl);
        for (let k = 0; k < 3; k++) { const w = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.32, 3), B.basic(0x5a4040)); w.position.set(s * 0.5, -0.1 + (k - 1) * 0.05, 0.32); w.rotation.set(0, 0, Math.PI / 2 + s * (k - 1) * 0.15); head.add(w); } });
      // bow
      const bow = new T.Group(); bow.position.set(-0.3, 0.43, 0.1); bow.rotation.set(0.2, 0.3, 0.3); head.add(bow);
      [-1, 1].forEach((s) => B.part(new T.SphereGeometry(0.14, 10, 8), 0xff5a8a, { x: s * 0.15, sx: 1.2, sy: 0.85, sz: 0.5, rz: s * 0.3, parent: bow, outline: 0.025 }));
      B.part(new T.SphereGeometry(0.07, 8, 6), 0xe0306a, { parent: bow, outline: 0.02 });
      // arms + chopsticks
      this.arms = [-1, 1].map((s) => {
        const sh = new T.Group(); sh.rotation.order = 'YXZ'; sh.position.set(s * 0.43, 0.8, 0.02); torso.add(sh);
        B.part(new T.CylinderGeometry(0.13, 0.24, 0.44, 10), 0, { mat: kim, y: -0.2, parent: sh, outline: 0.03 });
        B.part(new T.CylinderGeometry(0.245, 0.245, 0.04, 10), 0xe06a8a, { y: -0.42, parent: sh, outline: 0 });
        const paw = new T.Group(); paw.position.y = -0.44; sh.add(paw);
        B.part(new T.SphereGeometry(0.12, 10, 8), cream, { parent: paw, outline: 0.025 });
        const stick = new T.Group(); stick.rotation.x = Math.PI - 0.4; paw.add(stick);
        B.part(new T.CylinderGeometry(0.022, 0.036, 1.2, 6), 0x8a2620, { y: 0.48, parent: stick, outline: 0.015 });
        B.part(new T.CylinderGeometry(0.038, 0.038, 0.08, 6), 0xd8a840, { y: 0.0, parent: stick, outline: 0 });
        const tip = B.glow(0xfff0b0, 0.5, 0); tip.position.y = 1.05; stick.add(tip);
        return { sh, paw, stick, tip, s };
      });
      // tail
      let par = rig, tail = []; const tb = new T.Group(); tb.position.set(0, 0.25, -0.45); tb.rotation.x = -0.9; rig.add(tb); par = tb;
      for (let i = 0; i < 6; i++) { const seg = new T.Group(); seg.position.y = i ? 0.13 : 0; par.add(seg); B.part(new T.SphereGeometry(0.085 - i * 0.004, 8, 6), i > 3 ? 0xd8945a : cream, { y: 0.07, sy: 1.3, parent: seg, outline: 0.02 }); tail.push(seg); par = seg; }
      this.tail = tail;
      this.buildPack();
      // shield bubble
      this.bubble = new T.Mesh(new T.IcosahedronGeometry(1.6, 2), new T.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0.0, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
      this.bubble.position.y = 0.9; this.bubble.visible = false; root.add(this.bubble);
      this.guardGlow = B.glow(0xbfe0ff, 2.4, 0); this.guardGlow.position.set(0, 0.9, 0.6); root.add(this.guardGlow);
      root.traverse((o) => { if (o.isMesh && !o.userData.outline && o.material.isMeshToonMaterial) o.castShadow = true; });
      B.warm(root, 0.32);
    }
    buildPack() {
      const pk = (this.pack = new T.Group()); pk.position.set(0, 0.86, -0.74); this.torso.add(pk);
      const W = 0.98, H = 0.96, D = 0.56, wood = 0x8a5a2e, red = 0xb0302a, e = 0.055;
      const edge = (w, h, d, x, y, z, c = wood) => B.part(new T.BoxGeometry(w, h, d), c, { x, y, z, parent: pk, outline: 0.012 });
      [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => edge(e, H, e, sx * W / 2, 0, sz * D / 2)));
      [-1, 1].forEach((sy) => { [-1, 1].forEach((sz) => edge(W, e, e, 0, sy * H / 2, sz * D / 2)); [-1, 1].forEach((sx) => edge(e, e, D, sx * W / 2, sy * H / 2, 0)); });
      edge(W, 0.04, D, 0, -H / 2 + 0.02, 0, 0x6a4424);
      // 3×3 compartments: two shelves and two dividers
      [-1, 1].forEach((k) => { edge(W, 0.03, D, 0, k * H / 6, 0, 0x6a4424); edge(0.03, H, D, k * W / 6, 0, 0, 0x6a4424); });
      edge(W, H, 0.04, 0, 0, D / 2 - 0.02, 0x7a4c26);
      [-1, 1].forEach((sx) => [-1, 1].forEach((sy) => edge(0.1, 0.1, 0.1, sx * W / 2, sy * H / 2, -D / 2, red)));
      const glass = new T.MeshBasicMaterial({ color: 0xcdeeff, transparent: true, opacity: 0.14, depthWrite: false, side: T.DoubleSide });
      const gp = (w, h, x, y, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), glass); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 3; pk.add(m); };
      gp(W, H, 0, 0, -D / 2, 0); gp(D, H, -W / 2, 0, 0, Math.PI / 2); gp(D, H, W / 2, 0, 0, Math.PI / 2);
      [[-0.25, 0.1], [0.2, -0.2]].forEach(([x, y]) => { const g = new T.Mesh(new T.PlaneGeometry(0.03, 0.5), B.basic(0xffffff, { transparent: true, opacity: 0.4 })); g.position.set(x, y, -D / 2 - 0.01); g.rotation.z = 0.6; pk.add(g); });
      [-1, 1].forEach((s) => { B.part(new T.TorusGeometry(0.3, 0.04, 5, 12, Math.PI * 1.15), 0x6a4020, { x: s * 0.26, y: 0.05, z: 0.5, ry: Math.PI / 2, rz: 0.2, parent: pk, outline: 0.012 }); });
      // nine compartments in a 3×3 grid (row by row from the top-left, as seen from behind); each buddy sits on its shelf
      const sl = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) sl.push([(1 - c) * W / 3, H / 2 - (r + 1) * H / 3 + 0.03, -0.02, 0.22]);
      this.slots = sl.map(([x, y, z, s]) => { const g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = Math.PI; pk.add(g); return { g, def: null, m: null, s, ph: Math.random() * 6, jump: 0, base: y, bx: x, sel: 0 }; });
    }
    addToPack(def) {
      const slot = this.slots.find((s) => !s.def); if (!slot) return null;
      slot.def = def; slot.m = def.build(slot.g); B.warm(slot.g, 0.35); slot.g.traverse((o) => { if (o.isMesh) o.castShadow = false; }); slot.jump = 1.2; return slot;
    }
    setSlot(i, def) { const sl = this.slots[i]; if (!sl) return; while (sl.g.children.length) sl.g.remove(sl.g.children[0]); sl.def = def; sl.m = def.build(sl.g); B.warm(sl.g, 0.35); sl.g.traverse((o) => { if (o.isMesh) o.castShadow = false; }); sl.jump = 1.2; }
    clearPack() { for (const s of this.slots) { if (s.m) { while (s.g.children.length) s.g.remove(s.g.children[0]); } s.def = s.m = null; } }
    packWorld(out) { return this.pack.getWorldPosition(out); }
    forward(out = new T.Vector3()) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }

    // ---------------- actions ----------------
    startDash(dir, speed, dur, skill) { this.state = 'dash'; this.st = 0; this.dashDur = dur; this.dashSpeed = speed; this.dashDir = dir.clone().normalize(); this.iframes = Math.max(this.iframes, dur + 0.08); this.yaw = Math.atan2(dir.x, dir.z); this.skillDash = !!skill; B.audio.play(skill ? 'swishBig' : 'dash'); }
    heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); B.fx.text(this.pos.clone().setY(this.pos.y + 2.2), '+' + Math.round(n), 'heal'); }
    // returns 'parry' | 'block' | 'hit' | 'immune'
    receiveHit(dmg, from, G) {
      if (this.state === 'dead') return 'immune';
      if (this.shield > 0) { B.fx.spark(this.pos.clone().setY(this.pos.y + 1), 0xffd060, 8, 5); return 'shield'; }
      if (this.state === 'parry' && this.st < G.mods.parryWin) return 'parry';
      if (this.iframes > 0) return 'immune';
      V.subVectors(this.pos, from).setY(0).normalize();
      if (this.state === 'guard') { dmg *= 0.3; this.vel.addScaledVector(V, 5); this.sq.v -= 3; B.fx.spark(this.pos.clone().addScaledVector(V, -0.6).setY(this.pos.y + 1), 0xbfe0ff, 8, 4); B.audio.play('hit'); this.hp -= dmg; this.sinceHurt = 0; this.check(G); return 'block'; }
      G.hc = 0; G.hcT = 0;
      this.hp -= dmg; this.sinceHurt = 0; this.iframes = 0.7; this.vel.addScaledVector(V, 11); this.vy = 4; this.onGround = false;
      this.state = 'hurt'; this.st = 0; this.sq.v -= 7; this.tilt = -0.5;
      B.fx.text(this.pos.clone().setY(this.pos.y + 2), '-' + Math.round(dmg), 'hurt'); B.fx.shake(0.35); B.input.rumble(0.8, 0.5, 220); B.audio.play('hurt'); G.hurtFlash = 0.25;
      this.check(G); return 'hit';
    }
    check(G) { if (this.hp <= 0) { this.hp = 0; this.state = 'dead'; this.st = 0; G.onPlayerDeath(); } }

    // ---------------- update ----------------
    update(dt, G) {
      const I = B.input, mods = G.mods; this.st += dt; this.sinceHurt += dt;
      this.iframes = Math.max(0, this.iframes - dt); this.shield = Math.max(0, this.shield - dt); this.comboWin = Math.max(0, this.comboWin - dt); this.dashGrace = Math.max(0, (this.dashGrace || 0) - dt);
      if (mods.regen && this.sinceHurt > 3 && this.state !== 'dead') this.hp = Math.min(this.maxHp, this.hp + mods.regen * dt);
      // [powers] Vine Grapple: while hauled along the vine nothing else moves Bento
      if (this.state === 'grapple') { this.updateGrapple(dt, G); this.animate(dt, G, false); return; }
      if (this.dashCharges < mods.dashCharges) { this.dashRe += dt; if (this.dashRe >= 0.7 / mods.dashRe) { this.dashRe = 0; this.dashCharges++; } } else this.dashRe = 0;
      // move input (camera relative)
      const cy = G.cam.yaw, fx = -Math.sin(cy), fz = -Math.cos(cy), rx = Math.cos(cy), rz = -Math.sin(cy);
      let ix = 0, iz = 0; if (G.inputOK) { if (I.down('KeyW') || I.down('ArrowUp')) iz += 1; if (I.down('KeyS') || I.down('ArrowDown')) iz -= 1; if (I.down('KeyD') || I.down('ArrowRight')) ix += 1; if (I.down('KeyA') || I.down('ArrowLeft')) ix -= 1; }
      const pd = I.pad; if (G.inputOK && (pd.lx || pd.ly)) { ix += pd.lx; iz -= pd.ly; }
      const mv = V2.set(fx * iz + rx * ix, 0, fz * iz + rz * ix); const mag = Math.min(1, mv.length()); const moving = mag > 0.12; if (moving) mv.normalize();
      this.moveMag = moving ? Math.max(0.45, mag) : 0;
      this.moveDir = moving ? mv.clone() : null;
      const ok = G.inputOK, click = ok && I.mouse.lp, dashKey = ok && !(G.noDashT > 0) && (I.hit('ShiftLeft') || I.hit('ShiftRight')), jumpKey = ok && I.hit('Space');
      if (click) this.clickBuf = 0.22; else this.clickBuf = Math.max(0, (this.clickBuf || 0) - dt);
      let s = this.state;

      // ---- cancels: dodge out of anything, jump / parry / run out of recovery ----
      const cancelable = s === 'attack' || s === 'twirl' || s === 'parry' || s === 'guard' || s === 'relight' || s === 'land' || s === 'dashAtk';
      if (cancelable && dashKey && this.dashCharges > 0 && this.onGround) { this.dodge(moving ? mv : this.forward()); s = this.state; }
      if (s === 'attack') {
        const A = this.atk, rec = this.st >= A.hitAt + 0.05;
        if (rec && jumpKey && this.onGround) { this.state = s = 'move'; this.comboWin = 0.5; }
        else if (rec && ok && I.mouse.rp) { this.state = s = 'move'; }
        else if (rec && moving && !this.clickBuf && this.st >= A.hitAt + 0.09) { this.state = s = 'move'; this.comboWin = 0.5; }
      }

      let speed = 7.6 * (G.speedMul || 1), face = null, accel = 16;
      if (G.glide && !this.onGround) { speed = 8.5; accel = 5; } // [powers] Glide
      if (this.swimming) { speed = 5; accel = 6; } // [powers] Dive
      if (s === 'dead') { this.vel.multiplyScalar(Math.exp(-6 * dt)); }
      else if (s === 'dash') {
        this.vel.copy(this.dashDir).multiplyScalar(this.dashSpeed); accel = 0;
        if (Math.random() < 0.9) B.fx.raw(true, V.copy(this.pos).setY(this.pos.y + 0.7 + Math.random() * 0.6), { color: this.skillDash ? 0x7aff6a : 0xffb0c8, size: 0.6, size1: 0, life: 0.35, alpha: 0.7 });
        if (click && !this.skillDash) { this.beginSpecial(G, 'dash'); }
        else if (this.st >= this.dashDur) { this.state = 'move'; this.vel.multiplyScalar(0.35); this.skillDash = false; this.dashGrace = 0.18; }
      } else if (s === 'dashAtk') {
        accel = 0; this.vel.copy(this.atkDir).multiplyScalar(17 * (1 - this.st / this.atk.dur) + 3);
        G.playerStrike(this.atk, this, this.hitSet);
        if (Math.random() < 0.9) B.fx.raw(true, V.copy(this.pos).setY(this.pos.y + 1), { color: 0xfff0c0, size: 0.5, size1: 0, life: 0.3 });
        if (this.st >= this.atk.dur) { this.state = 'move'; this.vel.multiplyScalar(0.3); this.comboWin = 0.5; this.chain = 1; }
      } else if (s === 'hurt') { accel = 3; speed = 0; if (this.st > 0.3) this.state = 'move'; }
      else if (s === 'attack') {
        const A = this.atk; speed = 0; face = this.atkDir;
        if (!this.hitDone && this.st >= A.hitAt) { this.hitDone = true; this.landed = G.playerStrike(A, this) > 0; this.strikeFx(A); }
        if (this.st < A.hitAt + 0.04) this.vel.addScaledVector(this.atkDir, A.lunge * dt * 10);
        // fast chaining: the next click fires as soon as this swing has connected
        if (this.clickBuf && this.hitDone && this.st >= A.hitAt + 0.035) this.beginAttack(G, this.chainNext());
        else if (this.st >= A.dur) { this.state = 'move'; this.comboWin = 0.55; }
      } else if (s === 'twirl') {
        speed = 4; this.vy = Math.max(this.vy, this.st < 0.2 ? 1.5 : this.vy);
        if (!this.hitDone && this.st >= this.atk.hitAt) { this.hitDone = true; G.playerStrike(this.atk, this); this.strikeFx(this.atk); }
        if (this.st >= this.atk.dur) this.state = 'move';
      } else if (s === 'dive') {
        accel = 0; this.vel.copy(this.atkDir).multiplyScalar(5); this.vy = -26;
      } else if (s === 'land') { speed = 0; if (this.st > 0.2) { this.state = 'move'; this.comboWin = 0.5; } }
      else if (s === 'parry') { speed = 1; if (this.st > mods.parryWin + 0.1) { this.state = I.mouse.r ? 'guard' : 'move'; this.st = 0; } }
      else if (s === 'guard') { speed = 2.6; face = moving ? mv : null; if (!I.mouse.r) this.state = 'move'; }
      else if (s === 'relight') { speed = 0; face = this.relightDir; if (!G.relightTarget || !I.down('KeyE')) { this.state = 'move'; this.relightP = 0; } }

      s = this.state;
      if (s === 'move' && ok) {
        if (this.clickBuf) {
          this.clickBuf = 0;
          if (!this.onGround) { /* no air attacks for now: the twirl's lift worked as an accidental double jump */ }
          else if (G.counterT > 0) this.beginSpecial(G, 'counter');
          else if (this.dashGrace > 0) this.beginSpecial(G, 'dash');
          else this.beginAttack(G, this.comboWin > 0 ? this.chainNext() : 0);
        } else if (I.mouse.rp) { this.state = 'parry'; this.st = 0; B.audio.play('swish'); }
        else if (dashKey && this.dashCharges > 0 && this.onGround && !this.swimming) this.dodge(moving ? mv : this.forward());
      } else if (s === 'twirl' && this.clickBuf && this.st > 0.12 && !this.airDive) { this.clickBuf = 0; this.beginSpecial(G, 'dive'); }
      if (jumpKey && this.swimming && (this.state === 'move' || this.state === 'guard')) { this.vy = 13; this.leapT = 0.5; this.swimming = false; this.sq.v += 7; B.audio.play('jump'); B.fx.burst(V.copy(this.pos).setY(this.pos.y + 1.5), 0xbfe8ff, 16, 4, 0.3, 0.5); }
      else if (jumpKey && this.onGround && this.onRamp && !(G.speedT > 0)) { this.sq.v -= 3; if (G.say) G.say('ramp', 'Too slippery to jump here…'); }
      else if (jumpKey && this.onGround && (this.state === 'move' || this.state === 'guard')) { this.vy = 10; this.onGround = false; this.sq.v += 7; this.airTwirl = this.airDive = false; this.dj = false; B.audio.play('jump'); this.state = 'move'; }
      s = this.state;
      if (s === 'move' || s === 'guard' || s === 'parry' || s === 'relight' || s === 'twirl' || s === 'land' || (s === 'attack')) {
        if (s === 'attack') this.vel.multiplyScalar(Math.exp(-9 * dt));
        else { const tv = moving ? mv.clone().multiplyScalar(speed * this.moveMag) : new T.Vector3(); this.vel.x = B.damp(this.vel.x, tv.x, accel, dt); this.vel.z = B.damp(this.vel.z, tv.z, accel, dt); }
        if (!face && moving && s !== 'parry') face = mv;
      } else if (s === 'hurt') this.vel.multiplyScalar(Math.exp(-5 * dt));
      if (face) this.yaw = B.dampAngle(this.yaw, Math.atan2(face.x, face.z), s === 'attack' ? 40 : 16, dt);

      // integrate + collide
      (this.prevPos || (this.prevPos = new T.Vector3())).copy(this.pos); // [playtest] frame-start position (boulder squeeze guard)
      { const n = Math.max(1, Math.min(8, Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / 0.3))); // [playtest] substep fast moves: a dodge/dash at 30 fps tunnelled through thin walls (gates, slabs)
        for (let k = 0; k < n; k++) { this.pos.x += this.vel.x * dt / n; this.pos.z += this.vel.z * dt / n; G.world.collide(this.pos, G.shrinkT > 0 ? 0.3 : 0.55, true); } }
      let gy = G.world.groundAt(this.pos.x, this.pos.z, this.pos.y);
      // [powers] rush ramps are ground too; standing on one without Wasabi Rush slides you back down
      const rp = G.rampAt ? G.rampAt(this.pos.x, this.pos.z, this.pos.y) : null; if (rp && rp.y >= gy) gy = rp.y;
      this.leapT = Math.max(0, (this.leapT || 0) - dt);
      const sw = G.swimAt && !this.leapT ? G.swimAt(this.pos) : null; // deep water while Dive is on
      if (sw && this.pos.y < sw.y - 0.3) {
        this.swimming = true; this.onGround = false; this.dj = false; if (this.state === 'dash') this.state = 'move';
        this.vy = 0; this.pos.y = Math.max(gy + 0.2, B.damp(this.pos.y, sw.y - 1.75, 5, dt));
        if (Math.random() < dt * 6) B.fx.mote(V.copy(this.pos).setY(sw.y), 0xd8f4ff, 0.22, 0.6, 0.6);
      } else {
        this.swimming = false;
        let g = this.state === 'twirl' ? 10 : 28;
        this.vy -= g * dt;
        if (G.glide && !this.onGround) { // [powers] Glide: sink slowly; a thermal lifts you while you glide
          const th = G.thermalAt ? G.thermalAt(this.pos) : null;
          if (th) { this.vy = Math.min(5, this.vy + 40 * dt); if (this.pos.y > th.top) this.vy = Math.min(this.vy, (th.top - this.pos.y) * 3); }
          else this.vy = Math.max(this.vy, -0.8);
        }
        this.pos.y += this.vy * dt;
      }
      // [powers] low rock ceilings: you can't jump through them
      const ceil = G.ceilAt ? G.ceilAt(this.pos.x, this.pos.z, this.pos.y) : null;
      if (ceil !== null) { const H = G.shrinkT > 0 ? 0.8 : 1.5; if (this.pos.y + H > ceil) { this.pos.y = Math.max(gy, ceil - H); this.vy = Math.min(this.vy, 0); } }
      if (this.pos.y <= gy) {
        if (!this.onGround && this.vy < -4) { this.sq.v -= Math.min(10, -this.vy * 0.8); B.fx.smoke(V.copy(this.pos).setY(gy + 0.1), 6, 0x8a7a64, 0.5, 0.8, 0.35); B.audio.play('land'); }
        this.pos.y = gy; this.vy = 0; this.dj = false; if (G.glide) G.toggleGlide(false, true);
        if (!this.onGround && this.state === 'dive') { this.state = 'land'; this.st = 0; this.atk = ATK.dive; G.playerStrike(ATK.dive, this); this.strikeFx(ATK.dive); }
        if (!this.onGround && this.state === 'twirl') this.state = 'move';
        this.onGround = true;
      } else if (this.pos.y > gy + 0.45 && this.onGround) { this.onGround = false; this.dj = false; } // walked off a ledge
      this.plat = this.onGround ? (rp && rp.y >= gy - 1e-3 ? rp.b : G.world.lastPlat) : null;
      // [powers] on a rush ramp: slide back down unless Wasabi Rush is on (and dodges can't climb it either)
      this.onRamp = !!(rp && this.onGround && this.pos.y - rp.y < 0.6 && this.pos.y - rp.y > -0.05); // [playtest] was |dy|<0.05: the slide left Bento a hair above the slope next frame, so jump-spam climbed ramps
      if (this.onRamp && !(G.speedT > 0)) {
        if (this.state === 'dash') { this.state = 'move'; this.vel.multiplyScalar(0.1); }
        this.pos.x += rp.dx * 10 * dt; this.pos.z += rp.dz * 10 * dt;
        if (Math.random() < dt * 20) B.fx.smoke(V.copy(this.pos).setY(this.pos.y + 0.1), 1, 0xb8e070, 0.4, 0.4, 0.4);
      }
      this.animate(dt, G, moving);
    }
    chainNext() { return (this.chain + 1) % CHAIN.length; }
    // [powers] Vine Grapple: hauled along a curve that swings up past the ring, then dropped onto the ledge
    startGrapple(to, ring) {
      const a = this.pos.clone(), d = a.distanceTo(to);
      this.state = 'grapple'; this.st = 0; this.vel.set(0, 0, 0); this.vy = 0; this.onGround = false; this.swimming = false; this.dj = false;
      this.gr = { a, b: to.clone(), c: ring.clone().setY(Math.max(ring.y, to.y) + 1.2), dur: B.clamp(d / 15, 0.5, 1.1), wait: 0.18 };
      this.iframes = Math.max(this.iframes, this.gr.dur + 0.4); this.yaw = Math.atan2(to.x - a.x, to.z - a.z);
    }
    updateGrapple(dt, G) {
      const g = this.gr; if (!g) { this.state = 'move'; return; }
      if (this.st < g.wait) return; // the vine flies out first
      const k = Math.min(1, (this.st - g.wait) / g.dur), u = B.smooth(k), w = 1 - u;
      this.pos.set(w * w * g.a.x + 2 * u * w * g.c.x + u * u * g.b.x, w * w * g.a.y + 2 * u * w * g.c.y + u * u * g.b.y, w * w * g.a.z + 2 * u * w * g.c.z + u * u * g.b.z);
      if (Math.random() < 0.6) B.fx.raw(false, V.copy(this.pos).setY(this.pos.y + 0.8), { color: 0x7ad04a, size: 0.3, size1: 0, life: 0.4, vy: -1 });
      if (k >= 1) { this.pos.copy(g.b).setY(g.b.y + 0.05); this.state = 'move'; this.vy = 0; this.gr = null; this.sq.v -= 5; B.audio.play('land'); }
    }
    dodge(dir) { this.dashCharges--; this.startDash(dir, 30, 0.26); this.sq.v += 2; this.state = 'dash'; }
    beginAttack(G, idx) {
      this.chain = idx; const A = (this.atk = ATK[CHAIN[idx]]);
      this.state = 'attack'; this.st = 0; this.hitDone = false; this.landed = false; this.clickBuf = 0;
      // attacks go where Squish faces — or where you're steering right now
      if (this.moveDir) this.yaw = Math.atan2(this.moveDir.x, this.moveDir.z);
      this.atkDir = this.forward(); this.sq.v += A.fin ? 5 : 2.5;
      this.combo = Math.min(idx, 3); B.audio.play(A.fin ? 'swishBig' : 'swish');
    }
    beginSpecial(G, key) {
      const A = (this.atk = ATK[key]); this.st = 0; this.hitDone = false; this.clickBuf = 0;
      if (this.moveDir) this.yaw = Math.atan2(this.moveDir.x, this.moveDir.z);
      this.atkDir = this.forward();
      if (key === 'dash') { this.state = 'dashAtk'; this.hitSet = new Set(); this.iframes = Math.max(this.iframes, 0.26); this.skillDash = false; B.audio.play('swishBig'); this.strikeFx(A); }
      else if (key === 'twirl') { this.state = 'twirl'; this.airTwirl = true; this.vy = Math.max(this.vy, 4.5); B.audio.play('swishBig'); }
      else if (key === 'dive') { this.state = 'dive'; this.airDive = true; this.airTwirl = true; this.iframes = Math.max(this.iframes, 0.4); B.audio.play('dash'); this.sq.v += 5; }
      else if (key === 'counter') { this.state = 'attack'; G.counterT = 0; this.landed = false; this.chain = 3; this.sq.v += 5; B.audio.play('swishBig'); }
    }
    // visual slash ribbons for each move
    strikeFx(A) {
      const f = this.forward(new T.Vector3()), up = new T.Vector3(0, 1, 0), right = new T.Vector3(-f.z, 0, f.x), left = right.clone().negate();
      const c = this.pos.clone(); c.y += 1.0; const fwd = c.clone().addScaledVector(f, 0.3), FX = B.fx;
      switch (A.fx) {
        case 'h': FX.arc(fwd, f, A.dir > 0 ? left : right, A.range, 0xfff0c8, A.arc, 0.2); break;
        case 'v': { const t = fwd.clone(); t.y += 0.1; FX.arc(t, f, up.clone().negate(), A.range * 0.9, 0xffe0f0, A.arc + 0.6, 0.2); FX.arc(t.addScaledVector(right, 0.25), f, up.clone().negate(), A.range * 0.8, 0xfff0c8, A.arc + 0.4, 0.2); break; }
        case 'x': { const b1 = up.clone().multiplyScalar(0.75).addScaledVector(right, 0.66).normalize(), b2 = up.clone().multiplyScalar(0.75).addScaledVector(left, 0.66).normalize();
          FX.arc(fwd, f, b1, A.range, A.fin ? 0xffd86a : 0xffc8e0, A.arc, 0.22); FX.arc(fwd, f, b2, A.range, A.fin ? 0xffd86a : 0xfff0c8, A.arc, 0.22); break; }
        case 'spin': FX.arc(c, f, left, A.range, 0xffe6a0, Math.PI * 1.97, 0.3); FX.arc(c.clone().setY(c.y + 0.25), f.clone().negate(), right, A.range * 0.85, 0xfff4d8, Math.PI * 1.97, 0.3); FX.ring(this.pos, 0xffd890, A.range + 0.4, 0.35); break;
        case 'twirl': FX.arc(c, f, left, A.range, 0xffb0d0, Math.PI * 1.97, 0.26); break;
        case 'thrust': FX.arc(c.clone().addScaledVector(f, -1.2), f, left, 2.6, 0xfff0c0, 0.5, 0.25, 0.85); FX.arc(c.clone().addScaledVector(f, -1.2), f, right, 2.6, 0xffc8e0, 0.5, 0.25, 0.85); break;
        case 'slam': FX.ring(this.pos, 0xffe080, A.range + 1, 0.4, 0.4); FX.ring(this.pos, 0xffffff, A.range * 0.6, 0.25, 0.2); FX.burst(V.copy(this.pos).setY(this.pos.y + 0.3), 0xffd080, 26, 10, 0.32, 0.5); FX.smoke(V.copy(this.pos).setY(this.pos.y + 0.2), 14, 0x8a7a64, 0.9, 2.5, 0.5); FX.shake(0.5); B.audio.play('heavy'); break;
      }
    }

    // ---------------- animation ----------------
    animate(dt, G, moving) {
      const sq = this.sq, rig = this.rig, s = this.state, t = G.time;
      sq.v += (-220 * (sq.y - 1) - 13 * sq.v) * dt; sq.y += sq.v * dt; sq.y = B.clamp(sq.y, 0.55, 1.5);
      const sp = Math.hypot(this.vel.x, this.vel.z);
      let bob = 0;
      if (this.onGround && moving && (s === 'move' || s === 'guard') && sp > 1) {
        const prev = Math.sin(this.phase); this.phase += dt * sp * 1.9; const now = Math.sin(this.phase);
        if (Math.sign(prev) !== Math.sign(now)) { sq.v -= 2.2; if (sp > 4) B.audio.play('step'); if (Math.random() < 0.4) B.fx.smoke(V.copy(this.pos).setY(this.pos.y + 0.1), 1, 0x7a6a54, 0.35, 0.3, 0.25); }
        bob = Math.abs(now) * 0.16;
      } else this.phase = 0;
      if (s === 'move' && !moving && this.onGround) sq.y += Math.sin(t * 2.6) * 0.72 * dt; // breathing (per second, so slow-mo stays calm)
      if (B.game && B.game.state === 'pick') { sq.y = B.lerp(sq.y, 1, 0.12); sq.v *= 0.85; }
      const dashing = s === 'dash' || s === 'dashAtk' || s === 'dive';
      this.stretch = B.damp(this.stretch, dashing ? 1.45 : 1, 20, dt);
      const sy = sq.y * (dashing ? 0.82 : 1), sxz = 1 / Math.sqrt(sy);
      rig.scale.set(sxz, sy, sxz * this.stretch);
      rig.position.y = bob + (this.onGround ? 0 : 0.05);
      this.tilt = B.damp(this.tilt, 0, 6, dt);
      const lean = s === 'move' ? Math.min(0.25, sp * 0.025) : s === 'attack' ? 0.15 : 0;
      this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;

      // arms
      const swing = Math.sin(this.phase) * Math.min(1, sp / 6);
      const pose = (arm, x, y, z, k = 18) => { arm.sh.rotation.x = B.damp(arm.sh.rotation.x, x, k, dt); arm.sh.rotation.y = B.damp(arm.sh.rotation.y, y, k, dt); arm.sh.rotation.z = B.damp(arm.sh.rotation.z, z, k, dt); };
      let tipA = 0, pitchAdd = 0; rig.rotation.y = 0; rig.rotation.z = 0;
      const [R, L] = this.arms; // arms[0] sits on Squish's right side
      const atkLike = s === 'attack' || s === 'twirl' || s === 'dashAtk' || s === 'dive' || s === 'land';
      if (atkLike) {
        const A = this.atk, hit = A.hitAt > 0 ? B.clamp(this.st / A.hitAt, 0, 1) : 1, e = B.smooth(hit), after = Math.max(0, this.st - A.hitAt);
        tipA = Math.max(0, 1 - after * 4);
        const sweep = B.smooth(B.clamp(this.st / (A.hitAt + 0.06), 0, 1));
        switch (A.fx) {
          case 'h': if (A.dir > 0) { pose(R, -1.45, B.lerp(-1.4, 1.0, sweep), 0, 60); pose(L, 0.3, 0, 0.5); rig.rotation.y = B.lerp(-0.45, 0.5, sweep); }
            else { pose(L, -1.45, B.lerp(1.4, -1.0, sweep), 0, 60); pose(R, 0.3, 0, -0.5); rig.rotation.y = B.lerp(0.45, -0.5, sweep); } break;
          case 'v': pose(R, B.lerp(-2.9, -0.6, sweep), 0.15, 0, 60); pose(L, B.lerp(-2.9, -0.6, sweep), -0.15, 0, 60); pitchAdd = B.lerp(-0.15, 0.25, sweep); break;
          case 'x': pose(R, B.lerp(-0.3, -2.5, sweep), B.lerp(0.6, -0.5, sweep), 0, 60); pose(L, B.lerp(-0.3, -2.5, sweep), B.lerp(-0.6, 0.5, sweep), 0, 60); break;
          case 'spin': pose(R, -1.5, -1.5, 0, 40); pose(L, -1.5, 1.5, 0, 40); rig.rotation.y = B.smooth(B.clamp((this.st - 0.03) / (A.dur * 0.7), 0, 1)) * Math.PI * 2; break;
          case 'twirl': pose(R, -1.5, -1.5, 0, 40); pose(L, -1.5, 1.5, 0, 40); rig.rotation.y = B.smooth(B.clamp(this.st / A.dur, 0, 1)) * Math.PI * 2; rig.rotation.z = Math.sin(this.st * 20) * 0.1; break;
          case 'thrust': pose(R, -1.55, 0.25, 0, 50); pose(L, -1.55, -0.25, 0, 50); pitchAdd = 0.35; tipA = 1; break;
          case 'slam': if (s === 'dive') { pose(R, -2.6, 0.2, 0, 40); pose(L, -2.6, -0.2, 0, 40); pitchAdd = 0.5; tipA = 1; } else { pose(R, -0.7, 0.3, 0, 30); pose(L, -0.7, -0.3, 0, 30); } break;
        }
      } else if (s === 'parry' || s === 'guard') { pose(R, -1.25, -0.55, 0, 30); pose(L, -1.25, 0.55, 0, 30); }
      else if (s === 'relight') { pose(R, -1.3 + Math.sin(t * 20) * 0.1, 0, 0); pose(L, -0.9, 0, 0); }
      else if (s === 'dash') { pose(R, 0.9, 0, 0.4); pose(L, 0.9, 0, -0.4); }
      else if (s === 'hurt') { pose(R, -0.5, 0, 1.2); pose(L, -0.5, 0, -1.2); }
      else if (s === 'dead') { pose(R, 0, 0, 1.4, 6); pose(L, 0, 0, -1.4, 6); }
      else if (!this.onGround) { pose(R, -0.4, 0, 1.0); pose(L, -0.4, 0, -1.0); }
      else { pose(R, swing * 0.8 - 0.25, 0, 0.2); pose(L, -swing * 0.8 - 0.25, 0, -0.2); }
      this.pitchX = B.damp(this.pitchX || 0, lean + this.tilt + pitchAdd + (this.onGround ? 0 : -this.vy * 0.012), 18, dt);
      if (this.flipT > 0) this.flipT = Math.max(0, this.flipT - dt);
      rig.rotation.x = this.pitchX + (this.flipT > 0 ? B.smooth(1 - this.flipT / 0.42) * Math.PI * 2 : 0);
      this.arms.forEach((a) => (a.tip.material.opacity = tipA * 0.9));
      this.feet.forEach((f, i) => { const ph = Math.sin(this.phase + i * Math.PI); f.position.z = 0.12 + ph * 0.18 * Math.min(1, sp / 5); f.position.y = 0.07 + Math.max(0, ph) * 0.08; });
      // head, ears, eyes, tail
      this.head.rotation.x = B.damp(this.head.rotation.x, s === 'hurt' ? -0.3 : -lean * 0.6, 10, dt);
      this.head.rotation.z = Math.sin(t * 1.3) * 0.04;
      this.ears.forEach((e, i) => (e.rotation.x = Math.sin(t * 3 + i) * 0.05 + (Math.sin(t * 0.7 + i * 2) > 0.97 ? 0.3 : 0) - sp * 0.02));
      this.blinkT -= dt; const closed = s === 'hurt' || s === 'dead' || this.blinkT < 0.1;
      if (this.blinkT < 0) this.blinkT = 2 + Math.random() * 3;
      this.eyes.forEach((e) => (e.scale.y = B.damp(e.scale.y, closed ? 0.12 : 1, 30, dt)));
      this.tail.forEach((seg, i) => { seg.rotation.x = Math.sin(t * 3 - i * 0.6) * 0.12 + (i ? 0.18 : 0); seg.rotation.z = Math.sin(t * 2.2 - i * 0.5) * 0.25 + Math.sin(this.phase) * 0.2; });
      // backpack riders
      for (const sl of this.slots) if (sl.m) {
        sl.ph += dt; sl.jump = Math.max(0, sl.jump - dt);
        // every motion stays inside the compartment: small hops, a wiggle when highlighted
        const hop = sl.jump > 0 ? Math.abs(Math.sin(sl.jump * 10)) * 0.07 : 0, hl = sl.sel;
        sl.g.position.y = sl.base + Math.abs(Math.sin(this.phase + sl.ph * 0.2)) * 0.015 + hop + hl * Math.abs(Math.sin(sl.ph * 6)) * 0.04;
        sl.g.rotation.y = Math.PI + Math.sin(sl.ph * 0.7) * 0.35 + hl * Math.sin(sl.ph * 5) * 0.35; sl.g.rotation.z = Math.sin(sl.ph * 1.3) * 0.06 + hl * Math.sin(sl.ph * 9) * 0.12;
        sl.g.scale.setScalar(sl.s * (1 + hl * (0.08 + Math.sin(sl.ph * 6) * 0.03)));
        const k = (sl.ph % 4) < 0.12 ? 0.15 : 1; sl.m.eyes.forEach((e) => (e.scale.y = k));
      }
      this.bubble.visible = this.shield > 0; if (this.shield > 0) { this.bubble.material.opacity = 0.15 + Math.sin(t * 8) * 0.05 + (this.shield < 1 ? Math.sin(t * 30) * 0.08 : 0); this.bubble.rotation.y += dt; }
      this.guardGlow.material.opacity = s === 'parry' ? 0.9 : s === 'guard' ? 0.35 : 0;
      this.root.visible = !(this.iframes > 0 && s !== 'dash' && B.game.state === 'playing' && Math.sin(t * 50) > 0.6);
    }
  }
  B.Squish = Squish;
})();
