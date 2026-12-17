// ============================================================
//  BENTO — Shades: smoky phantom enemies, AI, torch interaction, and the wave director
// ============================================================
(function () {
  const T = THREE;
  const V = new T.Vector3(), V2 = new T.Vector3();
  const KINDS = {
    wisp: { hp: 14, speed: 5.4, dmg: 6, scale: 0.72, range: 1.5, windup: 0.42, knockRes: 0, eye: 0xffffff, rim: 0x7a4ac0 },
    shade: { hp: 28, speed: 3.9, dmg: 10, scale: 1.0, range: 1.8, windup: 0.6, knockRes: 0, eye: 0xffffff, rim: 0x6a3aa0 },
    brute: { hp: 95, speed: 2.7, dmg: 20, scale: 1.6, range: 2.6, windup: 0.85, knockRes: 0.65, eye: 0xff7070, rim: 0xa03a5a },
    snuffer: { hp: 20, speed: 4.7, dmg: 7, scale: 0.85, range: 1.5, windup: 0.45, knockRes: 0, eye: 0x8ac8ff, rim: 0x3a6ac0, snuffer: true },
    thief: { hp: 20, speed: 6.0, dmg: 0, scale: 0.8, range: 1.3, windup: 0.4, knockRes: 0, eye: 0xffe070, rim: 0xc89a30, thief: true },
  };
  B.SHADE_KINDS = KINDS;
  const geo = { core: new T.SphereGeometry(0.55, 12, 9), head: new T.SphereGeometry(0.42, 12, 9), cone: new T.ConeGeometry(0.18, 1, 6), eye: new T.SphereGeometry(0.075, 8, 6), tail: new T.ConeGeometry(0.4, 1.2, 8) };

  class Shade {
    constructor(G, kind, x, z, opts = {}) {
      const K = (this.K = KINDS[kind]); this.kind = kind; this.G = G;
      this.hp = this.maxHp = K.hp * 1.3 * (opts.hpMul || 1); this.dmg = K.dmg * (opts.dmgMul || 1); this.lightT = 0; this.immT = 0; this.alive = true; this.dying = 0; this.spawnT = opts.instant ? 0 : 0.8;
      this.pos = new T.Vector3(x, G.world.heightAt(x, z), z); this.kv = new T.Vector3(); this.yaw = Math.random() * 6;
      this.state = 'idle'; this.st = 0; this.stunT = 0; this.rootT = 0; this.weak = 0; this.flash = 0; this.ph = Math.random() * 10; this.smokeT = 0;
      this.anchor = opts.anchor ? opts.anchor.clone() : this.pos.clone(); this.leash = opts.leash || 12; this.role = opts.role || 'guard'; this.lm = opts.lm || null;
      this.wander = this.pos.clone(); this.wanderT = 0; this.radius = 0.6 * K.scale; this.aggro = opts.aggro || 11;
      // model
      const root = (this.root = new T.Group()), body = (this.body = new T.Group()); root.add(body); root.scale.setScalar(K.scale);
      this.mat = new T.MeshBasicMaterial({ color: 0x1a0f2a, transparent: true, opacity: 0.86, depthWrite: true });
      this.rim = new T.MeshBasicMaterial({ color: K.rim, transparent: true, opacity: 0.4, side: T.BackSide, blending: T.AdditiveBlending, depthWrite: false });
      const blob = (g, x, y, z, sx, sy, sz, rim = 1.12, par = body) => { const m = new T.Mesh(g, this.mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); par.add(m); const r = new T.Mesh(g, this.rim); r.scale.setScalar(rim); m.add(r); return m; };
      const flat = (g, color, x, y, z, sx = 1, sy = 1, sz = 1, par = body) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); par.add(m); return m; };
      this.eyeMat = new T.MeshBasicMaterial({ color: K.eye, fog: false });
      const eyes = (y, z, gap = 0.16, sx = 1.3, sy = 0.75, tilt = 0.35) => [-1, 1].map((sd) => { const e = new T.Mesh(geo.eye, this.eyeMat); e.position.set(sd * gap, y, z); e.scale.set(sx, sy, 0.5); e.rotation.z = -sd * tilt; body.add(e); return e; });
      const arm = (sd, x, y, len = 1.15, thick = 0.9) => { const g = new T.Group(); g.position.set(sd * x, y, 0.1); body.add(g); const a = blob(geo.cone, 0, -0.45 * len, 0, thick, len, thick, 1.12, g); a.rotation.x = Math.PI; g.rotation.z = sd * 0.4; return g; };
      this.extras = [];
      if (kind === 'wisp') { // a teardrop flame with a flickering crown
        this.torso = blob(geo.core, 0, 0.1, 0, 0.95, 1.05, 0.95); this.headM = this.torso;
        this.tails = [blob(geo.tail, 0, -0.85, 0, 0.75, 1.5, 0.75, 1.1)]; this.tails[0].rotation.x = Math.PI;
        [-0.2, 0, 0.2].forEach((x, i) => { const c = blob(geo.cone, x, 0.72 + (i === 1 ? 0.12 : 0), 0, 0.9, 0.7 + (i === 1 ? 0.25 : 0), 0.9, 1.15); c.rotation.z = -x * 1.2; this.extras.push(c); });
        this.armsM = []; this.eyes = eyes(0.2, 0.45, 0.17, 1.5, 1.0, 0.15); this.eyeY = 0.2;
      } else if (kind === 'snuffer') { // slim hooded sneak carrying a lantern full of stolen fire
        this.torso = blob(geo.core, 0, 0, 0, 0.62, 1.55, 0.6);
        this.headM = blob(geo.head, 0, 0.98, 0.12, 0.8, 0.85, 0.85);
        const hood = blob(geo.tail, 0, 1.3, -0.02, 1.25, 0.85, 1.25, 1.08); this.extras.push(hood);
        const lip = new T.Mesh(new T.TorusGeometry(0.33, 0.05, 6, 16), new T.MeshBasicMaterial({ color: 0x2a4a8a })); lip.position.set(0, 0.98, 0.2); lip.rotation.x = 0.3; body.add(lip);
        this.tails = [blob(geo.tail, 0, -1.0, -0.05, 0.45, 1.5, 0.45, 1.1)]; this.tails[0].rotation.x = Math.PI;
        this.armsM = [arm(-1, 0.34, 0.45, 1.4, 0.6), arm(1, 0.34, 0.45, 1.4, 0.6)];
        this.eyes = eyes(0.98, 0.5, 0.12, 1.1, 0.55, 0.45); this.eyeY = 0.98;
        // the stolen-fire lantern hangs from the right claw
        const lan = (this.lan = new T.Group()); lan.position.set(0, -1.25, 0.15); this.armsM[1].add(lan);
        flat(new T.BoxGeometry(0.34, 0.05, 0.34), 0x1a1426, 0, 0.22, 0, 1, 1, 1, lan); flat(new T.BoxGeometry(0.34, 0.05, 0.34), 0x1a1426, 0, -0.2, 0, 1, 1, 1, lan);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => flat(new T.BoxGeometry(0.04, 0.42, 0.04), 0x1a1426, a * 0.15, 0, b * 0.15, 1, 1, 1, lan));
        this.flameMat = new T.MeshBasicMaterial({ color: 0x5a9aff, transparent: true, opacity: 0.9, fog: false }); const fl = new T.Mesh(new T.SphereGeometry(0.11, 8, 6), this.flameMat); fl.scale.y = 1.5; lan.add(fl);
        this.lanGlow = B.glow(0x5a9aff, 1.4, 0.7); lan.add(this.lanGlow); this.stolen = 0;
        this.mark = B.glow(0x6ab0ff, 0.9, 0.9); this.mark.position.set(0, 2.0, 0); body.add(this.mark); // priority marker
      } else if (kind === 'thief') { // masked bandit with a loot sack
        this.torso = blob(geo.core, 0, -0.05, 0, 0.95, 1.0, 0.9); this.headM = blob(geo.head, 0, 0.66, 0.12, 1, 0.9, 0.95);
        [-1, 1].forEach((sd) => { const h = blob(geo.cone, sd * 0.28, 1.02, 0.02, 0.8, 0.35, 0.8, 1.15); h.rotation.z = -sd * 0.7; });
        flat(new T.CylinderGeometry(0.44, 0.44, 0.14, 16), 0xf0e6ff, 0, 0.7, 0.1, 1, 1, 0.9); // mask band
        const scarf = flat(new T.TorusGeometry(0.42, 0.09, 6, 18), 0x9a3ad8, 0, 0.32, 0.05); scarf.rotation.x = Math.PI / 2;
        const tailS = flat(new T.ConeGeometry(0.08, 0.6, 5), 0x9a3ad8, 0.3, 0.3, -0.45); tailS.rotation.set(-1.1, 0, 0.5); this.extras.push(tailS);
        this.sack = flat(new T.SphereGeometry(0.42, 10, 8), 0xa8885a, 0, 0.25, -0.55, 1, 1.1, 0.9); flat(new T.TorusGeometry(0.12, 0.04, 5, 10), 0x6a4a2a, 0, 0.7, -0.55, 1, 1, 1);
        this.tails = [blob(geo.tail, 0, -0.75, -0.05, 0.6, 0.9, 0.6, 1.1)]; this.tails[0].rotation.x = Math.PI;
        this.armsM = [arm(-1, 0.48, 0.25, 0.8), arm(1, 0.48, 0.25, 0.8)];
        this.eyes = eyes(0.7, 0.47, 0.17, 1.4, 0.9, 0.1); this.eyeY = 0.7;
        this.loot = null; this.flee = new T.Vector3(); this.fleeT = 0;
      } else {
        this.torso = blob(geo.core, 0, 0, 0, 1, 1.25, 0.9);
        this.headM = blob(geo.head, 0, kind === 'brute' ? 0.7 : 0.82, kind === 'brute' ? 0.22 : 0.08, 1, 0.95, 0.95);
        [-1, 1].forEach((sd) => { const h = blob(geo.cone, sd * 0.22, kind === 'brute' ? 1.08 : 1.22, 0.02, 0.9, 0.42, 0.9, 1.15); h.rotation.z = -sd * 0.45; });
        this.tails = [0, 1, 2].map((i) => { const tl = blob(geo.tail, (i - 1) * 0.22, -0.75, -0.05 - (i === 1 ? 0.1 : 0), 0.7, 1, 0.7, 1.1); tl.rotation.x = Math.PI; return tl; });
        this.armsM = [-1, 1].map((sd) => arm(sd, 0.5, 0.3));
        this.eyes = eyes(kind === 'brute' ? 0.74 : 0.86, kind === 'brute' ? 0.57 : 0.43); this.eyeY = kind === 'brute' ? 0.74 : 0.86;
        if (kind === 'brute') { // hunched hulk: spiked shoulders, stone-heavy fists, a cloak of mist
          [[-0.5, 0.55, -0.1, 0.5], [0.5, 0.55, -0.1, -0.5], [-0.25, 0.75, -0.35, 0.2], [0.25, 0.75, -0.35, -0.2], [0, 0.6, -0.5, 0]].forEach(([x, y, z, rz]) => { const c = blob(geo.cone, x, y, z, 1.0, 0.6, 1.0, 1.15); c.rotation.set(-0.5, 0, rz); });
          this.armsM.forEach((g) => blob(geo.head, 0, -1.05, 0, 0.75, 0.75, 0.75, 1.15, g));
          const aura = new T.Sprite(new T.SpriteMaterial({ map: B.glowTex, color: 0x24103a, transparent: true, opacity: 0.6, depthWrite: false })); aura.scale.setScalar(4.2); aura.position.y = 0.2; body.add(aura); this.aura = aura;
          this.torso.scale.set(1.15, 1.15, 1.05);
        }
      }
      this.eyeGlow = B.glow(K.eye, 1.3, 0.5); this.eyeGlow.position.set(0, this.eyeY, 0.5); body.add(this.eyeGlow);
      this.tele = new T.Mesh(new T.RingGeometry(0.75, 1, 28), new T.MeshBasicMaterial({ color: 0xff3050, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
      this.tele.rotation.x = -Math.PI / 2; this.tele.position.y = 0.06 / K.scale; root.add(this.tele);
      root.position.copy(this.pos); G.scene.add(root);
      if (!opts.instant) { B.fx.smoke(this.pos.clone().setY(this.pos.y + 0.3), 10, 0x2a1840, 1.1, 1.2, 0.7); root.scale.setScalar(0.01); }
    }
    releaseToken(G) { if (G.token === this) { G.token = null; G.tokenCD = 0.45; } this.orbit = undefined; }
    stun(t) { if (this.G.token === this) this.releaseToken(this.G); this.stunT = Math.max(this.stunT, t); if (this.state === 'windup' || this.state === 'lunge') this.state = 'recover'; this.st = 0; }
    root_(t) { this.rootT = Math.max(this.rootT, t); }
    root(t) { this.root_(t); }
    lit() { return this.inLight || this.lightT > 0; }
    damage(amount, from, knock, G, opts = {}) {
      if (!this.alive || this.spawnT > 0) return false;
      const dmg = amount;
      this.hp -= dmg; this.flash = 0.12;
      if (from) { V.subVectors(this.pos, from).setY(0).normalize(); this.kv.addScaledVector(V, knock * (1 - this.K.knockRes)); }
      if (this.asleep) { this.asleep = false; this.stunT = Math.min(this.stunT, 0.3); }
      if (!opts.ember && (knock > 10 || this.K.knockRes === 0)) { if (this.state === 'windup' || this.state === 'lunge') { this.state = 'recover'; this.st = 0.2; } }
      B.fx.text(this.pos.clone().setY(this.pos.y + 2.2 * this.K.scale), String(Math.round(dmg)), (opts.ember ? 'ember' : (opts.crit || dmg >= 25 ? 'big ' : '') + 'dmg'));
      if (this.hp <= 0) { this.die(G); return true; }
      return false;
    }
    die(G) {
      if (G.token === this) this.releaseToken(G);
      if (this.carry) { G.returnFire && G.returnFire(this, this.carry); this.carry = null; }
      this.alive = false; this.dying = 0.6; this.tele.material.opacity = 0;
      const c = this.pos.clone().setY(this.pos.y + 1.1 * this.K.scale);
      B.fx.smoke(c, 16, 0x24143a, 1.1 * this.K.scale, 1.2, 0.7); B.fx.burst(c, 0xc8a0ff, 14, 5, 0.3, 0.6); B.fx.spark(c, 0xfff0ff, 8, 6);
      B.audio.play('shadeDie'); G.onShadeKilled(this);
    }
    remove() { this.G.scene.remove(this.root); this.mat.dispose(); this.rim.dispose(); this.eyeMat.dispose(); }

    pickTarget(G) {
      const P = G.player, dP = this.pos.distanceTo(P.pos), D = G.defense;
      if (P.state === 'dead') return D && this.role === 'wave' ? { kind: 'creature', pos: D.lm.creature.base } : null;
      if (this.K.snuffer && !this.carry && !D && G.debugArena) { let best = null, bd = 1e9; for (const t of G.world.torches) if (t.lit) { const d = t.pos.distanceTo(this.pos); if (d < bd) { bd = d; best = t; } } if (best && dP > 3.5) return { kind: 'torch', pos: best.pos, torch: best }; }
      if (this.role === 'wave' && D) {
        if (this.K.snuffer && !this.carry) { let best = null, bd = 1e9; for (const t of D.lm.torches) if (t.lit) { const d = t.pos.distanceTo(this.pos); if (d < bd) { bd = d; best = t; } } if (best && dP > 3.5) return { kind: 'torch', pos: best.pos, torch: best }; }
        if (dP < 6.5 || (this.kind === 'brute' && dP < 4)) return { kind: 'player', pos: P.pos };
        return { kind: 'creature', pos: D.lm.creature.base };
      }
      if (Math.hypot(P.pos.x - G.world.spawn.x, P.pos.z - G.world.spawn.z) < 13) return null; // the den gate is a sanctuary
      if (dP < this.aggro || (this.hp < this.maxHp && dP < this.aggro * 1.8)) return { kind: 'player', pos: P.pos };
      return null;
    }

    update(dt, G) {
      const K = this.K, t = G.time; this.ph += dt;
      if (this.dying > 0) { this.dying -= dt; const k = 1 - this.dying / 0.6; this.root.scale.setScalar(K.scale * (1 + k * 0.6)); this.mat.opacity = 0.86 * (1 - k); this.rim.opacity = 0.4 * (1 - k); this.eyeMat.color.setHex(0xffffff); this.root.position.y += dt * 1.5; return this.dying <= 0; }
      if (this.spawnT > 0) { this.spawnT -= dt; const k = 1 - Math.max(0, this.spawnT) / 0.8; this.root.scale.setScalar(K.scale * B.smooth(k)); this.root.position.copy(this.pos).setY(this.pos.y - (1 - k) * 1.2); return false; }
      this.st += dt; this.stunT = Math.max(0, this.stunT - dt); this.rootT = Math.max(0, this.rootT - dt); this.lightT = Math.max(0, this.lightT - dt); this.immT -= dt;
      // lantern light: a gentle slow (embers are fired by the lanterns themselves)
      let slow = 1; this.inLight = false;
      for (const tc of G.litTorches) { if (Math.hypot(this.pos.x - tc.pos.x, this.pos.z - tc.pos.z) < tc.radius) { slow = 0.78; this.inLight = true; break; } }
      if (!this.inLight) for (const L of G.world.landmarks) { if (L.lightOn && Math.abs(this.pos.x - L.x) < 5.5 && Math.abs(this.pos.z - L.z) < 5.5 && Math.hypot(this.pos.x - L.x, this.pos.z - L.z) < 5.5) { this.inLight = true; break; } }
      if (!this.inLight) for (const z of G.world.lightZones) { if (Math.abs(this.pos.x - z.pos.x) < z.r && Math.abs(this.pos.z - z.pos.z) < z.r && Math.hypot(this.pos.x - z.pos.x, this.pos.z - z.pos.z) < z.r) { this.inLight = true; break; } }
      const sp0 = G.world.spawn; if (Math.hypot(this.pos.x - sp0.x, this.pos.z - sp0.z) < 12.5 && this.role !== 'wave') { V.set(this.pos.x - sp0.x, 0, this.pos.z - sp0.z).normalize(); this.kv.addScaledVector(V, 10 * dt); }
      const tgt = this.pickTarget(G); let move = V2.set(0, 0, 0), spd = K.speed * slow;
      if (G.token === this && (!tgt || tgt.kind !== 'player') && this.state !== 'lunge' && this.state !== 'recover') this.releaseToken(G);
      const can = this.stunT <= 0;
      if (K.thief) { this.thiefAI(dt, G, move, slow); spd = this.thiefSpd; }
      else if (this.state === 'windup') {
        if (!can) this.state = 'idle';
        else { if (this.st >= K.windup) { this.state = 'lunge'; this.st = 0; this.hitDone = false; B.audio.play('shadeHiss'); } if (tgt) this.faceTo(tgt.pos, dt, 6); }
      } else if (this.state === 'lunge') {
        const f = V.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); move.copy(f); spd = 11 * slow;
        if (!this.hitDone && this.st > 0.08) { this.hitDone = true; this.resolveHit(G, tgt); }
        if (this.st > 0.2) { this.state = 'recover'; this.st = 0; }
      } else if (this.state === 'recover') { if (this.st > 0.65) { this.state = 'idle'; this.st = 0; if (G.token === this) this.releaseToken(G); } }
      else if (this.state === 'snuff') {
        const tc = this.snuffing; if (!tgt || tgt.kind !== 'torch' || !tc.lit || tc !== tgt.torch || tc.pos.distanceTo(this.pos) > 2.6) this.state = 'idle';
        else { tc.fuel -= dt * 0.5; this.stolen = Math.max(this.stolen || 0, 1 - tc.fuel); if (Math.random() < dt * 12) B.fx.smoke(tc.pos.clone().setY(tc.pos.y + 2.3), 1, 0x3a3060, 0.5); if (tc.fuel <= 0) { tc.fuel = 0; tc.setLit(false); this.carry = tc; this.stolen = 1; this.state = 'idle'; B.audio.play('snuff'); } }
      } else if (can) {
        if (tgt && tgt.kind === 'player' && G.token !== this) {
          // surround Squish and wait for a turn — only one Shade attacks at a time
          if (this.orbit === undefined) { this.orbit = Math.atan2(this.pos.z - tgt.pos.z, this.pos.x - tgt.pos.x); this.orbitDir = Math.random() < 0.5 ? -1 : 1; this.ringOff = Math.random() * 1.4; }
          this.orbit += dt * this.orbitDir * 0.4; if (Math.random() < dt * 0.15) this.orbitDir *= -1;
          const ring = 3.3 + K.scale * 0.9 + this.ringOff, gx = tgt.pos.x + Math.cos(this.orbit) * ring, gz = tgt.pos.z + Math.sin(this.orbit) * ring;
          V.set(gx - this.pos.x, 0, gz - this.pos.z); const gd = V.length();
          if (gd > 0.4) { move.copy(V.normalize()); spd *= gd > 3 ? 1 : 0.5; }
          this.faceTo(tgt.pos, dt, 8);
          const d = Math.hypot(tgt.pos.x - this.pos.x, tgt.pos.z - this.pos.z);
          if (d < ring + 2.5 && !G.token && G.tokenCD <= 0 && this.stunT <= 0) { G.token = this; this.tokT = 0; this.st = 0.3; }
        } else if (tgt) {
          if (G.token === this) { this.tokT += dt; if (this.tokT > 3.5) this.releaseToken(G); }
          const d = Math.hypot(tgt.pos.x - this.pos.x, tgt.pos.z - this.pos.z);
          const reach = K.range + (tgt.kind === 'creature' ? 1.4 : tgt.kind === 'torch' ? 0.8 : 0.4);
          const busy = tgt.kind === 'creature' && G.shades.filter((o) => o !== this && o.alive && o.onCreature && (o.state === 'windup' || o.state === 'lunge')).length >= 2;
          if (d > reach) { move.set(tgt.pos.x - this.pos.x, 0, tgt.pos.z - this.pos.z).normalize(); this.faceTo(tgt.pos, dt, 8); }
          else if (tgt.kind === 'torch') { this.state = 'snuff'; this.snuffing = tgt.torch; this.st = 0; }
          else if (this.st > 0.3 && !busy) { this.state = 'windup'; this.st = 0; this.onCreature = tgt.kind === 'creature'; this.faceTo(tgt.pos, dt, 20); }
        } else {
          this.wanderT -= dt;
          if (this.wanderT <= 0) { const a = Math.random() * Math.PI * 2, r = Math.random() * this.leash; this.wander.set(this.anchor.x + Math.cos(a) * r, 0, this.anchor.z + Math.sin(a) * r); this.wanderT = 2 + Math.random() * 3; }
          V.set(this.wander.x - this.pos.x, 0, this.wander.z - this.pos.z); if (V.length() > 0.8) { move.copy(V.normalize()); spd *= 0.4; this.faceTo(this.wander, dt, 3); }
        }
      }
      if (this.rootT > 0) spd = 0;
      // separation
      for (const o of G.shades) { if (o === this || !o.alive) continue; const dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z, d2 = dx * dx + dz * dz, m = this.radius + o.radius + 0.3; if (d2 < m * m && d2 > 1e-4) { const d = Math.sqrt(d2), k = (m - d) / d; this.pos.x += dx * k * 0.5 * Math.min(1, dt * 10); this.pos.z += dz * k * 0.5 * Math.min(1, dt * 10); } }
      this.pos.x += (move.x * spd + this.kv.x) * dt; this.pos.z += (move.z * spd + this.kv.z) * dt;
      this.kv.multiplyScalar(Math.exp(-5 * dt));
      const b = G.world.HALF - 3; this.pos.x = B.clamp(this.pos.x, -b, b); this.pos.z = B.clamp(this.pos.z, -b, b); if (G.world.confine && this.role !== 'wave') G.world.confine(this.pos, -0.2); // [world] no climbing cliffs
      this.pos.y = G.world.heightAt(this.pos.x, this.pos.z);
      this.animate(dt, t);
      return false;
    }
    thiefAI(dt, G, move, slow) {
      const P = G.player, c = this.lm || G.defense && G.defense.lm; this.thiefSpd = 0; this.state = 'idle';
      if (this.stunT > 0) return;
      if (!this.loot) {
        const can = G.roster.some((r) => !r.stolen);
        V.set(P.pos.x - this.pos.x, 0, P.pos.z - this.pos.z); const d = V.length();
        if (can && P.state !== 'dead') { move.copy(V.normalize()); this.thiefSpd = this.K.speed * slow; this.faceTo(P.pos, dt, 10); if (d < 1.4 && P.state !== 'dash' && P.state !== 'dashAtk') G.thiefSteal(this); }
        else { // nothing to steal: scurry around nearby
          this.fleeT -= dt; if (this.fleeT <= 0 || this.pos.distanceTo(this.flee) < 1) { const a = Math.random() * 6.28, r = 4 + Math.random() * 5; this.flee.set(P.pos.x + Math.cos(a) * r, 0, P.pos.z + Math.sin(a) * r); this.fleeT = 2; }
          move.set(this.flee.x - this.pos.x, 0, this.flee.z - this.pos.z).normalize(); this.thiefSpd = 4 * slow; this.faceTo(this.flee, dt, 6);
        }
      } else { // run circles around the arena, always picking a spot away from Bento
        this.fleeT -= dt; const cx = c ? c.x : this.anchor.x, cz = c ? c.z : this.anchor.z, R = c ? c.R : 12;
        if (this.fleeT <= 0 || Math.hypot(this.flee.x - this.pos.x, this.flee.z - this.pos.z) < 1.2) {
          let best = null, bd = -1; for (let k = 0; k < 8; k++) { const a = Math.random() * 6.28, r = 4 + Math.random() * (R - 2); const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, dd = Math.hypot(x - P.pos.x, z - P.pos.z); if (dd > bd) { bd = dd; best = [x, z]; } }
          this.flee.set(best[0], 0, best[1]); this.fleeT = 1.6 + Math.random();
        }
        move.set(this.flee.x - this.pos.x, 0, this.flee.z - this.pos.z).normalize(); this.thiefSpd = (G.stealCam && G.stealCam.th === this ? 10 : 7.0) * slow; this.faceTo(this.flee, dt, 18);
        if (Math.random() < dt * 8) B.fx.mote(V.copy(this.pos).setY(this.pos.y + 1.6), 0xffe070, 0.25, 1, 0.5);
      }
    }
    faceTo(p, dt, k) { this.yaw = B.dampAngle(this.yaw, Math.atan2(p.x - this.pos.x, p.z - this.pos.z), k, dt); }
    resolveHit(G, tgt) {
      if (!tgt) return; const K = this.K;
      if (tgt.kind === 'player') {
        const P = G.player, d = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z);
        if (d > K.range + 0.9 || Math.abs(P.pos.y - this.pos.y) > 1.6) return;
        const r = P.receiveHit(this.dmg, this.pos, G);
        if (r === 'parry') G.onParry(this);
        else if (r === 'shield') { this.damage(10, P.pos, 9, G); }
      } else if (tgt.kind === 'creature') {
        const c = G.defense && G.defense.lm.creature; if (!c) return;
        if (Math.hypot(c.base.x - this.pos.x, c.base.z - this.pos.z) < K.range + 2) { c.hurt(this.dmg * 0.55); B.fx.spark(c.base.clone().setY(c.base.y + 0.6), 0xc080ff, 6, 3); }
      }
    }
    animate(dt, t) {
      const K = this.K, s = this.state;
      let sc = K.scale, swell = 0;
      if (s === 'windup') { swell = Math.min(1, this.st / K.windup); }
      this.root.scale.setScalar(sc * (1 + swell * 0.18));
      this.root.position.set(this.pos.x, this.pos.y, this.pos.z); this.root.rotation.y = this.yaw;
      const float = 0.95 + Math.sin(this.ph * 2.2) * 0.12;
      this.body.position.y = float; this.body.rotation.x = s === 'lunge' ? 0.5 : s === 'windup' ? -0.25 * swell : 0.08;
      this.body.rotation.z = Math.sin(this.ph * 1.6) * 0.08;
      const tb = this.tBase || (this.tBase = this.torso.scale.clone()); this.torso.scale.set(tb.x * (1 + Math.sin(this.ph * 3.1) * 0.05), tb.y * (1 + Math.sin(this.ph * 2.3) * 0.05), tb.z);
      this.tails.forEach((tl, i) => { tl.rotation.z = Math.sin(this.ph * 3 + i) * 0.35; tl.scale.y = 1 + Math.sin(this.ph * 4 + i * 2) * 0.2; });
      if (this.extras.length) this.extras.forEach((x, i) => (x.rotation.y = Math.sin(this.ph * 6 + i) * 0.3));
      if (this.lan && !this.carry && this.state !== 'snuff') this.stolen = Math.max(0, (this.stolen || 0) - dt * 0.4);
      if (this.lan) { this.lan.rotation.z = Math.sin(this.ph * 3) * 0.3; const k = this.stolen; this.flameMat.color.setRGB(0.35 + k * 0.65, 0.6 + k * 0.05, 1 - k * 0.8); this.lanGlow.material.color.copy(this.flameMat.color); this.lanGlow.scale.setScalar(1.2 + k * 1.4); this.mark.material.opacity = 0.6 + Math.sin(this.ph * 6) * 0.3; this.mark.position.y = 2.0 + Math.sin(this.ph * 3) * 0.1; }
      if (this.aura) this.aura.material.opacity = 0.45 + Math.sin(this.ph * 1.7) * 0.12;
      this.armsM.forEach((a, i) => { const sd = i ? 1 : -1; a.rotation.x = s === 'windup' ? -2.2 * swell : s === 'lunge' ? -1.3 : Math.sin(this.ph * 2 + i) * 0.3; a.rotation.z = sd * (0.4 + Math.sin(this.ph * 2.6 + i) * 0.12); });
      const angry = s === 'windup' || s === 'lunge';
      this.eyeMat.color.setHex(this.stunT > 0 ? 0xfff07a : angry ? 0xff3040 : this.flash > 0 ? 0xffffff : K.eye);
      this.eyeGlow.material.color.copy(this.eyeMat.color); this.eyeGlow.material.opacity = angry ? 0.9 : 0.45;
      this.flash = Math.max(0, this.flash - dt);
      const lit = this.lit(); this.mat.color.setHex(this.flash > 0 ? 0x8a6ab0 : lit ? 0x3a1c22 : 0x1a0f2a);
      this.rim.color.setHex(lit ? (this.lightT > 0 && !this.inLight ? 0xffe060 : 0xff9a40) : this.K.rim); this.rim.opacity = lit ? 0.6 + Math.sin(this.ph * 9) * 0.18 : 0.4;
      if (lit && Math.random() < dt * 5) B.fx.mote(V.copy(this.pos).setY(this.pos.y + 0.8 + Math.random() * this.K.scale), 0xffb060, 0.18, 1.2, 0.5);
      this.tele.material.opacity = s === 'windup' ? 0.25 + swell * 0.55 : 0; this.tele.scale.setScalar(K.range * (0.6 + swell * 0.5) / K.scale);
      if (this.rootT > 0) this.body.position.y = 0.75;
      this.smokeT -= dt; if (this.smokeT <= 0) { const br = this.kind === 'brute'; this.smokeT = (br ? 0.035 : 0.12) + Math.random() * (br ? 0.04 : 0.1); B.fx.smoke(V.copy(this.pos).setY(this.pos.y + 0.4 * K.scale + Math.random() * 0.4 * K.scale), br ? 2 : 1, 0x150c22, (br ? 1.25 : 0.8) * K.scale, br ? 1.6 : 0.6, br ? 0.55 : 0.45); }
    }
  }
  B.Shade = Shade;

  // ============================================================
  //  Defense director: timed waves around a bento creature
  // ============================================================
  class Defense {
    constructor(G, lm) {
      this.G = G; this.lm = lm; this.waves = 3; this.wave = -1; this.timer = 0; this.queue = []; this.spawned = []; this.gap = 2.5; this.state = 'intro'; this.introT = 2.2; this.waveDur = 34;
    }
    compose(w) {
      const tier = this.lm.tier, n = Math.round(5 + tier * 1.0 + w * 3), list = [];
      const snuf = w >= 1 ? 1 + Math.floor((tier + w) / 3) : (tier >= 3 ? 1 : 0), brute = w === 2 ? 1 + Math.floor(tier / 3) : tier >= 4 && w === 1 ? 1 : 0;
      for (let i = 0; i < snuf; i++) list.push('snuffer'); for (let i = 0; i < brute; i++) list.push('brute');
      if (this.lm.order > 0 || w === 2) list.push('thief'); // one thief per wave
      while (list.length < n) list.push(Math.random() < 0.42 ? 'wisp' : 'shade');
      return B.rng((Math.random() * 1e9) | 0).shuffle(list);
    }
    startWave() {
      this.wave++; this.timer = this.waveDur; this.queue = this.compose(this.wave); this.spawnEvery = (this.waveDur * 0.55) / this.queue.length; this.spawnT = 0.5; this.state = 'wave';
      this.G.hud.banner(`Wave ${this.wave + 1} / ${this.waves}`, this.wave === 2 ? 'The Shades swarm! Keep the lanterns lit!' : 'Protect ' + this.lm.creature.def.name + '!'); B.audio.play('wave');
    }
    spawnOne(kind) {
      const L = this.lm, G = this.G;
      for (let k = 0; k < 10; k++) {
        const a = Math.random() * Math.PI * 2, r = L.R + 6 + Math.random() * 6, x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r;
        if (Math.abs(x) > B.BOUND - 2 || Math.abs(z) > B.BOUND - 2 || Math.hypot(x - G.world.spawn.x, z - G.world.spawn.z) < 14) continue;
        const s = new Shade(G, kind, x, z, { role: 'wave', lm: L, hpMul: 1 + L.tier * 0.16, dmgMul: 1 + L.tier * 0.07 }); G.shades.push(s); this.spawned.push(s); return;
      }
    }
    alive() { return this.spawned.filter((s) => s.alive).length; }
    update(dt) {
      const G = this.G, c = this.lm.creature;
      if (c.hp <= 0) return G.endDefense(false);
      if (this.state === 'intro') { this.introT -= dt; if (this.introT <= 0) this.startWave(); return; }
      if (this.state === 'gap') { this.gap -= dt; if (this.gap <= 0) this.startWave(); return; }
      this.timer -= dt;
      if (this.queue.length) { this.spawnT -= dt; if (this.spawnT <= 0) { this.spawnT = this.spawnEvery; this.spawnOne(this.queue.shift()); } }
      const left = this.alive();
      if ((!this.queue.length && left === 0) || this.timer <= 0) {
        if (this.wave >= this.waves - 1) {
          this.spawned.forEach((s) => s.alive && s.die(G)); return G.endDefense(true);
        }
        if (this.timer <= 0) { while (this.queue.length) this.spawnOne(this.queue.shift()); }
        this.state = 'gap'; this.gap = 3; G.hud.toast(left === 0 ? 'Wave cleared! Relight your torches.' : 'Next wave incoming!');
      }
    }
    progress() { return this.state === 'wave' ? (this.wave + 1 - Math.max(0, this.timer) / this.waveDur) / this.waves : (this.wave + 1) / this.waves; }
  }
  B.Defense = Defense;
})();
