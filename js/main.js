// ============================================================
//  BENTO — Game: renderer, camera, loop, state, encounters, recruiting
// ============================================================
(function () {
  const T = THREE;
  const V = new T.Vector3(), V2 = new T.Vector3();
  const $ = (id) => document.getElementById(id);
  const baseMods = () => ({ dashCharges: 1, parryWin: 0.22, regen: 0, torchBurn: 1, torchRadius: 1, relight: 1, finisher: 1, umami: 1, emberCount: 1, emberDmg: 2, emberRate: 1, atk: 1, maxHp: 0, dashRe: 1 });
  const BOX = 9;
  const FOREST_SEED = 1234; // one hand-built forest (puzzles are designed for it); no random forests until puzzles can be generated

  const G = (B.game = {
    state: 'loading', time: 0, mods: baseMods(), shades: [], roster: [], hand: [], embers: [], zones: [], umami: 0, kills: 0, tweens: [], vines: [], litTorches: [],
    cam: { yaw: Math.PI * 0.2, zoom: 0.42, pos: new T.Vector3(), look: new T.Vector3() }, aimPoint: new T.Vector3(), inputOK: false, quality: 'high',
  });

  // ---------- renderer / scene ----------
  const canvas = $('game');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = (G.scene = new T.Scene()); const FOG = 0x152029; scene.background = new T.Color(FOG); scene.fog = new T.Fog(FOG, 20, 75);
  const camera = (G.camera = new T.PerspectiveCamera(50, 1, 0.1, 400));
  const hemi = new T.HemisphereLight(0x6a86b0, 0x2a2418, 1.25); scene.add(hemi);
  const moon = new T.DirectionalLight(0xa8c0ff, 1.35); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  const sc = moon.shadow.camera; sc.left = sc.bottom = -38; sc.right = sc.top = 38; sc.near = 1; sc.far = 140; moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
  scene.add(moon, moon.target);
  const moonDir = new T.Vector3(-0.45, 1, 0.35).normalize();
  const pool = []; for (let i = 0; i < 8; i++) { const l = new T.PointLight(0xffa040, 0, 16, 2); scene.add(l); pool.push(l); }
  // moon disc in the sky
  const moonSpr = B.glow(0xdfe8ff, 26, 0.55); scene.add(moonSpr); const moonCore = B.glow(0xffffff, 7, 0.9); scene.add(moonCore);
  B.fx.init(scene); B.input.bind(canvas);
  const hud = (G.hud = new B.HUD());
  G.sayB = new B.Bubble($('say'));
  $('say').querySelector('.bcont').onclick = () => B.activeBubble && B.activeBubble.next();
  $('cine').addEventListener('click', (e) => { if (e.target.id !== 'btnSkip' && B.intro.active) B.intro.bubble.next(); });
  B.input.onMode = () => { B.applyGlyphs(); hud.renderActive(G); if (G.state === 'pick') renderInventory(); };
  B.input.onPadConnect = () => { if (G.state === 'playing') hud.toast('Xbox controller connected'); };

  function resize() { const w = innerWidth, h = innerHeight; G.W = w; G.H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // ---------- run setup ----------
  function clearRun() {
    G.shades.forEach((s) => s.remove()); G.shades = []; G.vines.forEach((v) => scene.remove(v.m)); G.vines = [];
    if (G.world) { G.world.landmarks.forEach((L) => L.creature && L.creature.remove()); G.world.dispose(); }
    if (G.player) scene.remove(G.player.root);
    (G.projectiles || []).forEach((q) => scene.remove(q.spr)); G.projectiles = []; (G.drops || []).forEach((d) => scene.remove(d.g)); G.drops = [];
    B.fx.clear(); G.tweens = []; G.defense = null;
    if (G.decoy) { scene.remove(G.decoy.g); G.decoy = null; } // [powers]
  }
  function newRun(seed, opts = {}) {
    clearRun();
    G.seed = seed; G.world = new B.World(scene, seed, Object.assign({ campSeed: (Math.random() * 1e9) | 0 }, opts)); G.debugArena = null; G.mods = baseMods(); G.roster = []; G.hand = []; G.active = 0; G.ts = 1; G.metFirst = false; G.immHints = 0; G.embers.forEach((e) => scene.remove(e.spr)); G.embers = []; G.zones = []; G.rageT = 0; G.umami = 1; G.kills = 0; G.time = 0; G.runTime = 0; G.flash = 0; G.hurtFlash = 0; G.spins = null; G.wasabi = null; G.hc = 0; G.hcT = 0; G.stealCam = null; G.token = null; G.tokenCD = 0; G.counterT = 0;
    G.player = new B.Squish(scene); { const S = G.world.spawn, d = G.world.spawnDir; G.player.pos.set(S.x, G.world.heightAt(S.x, S.z), S.z); G.player.yaw = Math.atan2(d.x, d.z); }
    G.projectiles = []; G.speedT = 0; G.shrinkT = 0; G.guardT = 0; G.glide = false; G.diveT = 0; G._actDef = undefined; /* [powers] timed power states */ G.guestR = null; G.pz = []; G.signs = []; G.signOpen = null; G.chat = []; G.safePos = G.player.pos.clone();
    // [world] grove slots, cages and rewards come from B.GROVE_ORDER (js/progression.js) via the world's landmarks
    G.relics = { hearts: 0, lids: 0 }; G.travel = null; G.caveIn = null;
    G.world.landmarks.forEach((L, i) => {
      const def = opts.arena ? B.bentoById('maki') : L.reward === 'relic' ? null : B.bentoById(L.buddy);
      if (!opts.arena && L.reward !== 'relic' && !def) console.warn('[world] grove ' + L.name + ': buddy "' + L.buddy + '" not in B.BENTO — caging a relic instead'), (L.reward = 'relic');
      L.creature = def ? new B.Creature(def, L, scene) : new B.RelicProp(L.relic || 'heart', L, scene); L.creature.state = 'caged'; L.state = 'locked';
      L.puzzleObj = new B.Puzzle(G, L); G.pz.push(L.puzzleObj);
    });
    if (!opts.arena) { G.pz.push(...G.world.buildCaveCourses(G)); G.signs.push(...G.world.signs); spawnWorldShades(B.rng(seed * 13 + 1)); }
    G.extraPowers = []; G.sealSig = null; G.sealFirst = false; G.rumours = new Set(); G.loosenQ = []; G.quest = null; G.questKey = undefined; G.questAnnounce = null; G.questT = 0; G.onPowersChanged(true); // [world] lantern seals
    G.roamOn = false;
    hud.renderActive(G); hud.buildMap(G.world); hud.renderPack(G); hud.renderRelics && hud.renderRelics(G);
    G.roamT = 15;
  }
  function spawnRoamer(init) {
    const w = G.world, P = G.player.pos;
    for (let a = 0; a < 30; a++) {
      const path = w.paths[Math.floor(Math.random() * w.paths.length)], q = path.pts[Math.floor(Math.random() * path.pts.length)];
      const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < (init ? 30 : 45) || Math.hypot(q.x - w.spawn.x, q.z - w.spawn.z) < 24) continue;
      if (w.landmarks.some((L) => Math.hypot(L.x - q.x, L.z - q.z) < L.R + 6)) continue;
      G.shades.push(new B.Shade(G, Math.random() < 0.6 ? 'wisp' : 'shade', q.x, q.z, { role: 'roam', anchor: new T.Vector3(q.x, 0, q.z), leash: 14, instant: init, aggro: 10, hpMul: 1 + rescued() * 0.15, dmgMul: 1 + rescued() * 0.06 })); return;
    }
  }
  // [world] Shades: packs along the roads (tougher further from home) + the guards of each Shade camp
  function spawnWorldShades(r) {
    const w = G.world, S = w.spawn, packs = [['wisp', 'shade'], ['shade', 'wisp', 'wisp'], ['shade', 'shade', 'wisp'], ['brute', 'wisp', 'shade'], ['shade', 'snuffer', 'wisp'], ['brute', 'shade', 'shade', 'wisp']];
    const spots = []; let acc = 0;
    for (const path of w.paths) { if (path.width < 2.5) continue; for (let k = 1; k < path.pts.length; k++) { const q = path.pts[k]; acc += 3; if (acc < 52) continue;
      if (Math.hypot(q.x - S.x, q.z - S.z) < 40 || w.slots.some((L) => Math.hypot(L.x - q.x, L.z - q.z) < L.R + 12) || w.camps.some((c) => Math.hypot(c.x - q.x, c.z - q.z) < 25) || spots.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < 45)) continue;
      acc = 0; spots.push(q); } }
    spots.slice(0, 16).forEach((q) => { const d = Math.hypot(q.x - S.x, q.z - S.z), tier = B.clamp(d / 230, 0, 1), kinds = packs[Math.min(packs.length - 1, Math.floor(tier * packs.length + r() * 1.5))];
      kinds.forEach((kind, k) => { const a = (k / kinds.length) * Math.PI * 2 + r() * 0.5, dd = 1.5 + r() * 1.5;
        G.shades.push(new B.Shade(G, kind, q.x + Math.cos(a) * dd, q.z + Math.sin(a) * dd, { role: 'roam', anchor: new T.Vector3(q.x, 0, q.z), leash: 13, instant: true, aggro: 11, hpMul: 1 + tier * 0.6, dmgMul: 1 + tier * 0.4 })); }); });
    w.camps.forEach((c) => { const tier = B.clamp(c.dist / 230, 0, 1), n = 3 + Math.round(tier * 3), pool = tier < 0.4 ? ['wisp', 'shade', 'shade'] : tier < 0.7 ? ['shade', 'shade', 'snuffer', 'brute'] : ['shade', 'brute', 'snuffer', 'brute'];
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, x = c.x + Math.cos(a) * 4, z = c.z + Math.sin(a) * 4;
        const s = new B.Shade(G, k === 0 && tier > 0.3 ? 'brute' : pool[Math.floor(r() * pool.length)], x, z, { role: 'roam', anchor: new T.Vector3(c.x, 0, c.z), leash: 7, instant: true, aggro: 12, hpMul: 1.1 + tier * 0.7, dmgMul: 1 + tier * 0.45 });
        s.camp = c; c.guards.push(s); G.shades.push(s); } });
  }
  // [world] LANTERN SEALS (director.md): a grove's gate opens once Bento owns every power its course needs
  const sealSig = () => [...G.roster, ...G.hand].map((r) => r.def.id).sort().join() + '|' + (G.extraPowers || []).join();
  G.onPowersChanged = (initial) => {
    G.sealSig = sealSig(); const owned = B.ownedPowers(G), w = G.world;
    for (const L of w.landmarks) { const S = L.seal; if (!S) continue;
      if (S.state === 'sealed' && S.needs.every((k) => owned.has(k))) { if (initial || !S.seen) { S.state = 'ready'; if (initial) w.setSealVisual(L, 'open'); } else { S.state = 'ready'; G.loosenQ.push(L); }
        S.lanterns.forEach((l) => w.paintLantern(l, owned, owned)); }
      if (L.puzzleObj) L.puzzleObj.sealed = S.state !== 'open'; }
    const met = new Set(B.POWER_ORDER.filter((k) => !B.HIDDEN_POWERS.includes(k) || owned.has(k)));
    for (const cv of w.caves || []) if (w.refreshCaveSeal(cv, owned, met, !initial) && !initial) { hud.banner('A cave rumbles open…', '…out in ' + ((w.regionAt(cv.x, cv.z) || {}).name || 'the wilds'), 3.2); cv.discovered = true; }
    updateQuest();
  };
  function updateSeals(dt) {
    const w = G.world, p = G.player; if (w.arena || !G.player) return;
    if (sealSig() !== G.sealSig) G.onPowersChanged(false);
    const owned = B.ownedPowers(G), met = new Set(B.POWER_ORDER.filter((k) => !B.HIDDEN_POWERS.includes(k) || owned.has(k)));
    G.questT = (G.questT || 0) - dt; if (G.questT <= 0) { G.questT = 0.5; updateQuest(); for (const cv of w.caves || []) if (cv.seal && cv.seal.shaft.visible && cv.hidden && cv.hidden.found) cv.seal.shaft.visible = false; }
    if (!G.loosenQ.length) announceQuest();
    if (G.loosenQ.length && G.state === 'playing' && !G.cs && !G.sayB.on) { const Ls = G.loosenQ.splice(0), regs = [...new Set(Ls.map((L) => L.region))];
      hud.banner('A seal loosens…', '…out toward the ' + regs.slice(0, 2).join(' and the ') + (regs.length > 2 ? ' +' + (regs.length - 2) + ' more' : ''), 3.4); B.audio.play('wake');
      const nb = G.roster[G.roster.length - 1] || G.hand[G.hand.length - 1]; if (nb) G.chat.push([nb.def.name, B.SEAL_TEXT.loosens[Math.floor(Math.random() * 2)].replace('{region}', regs[0])]); }
    for (const L of w.landmarks) { const S = L.seal; if (!S) continue;
      const dg = Math.hypot(p.pos.x - S.gate.x, p.pos.z - S.gate.z), dc = Math.hypot(p.pos.x - L.x, p.pos.z - L.z);
      if (L.puzzleObj) L.puzzleObj.sealed = S.state !== 'open';
      // the seal moment: lanterns light (or sputter) one by one, banner, one vague sense line
      if (S.state === 'sealed' && dg < 7 && G.state === 'playing' && G.time - S.momentT > 20) {
        S.momentT = G.time; S.seen = true; L.discovered = true; const dark = S.needs.filter((k) => !owned.has(k));
        S.lanterns.forEach((l, i) => { let t = 0; l.sp.material.map = w.lanternTex(l.k, 'dark'); l.gl.material.opacity = 0; G.tweens.push((d) => { t += d; if (t < 0.25 * (i + 1)) return false; w.paintLantern(l, owned, met); B.audio.play(l.lit ? 'click' : 'snuff'); return true; }); });
        hud.banner(L.name + ' · Sealed', B.SEAL_TEXT.sealed(dark.length), 3);
        const who = (G.roster[G.active] || G.roster[0]); const nm = who ? who.def.name : 'Bento';
        if (!G.sealFirst) { G.sealFirst = true; G.chat.push(['Bento', B.SEAL_TEXT.firstBento]); if (who) G.chat.push([nm, B.SEAL_TEXT.firstBuddy]); }
        const k = B.POWER_ORDER.find((q) => dark.includes(q)) || dark[0];
        if (k && !met.has(k)) { G.chat.push(['Bento', B.SEAL_TEXT.unknown]); const ru = B.HIDDEN_RUMOURS[k]; if (ru) { G.chat.push([nm, ru.line]); G.rumours.add(ru.region); } }
        else if (k) G.chat.push([nm, B.SEAL_LINES[k] || '…']);
      }
      // the shadow wall: nobody gets into a grove that isn't open
      if (S.state !== 'open' && dc < L.R + 1.2 && p.state !== 'dead') { const ux = dc > 0.3 ? (p.pos.x - L.x) / dc : Math.cos(L.rot), uz = dc > 0.3 ? (p.pos.z - L.z) / dc : Math.sin(L.rot); p.pos.x = L.x + ux * (L.R + 1.2); p.pos.z = L.z + uz * (L.R + 1.2);
        if (p.pos.y < w.heightAt(p.pos.x, p.pos.z)) p.pos.y = w.heightAt(p.pos.x, p.pos.z); p.vel.set(0, 0, 0); if (p.vy > 0) p.vy = 0;
        if (G.time - S.pushT > 6) { S.pushT = G.time; hud.toast(B.SEAL_TEXT.push, 2); B.audio.play('snuff'); B.fx.ring(p.pos, 0xa060ff, 2.5, 0.4); } }
      // ready → open as Bento walks up
      if (S.state === 'ready' && dg < 8 && G.state === 'playing') { w.burnSeal(L); B.audio.play('ignite'); B.audio.play('wave'); B.input.rumble(0.4, 0.5, 200); G.chat.push(['Bento', B.SEAL_TEXT.unseal]); if (L.puzzleObj) L.puzzleObj.sealed = false; }
    }
  }
  // [world] rewards from chests and relic cages
  G.grantReward = (kind, at, camp) => {
    if (kind === 'heart') { G.relics.hearts++; recomputeMods(); G.player.hp = G.player.maxHp; hud.banner('Heart Relic!', 'Max HP +20 · ' + G.player.maxHp + ' HP', 3); B.fx.burst(at, 0xff6a8a, 30, 5, 0.4, 0.8); }
    else if (kind === 'lid') { G.relics.lids++; hud.banner('Golden Lid!', 'Golden Lids ' + G.relics.lids + ' / ' + ((G.world.lidTotal || 0) + 8), 2.6); B.fx.burst(at, 0xffe070, 30, 5, 0.4, 0.8); }
    else { for (let k = 0; k < 3; k++) spawnMatcha(at); addUmami(1.5); hud.toast(camp ? 'The camp’s stash: matcha!' : 'Matcha!', 2); }
    B.audio.play('recruit'); hud.renderRelics && hud.renderRelics(G);
  };
  G.revealAround = (pos, r, region) => { const w = G.world; let n = 0;
    for (const L of w.landmarks) if (!L.discovered && Math.hypot(L.x - pos.x, L.z - pos.z) < r) { L.discovered = true; n++; }
    for (const c of [...w.caves, ...w.camps]) if (!c.discovered && Math.hypot(c.x - pos.x, c.z - pos.z) < r) { c.discovered = true; n++; }
    B.audio.play('wave'); hud.banner('What a view!', region + (n ? ` · ${n} new place${n > 1 ? 's' : ''} marked on your map (M)` : ' · nothing new out there'), 3.2); };
  // [world] caves: walk into a mouth → the interior; walk into the light shaft → back out
  const CAVE_FOG = new T.Color(0x05040a);
  function caveCheck() {
    const p = G.player, w = G.world; if (w.arena || p.state === 'dead' || G.fadeT > 0) return;
    const inC = w.inCave(p.pos);
    if (!inC) { for (const c of w.caves) { if (!c.mouth) continue; const d = Math.hypot(p.pos.x - c.mouth.x, p.pos.z - c.mouth.z);
        if (c.seal && !c.seal.open) { if (d < 6 && G.time - c.seal.seenT > 9) sealedCaveMoment(c); continue; } // [quest] locked until every lantern is lit
        if (d < 1.5) return caveWarp(c, true); } }
    else if (Math.hypot(p.pos.x - inC.exit.x, p.pos.z - inC.exit.z) < 2) caveWarp(inC, false);
  }
  function sealedCaveMoment(c) {
    const S = c.seal, owned = B.ownedPowers(G), dark = S.needs.filter((k) => !owned.has(k)).length; S.seenT = G.time; c.discovered = true;
    hud.banner(c.name + ' · Sealed', dark === 1 ? '1 lantern stays dark' : dark + ' lanterns stay dark', 2.8); B.audio.play('wake');
    const who = G.roster[G.active] || G.roster[0]; if (who) G.chat.push([who.def.name, c.def.hint + ' …We should come back when every lantern can glow.']);
  }
  // ---------- [quest] the next puzzle: a buddy points the way and a marker goes on the map ----------
  G.questOf = () => { const w = G.world; if (!w || w.arena) return null;
    const g = w.landmarks.find((L) => L.state !== 'recruited' && L.seal && L.seal.state !== 'sealed'); if (g) return { kind: 'grove', ref: g, name: g.name, x: g.x, z: g.z };
    const c = (w.caves || []).find((cv) => cv.seal && cv.seal.open && cv.hidden && !cv.hidden.found); if (c) return { kind: 'cave', ref: c, name: c.name, x: c.x, z: c.z };
    return null; };
  G.sideQuests = () => (G.world && !G.world.arena ? (G.world.caves || []).filter((cv) => cv.seal && cv.seal.open && ((cv.hidden && !cv.hidden.found) || !cv.visited)) : []);
  function compass(dx, dz) { const a = Math.atan2(dx, -dz) * 180 / Math.PI, d = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']; return d[Math.round(((a + 360) % 360) / 45) % 8]; }
  function updateQuest() {
    const q = G.questOf(), key = q ? q.kind + q.name : ''; G.quest = q; if (key === G.questKey) return; G.questKey = key; if (!q) return;
    G.questAnnounce = q; // said once the player is free to listen
  }
  function announceQuest() {
    const q = G.questAnnounce; if (!q || G.state !== 'playing' || G.cs || G.sayB.on || G.caveIn) return; G.questAnnounce = null;
    const p = G.player.pos, dir = compass(q.x - p.x, q.z - p.z), reg = (G.world.regionAt(q.x, q.z) || {}).name || 'the forest', who = G.roster[G.active] || G.roster[0];
    const lines = q.kind === 'grove' ? [`Can you feel that? Something's calling from the ${dir}… somewhere in ${reg}. I marked it on your map!`, `Lanterns are glowing off to the ${dir}, out in ${reg}. I put a mark on your map.`, `I've got a funny feeling about ${reg}, to the ${dir}. It's on your map now!`]
      : [`Tiny squeaks… from a cave to the ${dir}, in ${reg}. Its lanterns should light for us now — I marked it!`, `That cave in ${reg} to the ${dir}… I bet we can get in now. It's on your map!`];
    G.chat.push([who ? who.def.name : 'Bento', lines[Math.floor(Math.random() * lines.length)]]); hud.toast('📍 Map marker: ' + q.name, 3);
  }
  function caveWarp(c, enter) {
    G.fadeT = 0.5; const p = G.player, w = G.world;
    setTimeout(() => { if (!G.world || G.world !== w) return; const to = enter ? c.inside : c.out, yaw = enter ? Math.PI / 2 : Math.atan2(c.out.x - c.mouth.x, c.out.z - c.mouth.z);
      p.pos.set(to.x, w.heightAt(to.x, to.z), to.z); p.vel.set(0, 0, 0); p.vy = 0; p.yaw = yaw; G.safePos.copy(p.pos); G.cam.yaw = yaw + Math.PI; G.cam.pos.set(p.pos.x - Math.sin(yaw) * 8, p.pos.y + 6, p.pos.z - Math.cos(yaw) * 8); G.cam.look.copy(p.pos);
      if (enter) { c.discovered = true; c.visited = true; hud.banner(c.name, c.def.dark ? 'It’s pitch dark in here…' : 'A cave winds into the hillside', 2.6); } }, 220);
  }
  // [world] golden lids lying around the world
  function lidCheck() { const p = G.player; for (const l of G.world.lids) if (!l.taken && Math.abs(l.pos.x - p.pos.x) < 1.3 && Math.abs(l.pos.z - p.pos.z) < 1.3 && Math.abs(l.pos.y - p.pos.y) < 2) { l.taken = true; l.g.visible = false; G.grantReward('lid', l.g.position.clone()); G.saveSoon = true; } }
  // [world] travel stones: pick any attuned stone with left/right, A to go, B to stay
  G.openTravel = (from) => { const list = G.world.stones.filter((s) => s.attuned); if (list.length < 2) { hud.toast('This travel stone hums… find and touch another one to travel between them.', 3); return; }
    G.travel = { list, i: Math.max(0, list.indexOf(from)), from }; G.inputOK = false; hud.setBigMap(true); travelShow(); B.audio.play('click'); };
  function travelShow() { const T0 = G.travel, s = T0.list[T0.i]; hud.travelSel = s; hud.banner('Travel to: ' + s.name, B.gfill('{move} choose · {confirm} travel · {back} stay'), 99, true); }
  function travelInput(I) {
    const T0 = G.travel, n = T0.list.length, P = I.pad; T0.rep = (T0.rep || 0) - 1 / 60; let d = 0;
    if (I.hit('ArrowRight') || I.hit('KeyD') || I.padHit(15) || I.hit('ArrowDown') || I.padHit(13)) d = 1; if (I.hit('ArrowLeft') || I.hit('KeyA') || I.padHit(14) || I.hit('ArrowUp') || I.padHit(12)) d = -1;
    if (Math.abs(P.lx) < 0.3) T0.rep = 0; else if (T0.rep <= 0 && Math.abs(P.lx) > 0.6) { T0.rep = 0.3; d = Math.sign(P.lx); }
    if (d) { T0.i = (T0.i + d + n) % n; travelShow(); B.audio.play('click'); }
    const close = () => { G.travel = null; hud.travelSel = null; hud.setBigMap(false); hud.bannerT = 0.01; G.inputOK = G.state === 'playing'; G.noDashT = 0.3; I.pressed.clear(); };
    if (I.hit('Escape') || I.padHit(1) || I.hit('KeyM')) return close();
    if (I.hit('Enter') || I.hit('Space') || I.hit('KeyE') || I.padHit(0)) { const s = T0.list[T0.i]; close(); if (s === T0.from) return; const p = G.player, w = G.world;
      G.fadeT = 0.5; setTimeout(() => { const x = s.pos.x + 1.6, z = s.pos.z + 1.6; p.pos.set(x, w.heightAt(x, z), z); p.vel.set(0, 0, 0); G.safePos.copy(p.pos); G.cam.pos.set(x + 6, p.pos.y + 7, z + 6); G.cam.look.copy(p.pos); hud.toast('Arrived: ' + s.name, 2.2); }, 220); }
  }

  // ---------- combat hooks ----------
  G.shadesNear = (p, r) => G.shades.filter((s) => s.alive && s.spawnT <= 0 && Math.hypot(s.pos.x - p.x, s.pos.z - p.z) < r + s.radius);
  // hit detection for every chopstick move — always around the way Squish is facing
  G.playerStrike = (A, p, set) => {
    let hits = 0; const mult = 1 + Math.min(0.5, (G.hc || 0) * 0.02);
    for (const s of G.shades) {
      if (!s.alive || s.spawnT > 0 || (set && set.has(s))) continue;
      const dx = s.pos.x - p.pos.x, dz = s.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d > A.range + s.radius) continue;
      if (A.arc < 6.3 && d > 0.8 && Math.abs(B.angDiff(p.yaw, Math.atan2(dx, dz))) > A.arc / 2) continue;
      if (Math.abs(p.pos.y - s.pos.y) > (A.air ? 4.5 : 2.6)) continue;
      if (set) set.add(s);
      hits++; const dmg = A.dmg * (A.fin ? G.mods.finisher : 1) * mult * G.mods.atk * (G.rageT > 0 ? 1.5 : 1) * (0.9 + Math.random() * 0.2);
      s.damage(dmg, p.pos, A.knock, G, { crit: A.fin });
      B.fx.spark(V2.set(s.pos.x - dx / (d || 1) * 0.4, s.pos.y + 1.1 * s.K.scale, s.pos.z - dz / (d || 1) * 0.4), A.fin ? 0xffe070 : 0xfff4d0, A.fin ? 18 : 10, A.fin ? 9 : 6);
    }
    if (hits) {
      B.input.rumble(A.fin ? 0.6 : 0.2, 0.35, A.fin ? 160 : 70);
      B.fx.hitstop(A.stop + Math.min(0.04, hits * 0.01)); B.fx.shake(A.fin ? 0.45 : 0.16 + hits * 0.03); B.audio.play(A.fin ? 'heavy' : 'hit');
      addUmami((0.13 * hits + (A.fin ? 0.25 : 0)) * G.mods.umami);
      const before = G.hc || 0; G.hc = before + hits; G.hcT = 2.6; hud.bumpHits();
      if (Math.floor(G.hc / 10) > Math.floor(before / 10)) { addUmami(0.6); B.fx.text(V2.copy(p.pos).setY(p.pos.y + 2.6), G.hc + ' COMBO!', 'big parry'); B.audio.play('wake'); }
    }
    for (const P of G.pz) if (Math.hypot(P.L.x - p.pos.x, P.L.z - p.pos.z) < P.L.R + 4 && P.strike(A, p)) { B.fx.hitstop(0.03); }
    return hits;
  };
  G.onParry = (s) => {
    const p = G.player; s.stun(1.5); s.damage(12, p.pos, 9, G); p.iframes = Math.max(p.iframes, 0.35);
    const c = V.copy(p.pos).lerp(s.pos, 0.5); c.y += 1.1; B.fx.spark(c, 0xffffff, 22, 10, 0.3); B.fx.ring(p.pos, 0xbfe0ff, 3.5, 0.3);
    B.fx.hitstop(0.14); B.fx.shake(0.3); B.audio.play('parry'); B.input.rumble(0.5, 0.9, 130); B.fx.text(c.clone().setY(c.y + 0.8), 'PARRY! Strike back!', 'big parry'); addUmami(1 * G.mods.umami); p.sq.v += 4; G.counterT = 1.2;
  };
  // ---------- matcha balls: healing drops from defeated Shades ----------
  const MATCHA_CHANCE = { wisp: 0.3, shade: 0.45, snuffer: 0.4, thief: 0.5, brute: 1 };
  function spawnMatcha(at) {
    const g = new T.Group(); g.position.copy(at); g.position.y += 0.8; scene.add(g);
    B.part(new T.IcosahedronGeometry(0.24, 1), 0x8cc45a, { parent: g, outline: 0.02 });
    for (let k = 0; k < 6; k++) B.part(new T.IcosahedronGeometry(0.05, 0), 0x5e9a3a, { x: Math.cos(k * 1.7) * 0.2, y: Math.sin(k * 2.3) * 0.16, z: Math.sin(k * 1.7) * 0.2, parent: g, outline: 0 });
    B.part(new T.ConeGeometry(0.07, 0.2, 4), 0x3e8a2e, { y: 0.27, rz: 0.5, sx: 1.6, parent: g, outline: 0.012 });
    B.part(new T.SphereGeometry(0.07, 6, 4), 0xffffff, { x: -0.1, y: 0.1, z: -0.16, parent: g, outline: 0 });
    const glow = B.glow(0xb8ff8a, 1.4, 0.5); g.add(glow);
    const a = Math.random() * 6.28; G.drops.push({ g, glow, vel: new T.Vector3(Math.cos(a) * 2, 6, Math.sin(a) * 2), t: 0, ph: Math.random() * 6 });
  }
  function updateDrops(dt) {
    const p = G.player;
    for (let i = G.drops.length - 1; i >= 0; i--) {
      const d = G.drops[i], q = d.g.position; d.t += dt;
      const gy = G.world.groundAt(q.x, q.z, q.y) + 0.28;
      if (d.vel) { d.vel.y -= 22 * dt; q.addScaledVector(d.vel, dt); if (q.y <= gy) { q.y = gy; d.vel.y *= -0.35; d.vel.x *= 0.6; d.vel.z *= 0.6; if (Math.abs(d.vel.y) < 1) d.vel = null; } }
      else q.y = gy + 0.12 + Math.sin(d.t * 3 + d.ph) * 0.08;
      d.g.rotation.y += dt * 1.5; d.glow.material.opacity = 0.35 + Math.sin(d.t * 4) * 0.15;
      const dist = q.distanceTo(V.copy(p.pos).setY(p.pos.y + 0.6)), want = p.hp < p.maxHp && p.state !== 'dead';
      if (want && dist < 3.2) { q.lerp(V, Math.min(1, dt * (10 / Math.max(0.5, dist)))); d.vel = null; }
      if (want && dist < 0.9) { p.heal(30); B.audio.play('recruit'); B.fx.burst(q, 0xb8ff8a, 16, 4, 0.3, 0.5); B.fx.ring(p.pos, 0x9aff7a, 1.8, 0.3); scene.remove(d.g); G.drops.splice(i, 1); continue; }
      if (d.t > 30) { B.fx.smoke(q, 6, 0x9ac07a, 0.5, 0.5, 0.4); scene.remove(d.g); G.drops.splice(i, 1); continue; }
      d.g.visible = d.t < 26 || Math.sin(d.t * 20) > 0;
    }
  }
  G.onShadeKilled = (s) => {
    if (s.loot) returnLoot(s);
    if (Math.random() < (MATCHA_CHANCE[s.kind] ?? 0.35)) spawnMatcha(s.pos); if (s.kind === 'brute' && Math.random() < 0.5) spawnMatcha(s.pos);
    G.kills++; addUmami(0.3 * G.mods.umami);
    if (s.camp && !s.camp.cleared && s.camp.guards.every((g) => !g.alive)) { s.camp.cleared = true; s.camp.discovered = true; hud.banner('Shade camp cleared!', 'The stash chest is unsealed', 2.8); B.audio.play('wave'); } // [world]
  };
  G.onPlayerDeath = () => { B.audio.play('fail'); setTimeout(() => endRun(false), 1600); };
  function addUmami(n) { G.umami = Math.min(5, G.umami + n); }
  G.addVines = (p, r) => {
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
      const m = B.part(new T.ConeGeometry(0.16, 1.4 + Math.random(), 5), i % 3 ? 0x4a9a3a : 0x7ac04a, { x, y: G.world.heightAt(x, z) - 1.5, z, rz: (Math.random() - 0.5) * 0.5, outline: 0.02 });
      scene.add(m); G.vines.push({ m, t: 0, base: m.position.y + 1.5, life: 3 + Math.random() * 0.3 });
    }
  };

  // ---------- lantern embers, skill zones & lobbed bombs ----------
  G.fireEmber = (from, target, dmg, color = 0xffa040, speed = 13) => {
    const spr = B.glow(color, 0.9, 1); spr.position.copy(from); scene.add(spr);
    G.embers.push({ spr, target, dmg, speed, color, t: 0, wob: Math.random() * 6 });
  };
  G.emberVolley = (tc, mult = 1) => {
    const r = tc.radius, inR = G.shades.filter((s) => s.alive && s.spawnT <= 0 && Math.hypot(s.pos.x - tc.pos.x, s.pos.z - tc.pos.z) < r);
    if (!inR.length) return false;
    inR.sort((a, b) => a.pos.distanceToSquared(tc.pos) - b.pos.distanceToSquared(tc.pos)); tc.updTop();
    const n = G.mods.emberCount * mult; for (let i = 0; i < n; i++) G.fireEmber(tc.top, inR[i % inR.length], G.mods.emberDmg);
    return true;
  };
  function updateEmbers(dt) {
    for (let i = G.embers.length - 1; i >= 0; i--) {
      const e = G.embers[i]; e.t += dt; const s = e.target;
      if (!s.alive || e.t > 2.5) { scene.remove(e.spr); G.embers.splice(i, 1); continue; }
      V.copy(s.pos); V.y += 1.0 * s.K.scale; V2.subVectors(V, e.spr.position); const d = V2.length();
      if (d < 0.45) { s.damage(e.dmg, null, 0, G, { ember: true }); B.fx.spark(e.spr.position, e.color, 5, 3, 0.15); scene.remove(e.spr); G.embers.splice(i, 1); continue; }
      V2.normalize(); V2.y += Math.sin(e.t * 12 + e.wob) * 0.25; e.spr.position.addScaledVector(V2, Math.min(d, e.speed * dt));
      e.spr.scale.setScalar(0.7 + Math.sin(e.t * 30) * 0.15);
      if (Math.random() < 0.7) B.fx.raw(true, e.spr.position, { color: e.color, size: 0.22, size1: 0, life: 0.25 });
    }
  }
  // ---------- buddy power projectiles (Fire, Water…) ----------
  G.shoot = (o) => {
    const spr = B.glow(o.color, o.size || 1.4, 1); spr.position.copy(o.from); scene.add(spr);
    const core = new T.Mesh(new T.SphereGeometry(0.22 * (o.size || 1), 10, 8), B.basic(o.el === 'fire' ? 0xffe08a : 0xd8f0ff)); spr.add(core); core.scale.setScalar(1 / (o.size || 1.4));
    G.projectiles.push(Object.assign({ spr, core, pos: o.from.clone(), vel: o.dir.clone().setY(0).normalize().multiplyScalar(o.speed), t: 0 }, o));
  };
  // gentle aim assist: bend a shot toward a puzzle piece or Shade close to where Bento faces
  G.aimDir = (fwd, el = 'fire') => {
    const p = G.player.pos; let best = null, ba = 0.55;
    const consider = (q) => { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 1 || d > 24) return; const a = Math.abs(B.angDiff(Math.atan2(fwd.x, fwd.z), Math.atan2(dx, dz))); if (a < ba) { ba = a; best = { x: dx / d, z: dz / d }; } };
    if (el === 'ice') return fwd.clone(); // ice paths go exactly where Bento faces
    for (const P of G.pz) if (!P.solved) P.aimTargets(el).forEach(consider);
    for (const s of G.shades) if (s.alive && s.spawnT <= 0) consider(s.pos);
    return best ? new T.Vector3(best.x, 0, best.z) : fwd.clone();
  };
  function updateProjectiles(dt) {
    for (let i = G.projectiles.length - 1; i >= 0; i--) {
      const q = G.projectiles[i]; q.t += dt; q.pos.addScaledVector(q.vel, dt); q.spr.position.copy(q.pos); q.spr.scale.setScalar((q.size || 1.4) * (1 + Math.sin(q.t * 40) * 0.12));
      if (Math.random() < 0.9) B.fx.raw(true, q.pos, { color: q.color, size: 0.45, size1: 0, life: 0.3, vy: q.el === 'fire' ? 1.5 : -1 });
      let end = q.t > q.life || q.pos.y < G.world.heightAt(q.pos.x, q.pos.z) + 0.2;
      if (!end && q.t > 0.05) for (const b of G.world.boxes) { if (b.off || (b.top !== undefined && q.pos.y >= b.top - 0.35) || (b.bot !== undefined && q.pos.y < b.bot)) continue; const dx = q.pos.x - b.x, dz = q.pos.z - b.z; if (dx * dx + dz * dz > (b.R + 0.2) ** 2) continue; const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; if (Math.abs(lx) < b.hx + 0.1 && Math.abs(lz) < b.hz + 0.1) { q.wallHit = true; break; } } // [playtest] shots stop at walls/slabs taller than the shot (element hits this frame still count)
      if (q.el === 'ice') {
        const h = G.hazardAt(q.pos); if (h && h.kind === 'water' && (!q.lastTile || q.lastTile.distanceTo(q.pos) > 1.25)) { q.lastTile = q.pos.clone(); G.world.addIceTile(q.pos.x, q.pos.z, h.y); B.audio.play('step'); }
        if (h && h.kind === 'deep' && !q.deepSaid) { q.deepSaid = 1; G.say('deepice', 'The frost just sinks away… this water is far too deep to freeze.'); B.fx.burst(q.pos.clone().setY(h.y + 0.2), 0x2a3a6a, 8, 2, 0.3, 0.4); } // [powers]
        if (!end) for (const s of G.shades) if (s.alive && s.spawnT <= 0 && Math.hypot(s.pos.x - q.pos.x, s.pos.z - q.pos.z) < s.radius + 0.7) { s.stun(8); s.asleep = true; s.frozen = true; B.fx.burst(s.pos.clone().setY(s.pos.y + 1), 0xd8f4ff, 20, 4, 0.3, 0.5); B.fx.text(s.pos.clone().setY(s.pos.y + 2.4), 'frozen!', 'parry'); end = true; break; }
        if (q.wallHit) end = true; // [playtest]
        if (end) { scene.remove(q.spr); G.projectiles.splice(i, 1); B.fx.burst(q.pos, q.color, 10, 3, 0.25, 0.4); }
        continue;
      }
      if (!end) for (const P of G.pz) if (Math.hypot(P.L.x - q.pos.x, P.L.z - q.pos.z) < P.L.R + 2 && P.projectile(q.el, q.pos)) { end = true; break; }
      if (!end) for (const s of G.shades) if (s.alive && s.spawnT <= 0 && Math.hypot(s.pos.x - q.pos.x, s.pos.z - q.pos.z) < s.radius + 0.6 && Math.abs(q.pos.y - s.pos.y - s.K.scale) < 1.8) { s.damage(q.dmg, V.copy(q.pos).addScaledVector(q.vel, -0.1), q.knock, G); if (q.el === 'glue') s.stun(3); end = true; break; }
      if (q.wallHit) end = true; // [playtest]
      if (end) { scene.remove(q.spr); G.projectiles.splice(i, 1); B.fx.burst(q.pos, q.color, 14, 4, 0.3, 0.4); if (q.el === 'water') B.fx.ring(q.pos, 0x8ad0ff, 1.8, 0.3); }
    }
  }
  // water and ravines: touching the ground inside one sends Bento back to the last dry spot
  G.hazardAt = (p) => { for (const P of G.pz) { const h = P.hazardAt(p.x, p.z); if (h) return h; } return null; };
  // [powers] send Bento back to the last safe ledge (water, pits, deep water without Dive, ember grates without Guard)
  G.respawn = (h, msg) => {
    const p = G.player, at = p.pos.clone().setY(h.y ?? p.pos.y);
    if (h.kind === 'water' || h.kind === 'deep') { B.fx.burst(at.clone().setY(h.y + 0.3), 0x8ad0ff, 30, 6, 0.35, 0.6); B.fx.ring(at, 0xbfe8ff, 2.5, 0.4); }
    else if (h.kind === 'grate') { B.fx.burst(p.pos.clone().setY(p.pos.y + 0.6), 0xff7a2a, 30, 6, 0.35, 0.6); B.fx.smoke(p.pos.clone().setY(p.pos.y + 0.5), 14, 0x3a2a2a, 1, 1.5, 0.6); }
    else B.fx.smoke(at.clone().setY(h.y + 0.5), 20, 0x3a1a5a, 1.2, 1.5, 0.6);
    B.audio.play(h.kind === 'grate' ? 'hurt' : 'land'); B.input.rumble(0.4, 0.4, 120);
    p.pos.copy(G.safePos); p.vel.set(0, 0, 0); p.vy = 0; p.iframes = 0.8; p.sq.v -= 6; p.swimming = false; if (p.state === 'dash' || p.state === 'grapple') p.state = 'move'; G.glide = false; G.diveT = 0;
    B.fx.burst(p.pos.clone().setY(p.pos.y + 1), 0xffffff, 12, 3, 0.25, 0.4);
    const key = 'fell' + h.kind; if (!G[key]) { G[key] = 1; hud.toast(msg || (h.kind === 'water' ? 'Brr! Way too cold for a swim.' : h.kind === 'deep' ? 'Glub! That water is far too deep to swim in…' : 'Whoa! Better not fall down there…'), 2.5); }
  };
  function hazardCheck() {
    const p = G.player; if (p.state === 'dead' || p.state === 'grapple') return;
    const h = G.hazardAt(p.pos);
    // checkpoints: dry ground, rock pillars, lily pads, grown mushrooms and raised stumps (not drifting stones, ice or ghosts)
    if (p.onGround && (p.plat ? p.plat.safe : !h)) { G.safePos.copy(p.pos); return; }
    if (!h || (p.onGround && p.plat)) return;
    if (h.kind === 'deep' && (p.swimming || G.diveT > 0)) return; // [powers] Dive: deep water is fine while your breath lasts
    if (h.kind === 'water' || h.kind === 'deep' ? p.pos.y > h.y - 0.25 : p.pos.y > h.y - 2.2) return;
    G.respawn(h);
  }
  // a buddy riding in the backpack chatting over Bento's head
  function updateChat() { if (G.chat.length && !G.sayB.on && G.state === 'playing') { const [who, txt] = G.chat.shift(); G.sayB.say(txt, 3.6, '', who); } }
  // Double Jump: only while Mochi is the active buddy
  G.activeDef = () => { const r = G.roster[G.active] || G.guestR; return r && !r.stolen ? r.def : null; };
  G.canDoubleJump = () => { const d = G.activeDef(); return !!d && d.power === 'Double Jump'; };
  G.doubleJump = (fromButton) => {
    const p = G.player; if (p.state === 'dead' || p.state === 'grapple' || p.swimming) return false;
    if (p.onGround && p.onRamp && !(G.speedT > 0)) { G.say('ramp', 'Too slippery to bounce here…'); return false; } // [powers]
    if (p.onGround) { if (!fromButton) return false; p.vy = 11; p.onGround = false; p.sq.v += 8; p.airTwirl = p.airDive = false; p.dj = false; p.state = 'move'; B.audio.play('jump'); B.fx.ring(V.copy(p.pos), 0xffb8d8, 2, 0.3, 0.3); return true; }
    if (p.dj) return false;
    p.dj = true; p.vy = 11.5; p.state = 'move'; p.flipT = 0.42; p.sq.v += 6; p.airTwirl = false; B.audio.play('jump');
    B.fx.ring(V.copy(p.pos), 0xffb8d8, 2.2, 0.3, 0.3); B.fx.smoke(V.copy(p.pos).setY(p.pos.y + 0.2), 8, 0xffe0f0, 0.7, 0.9, 0.45); B.fx.burst(V.copy(p.pos).setY(p.pos.y + 0.3), 0xffb8d8, 10, 3, 0.25, 0.4);
    return true;
  };
  G.addZone = (pos, r, dur, dps, color) => G.zones.push({ pos, r, t: dur, tick: 0, dps, color });
  function updateZones(dt) {
    for (let i = G.zones.length - 1; i >= 0; i--) {
      const z = G.zones[i]; z.t -= dt; z.tick -= dt;
      if (Math.random() < dt * 20) { const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * z.r; B.fx.smoke(V.set(z.pos.x + Math.cos(a) * rr, z.pos.y + 0.3, z.pos.z + Math.sin(a) * rr), 1, 0xf4f4f4, 1.2, 0.5, 0.35); }
      if (z.tick <= 0) { z.tick = 0.5; G.shadesNear(z.pos, z.r).forEach((s) => s.damage(z.dps * 2, null, 0, G, { ember: true })); }
      if (z.t <= 0) G.zones.splice(i, 1);
    }
  }
  G.lob = (from, to, delay, radius, dmg, color) => {
    const m = B.part(new T.SphereGeometry(0.35, 10, 8), color, { outline: 0.03 }); scene.add(m); m.position.copy(from);
    let t = -Math.max(0, delay - 0.45); const dur = 0.55, a = from.clone(), b = to.clone(); b.y = G.world.groundAt(b.x, b.z, a.y) + 0.3;
    G.tweens.push((dt) => {
      t += dt; if (t < 0) return false; const k = Math.min(1, t / dur);
      m.position.lerpVectors(a, b, k); m.position.y += Math.sin(k * Math.PI) * 3 * (a.y < b.y + 3 ? 1 : 0); m.rotation.x += dt * 10;
      if (k >= 1) { scene.remove(m); B.fx.ring(b, color, radius + 0.5, 0.4); B.fx.burst(V.copy(b).setY(b.y + 0.4), color, 24, 8, 0.32, 0.5); B.fx.smoke(b, 8, 0x6a5040, 0.9, 1.5, 0.5); B.fx.shake(0.3); B.audio.play('heavy');
        G.shadesNear(b, radius).forEach((s) => s.damage(dmg, b, 10, G)); G.pz.forEach((P) => P.blast(b, radius)); return true; }
      return false;
    });
  };

  // ======================= [powers] BEGIN: movement / timed power helpers =======================
  G.say = (key, msg, t = 2.2) => { G.pzSay = G.pzSay || {}; if (!G.pzSay[key] || G.time > G.pzSay[key]) { G.pzSay[key] = G.time + 4; hud.toast(msg, t); } };
  const pzNear = (pos, pad = 6) => G.pz.filter((P) => Math.hypot(P.L.x - pos.x, P.L.z - pos.z) < P.L.R + pad);
  // world hooks the movement code asks every frame
  G.rampAt = (x, z, y) => { let best = null; for (const P of G.pz) { if (!P.ramps.length) continue; const r = P.rampAt(x, z, y); if (r && (!best || r.y > best.y)) best = r; } return best; };
  G.ceilAt = (x, z, y) => { let best = null; for (const P of G.pz) { if (!P.ceilings.length) continue; const c = P.ceilAt(x, z, y); if (c !== null && (best === null || c < best)) best = c; } return best; };
  G.thermalAt = (pos) => { for (const P of G.pz) { if (!P.thermals.length) continue; const t = P.thermalAt(pos); if (t) return t; } return null; };
  G.swimAt = (pos) => { if (!(G.diveT > 0)) return null; for (const P of G.pz) { if (!P.deeps.length) continue; const w = P.deepAt(pos.x, pos.z); if (w) return w; } return null; };
  // every timed self-effect ends when the active buddy changes (no carrying Speed into a Mochi jump, etc.)
  G.clearTimed = () => {
    const p = G.player; G.speedT = 0; G.shrinkT = 0; G.guardT = 0; p.shield = 0; G.diveT = 0;
    if (G.glide) G.toggleGlide(false, true);
  };
  // Glide: a dark-green seaweed sail above Bento
  G.toggleGlide = (want, silent) => {
    const p = G.player;
    if (!p.sail) { const g = new T.Group(); g.position.y = 2.05; p.root.add(g); const sh = new T.Shape(); sh.moveTo(-1.3, 0); sh.quadraticCurveTo(0, 0.55, 1.3, 0); sh.quadraticCurveTo(0, 0.25, -1.3, 0);
      const m = new T.Mesh(new T.ShapeGeometry(sh, 8), B.toon(0x24563a, { side: T.DoubleSide })); m.rotation.x = -Math.PI / 2 + 0.25; m.scale.set(1, 1.6, 1); g.add(m); B.outline(m, 0.02);
      for (const sd of [-1, 1]) B.part(new T.CylinderGeometry(0.012, 0.012, 1.3, 3), 0x3a8a5a, { x: sd * 0.6, y: -0.6, rz: sd * 0.45, parent: g, outline: 0 }); g.visible = false; p.sail = g; }
    if (want && G.glide) want = false; // casting again folds it
    if (want) {
      if (p.swimming || p.state === 'grapple') return false;
      if (!p.onGround && p.dj && !(G.thermalAt && G.thermalAt(p.pos))) { G.say('djglide', 'Too high and wobbly to spread the sail after a bounce…'); return false; } // [playtest] DJ → swap to Nori → Glide kept the DJ height and broke every glide distance (allowed inside a thermal: it sets the height anyway)
      if (G.ceilAt(p.pos.x, p.pos.z, p.pos.y) !== null) { G.say('ceil', 'No room to spread the sail under this low rock…'); return false; }
      if (p.onGround) { if (p.onRamp && !(G.speedT > 0)) { G.say('ramp', 'Too slippery to jump here…'); return false; } p.vy = 10; p.onGround = false; p.dj = false; p.state = 'move'; p.sq.v += 6; B.audio.play('jump'); }
      G.glide = true; p.sail.visible = true; p.sail.scale.set(0.2, 1, 0.2); B.audio.play('swish'); B.fx.burst(V.copy(p.pos).setY(p.pos.y + 2), 0x6affb0, 12, 3, 0.25, 0.4);
    } else { if (G.glide && !silent) B.audio.play('swish'); G.glide = false; p.sail.visible = false; }
    return true;
  };
  // Dive: only works next to (or in) deep water
  G.startDive = () => {
    const p = G.player; let deep = false, shallow = false;
    for (const P of pzNear(p.pos)) { if (P.deepNear(p.pos, 3.2)) deep = true; if (P.shallowNear(p.pos, 3.2)) shallow = true; }
    if (!deep) { G.say('dive', shallow ? 'This water is too shallow to dive in…' : 'There’s no deep water here to dive into.'); return false; }
    G.diveT = 8; B.fx.burst(V.copy(p.pos).setY(p.pos.y + 1.2), 0xbfe8ff, 20, 3, 0.3, 0.6); B.fx.ring(p.pos, 0xff8a6a, 2.2, 0.35, 0.4); B.audio.play('wave'); p.sq.v += 5; return true;
  };
  // Vine Grapple visuals
  G.vineLine = (from, to, dur = 0.3, color = 0x5ab83a) => {
    const m = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 1, 5), B.toon(color, { emissive: color, emissiveIntensity: 0.4 })); scene.add(m); let t = 0;
    const set = (a, b) => { const len = a.distanceTo(b); m.position.copy(a).lerp(b, 0.5); m.scale.set(1, Math.max(0.01, len), 1); m.quaternion.setFromUnitVectors(V2.set(0, 1, 0), V.subVectors(b, a).normalize()); };
    G.tweens.push((dt) => { t += dt; const k = Math.min(1, t / 0.12); set(from, from.clone().lerp(to, k)); if (t > dur) { scene.remove(m); return true; } return false; }); return m;
  };
  G.vineTo = (r) => {
    const p = G.player, ring = r.ring; p.startGrapple(r.land, r.pos); B.audio.play('swishBig'); p.sq.v += 6;
    const m = G.vineLine(p.pos.clone().setY(p.pos.y + 1.2), r.pos, 99); let t = 0;
    G.tweens.push((dt) => { t += dt; if (p.state !== 'grapple' || t > 2) { scene.remove(m); return true; } const a = p.pos.clone().setY(p.pos.y + 1.1), len = a.distanceTo(r.pos); m.position.copy(a).lerp(r.pos, 0.5); m.scale.set(1, Math.max(0.01, len), 1); m.quaternion.setFromUnitVectors(V2.set(0, 1, 0), V.subVectors(r.pos, a).normalize()); return false; });
    if (ring) ring.pull = 1;
  };
  // Decoy: a fox-fire copy of Bento (a ghostly clone of her model) that spirit plates count as Bento
  G.placeDecoy = () => {
    const p = G.player; if (G.decoy) { scene.remove(G.decoy.g); G.decoy = null; }
    if (!p.onGround) { G.say('decoy', 'The fox-fire copy needs solid ground to stand on…'); return false; }
    const g = p.root.clone(true), mat = new T.MeshBasicMaterial({ color: 0xff9ac8, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false });
    g.traverse((o) => { if (o.isSprite) o.visible = false; else if (o.isMesh) { if (o.userData.outline) o.material = new T.MeshBasicMaterial({ color: 0xff4a9a, side: T.BackSide, transparent: true, opacity: 0.7 }); else o.material = mat; } });
    g.position.copy(p.pos); g.rotation.y = p.yaw; g.scale.copy(p.root.scale); scene.add(g);
    const fire = B.glow(0xff7ab0, 2.4, 0.7); fire.position.y = 1; g.add(fire);
    G.decoy = { g, mat, fire, pos: p.pos.clone(), t: 12, ph: 0 }; B.fx.burst(V.copy(p.pos).setY(p.pos.y + 1), 0xff9ac8, 30, 4, 0.35, 0.7); B.fx.ring(p.pos, 0xff8ab8, 2.5, 0.4); B.audio.play('wake');
    return true;
  };
  function updatePowers(dt) {
    const p = G.player, d = G.activeDef();
    if (G._actDef !== undefined && d !== G._actDef) G.clearTimed(); G._actDef = d;
    G.guardT = Math.max(0, (G.guardT || 0) - dt); if (G.guardT <= 0 && p.shield > 0 && p.shield <= 5.01 && G._guardShield) p.shield = 0; G._guardShield = G.guardT > 0;
    if (G.diveT > 0) { const was = G.diveT; G.diveT = Math.max(0, G.diveT - dt); if (p.swimming && was > 3 && G.diveT <= 3) B.fx.text(V.copy(p.pos).setY(p.pos.y + 2.4), 'Out of breath soon!', 'hurt'); if (p.swimming && Math.random() < dt * 8) B.fx.mote(V.copy(p.pos).setY(p.pos.y + 1.4), 0xd8f4ff, 0.18, 2.2, 0.8); }
    if (G.glide && p.sail) { p.sail.scale.x = p.sail.scale.z = B.damp(p.sail.scale.x, 1, 12, dt); p.sail.rotation.z = Math.sin(G.time * 3) * 0.06; if (Math.random() < dt * 6) B.fx.raw(false, V.copy(p.pos).setY(p.pos.y + 2), { color: 0x6affb0, size: 0.25, size1: 0, life: 0.5, vy: 0.5 }); }
    if (G.glide && (p.onGround || p.swimming || p.state === 'grapple' || p.state === 'dead')) G.toggleGlide(false, true);
    if (G.glide && G.ceilAt(p.pos.x, p.pos.z, p.pos.y) !== null) G.toggleGlide(false, true); // [playtest] fold the sail under a Guard ceiling (glide leak)
    if (G.decoy) { const D = G.decoy; D.t -= dt; D.ph += dt; D.mat.opacity = (0.45 + Math.sin(D.ph * 5) * 0.1) * (D.t < 2 ? (Math.sin(D.t * 20) > 0 ? 1 : 0.3) : 1); D.fire.position.y = 1 + Math.sin(D.ph * 3) * 0.15;
      if (Math.random() < dt * 8) B.fx.mote(V.copy(D.pos).add(V2.set((Math.random() - 0.5) * 0.8, 0.3 + Math.random() * 1.4, (Math.random() - 0.5) * 0.8)), 0xff9ac8, 0.2, 0.8, 0.8);
      if (D.t <= 0) { B.fx.burst(V.copy(D.pos).setY(D.pos.y + 1), 0xff9ac8, 20, 3, 0.3, 0.5); scene.remove(D.g); G.decoy = null; } }
  }
  // ======================= [powers] END =======================

  // ---------- puzzle solved: free the buddy, then the rescue cutscene ----------
  G.onPuzzleSolved = (L) => {
    L.state = 'free'; const c = L.creature; c.state = 'awake'; B.audio.play('wake'); L.awaitFree = true; // the buddy waits until Bento comes over and interacts
  };
  function tutSkipVisible() { return !!G.cs; }
  function skipTutorial() {
    const S = G.cs; if (!tutSkipVisible()) return; G.sayB.hide(); B.audio.play('click');
    if (S.type === 'talk') { S.li = S.lines.length; updateTalkCS(0); }
    else { $('buddyCard').className = 'panel'; if (!S.landed) { S.landed = 1; S.c.remove(); recruit(S.c.def, S.L); } endCS(); }
  }
  $('csSkip').onclick = skipTutorial;

  // ---------- short talk scene with a buddy (every line waits for Continue) ----------
  function startTalkCS(L, lines, onEnd) {
    if (G.state !== 'playing') { setTimeout(() => startTalkCS(L, lines, onEnd), 500); return; }
    const p = G.player, c = L.creature; p.state = 'move'; p.vel.set(0, 0, 0); p.iframes = 0; p.pos.y = G.world.heightAt(p.pos.x, p.pos.z); p.vy = 0; p.onGround = true;
    // a slow flight over the whole course that ends on the caged buddy, then A/B shots of whoever is speaking
    const P = L.puzzleObj, cam = camera.position.clone(), look = p.pos.clone().setY(p.pos.y + 1.2);
    G.cs = { type: 'talk', L, c, P, lines, li: 0, onEnd, phase: P ? 'fly' : 'talk', t: 0, cam, look, fly: 7.5 };
    c.cs = true; setState('cutscene'); $('csBars').classList.add('on');
  }
  function updateTalkCS(dt) {
    const S = G.cs, p = G.player, c = S.c; S.t += dt;
    if (S.phase === 'fly' && S.li < S.lines.length) {
      const P = S.P, L = S.L, y0 = L.y0, u = B.smooth(Math.min(1, S.t / S.fly)), a = B.lerp(0.25, 2.75, u), sc = L.R / 21, R = B.lerp(27, 21, u) * sc;
      const w = P.at(Math.cos(a) * R, Math.sin(a) * R); S.cam.set(w.x, y0 + (B.lerp(13, 17, Math.sin(u * Math.PI)) + (1 - u) * 2) * Math.sqrt(sc), w.z);
      const ctr = P.at(0, 0), k = B.smooth(B.clamp((u - 0.55) / 0.45, 0, 1)); S.look.set(ctr.x, y0 + 1.5, ctr.z).lerp(L.top.clone().setY(L.top.y + 0.9), k); S.noCut = true; S.snap = true;
      c.update(dt, p.pos); p.animate(dt, G, false);
      if (S.t >= S.fly) { S.phase = 'talk'; S.noCut = false; }
      return;
    }
    if (!G.sayB.on) {
      if (S.li >= S.lines.length) { G.cs = null; c.cs = false; $('csBars').classList.remove('on'); setState('playing'); G.cam.yaw = p.yaw + Math.PI; S.onEnd && S.onEnd(); return; }
      const l = S.lines[S.li++]; S.who = l[0]; G.sayB.say(l[1], 0.4, l[2] || '', l[0] === 'bento' ? 'Bento' : c.def.name, true);
      // A/B camera: a hard cut to whoever is talking
      if (S.who === 'bento') { const f = new T.Vector3(c.base.x - p.pos.x, 0, c.base.z - p.pos.z).normalize(); S.cam.copy(p.pos).addScaledVector(f, 3.4).add(new T.Vector3(-f.z * 1.1, 1.5, f.x * 1.1)); S.look.copy(p.pos).setY(p.pos.y + 1.25); }
      else { const cg = S.L.cageL, w = S.P ? S.P.at(cg[0] + 3.4, cg[1] + 1.0) : c.base.clone(); S.cam.set(w.x, S.L.top.y + 1.5, w.z); S.look.copy(c.base).setY(c.base.y + 0.8); }
      S.snap = true;
    }
    p.yaw = B.dampAngle(p.yaw, Math.atan2(c.base.x - p.pos.x, c.base.z - p.pos.z), 8, dt); p.vel.set(0, 0, 0); p.state = 'move'; p.animate(dt, G, false);
    if (S.who === 'bento') p.arms[1].sh.rotation.set(-1.9, 0, -0.4 + Math.sin(G.time * 10) * 0.2);
    c.update(dt, p.pos);
    G.sayB.update(dt, S.who === 'buddy' ? c.base.clone().setY(c.base.y + 1.5) : p.pos.clone().setY(p.pos.y + 2.35), camera, G.W, G.H);
  }

  // ---------- bento buddy rescue cutscene ----------
  const GREET = ['Bento!! You came for me!', 'Is it over? Are the Shades gone?', 'Wheee! Do that squish again!', 'I knew someone would come!', 'Eep! Oh — it’s you, Bento!', 'Phew… it was so dark out here.', 'My hero has chopsticks!', 'You smell like rice and courage!', 'Hehe, that tickles!', 'Did you see me hold on? I was SO brave!'];
  const THANK = ['Thank you, Bento! I’ll fight by your side!', 'Thanks! Let me ride in your box — my power is yours!', 'Thank you so much! Let’s go save the others!', 'I owe you one! Count me in!', 'Thank you! The Shade King won’t know what hit him!', 'Arigatō, Bento! Let’s roll!', 'Thanks for saving me! I’m ready to help!', 'You’re the best! Where to next?'];
  const pickLine = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function startRecruitCS(c) {
    const p = G.player; p.state = 'move'; p.vel.set(0, 0, 0); p.vy = 0; p.pos.y = G.world.heightAt(p.pos.x, p.pos.z); p.onGround = true; p.iframes = 0; p.shield = 0;
    { const L = c.lm, w = L.puzzleObj ? L.puzzleObj.rescueSpot() : { x: p.pos.x, z: p.pos.z }; p.pos.set(w.x, 0, w.z); p.pos.y = G.world.groundAt(w.x, w.z, 99); p.yaw = Math.atan2(p.pos.x - L.top.x, p.pos.z - L.top.z); } // on the plateau, facing away from the cage
    G.safePos.copy(p.pos);
    const f = p.forward(new T.Vector3()), slot = p.slots.find((s) => !s.def);
    const cam = p.pos.clone().addScaledVector(f, 3.7).add(new T.Vector3(f.z * 0.7, 1.75, -f.x * 0.7));
    G.cs = { type: 'recruit', L: c.lm, c, t: 0, phase: 'come', from: c.g.position.clone(), yaw0: p.yaw, f, cam, look: p.pos.clone().setY(p.pos.y + 1.05), slot, slotScale: slot ? slot.g.getWorldScale(new T.Vector3()).x : 0.4 };
    c.cs = true; c.state = 'held'; p.arms.forEach((a) => (a.stick.visible = false));
    setState('cutscene'); $('csBars').classList.add('on');
  }
  // [world] a grove whose cage holds a relic: a short celebration instead of the recruit scene
  function collectRelic(L) {
    const c = L.creature, p = G.player, from = c.g.position.clone(); L.state = 'recruited'; let t = 0; B.audio.play('wave'); p.sq.v += 6;
    G.tweens.push((dt) => { t += dt; const k = Math.min(1, t / 1.1), to = p.pos.clone().setY(p.pos.y + 1.4); c.g.position.lerpVectors(from, to, B.smooth(k)); c.g.position.y += Math.sin(k * Math.PI) * 3; c.m.body.rotation.y += dt * 12;
      if (Math.random() < 0.6) B.fx.mote(c.g.position.clone().setY(c.g.position.y + 0.8), c.kind === 'heart' ? 0xff8aa8 : 0xffe080, 0.25, 0.8, 0.6);
      if (k >= 1) { c.remove(); G.grantReward(c.kind, to); G.saveSoon = true; B.fx.ring(p.pos, 0xffe080, 4, 0.5); B.fx.text(to.clone().setY(to.y + 1.4), c.kind === 'heart' ? '+20 max HP!' : 'Golden Lid!', 'big parry'); p.sq.v -= 6; addUmami(2); if (L.puzzleObj) G.chat.push(...L.puzzleObj.outro()); return true; } return false; });
  }
  G.startRecruitCS = (c) => startRecruitCS(c);
  function showBuddyCard(def) {
    const n = Math.min(G.roster.length + 1, BOX), el = $('buddyCard');
    el.querySelector('.ic').innerHTML = ''; el.querySelector('.ic').appendChild(B.bentoIcon(def, 96));
    el.querySelector('h3').textContent = def.name; el.querySelector('.kind').innerHTML = B.badge(def) + ' the ' + def.kind; el.className = 'panel on r-' + def.rarity;
    el.querySelector('.kind').innerHTML = B.powerTag(def) + ' the ' + def.kind;
    el.querySelector('.sk').innerHTML = `<b>${def.skill.name}</b> <span class="cost">${B.g('ability')}</span><br>${def.skill.desc}`;
    el.querySelector('.pv').innerHTML = `<b>Puzzle use</b><br>${def.use}`;
    el.querySelector('.note').innerHTML = G.roster.length >= BOX ? `Your box is full — this card goes to your <b>hand</b>. Swap buddies anytime in the backpack (${B.g('pack')}).` : '';
    el.querySelector('.cont').innerHTML = 'Continue ' + B.g('confirm');
    
  }
  function continueCS() {
    const S = G.cs; if (!S || S.phase !== 'present') return;
    $('buddyCard').className = 'panel';
    if (S.L && S.L.order === 0 && !S.explained) { S.explained = true; S.phase = 'explain'; S.li = 0; S.t = 0; return; }
    S.phase = 'toss'; S.t = 0; B.audio.play('swishBig'); G.player.sq.v += 8;
  }
  $('buddyCard').querySelector('.cont').onclick = continueCS;
  function endCS() {
    const p = G.player, L = G.cs && G.cs.L; G.cs = null; if (L && L.puzzleObj) G.chat.push(...L.puzzleObj.outro()); p.arms.forEach((a) => (a.stick.visible = true)); p.yaw = p.yaw % (Math.PI * 2);
    $('csBars').classList.remove('on'); setState('playing'); G.cam.yaw = p.yaw + Math.PI;
  }
  function updateCS(dt) {
    const S = G.cs, p = G.player, c = S.c, I = B.input, f = S.f; if (!(G.sayB.waiting && (S.phase === 'squish' || S.phase === 'present'))) S.t += dt; const t = S.t;
    const hands = p.pos.clone().addScaledVector(f, 0.72); hands.y += 0.62;
    const up = p.pos.clone().addScaledVector(f, 1.05); up.y += 1.72;
    let arms = 'hold', eyes = null;
    if (S.phase === 'come') {
      const k = B.clamp((t - 0.15) / 0.9, 0, 1), e = B.smooth(k);
      c.g.position.lerpVectors(S.from, hands, e); c.g.position.y += Math.sin(k * Math.PI) * 3; c.g.scale.setScalar(1 - 0.48 * e); c.g.rotation.y = S.yaw0 + (1 - e) * 8;
      arms = k > 0.55 ? 'hold' : 'reach'; if (k >= 1) { S.phase = 'squish'; S.t = 0; p.sq.v -= 4; B.audio.play('land'); }
    } else if (S.phase === 'squish') {
      if (!S.greeted) { S.greeted = true; G.sayB.say(pickLine(GREET), 1.5, '', c.def.name, true); }
      c.g.position.copy(hands); c.g.rotation.y = S.yaw0 + Math.sin(t * 3) * 0.15;
      for (const at of [0.35, 1.0]) if (t >= at && !S['s' + at]) {
        S['s' + at] = 1; c.m.body.scale.set(1.55, 0.5, 1.55); p.sq.v -= 5; B.audio.play('jump'); B.input.rumble(0.25, 0.4, 90);
        B.fx.text(hands.clone().add(new T.Vector3(0, 0.7, 0)), 'squish!', 'squish'); B.fx.burst(hands, 0xffb0d0, 10, 2.5, 0.25, 0.5);
      }
      arms = (t > 0.3 && t < 0.52) || (t > 0.95 && t < 1.17) ? 'squeeze' : 'hold'; eyes = 0.15;
      if (t > 1.75) { S.phase = 'present'; S.t = 0; }
    } else if (S.phase === 'present') {
      const k = B.smooth(B.clamp(t / 0.5, 0, 1)); c.g.position.lerpVectors(hands, up, k); c.g.rotation.y = S.yaw0 + Math.sin(t * 2) * 0.2; arms = 'up';
      S.look.lerp(p.pos.clone().addScaledVector(f, 0.5).setY(p.pos.y + 1.45), 0.08); S.cam.lerp(p.pos.clone().addScaledVector(f, 3.1).add(new T.Vector3(f.z * 0.65, 1.35, -f.x * 0.65)), 0.05);
      if (!S.thanked && t > 0.05) { S.thanked = true; G.sayB.say(pickLine(THANK), 0.6, '', c.def.name, true); }
      if (t > 0.55 && !S.card && !G.sayB.on) { S.card = true; showBuddyCard(c.def); B.audio.play('recruit'); B.fx.burst(up, 0xffe080, 18, 3, 0.3, 0.7); }
      if (S.card && t > 0.9 && !G.sayB.on && (I.mouse.lp || I.hit('Enter') || I.hit('Space') || I.hit('KeyE') || I.padHit(0) || I.padHit(2))) continueCS();
    } else if (S.phase === 'explain') {
      c.g.position.lerp(up, 0.2); c.g.rotation.y = S.yaw0 + Math.sin(t * 2) * 0.2; arms = 'up';
      const pk = B.input.mode === 'pad' ? 'Y' : 'Tab', ab = B.input.mode === 'pad' ? 'RT' : 'F';
      const L2 = [
        ['buddy', `Thank you, Bento! I’ll ride in your bento box now, and my ${c.def.power} is yours to use!`],
        ['buddy', `Press ${ab} to use the power of whichever buddy is active.`],
        ['buddy', 'The Shades sealed the others away too — and every seal needs a different power to break.'],
        ['buddy', B.input.mode === 'pad' ? `When you have more of us, open your backpack with Y, highlight a buddy and press A to make them active. B backs out, and X swaps in a spare card.` : `When you have more of us, open your backpack with Tab, highlight a buddy and press Enter to make them active. Esc backs out, X swaps in a spare card, or tap 1–9 to swap fast!`],
        ['buddy', 'Look at each puzzle, think about whose power fits… then swap and try it!'],
        ['bento', 'Leave it to me! Hop in, buddy!'],
      ];
      if (!G.sayB.on) { if (S.li >= L2.length) { S.phase = 'toss'; S.t = 0; B.audio.play('jump'); p.sq.v += 8; } else { const l = L2[S.li++]; S.who = l[0]; G.sayB.say(l[1], 0.4, '', l[0] === 'bento' ? 'Bento' : c.def.name, true); } }
      G.sayB.update(dt, S.who === 'buddy' ? c.g.position.clone().setY(c.g.position.y + 0.7) : p.pos.clone().setY(p.pos.y + 2.3), camera, G.W, G.H);
      if (S.who === 'bento') { arms = 'hold'; }
    } else if (S.phase === 'toss') {
      p.yaw = S.yaw0 + Math.PI * B.smooth(B.clamp((t - 0.15) / 0.45, 0, 1));
      const top = up.clone(); top.y += 3;
      S.look.lerp(p.pos.clone().setY(p.pos.y + 1.55), 0.08); S.cam.lerp(p.pos.clone().addScaledVector(f, 3.8).add(new T.Vector3(f.z * 0.9, 1.9, -f.x * 0.9)), 0.04);
      if (t < 0.5) { const k = t / 0.5; c.g.position.lerpVectors(up, top, 1 - (1 - k) * (1 - k)); }
      else if (!S.landed && !S.slot) { // box is full: the buddy becomes a card in your hand
        S.landed = 1; S.landT = t; B.fx.burst(c.g.position, 0xffe080, 30, 5, 0.35, 0.7); B.fx.ring(p.pos, 0xffe080, 3, 0.4); c.remove(); recruit(c.def, S.L);
      }
      else if (!S.landed) {
        const sp = S.slot ? S.slot.g.getWorldPosition(new T.Vector3()) : p.pos.clone().setY(p.pos.y + 1.4), k = B.clamp((t - 0.5) / 0.55, 0, 1);
        c.g.position.lerpVectors(top, sp, k * k); c.g.scale.setScalar(B.lerp(0.52, S.slotScale, k));
        if (k >= 1) { S.landed = 1; S.landT = t; c.remove(); recruit(c.def, S.L); B.fx.burst(sp, 0xffe080, 22, 4, 0.3, 0.6); p.sq.v -= 6; B.input.rumble(0.4, 0.4, 120); }
      }
      if (!S.landed) c.g.rotation.y += dt * 14;
      arms = t < 0.3 ? 'throw' : 'idle';
      if (S.landed && t > S.landT + 0.45) { S.phase = 'pose'; S.t = 0; S.py = p.pos.y; S.yawP = p.yaw; }
    } else if (S.phase === 'pose') {
      // a happy spin-hop that lands in a kawaii pose: peace sign, head tilt, wink, sparkles
      const hop = Math.min(1, t / 0.5);
      p.pos.y = S.py + Math.sin(hop * Math.PI) * 0.85; p.yaw = S.yawP + B.smooth(hop) * Math.PI; p.rig.rotation.y = hop < 1 ? B.smooth(hop) * Math.PI * 2 : 0;
      S.look.lerp(p.pos.clone().setY(S.py + 1.15), 0.12); S.cam.lerp(p.pos.clone().setY(S.py).addScaledVector(f, 3.0).add(new T.Vector3(f.z * 0.55, 1.35, -f.x * 0.55)), 0.08);
      if (hop >= 1 && !S.posed) { S.posed = true; p.sq.v -= 7; B.audio.play('recruit'); B.fx.burst(p.pos.clone().setY(S.py + 1.4), 0xffb8d8, 26, 4, 0.3, 0.7); B.fx.burst(p.pos.clone().setY(S.py + 1.6), 0xffe080, 16, 3, 0.25, 0.6);
        B.fx.text(p.pos.clone().setY(S.py + 2.7), 'Kawaii! ✌', 'big parry'); B.input.rumble(0.3, 0.3, 90); }
      if (S.posed && Math.random() < dt * 10) B.fx.mote(p.pos.clone().add(new T.Vector3((Math.random() - 0.5) * 1.6, S.py - p.pos.y + 0.6 + Math.random() * 1.8, (Math.random() - 0.5) * 1.6)), Math.random() < 0.5 ? 0xffb8d8 : 0xfff0a0, 0.3, 0.7, 1.2);
      arms = S.posed ? 'kawaii' : 'up';
      if (t > 2.4) { p.pos.y = S.py; p.rig.rotation.set(0, 0, 0); p.head.rotation.z = 0; p.eyes.forEach((e) => (e.scale.y = 1)); return endCS(); }
    }
    if (G.sayB.on && (S.phase === 'squish' || S.phase === 'present')) G.sayB.update(dt, c.g.position.clone().setY(c.g.position.y + 0.8), camera, G.W, G.H);
    // springy buddy body
    const bs = c.m.body.scale; bs.x = B.damp(bs.x, 1, 9, dt); bs.z = bs.x; bs.y = B.damp(bs.y, 1, 9, dt);
    if (S.phase !== 'toss' || !S.landed) c.m.eyes.forEach((e) => (e.scale.y = S.phase === 'squish' ? 0.2 : 1));
    // Bento's pose on top of her base animation
    p.vel.set(0, 0, 0); p.state = 'move'; p.animate(dt, G, false);
    const arm = (i, x, y, z) => p.arms[i].sh.rotation.set(x, y, z);
    if (arms === 'hold') { arm(0, -0.95, 0, 0.55); arm(1, -0.95, 0, -0.55); }
    else if (arms === 'reach') { arm(0, -1.5, 0, 0.15); arm(1, -1.5, 0, -0.15); }
    else if (arms === 'squeeze') { arm(0, -0.95, 0, 1.0); arm(1, -0.95, 0, -1.0); }
    else if (arms === 'up') { arm(0, -2.05, 0, 0.35); arm(1, -2.05, 0, -0.35); p.head.rotation.x = -0.15; }
    else if (arms === 'throw') { arm(0, -3.0, 0, 0.15); arm(1, -3.0, 0, -0.15); }
    else if (arms === 'kawaii') { const w = Math.sin(G.time * 7) * 0.08; arm(1, -2.55 + w, 0.35, -0.75); arm(0, -0.35, 0, 1.05); p.head.rotation.z = 0.24; p.rig.rotation.z = -0.07; p.eyes[1].scale.y = 0.12; p.eyes[0].scale.y = 1; }
    if (eyes !== null) p.eyes.forEach((e) => (e.scale.y = eyes));
  }

  function recomputeMods() {
    G.mods = baseMods();
    const p = G.player; p.maxHp = 100 + G.mods.maxHp + ((G.relics && G.relics.hearts) || 0) * 20; // [world] heart relics p.hp = Math.min(p.hp, p.maxHp); p.dashCharges = Math.min(p.dashCharges, G.mods.dashCharges);
  }
  G.recomputeMods = recomputeMods;
  // ---------- the Thief: snatches a buddy and runs; catch it to get them back ----------
  G.thiefSteal = (th) => {
    const opts = G.roster.map((r, i) => (r.stolen ? -1 : i)).filter((i) => i >= 0); if (!opts.length || th.loot) return;
    const idx = opts[Math.floor(Math.random() * opts.length)], r = G.roster[idx], p = G.player;
    r.stolen = true; th.loot = { idx, def: r.def };
    const sl = p.slots[idx]; if (sl) sl.g.visible = false;
    const g = new T.Group(); g.position.set(0, 1.05, -0.5); g.scale.setScalar(0.42); g.rotation.y = Math.PI; th.body.add(g); r.def.build(g); B.warm(g, 0.35); th.lootG = g;
    th.lootGlow = B.glow(0xffd040, 2.4, 0.8); th.lootGlow.position.set(0, 1.4, -0.5); th.body.add(th.lootGlow);
    if (sl) { const from = sl.g.getWorldPosition(new T.Vector3()); th.body.updateMatrixWorld(true); g.userData.home = g.position.clone(); g.position.copy(th.body.worldToLocal(from.clone())); }
    G.stealCam = { t: 0, dur: 1.7, th, g, fromLocal: g.position.clone() }; G.inputOK = false; $('csBars').classList.add('on'); document.body.classList.add('stealcam'); th.fleeT = 0;
    recomputeMods(); hud.renderActive(G); B.audio.play('fail'); B.fx.burst(V.copy(p.pos).setY(p.pos.y + 1.4), 0xffd040, 18, 5, 0.3, 0.5); B.input.rumble(0.6, 0.6, 250); p.sq.v -= 6;
    hud.banner('A Thief stole ' + r.def.name + '!', 'Chase it down — hit it in the light to get your buddy back', 3, false);
  };
  // a defeated Snuffer's stolen fire flies home and relights its lantern
  G.returnFire = (sn, tc) => {
    const from = sn.lan ? sn.lan.getWorldPosition(new T.Vector3()) : sn.pos.clone().setY(sn.pos.y + 1); tc.updTop(); const to = tc.top.clone();
    const spr = B.glow(0xffa040, 1.6, 1); spr.position.copy(from); scene.add(spr); let t = 0;
    B.fx.burst(from, 0xffb050, 14, 4, 0.3, 0.5);
    G.tweens.push((dt) => {
      t += dt; const k = Math.min(1, t / 0.9); spr.position.lerpVectors(from, to, B.smooth(k)); spr.position.y += Math.sin(k * Math.PI) * 3;
      spr.scale.setScalar(1.4 + Math.sin(t * 30) * 0.2); if (Math.random() < 0.8) B.fx.raw(true, spr.position, { color: 0xffa040, size: 0.35, size1: 0, life: 0.35 });
      if (k >= 1) { scene.remove(spr); if (!tc.lit) tc.setLit(true); else { tc.fuel = 1; B.fx.burst(to, 0xffb050, 12, 3, 0.25, 0.4); } return true; }
      return false;
    });
  };
  function returnLoot(th) {
    const L = th.loot; th.loot = null; const r = G.roster[L.idx], p = G.player; if (!r || r.def !== L.def) return;
    const from = th.lootG.getWorldPosition(new T.Vector3()); th.body.remove(th.lootG); th.body.remove(th.lootGlow);
    const m = new T.Group(); m.scale.setScalar(0.45); L.def.build(m); B.warm(m, 0.35); scene.add(m); m.position.copy(from);
    let t = 0; G.tweens.push((dt) => {
      t += dt; const k = Math.min(1, t / 0.8), sl = p.slots[L.idx], to = sl ? sl.g.getWorldPosition(new T.Vector3()) : p.pos.clone().setY(p.pos.y + 1.4);
      m.position.lerpVectors(from, to, B.smooth(k)); m.position.y += Math.sin(k * Math.PI) * 3; m.rotation.y += dt * 12;
      if (k >= 1) { scene.remove(m); r.stolen = false; if (sl) { sl.g.visible = true; sl.jump = 1.2; } recomputeMods(); hud.renderActive(G); B.audio.play('recruit'); B.fx.burst(to, 0xffe080, 16, 3, 0.25, 0.5); hud.toast(L.def.name + ' hopped back into the box!'); return true; }
      return false;
    });
  }
  function rescued() { return G.roster.length + G.hand.length; }
  function recruit(def, L) {
    const p = G.player;
    if (L) L.state = 'recruited'; G.saveSoon = true;
    if (G.debugArena && [...G.roster, ...G.hand].some((r) => r.def.id === def.id)) { hud.banner('Gauntlet cleared!', 'Every obstacle beaten — nice work, Bento!', 4, true); }
    else if (G.roster.length < BOX) {
      p.addToPack(def); G.roster.push({ def, cd: 0 }); recomputeMods();
      hud.renderActive(G);
      hud.banner(def.name + ' joined Bento’s Box!', `${B.powerTag(def)} ${def.skill.name} · ${B.g('ability')} to use`, 3.6, true);
    } else {
      G.hand.push({ def });
      hud.banner(def.name + '’s card added to your hand', `Your box is full — swap buddies anytime in the backpack (${B.g('pack')})`, 4, true);
    }
    hud.renderPack(G);
    B.audio.play('recruit'); B.fx.burst(V.copy(p.pos).setY(p.pos.y + 1.5), 0xffe080, 30, 6, 0.35, 0.8); B.fx.ring(p.pos, 0xffe080, 5, 0.5);
    addUmami(2); p.dashCharges = G.mods.dashCharges;
    if (L && G.world.liftVeil(L)) setTimeout(() => G.state === 'playing' && hud.toast('The Shade veil lifts — the trail continues!', 3.5), 3800);
    if (!G.debugArena && G.world.landmarks.every((l) => l.state === 'recruited') && G.world.hidden.every((h) => h.found)) setTimeout(() => G.state === 'playing' && hud.banner('Every grove is free… for now!', 'More sealed groves may still be out there — keep exploring', 4), 4200);
  }
  // inside a grove whose buddy lends its power (the first one), you can use it before you own any buddy
  function updateGuest() {
    let g = null;
    if (!G.roster.length) for (const P of G.pz) if (P.lend && !P.solved && Math.hypot(P.L.x - G.player.pos.x, P.L.z - G.player.pos.z) < P.L.R + 3) g = P.L.creature.def;
    const cur = G.guestR ? G.guestR.def : null;
    if (g !== cur) { G.guestR = g ? { def: g, cd: 0, guest: true } : null; hud.renderActive(G); if (g) hud.toast(`${g.name} is lending you ${g.power}! Press ${B.input.mode === 'pad' ? 'RT' : 'F'}`, 3); }
  }
  function castSkill(i = G.active) {
    const r = G.roster[i] || (G.roster.length ? null : G.guestR); if (!r) { hud.toast(G.roster.length ? 'Pick a buddy first' : 'Rescue a bento buddy to use their power'); return; }
    if (r.stolen) { hud.toast(r.def.name + ' was stolen by a Thief — catch it!'); return; }
    if (r.cd > 0) { if (r.def.skill.cd > 1.5) hud.toast(r.def.skill.name + ' is recharging…', 1.5); return; }
    if (G.player.state === 'dead') return;
    { const d = G.activeDef(); if (G._actDef !== undefined && d !== G._actDef) G.clearTimed(); G._actDef = d; } // [powers] a swap ends timed effects before the new cast, not after it
    r.cd = r.def.skill.cd; B.castSkill(G, r.def);
    const sl = G.player.slots[i]; if (sl && !r.guest) sl.jump = 0.8; hud.pulseActive();
  }

  // ---------- backpack inventory: box (6) + hand of spare cards ----------
  // Backpack: the camera swings to Bento's bento box; pick a buddy right on the box. Its card pops up beside it.
  const INV = { box: 0, hand: 0, stT: 0 };
  function openInventory() {
    if (G.state !== 'playing' || G.player.state === 'dead') return;
    INV.prevZoom = G.cam.zoom; G.cam.zoom = 0; INV.dist = INV.dist || 1.55; INV.box = G.roster[G.active] ? G.active : 0; INV.hand = B.clamp(INV.hand, 0, Math.max(0, G.hand.length - 1)); INV.stT = 0.2;
    setState('pick'); renderInventory(); B.audio.play('click');
  }
  function closeInventory() { G.cam.zoom = Math.max(0.3, INV.prevZoom || 0.42); setState('playing'); B.audio.play('swish'); const p = G.player; if (p.selGlow) p.selGlow.visible = false; p.slots.forEach((o) => (o.sel = 0)); }
  function swapCard() {
    const h = G.hand[INV.hand], b = G.roster[INV.box]; if (!h) return; if (b && b.stolen) { hud.toast('That buddy is with a Thief right now'); return; }
    if (!b) { G.hand.splice(INV.hand, 1); G.player.addToPack(h.def); G.roster.push({ def: h.def, cd: 0 }); INV.box = G.roster.length - 1; }
    else { G.roster[INV.box] = { def: h.def, cd: 0 }; G.hand[INV.hand] = { def: b.def }; G.player.setSlot(INV.box, h.def); }
    INV.hand = B.clamp(INV.hand, 0, Math.max(0, G.hand.length - 1));
    hud.renderActive(G); recomputeMods(); hud.renderPack(G); renderInventory(); B.audio.play('recruit'); B.input.rumble(0.3, 0.3, 90);
  }
  // slots you can land on: every buddy, plus one empty slot when there's a spare card to put in it
  function invSlots() { const out = G.roster.map((r, i) => i); if (G.hand.length && G.roster.length < BOX) out.push(G.roster.length); return out; }
  const slotScreen = (i) => { const sl = G.player.slots[i]; if (!sl) return null; const v = sl.g.getWorldPosition(new T.Vector3()).project(camera); return { x: (v.x * 0.5 + 0.5) * G.W, y: (-v.y * 0.5 + 0.5) * G.H }; };
  function selectSlot(i) {
    if (i === INV.box) return; INV.box = i; // only highlights: A makes it active
    renderInventory(); B.audio.play('click'); B.input.rumble(0.1, 0.2, 40);
  }
  function chooseSlot(i) { if (!G.roster[i]) return; if (G.roster[i].stolen) { hud.toast('That buddy is with a Thief right now'); return; } G.active = i; hud.renderActive(G); hud.pulseActive && hud.pulseActive(); B.audio.play('recruit'); closeInventory(); B.input.pressed.delete('Space'); B.input.pressed.delete('Enter'); }
  // move the highlight toward the buddy that lies in that direction on screen
  function moveSel(dx, dy) {
    const from = slotScreen(INV.box); if (!from) return; let best = null, bs = 1e9;
    for (const i of invSlots()) { if (i === INV.box) continue; const q = slotScreen(i); const vx = q.x - from.x, vy = q.y - from.y, along = vx * dx + vy * dy; if (along < 6) continue; const side = Math.abs(vx * dy - vy * dx), sc = along + side * 2.2; if (sc < bs) { bs = sc; best = i; } }
    if (best !== null) selectSlot(best);
  }
  function inventoryInput(I) {
    if (I.hit('Escape') || I.hit('Tab') || I.padHit(1) || I.padHit(3)) return closeInventory(); // back out: the active buddy stays as it was
    const nh = G.hand.length;
    if (I.hit('ArrowRight') || I.hit('KeyD') || I.padHit(15)) moveSel(1, 0);
    if (I.hit('ArrowLeft') || I.hit('KeyA') || I.padHit(14)) moveSel(-1, 0);
    if (I.hit('ArrowDown') || I.hit('KeyS') || I.padHit(13)) moveSel(0, 1);
    if (I.hit('ArrowUp') || I.hit('KeyW') || I.padHit(12)) moveSel(0, -1);
    for (let i = 0; i < BOX; i++) if (I.hit('Digit' + (i + 1)) && G.roster[i]) selectSlot(i);
    // spare cards (only when the box is full): bumpers / Q E flip through them
    if (nh && (I.hit('KeyE') || I.padHit(5))) { INV.hand = (INV.hand + 1) % nh; renderInventory(); B.audio.play('click'); }
    if (nh && (I.hit('KeyQ') || I.padHit(4))) { INV.hand = (INV.hand - 1 + nh) % nh; renderInventory(); B.audio.play('click'); }
    if (nh && (I.hit('KeyX') || I.padHit(2))) { if (G.roster[INV.box] || G.roster.length < BOX) swapCard(); }
    if (I.hit('Enter') || I.hit('Space') || I.padHit(0)) { if (G.roster[INV.box]) return chooseSlot(INV.box); if (nh) swapCard(); }
    // left stick, with a little repeat delay
    const P = I.pad; INV.stT -= 1 / 60;
    if (Math.abs(P.lx) < 0.3 && Math.abs(P.ly) < 0.3) INV.stT = 0;
    else if (INV.stT <= 0 && (Math.abs(P.lx) > 0.55 || Math.abs(P.ly) > 0.55)) { INV.stT = 0.28; if (Math.abs(P.lx) > Math.abs(P.ly)) moveSel(Math.sign(P.lx), 0); else moveSel(0, Math.sign(P.ly)); }
    // mouse: click a buddy on the box
    if (I.mouse.lp && !I.padHit(2)) { let best = null, bd = 70; for (const i of invSlots()) { const q = slotScreen(i), d = Math.hypot(q.x - I.mouse.x, q.y - I.mouse.y); if (d < bd) { bd = d; best = i; } } if (best !== null) { if (best === INV.box && G.roster[best]) chooseSlot(best); else selectSlot(best); } I.mouse.lp = false; }
  }
  const cardHTML = (def, key) => `<div class="ic" data-icon="${def.id}"></div>${B.badge(def)}<h4>${def.name}</h4><div class="kind">the ${def.kind}</div>
    <div class="sk">${B.powerTag(def)} <b>${def.skill.name}</b>${key ? ' ' + key : ''}<br>${def.skill.desc}</div>
    <div class="pv"><b>Puzzle use</b><br>${def.use}</div>`;
  function paintIcons(root, size) { root.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = ''; el.appendChild(B.bentoIcon(B.bentoById(el.dataset.icon), size)); }); }
  function renderInventory() {
    const card = $('invCard'), hand = $('invHand'), nh = G.hand.length, r = G.roster[INV.box];
    if (r) {
      card.className = 'panel r-' + r.def.rarity;
      card.innerHTML = `<div class="top"><span class="ic" data-icon="${r.def.id}"></span><div><h4>${r.def.name}${INV.box === G.active ? ' <i class="act">ACTIVE</i>' : ''}</h4>${B.powerTag(r.def)}</div></div>
        <div class="sk"><b>${r.def.skill.name}</b>${r.cd > 1 ? ` <span class="cost">${Math.ceil(r.cd)}s</span>` : ''}<br>${r.def.skill.desc}</div>
        <div class="pv"><b>Puzzle use:</b> ${r.def.use}</div>${r.stolen ? '<div class="pv warn">Stolen by a Thief!</div>' : ''}`;
    } else card.innerHTML = `<div class="sk">Empty slot${nh ? ` · ${B.g('swap')} to add the card from your hand` : ''}</div>`, card.className = 'panel empty';
    paintIcons(card, 40);
    $('invR').style.display = nh ? '' : 'none';
    if (nh) {
      const order = []; for (let k = Math.min(nh, 4) - 1; k >= 0; k--) order.push((INV.hand + k) % nh);
      const fl = B.input.mode === 'pad' ? B.g('skill5') + ' ' + pillRB : '<kbd>Q</kbd> <kbd>E</kbd>';
      const hd = G.hand[INV.hand].def;
      hand.innerHTML = `<div class="stack">${order.slice(0, -1).map((idx, k) => `<div class="hcard panel back" style="--d:${order.length - 1 - k}" data-h="${idx}"></div>`).join('')}<div class="hcard panel front">
          <div class="top"><span class="ic" data-icon="${hd.id}"></span><div><h4>${hd.name}</h4>${B.powerTag(hd)}</div></div><div class="sk"><b>${hd.skill.name}</b><br>${hd.skill.desc}</div></div></div>
        <div class="nav"><button id="hPrev">‹</button><span>${INV.hand + 1}/${nh} ${fl}</span><button id="hNext">›</button><button class="go" id="hSwap">${B.g('swap')} ${r ? 'Swap in' : 'Add'}</button></div>`;
      $('hPrev').onclick = () => { INV.hand = (INV.hand - 1 + nh) % nh; renderInventory(); }; $('hNext').onclick = () => { INV.hand = (INV.hand + 1) % nh; renderInventory(); };
      $('hSwap').onclick = swapCard;
      hand.querySelectorAll('.hcard.back').forEach((el) => (el.onclick = () => { INV.hand = +el.dataset.h; renderInventory(); }));
      paintIcons(hand, 40);
    }
    $('invTitle').innerHTML = B.gfill(B.input.mode === 'pad' ? 'Backpack <small>· {move} highlight · {confirm} select · {swap} swap card in · {back} back</small>' : 'Backpack <small>· arrows / WASD or click · {confirm} select · {swap} swap card in · {back} back</small>');
  }
  const pillRB = '<i class="pp">RB</i>';
  // every frame while open: glow under the picked buddy and the card pinned beside it
  function updateInventoryView() {
    const p = G.player; if (!p.selGlow) { p.selGlow = B.glow(0xffe080, 0.9, 0.9); p.pack.add(p.selGlow); }
    const sl = p.slots[INV.box], card = $('invCard');
    if (!sl) { p.selGlow.visible = false; card.style.opacity = 0; return; }
    p.selGlow.visible = true; p.selGlow.position.set(sl.bx, sl.base + 0.1, -0.12); p.selGlow.material.opacity = 0.6 + Math.sin(performance.now() / 160) * 0.25;
    p.slots.forEach((o) => (o.sel = B.damp(o.sel, o === sl ? 1 : 0, 12, 1 / 60)));
    card.style.opacity = 1;
  }
  $('invClose').onclick = closeInventory;

  // ---------- debug room: a Shade yard, then the Gauntlet (every obstacle, with signs); every buddy in the box & hand ----------
  function startDebug() {
    G.profile = null;
    B.audio.unlock(); B.audio.play('click');
    loading(() => {
      newRun((Math.random() * 99999) | 0, { arena: true });
      const p = G.player, S = G.world.spawn; p.pos.set(S.x, G.world.heightAt(S.x, S.z), S.z); p.yaw = Math.PI / 2;
      // box: the puzzle powers first; the rest wait as cards in the hand
      const ids = ['harumaki', 'umeboshi', 'mochi', 'gyoza', 'miso', 'onigiri', 'tamago', 'takoyaki', 'edamame', 'maki', 'tempura', 'veggie', 'inari', 'dango', 'karaage', 'nori', 'ebi', 'kamaboko', 'shumai', 'natto']; // [powers] all 20
      ids.forEach((id, i) => { const def = B.bentoById(id); if (i < BOX) { p.addToPack(def); G.roster.push({ def, cd: 0 }); } else G.hand.push({ def }); });
      recomputeMods(); p.hp = p.maxHp; G.active = 0; G.umami = 5; G.metFirst = true; hud.renderActive(G); hud.renderPack(G);
      G.debugArena = { t: 2, kinds: ['wisp', 'shade', 'snuffer', 'brute', 'wisp', 'shade'], k: 0, yard: new T.Vector3(-53, 0, 0) };
      const sg = (x, z, title, text) => { const y = G.world.heightAt(x, z), o = B.buildSign(G.world.root, x, y, z, Math.PI / 2); G.world.addCircle(x, z, 0.25); G.signs.push({ title, text, pos: new T.Vector3(x, y, z), g: o.g, gl: o.gl }); };
      sg(-59, 2.6, 'Debug room', 'All 20 buddies are with you: 9 in the box, 11 as cards in your hand. Swap them in the backpack: Y (Tab). The Gauntlet ahead has every obstacle, with a sign before each one.');
      sg(-50, -3.2, 'Shade Yard', 'Shades keep coming here. Every power hurts them a little: try Dango’s sleepy cloud, Karaage’s shove, Tempura’s golden shell or Natto’s sticky glob. Keys: K clears Shades · H heals · J sends a Thief · U fills Umami.');
      G.cam.zoom = 0.45; G.cam.yaw = p.yaw + Math.PI; G.cam.pos.set(S.x - 12, p.pos.y + 9, S.z); G.cam.look.copy(p.pos);
      setState('playing'); hud.banner('Debug Room', 'Shade Yard first, then the Gauntlet · read the signs', 4);
    });
  }
  function updateDebug(dt) {
    const D = G.debugArena, I = B.input, p = G.player, inYard = p.pos.distanceTo(V.set(D.yard.x, p.pos.y, D.yard.z)) < 14;
    const spawn = (kind) => { const a = Math.random() * 6.28, r = 6 + Math.random() * 4; G.shades.push(new B.Shade(G, kind, D.yard.x + Math.cos(a) * r, Math.sin(a) * r, { role: 'roam', aggro: 14, leash: 6, anchor: D.yard.clone() })); };
    const alive = G.shades.filter((s) => s.alive && s.kind !== 'thief').length;
    D.t -= dt; if (D.t <= 0 && inYard && alive < 4) { D.t = 2.5; spawn(D.kinds[D.k++ % D.kinds.length]); }
    if (I.hit('KeyK')) G.shades.forEach((s) => { if (s.alive) { s.lightT = 1; s.die(G); } });
    if (I.hit('KeyU')) G.umami = 5;
    if (I.hit('KeyH')) p.hp = p.maxHp;
    if (I.hit('KeyJ')) spawn('thief');
  }
  // signs: walk up and interact to read; walking away closes the card
  function openSign(sg) { G.signOpen = sg; $('signCard').querySelector('h4').textContent = sg.title; $('signCard').querySelector('p').textContent = sg.text; $('signCard').classList.add('on'); B.audio.play('click'); }
  function closeSign() { if (!G.signOpen) return; G.signOpen = null; $('signCard').classList.remove('on'); }

  // ---------- screens ----------
  function show(id, on) { $(id).classList.toggle('on', on); }
  function setState(s) {
    G.state = s; if (s !== 'playing') { G.sayB.hide(); if (G.signOpen) { G.signOpen = null; $('signCard').classList.remove('on'); } } G.skipT0 = 0; G.skipArm = false; ['btnSkip', 'csSkip'].forEach((id) => { const el = $(id); el.style.setProperty('--p', '0%'); el.classList.remove('holding'); }); show('title', s === 'title'); show('profiles', s === 'profiles'); show('pause', s === 'paused'); show('end', s === 'over' || s === 'won'); if (s !== 'cutscene') $('csSkip').classList.remove('on'); $('inv').classList.toggle('on', s === 'pick'); document.body.classList.toggle('playing', s === 'playing'); document.body.classList.toggle('cs', s === 'cutscene'); document.body.classList.toggle('invmode', s === 'pick');
    G.inputOK = s === 'playing'; if (s === 'playing') G.noDashT = 0.3; // B that closed a menu must not also dash
  }
  function endRun(win) {
    if (G.state !== 'playing') return;
    const t = Math.floor(G.runTime), mm = Math.floor(t / 60) + 'm ' + String(t % 60).padStart(2, '0') + 's';
    $('endTitle').textContent = win ? 'Seals broken!' : 'Bento fainted…';
    $('endSub').textContent = win ? 'All three puzzles solved, and every caged buddy is safe in Bento’s backpack. More seals wait deeper in the forest…' : 'The Shades crowded in. Bento will wake up in a new forest.';
    $('endStats').innerHTML = `<div><b>${rescued()}/${G.world.landmarks.length}</b><span>buddies rescued</span></div><div><b>${G.kills}</b><span>Shades dispelled</span></div><div><b>${mm}</b><span>time</span></div>`;
    $('endIcons').innerHTML = ''; [...G.roster, ...G.hand].forEach((r) => $('endIcons').appendChild(B.bentoIcon(r.def, 52)));
    setState(win ? 'won' : 'over');
  }
  function startIntro() { B.audio.unlock(); B.audio.play('click'); setState('intro'); B.intro.start(beginForest); }
  function beginForest() {
    const p = G.player, S = G.world.spawn, d = G.world.spawnDir; p.pos.set(S.x, G.world.heightAt(S.x, S.z), S.z); p.yaw = Math.atan2(d.x, d.z); p.vel.set(0, 0, 0); p.state = 'move';
    G.cam.zoom = 0.42; G.cam.yaw = p.yaw + Math.PI; G.cam.pos.set(S.x - d.x * 12, p.pos.y + 9, S.z - d.z * 12); G.cam.look.copy(p.pos);
    setState('playing'); hud.banner('The Whispering Woods', 'Your buddies are sealed in groves all over the land. The nearest is just up the road…', 3.4);
    setTimeout(() => G.state === 'playing' && G.sayB.say('So dark… Hang on, everyone — I’ll find you!', 3.2), 1200);
  }
  // ---------- [save] three save profiles in browser storage ----------
  const SAVE_KEY = (n) => 'bentosbox.save.v1.' + n;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
  function snapshot() {
    const w = G.world, p = G.player, cv = G.caveIn, at = cv ? { x: cv.out.x, z: cv.out.z } : { x: p.pos.x, z: p.pos.z };
    return { v: 1, t: Date.now(),
      roster: G.roster.map((r) => r.def.id), hand: G.hand.map((r) => r.def.id), active: G.active, relics: G.relics, umami: G.umami,
      groves: w.landmarks.map((L) => ({ s: L.state === 'recruited' ? 1 : 0, d: L.discovered ? 1 : 0, i: L.introDone ? 1 : 0, seen: L.seal && L.seal.seen ? 1 : 0 })),
      hidden: w.hidden.map((h) => (h.found ? 1 : 0)), lids: w.lids.map((l) => (l.taken ? 1 : 0)),
      caves: w.caves.map((c) => (c.discovered ? 1 : 0) + (c.visited ? 2 : 0)), stones: w.stones.map((s) => (s.attuned ? 1 : 0)), views: (w.viewpoints || []).map((v) => (v.used ? 1 : 0)),
      flags: { metFirst: !!G.metFirst, sealFirst: !!G.sealFirst, rumours: [...(G.rumours || [])] }, pos: [at.x, at.z, p.yaw] };
  }
  function saveGame(quiet) {
    if (!G.profile || G.debugArena || !G.world || G.world.arena || G.state === 'title') return false;
    const ok = store.set(SAVE_KEY(G.profile), snapshot()); if (!quiet) hud.toast(ok ? '💾 Saved to Profile ' + G.profile : 'Couldn’t save — this browser is blocking storage', 2.2); return ok;
  }
  function applySave(S) {
    const w = G.world, p = G.player, byId = (id) => B.bentoById(id);
    S.roster.forEach((id) => { const def = byId(id); if (def) { p.addToPack(def); G.roster.push({ def, cd: 0 }); } });
    S.hand.forEach((id) => { const def = byId(id); if (def) G.hand.push({ def }); });
    G.active = Math.min(S.active || 0, Math.max(0, G.roster.length - 1)); G.relics = Object.assign({ hearts: 0, lids: 0 }, S.relics); G.umami = S.umami || 0;
    Object.assign(G, { metFirst: S.flags.metFirst, sealFirst: S.flags.sealFirst }); G.rumours = new Set(S.flags.rumours || []);
    w.landmarks.forEach((L, i) => { const g = S.groves[i]; if (!g) return; L.discovered = !!g.d; L.introDone = !!g.i; if (L.seal) L.seal.seen = !!g.seen;
      if (g.s) { L.state = 'recruited'; L.introDone = true; const P = L.puzzleObj; if (P) { P.solved = true; P.openT = 5; } if (L.creature) { L.creature.remove(); L.creature.state = 'gone'; } if (L.seal) { w.setSealVisual(L, 'open'); L.seal.shaft.visible = false; } } });
    w.hidden.forEach((h, i) => { if (S.hidden[i]) { h.found = true; if (h.cage) h.cage.visible = false; if (h.creature) h.creature.remove(); } });
    w.lids.forEach((l, i) => { if (S.lids[i]) { l.taken = true; l.g.visible = false; } });
    w.caves.forEach((c, i) => { const f = S.caves[i] || 0; c.discovered = !!(f & 1); c.visited = !!(f & 2); });
    w.stones.forEach((s, i) => { if (S.stones[i]) s.attuned = true; }); (w.viewpoints || []).forEach((v, i) => { if (S.views[i]) v.used = true; });
    recomputeMods(); p.hp = p.maxHp; G.onPowersChanged(true); G.questKey = undefined;
    const [x, z, yaw] = S.pos; p.pos.set(x, w.heightAt(x, z), z); p.yaw = yaw; p.vel.set(0, 0, 0); G.safePos.copy(p.pos);
    hud.renderActive(G); hud.renderPack(G); hud.renderRelics && hud.renderRelics(G);
  }
  function summary(S) {
    if (!S) return null; const got = S.roster.length + S.hand.length, groves = S.groves.filter((g) => g.s).length, d = new Date(S.t);
    return `${got} / 20 buddies · ${groves} / ${S.groves.length} groves · ♥ ${S.relics.hearts || 0} · ◉ ${S.relics.lids || 0}<br>last played ${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  }
  function openProfiles() {
    B.audio.unlock(); B.audio.play('click'); const list = $('profList'); list.innerHTML = '';
    for (let n = 1; n <= 3; n++) { const S = store.get(SAVE_KEY(n)), row = document.createElement('div'); row.className = 'prof';
      row.innerHTML = `<div class="pi"><b>Profile ${n}</b><small>${S ? summary(S) : 'Empty — start a new adventure'}</small></div>`;
      const go = document.createElement('button'); go.className = 'go'; go.textContent = S ? 'Continue' : 'New Game'; go.onclick = () => (S ? continueProfile(n, S) : newProfile(n)); row.appendChild(go);
      if (S) { const nw = document.createElement('button'); nw.textContent = 'Restart'; nw.onclick = () => { if (nw.dataset.sure) { store.del(SAVE_KEY(n)); newProfile(n); } else { nw.dataset.sure = 1; nw.textContent = 'Erase & restart?'; } }; row.appendChild(nw);
        const del = document.createElement('button'); del.className = 'del'; del.textContent = 'Delete'; del.onclick = () => { if (del.dataset.sure) { store.del(SAVE_KEY(n)); openProfiles(); } else { del.dataset.sure = 1; del.textContent = 'Really delete?'; } }; row.appendChild(del); }
      list.appendChild(row); }
    setState('profiles');
  }
  function newProfile(n) { G.profile = n; startIntro(); }
  function continueProfile(n, S) {
    G.profile = n; B.audio.play('click');
    loading(() => { newRun(FOREST_SEED); try { applySave(S); } catch (e) { console.error('[save] could not restore', e); }
      const p = G.player; G.cam.zoom = 0.42; G.cam.yaw = p.yaw + Math.PI; G.cam.pos.set(p.pos.x - Math.sin(p.yaw) * 12, p.pos.y + 9, p.pos.z - Math.cos(p.yaw) * 12); G.cam.look.copy(p.pos);
      setState('playing'); hud.banner('Welcome back!', 'Profile ' + n + ' · ' + (G.world.regionAt(p.pos.x, p.pos.z) || {}).name, 2.6); });
  }
  G.saveGame = saveGame; G.autoSaveT = 0;
  window.addEventListener('beforeunload', () => saveGame(true)); document.addEventListener('visibilitychange', () => document.hidden && saveGame(true));
  $('btnStart').onclick = openProfiles; $('profBack').onclick = () => { B.audio.play('click'); setState('title'); };
  $('btnSave').onclick = () => saveGame(false);
  $('btnDebug').onclick = startDebug;
  $('btnSkip').onclick = () => B.intro.skip();
    $('btnResume').onclick = () => setState('playing');
  $('btnControls').onclick = () => { const c = $('ctrlPanel'); c.hidden = !c.hidden; $('btnControls').textContent = c.hidden ? 'Controls' : 'Hide controls'; B.applyGlyphs(); };
  $('btnMenu').onclick = () => { saveGame(true); B.audio.play('click'); loading(() => { G.cs = null; G.stealCam = null; $('csBars').classList.remove('on'); hud.setBigMap && hud.big && hud.setBigMap(false); newRun(FOREST_SEED); setState('title'); B.applyGlyphs(); }); };
  $('btnRestart').onclick = () => loading(() => { newRun(FOREST_SEED); startIntro(); });
  $('btnAgain').onclick = () => loading(() => { newRun(FOREST_SEED); beginForest(); });
  $('btnMute').onclick = () => { B.audio.setMuted(!B.audio.muted); $('btnMute').textContent = B.audio.muted ? 'Sound: off' : 'Sound: on'; };
  $('btnQuality').onclick = () => { G.quality = G.quality === 'high' ? 'low' : 'high'; applyQuality(); $('btnQuality').textContent = 'Quality: ' + G.quality; };
  function applyQuality() { const hi = G.quality === 'high'; renderer.setPixelRatio(hi ? Math.min(devicePixelRatio, 1.75) : 1); renderer.shadowMap.enabled = true; moon.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024); if (moon.shadow.map) { moon.shadow.map.dispose(); moon.shadow.map = null; } resize(); }
  function loading(fn) { $('loading').classList.add('on'); setTimeout(() => { fn(); $('loading').classList.remove('on'); }, 60); }

  // ---------- camera ----------
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), ndc = new T.Vector2();
  function updateCamera(dt, rdt) {
    const C = G.cam, I = B.input, p = G.player;
    if (G.state === 'title' || G.state === 'loading') {
      C.yaw += rdt * 0.05; const S = G.world.spawn, t = V.set(S.x, G.world.heightAt(S.x, S.z) + 1, S.z);
      camera.position.set(t.x + Math.sin(C.yaw) * 26, t.y + 13, t.z + Math.cos(C.yaw) * 26); camera.lookAt(t); C.pos.copy(camera.position); return;
    }
    if (G.stealCam && G.state === 'playing') {
      const th = G.stealCam.th, mid = p.pos.clone().lerp(th.pos, 0.6), d = new T.Vector3(th.pos.x - p.pos.x, 0, th.pos.z - p.pos.z); if (d.lengthSq() < 0.01) d.set(0, 0, 1); d.normalize();
      const side = new T.Vector3(-d.z, 0, d.x), want = mid.clone().addScaledVector(side, 3.6).addScaledVector(d, -0.8); want.y = mid.y + 2.0;
      C.pos.lerp(want, 1 - Math.exp(-7 * rdt)); C.look.lerp(th.pos.clone().setY(th.pos.y + 1.1), 1 - Math.exp(-9 * rdt));
      camera.position.copy(C.pos); camera.lookAt(C.look); B.cut.all.value = 1; B.cut.on.value = 1; B.cut.t.value.copy(C.look); B.cut.r.value = 2.8; B.cut.k.value = 0.9;
      ndc.set(I.mouse.nx, I.mouse.ny); return;
    }
    if (G.state === 'pick') { C.zoom = 0; }
    if (G.inputOK) {
      C.zoom = B.clamp(C.zoom + I.wheel * 0.055, 0.1, 1);
      if (I.down('KeyQ')) C.yaw += rdt * 2.1; if (I.down('KeyR')) C.yaw -= rdt * 2.1;
      C.yaw -= I.mouse.dx * 0.006;
      C.yaw -= I.pad.rx * rdt * 2.6; C.zoom = B.clamp(C.zoom + I.pad.ry * rdt * 0.9, 0.1, 1);
    }
    if (G.caveIn && G.state === 'playing') C.zoom = Math.min(C.zoom, 0.42); // [world] low ceilings in caves
    if (G.state === 'cutscene' && G.cs) {
      if (G.cs.snap) { C.pos.copy(G.cs.cam); C.look.copy(G.cs.look); G.cs.snap = false; }
      C.pos.lerp(G.cs.cam, 1 - Math.exp(-4 * rdt)); C.look.lerp(G.cs.look, 1 - Math.exp(-6 * rdt));
      camera.position.copy(C.pos); camera.lookAt(C.look); B.cut.on.value = G.cs.noCut ? 0 : 1; B.cut.all.value = 1; B.cut.t.value.copy(C.look); B.cut.r.value = 3.2; B.cut.k.value = 0.9;
      scene.fog.near = G.cs.type === 'talk' ? 30 : 12; scene.fog.far = G.cs.type === 'talk' ? 120 : 70; return;
    }
    if (G.state === 'pick') { // backpack: a close shot from behind Bento that glides to whichever buddy is highlighted
      const sl = p.slots[INV.box] || p.slots[0], tgt = sl.g.getWorldPosition(V2), D = INV.dist, yaw = p.yaw + Math.PI, pitch = 0.1;
      const look = V.set(tgt.x, tgt.y + 0.06 - D * 0.24, tgt.z), want = new T.Vector3(tgt.x + Math.sin(yaw) * Math.cos(pitch) * D, tgt.y + Math.sin(pitch) * D, tgt.z + Math.cos(yaw) * Math.cos(pitch) * D);
      const k = INV.snap ? 1 : 1 - Math.exp(-9 * rdt); INV.snap = false; C.pos.lerp(want, k); C.look.lerp(look, k);
      camera.position.copy(C.pos); camera.lookAt(C.look); B.cut.on.value = 0; B.cut.all.value = 0; p.head.visible = false; return; // Bento's head would block the top row
    }
    p.head.visible = true;
    const z = C.zoom, close = B.clamp(1 - z / 0.24, 0, 1), cs = B.smooth(close);
    const pick = G.state === 'pick', dist = pick ? 4.6 : B.lerp(3.2, 32, Math.pow(z, 1.25)), pitch = pick ? 0.32 : B.lerp(0.42, 1.02, Math.min(1, z * 1.15)) - cs * 0.05;
    const yawEff = C.yaw + B.angDiff(C.yaw, p.yaw + Math.PI) * cs;
    const look = V.copy(p.pos); look.y += 1.1;
    if (cs > 0) { p.packWorld(V2); look.lerp(V2, cs); if (pick) look.y += 0.45; }
    const want = V2.set(look.x + Math.sin(yawEff) * Math.cos(pitch) * dist, look.y + Math.sin(pitch) * dist, look.z + Math.cos(yawEff) * Math.cos(pitch) * dist);
    const gy = G.world.heightAt(want.x, want.z) + 0.6; if (want.y < gy) want.y = gy;
    C.pos.lerp(want, 1 - Math.exp(-10 * rdt)); C.look.lerp(look, 1 - Math.exp(-14 * rdt));
    camera.position.copy(C.pos);
    if (B.fx.shakeA > 0) { const a = B.fx.shakeA; camera.position.x += (Math.random() - 0.5) * a; camera.position.y += (Math.random() - 0.5) * a; camera.position.z += (Math.random() - 0.5) * a; B.fx.shakeA = Math.max(0, a - rdt * 2.2); }
    camera.lookAt(C.look);
    B.cut.all.value = 0; B.cut.on.value = G.state === 'playing' || G.state === 'paused' || G.state === 'pick' ? 1 : 0; B.cut.t.value.copy(C.look); B.cut.r.value = B.lerp(2.2, 6.5, z); B.cut.k.value = B.lerp(0.75, 1.9, 1 - cs); document.body.classList.toggle('packmode', cs > 0.5 && (G.state === 'playing' || G.state === 'pick'));
    scene.fog.near = dist * 0.55 + 6; scene.fog.far = dist + 62; if (Math.abs(camera.far - scene.fog.far - 8) > 2) { camera.far = scene.fog.far + 8; camera.updateProjectionMatrix(); }
    // aim point under cursor
    ndc.set(I.mouse.nx, I.mouse.ny); ray.setFromCamera(ndc, camera); plane.constant = -(p.pos.y + 0.6);
    if (!ray.ray.intersectPlane(plane, G.aimPoint)) G.aimPoint.copy(p.pos).add(p.forward(V));
  }

  // ---------- interaction ----------
  function interactions() {
    G.prompt = null; G.promptKey = null; G.relightTarget = null; G.freeTarget = null; const p = G.player; if (p.state === 'dead') return;
    for (const L of G.world.landmarks) if (L.awaitFree && L.creature) { const top = L.top, d = Math.hypot(p.pos.x - top.x, p.pos.z - top.z), dy = p.pos.y - (top.y - 1.1);
      if (d < 4.8 && dy > -1.2 && dy < 2.5) { G.freeTarget = L; G.prompt = `Free ${L.creature.def.name}`; }
      if (d < 9 && Math.random() < 0.04) B.fx.mote(top.clone().setY(top.y + 0.6 + Math.random()), 0xffe080, 0.25, 0.8, 1); }
    G.useTarget = null; // [world] nearest world interactable
    if (!G.freeTarget) { let bd = 1e9; for (const u of G.world.interact) { const d = Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z); if (d > u.r || d > bd || Math.abs(p.pos.y - u.pos.y) > (u.dy || 2)) continue; const lb = u.label(); if (!lb) continue; bd = d; G.useTarget = u; G.prompt = lb; } }
    if (G.freeTarget && G.freeTarget.creature && G.freeTarget.creature.relic) G.prompt = 'Take the ' + G.freeTarget.creature.def.name;
    G.signTarget = null;
    if (!G.freeTarget && !G.useTarget && p.onGround) { let bd = 2.2; for (const sg of G.signs || []) { const dx = sg.pos.x - p.pos.x, dz = sg.pos.z - p.pos.z, d = Math.hypot(dx, dz), dy = p.pos.y - sg.pos.y;
        if (d < bd && dy > -1 && dy < 2 && (d < 1.1 || Math.abs(B.angDiff(p.yaw, Math.atan2(dx, dz))) < 1.2)) { bd = d; G.signTarget = sg; } }
      if (G.signTarget && G.signTarget !== G.signOpen) { G.prompt = 'Read sign'; G.promptKey = 'jump'; } }
    if (G.signOpen && (Math.hypot(p.pos.x - G.signOpen.pos.x, p.pos.z - G.signOpen.pos.z) > 4 || Math.abs(p.pos.y - G.signOpen.pos.y) > 3)) closeSign();
    for (const sg of G.signs || []) sg.gl.material.opacity = sg === G.signTarget ? 0.75 + Math.sin(G.time * 6) * 0.2 : 0.35;
  }

  // hold A (Space / Enter on keyboard) to skip any cutscene; a bar fills on the Skip button
  function holdSkip(rdt, can, doSkip) {
    const I = B.input, down = I.down('Space') || I.down('Enter');
    if (can && (I.hit('Space') || I.hit('Enter'))) G.skipArm = true; if (!down || !can) G.skipArm = false; // only a press that starts during the scene counts
    const held = can && down && G.skipArm;
    const now = performance.now(); if (!held) G.skipT0 = 0; else if (!G.skipT0) G.skipT0 = now;
    const k = held ? Math.min(1, (now - G.skipT0) / 900) : 0;
    for (const id of ['btnSkip', 'csSkip']) { const el = $(id); el.style.setProperty('--p', k * 100 + '%'); el.classList.toggle('holding', k > 0.15); }
    if (k >= 1) { G.skipT0 = 0; G.skipArm = false; doSkip(); B.audio.play('click'); }
  }
  // ---------- menus with a controller (or arrow keys): d-pad / stick moves a focus ring, A presses, B backs out ----------
  const MENU = { el: null, rep: 0, root: null };
  function menuNav(I, rdt) {
    const root = document.querySelector('.screen.on'); if (!root) return;
    const btns = [...root.querySelectorAll('button')].filter((b) => b.offsetParent !== null && !b.disabled);
    if (!btns.length) return;
    if (MENU.root !== root || !btns.includes(MENU.el)) { MENU.root = root; document.querySelectorAll('.pfocus').forEach((e) => e.classList.remove('pfocus')); setFocus(btns.find((b) => b.classList.contains('go')) || btns[0]); }
    const P = I.pad; MENU.rep -= rdt; let dx = 0, dy = 0;
    if (I.padHit(15) || I.hit('ArrowRight')) dx = 1; else if (I.padHit(14) || I.hit('ArrowLeft')) dx = -1; else if (I.padHit(13) || I.hit('ArrowDown')) dy = 1; else if (I.padHit(12) || I.hit('ArrowUp')) dy = -1;
    if (Math.abs(P.lx) < 0.3 && Math.abs(P.ly) < 0.3) MENU.rep = 0;
    else if (MENU.rep <= 0 && (Math.abs(P.lx) > 0.55 || Math.abs(P.ly) > 0.55)) { MENU.rep = 0.25; if (Math.abs(P.lx) > Math.abs(P.ly)) dx = Math.sign(P.lx); else dy = Math.sign(P.ly); }
    if (dx || dy) {
      const a = MENU.el.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = 1e9;
      for (const b of btns) { if (b === MENU.el) continue; const r = b.getBoundingClientRect(), vx = r.left + r.width / 2 - ax, vy = r.top + r.height / 2 - ay, along = vx * dx + vy * dy; const side = Math.abs(vx * dy - vy * dx); if (along < 4 || side > along * 1.6) continue; const sc = along + side * 2; if (sc < bs) { bs = sc; best = b; } }
      if (best) { setFocus(best); B.audio.play('click'); } if (!P.on || B.input.mode !== 'pad') MENU.kb = true;
    }
    MENU.el.classList.toggle('pfocus', B.input.mode === 'pad' || MENU.kb);
    if (I.padHit(0) || I.hit('Enter')) { const el = MENU.el; el.classList.remove('pfocus'); MENU.el = null; el.click(); I.pressed.delete('Space'); I.pressed.delete('Enter'); return; }
    if (I.padHit(1) && G.state === 'profiles') { setState('title'); return; }
    if (I.padHit(1) && G.state === 'paused') { const c = $('ctrlPanel'); if (c && !c.hidden) $('btnControls').click(); else setState('playing'); }
  }
  function setFocus(b) { if (MENU.el) MENU.el.classList.remove('pfocus'); MENU.el = b; if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); }

  // ---------- main loop ----------
  let last = performance.now(), fpsAcc = 0, fpsN = 0, lowFps = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const rdt = Math.min(0.05, (now - last) / 1000); last = now;
    fpsAcc += rdt; fpsN++; if (fpsAcc > 1) { const f = Math.round(fpsN / fpsAcc); $('fps').textContent = f + ' fps'; fpsAcc = fpsN = 0;
      if (G.state === 'playing' && G.quality === 'high') { lowFps = f < 34 ? lowFps + 1 : 0; if (lowFps >= 4) { G.quality = 'low'; applyQuality(); $('btnQuality').textContent = 'Quality: low'; hud.toast('Switched to low quality for smoother play (Esc to change)'); } } }
    if (!G.world) return;
    const I = B.input; I.pollPad();
    if (G.state === 'intro') {
      if (I.hit('Escape')) B.intro.skip(); else { if (I.hit('Enter') || I.hit('Space') || I.hit('KeyE')) B.intro.bubble.next(); holdSkip(rdt, true, () => B.intro.skip()); if (G.state === 'intro') B.intro.update(rdt); }
      if (G.state === 'intro' && B.intro.scene) { renderer.render(B.intro.scene, B.intro.cam); I.endFrame(); return; }
    }
    if (G.state === 'title' || G.state === 'profiles' || G.state === 'paused' || G.state === 'over' || G.state === 'won') menuNav(I, rdt); else if (MENU.el) { MENU.el.classList.remove('pfocus'); MENU.el = null; }
    step(rdt);
    renderer.render(scene, camera);
    B.input.endFrame();
  }
  function step(rdt) {
    const I = B.input;
    B.shaderT.value = G.time; if (scene.fog) { B.fogU.c.value.copy(scene.fog.color); B.fogU.n.value = scene.fog.near; B.fogU.f.value = scene.fog.far; }
    if (G.state === 'playing') {
      if (I.hit('Escape') || I.hit('KeyP')) setState('paused');
      if (I.hit('KeyM')) hud.setBigMap(!hud.big);
      if (G.travel) { travelInput(I); I.pressed.clear(); }
      else if (G.freeTarget && (I.hit('KeyE') || I.padHit(3))) { const L = G.freeTarget; L.awaitFree = false; G.freeTarget = null; G.prompt = null; if (L.creature.relic) collectRelic(L); else startRecruitCS(L.creature); }
      else if (G.useTarget && (I.hit('KeyE') || I.padHit(3))) { const u = G.useTarget; G.useTarget = null; u.use(G); } // [world] chests, nests, benches, viewpoints, travel stones
      else if (G.signTarget && G.signTarget !== G.signOpen && (I.hit('Space') || I.hit('KeyE'))) { openSign(G.signTarget); I.pressed.delete('Space'); I.pad.hitIdx.delete(0); } // A reads instead of jumping
      else if (G.signOpen && I.hit('KeyE')) closeSign();
      else if (!G.travel && (I.hit('Tab') || I.padHit(3))) openInventory();
      if (G.state === 'playing' && !G.travel && (I.hit('KeyF') || I.padHit(7))) castSkill();
      if (G.state === 'playing' && I.hit('Space') && !G.player.onGround && G.canDoubleJump()) G.doubleJump(false);
      else if (G.state === 'playing' && I.hit('Space') && !G.player.onGround && !G.player.swimming && G.activeDef() && G.activeDef().power === 'Glide' && !G.glide) G.toggleGlide(true); // [powers]
      for (let i = 0; i < BOX; i++) if (I.hit('Digit' + (i + 1)) && G.roster[i]) { G.active = i; hud.renderActive(G); }
    } else if (G.state === 'paused' && (I.hit('Escape') || I.hit('KeyP'))) setState('playing');
    else if (G.state === 'pick') inventoryInput(I);

    if (G.stealCam) { const S = G.stealCam; S.t += rdt;
      if (S.g && S.g.userData.home) { const k = B.smooth(Math.min(1, S.t / 0.6)); S.g.position.lerpVectors(S.fromLocal, S.g.userData.home, k); S.g.position.y += Math.sin(k * Math.PI) * 1.8; S.g.rotation.y = Math.PI + (1 - k) * 8; }
      if (S.t >= S.dur || !S.th.alive) { G.stealCam = null; $('csBars').classList.remove('on'); document.body.classList.remove('stealcam'); if (G.state === 'playing') G.inputOK = true; } }
    G.ts = B.damp(G.ts, G.state === 'pick' ? 0.04 : G.stealCam ? 0.15 : 1, G.state === 'pick' || G.stealCam ? 14 : 4, rdt); if (G.ts > 0.985) G.ts = 1;
    let dt = rdt * G.ts;
    if (B.fx.stop > 0) { B.fx.stop -= rdt; dt = dt * 0.03; }
    const active = G.state === 'playing' || G.state === 'pick' || G.state === 'over' || G.state === 'won';
    G.immHintT = Math.max(0, (G.immHintT || 0) - rdt);
    if (G.state === 'paused') dt = 0;
    G.time += dt;
    if (active) {
      G.runTime += G.state === 'playing' ? dt : 0;
      G.litTorches = G.world.torches.filter((t) => t.lit);
      interactions(dt); updateGuest();
      G.player.update(dt, G); if (G.state === 'playing') { hazardCheck(); updateChat(); caveCheck(); lidCheck(); } updateSeals(dt);
      updatePowers(dt); // [powers]
      if (G.profile && G.state === 'playing' && !G.cs) { G.autoSaveT += dt; if (G.autoSaveT > 20 || G.saveSoon) { G.autoSaveT = 0; G.saveSoon = false; saveGame(true); } }
      G.roster.forEach((r) => (r.cd = Math.max(0, r.cd - dt))); if (G.guestR) G.guestR.cd = Math.max(0, G.guestR.cd - dt);
      G.noDashT = (G.noDashT || 0) - dt; updateDrops(dt);
      G.speedT = Math.max(0, G.speedT - dt); G.shrinkT = Math.max(0, G.shrinkT - dt); G.speedMul = (G.speedT > 0 ? 1.65 : 1) * (G.shrinkT > 0 ? 1.15 : 1);
      { const k = G.shrinkT > 0 ? 0.5 : 1, rs = G.player.root.scale.x; G.player.root.scale.setScalar(B.damp(rs, k, 10, dt)); }
      if (G.speedT > 0 && Math.random() < dt * 30) B.fx.raw(true, V.copy(G.player.pos).setY(G.player.pos.y + 0.4 + Math.random()), { color: 0x9aff6a, size: 0.4, size1: 0, life: 0.3 });
      G.rageT = Math.max(0, (G.rageT || 0) - dt); if (G.rageT > 0 && Math.random() < dt * 14) B.fx.mote(V.copy(G.player.pos).setY(G.player.pos.y + 0.5 + Math.random()), 0xff8a3a, 0.25, 1.5, 0.5);
      updateEmbers(dt); updateZones(dt); updateProjectiles(dt); G.pz.forEach((P) => P.update(dt));
      G.counterT = Math.max(0, (G.counterT || 0) - dt); G.tokenCD = Math.max(0, (G.tokenCD || 0) - dt);
      if (G.hcT > 0) { G.hcT -= dt; if (G.hcT <= 0) G.hc = 0; }
      if (G.token && (!G.token.alive || G.token.dying > 0)) { G.token = null; G.tokenCD = 0.35; }
      // skill effects over time
      if (G.wasabi) { G.wasabi.t -= dt; for (const s of G.shadesNear(G.player.pos, 2.2)) if (!G.wasabi.hit.has(s)) { G.wasabi.hit.add(s); s.damage(30, G.player.pos, 10, G, { crit: true }); B.fx.spark(s.pos.clone().setY(s.pos.y + 1), 0x9aff7a, 14, 7); B.fx.hitstop(0.04); } if (G.wasabi.t <= 0) G.wasabi = null; }
      if (G.spins) { G.spins.forEach((sp) => { sp.t -= dt; if (!sp.done && sp.t <= 0) { sp.done = true; const p = G.player.pos; B.fx.ring(p, 0xff9a3a, 5.5, 0.35); B.fx.burst(V.copy(p).setY(p.y + 1), 0xffb050, 22, 9, 0.3, 0.5); B.fx.slash(V.copy(p).setY(p.y + 1), Math.random() * 6, 4.5, 0, 0xffa040, false, Math.PI * 2); B.audio.play('heavy'); B.fx.shake(0.3); G.shadesNear(p, 5.5).forEach((s) => s.damage(20, p, 12, G)); } }); if (G.spins.every((s) => s.done)) G.spins = null; }
      if (G.player.shield > 0) for (const s of G.shadesNear(G.player.pos, 1.8)) { if (!s.shieldT || G.time > s.shieldT) { s.shieldT = G.time + 0.5; s.damage(8, G.player.pos, 10, G); B.fx.spark(s.pos.clone().setY(s.pos.y + 1), 0xffc040, 8, 5); } }
      for (let i = G.vines.length - 1; i >= 0; i--) { const v = G.vines[i]; v.t += dt; const k = v.t < 0.2 ? v.t / 0.2 : v.t > v.life - 0.4 ? Math.max(0, (v.life - v.t) / 0.4) : 1; v.m.position.y = v.base - 1.5 + k * 1.5; if (v.t > v.life) { scene.remove(v.m); G.vines.splice(i, 1); } }
      // shades
      for (let i = G.shades.length - 1; i >= 0; i--) { const s = G.shades[i]; if (s.alive && s.dying <= 0 && Math.abs(s.pos.x - G.player.pos.x) + Math.abs(s.pos.z - G.player.pos.z) > 120) { s.root.visible = false; continue; } s.root.visible = true; if (s.update(dt, G)) { s.remove(); G.shades.splice(i, 1); } } // [world] far Shades sleep
      if (G.defense) G.defense.update(dt);
      for (const L of G.world.landmarks) {
        if (L.creature && L.state !== 'recruited') L.creature.update(dt, G.player.pos); else if (L.creature && L.state === 'recruited' && L.creature.g.parent && !L.creature.cs) L.creature.update(dt, G.player.pos);
        if (!L.discovered && Math.hypot(L.x - G.player.pos.x, L.z - G.player.pos.z) < L.R + 26) { L.discovered = true; hud.toast('Discovered: ' + L.name); }
      }
      { const pp = G.player.pos, w = G.world; // [world] hidden buddies, caves, camps, travel stones
        for (const h of w.hidden) if (!h.found && Math.abs(h.pos.x - pp.x) < 60 && Math.abs(h.pos.z - pp.z) < 60) h.creature.update(dt, pp);
        for (const c of w.caves) if (!c.discovered && Math.hypot(c.x - pp.x, c.z - pp.z) < 28) { c.discovered = true; hud.toast('Discovered: ' + c.name); }
        for (const c of w.camps) if (!c.discovered && Math.hypot(c.x - pp.x, c.z - pp.z) < 34) { c.discovered = true; hud.toast('A Shade camp! Clear it to open the stash.', 3); }
        for (const st of w.stones) if (!st.attuned && Math.hypot(st.pos.x - pp.x, st.pos.z - pp.z) < 4) { st.attuned = true; hud.toast('Travel stone attuned: ' + st.name, 2.5); B.audio.play('wave'); } }
      for (let i = G.tweens.length - 1; i >= 0; i--) if (G.tweens[i](dt)) G.tweens.splice(i, 1);
      // walking into a grove: the caged buddy explains its puzzle
      if (G.state === 'playing' && !G.cs) for (const L of G.world.landmarks) if (!L.introDone && L.state === 'locked' && (!L.seal || L.seal.state === 'open') && (Math.hypot(L.x - G.player.pos.x, L.z - G.player.pos.z) < L.puzzleObj.introR || (L.seal && Math.hypot(L.seal.gate.x - G.player.pos.x, L.seal.gate.z - G.player.pos.z) < 4))) { // [world] only once its seal is open
        L.introDone = true; const P = L.puzzleObj; startTalkCS(L, P.intro(G), () => hud.banner(L.name, P.hint(G), 3.2)); break;
      }
      if (G.debugArena) updateDebug(dt);
      if (G.roamOn) G.roamT -= dt; if (G.roamT <= 0) { G.roamT = 18; if (G.shades.filter((s) => s.role === 'roam' && s.alive).length < 6 + G.roster.length) spawnRoamer(false); }
      G.world.update(dt, G.time, G.player.pos, G.defense ? G.defense.lm : null);
      G.sayB.update(rdt, V.copy(G.player.pos).setY(G.player.pos.y + 2.4), camera, G.W, G.H);
    } else if (G.state === 'cutscene') {
      if (I.hit('Escape') && tutSkipVisible()) { skipTutorial(); I.pressed.clear(); }
      if (G.state === 'cutscene') holdSkip(rdt, tutSkipVisible(), skipTutorial);
      if (G.sayB.on && (I.hit('Enter') || I.hit('Space') || I.hit('KeyE') || I.mouse.lp)) { G.sayB.next(); I.mouse.lp = false; I.pressed.clear(); }
      if (G.cs) ({ talk: updateTalkCS, recruit: updateCS })[G.cs.type](dt);
      G.pz.forEach((P) => P.update(dt));
      $('csSkip').classList.toggle('on', G.state === 'cutscene' && tutSkipVisible());
      for (let i = G.tweens.length - 1; i >= 0; i--) if (G.tweens[i](dt)) G.tweens.splice(i, 1);
      G.world.update(dt, G.time, G.player.pos, null);
    } else if (G.state === 'title') { G.time += rdt; G.world.update(rdt, G.time, V.set(G.world.spawn.x, 0, G.world.spawn.z), null); G.world.landmarks.forEach((L) => L.creature.update(rdt, V.set(0, 0, 0))); }

    updateCamera(dt, rdt);
    { // [world] fade for cave / travel warps, and cave darkness
      G.fadeT = Math.max(0, (G.fadeT || 0) - rdt); let fd = $('fadeBlack'); if (!fd) { fd = document.createElement('div'); fd.id = 'fadeBlack'; fd.style.cssText = 'position:fixed;inset:0;background:#000;pointer-events:none;opacity:0;z-index:5'; document.body.appendChild(fd); }
      fd.style.opacity = G.fadeT > 0 ? Math.min(1, Math.sin((G.fadeT / 0.5) * Math.PI) * 1.6) : 0;
      const cv = G.world && G.player && (G.state === 'playing' || G.state === 'pick' || G.state === 'cutscene') ? G.world.inCave(G.player.pos) : null; G.caveIn = cv;
      const k = B.damp(G.caveK || 0, cv ? 1 : 0, 6, rdt); G.caveK = k; const dark = cv && cv.def.dark ? 1 : 0;
      scene.fog.color.setHex(FOG).lerp(CAVE_FOG, k); scene.background.copy(scene.fog.color);
      hemi.intensity = 1.25 * (1 - k * (dark ? 0.55 : 0.3)); moon.intensity = 1.35 * (1 - k * (dark ? 0.8 : 0.55));
      if (k > 0.01) { scene.fog.near = B.lerp(scene.fog.near, 4, k); scene.fog.far = B.lerp(scene.fog.far, dark ? 30 : 40, k); }
    }
    if (G.state === 'pick') updateInventoryView();
    // moon + shadow follow focus
    const focus = G.state === 'playing' || G.state === 'cutscene' || G.state === 'pick' || active ? G.player.pos : V.set(G.world.spawn.x, 0, G.world.spawn.z);
    moon.target.position.copy(focus); moon.position.copy(focus).addScaledVector(moonDir, 70);
    moonSpr.position.copy(focus).add(V2.set(-140, 120, -160)); moonCore.position.copy(moonSpr.position);
    // dynamic light pool: nearest warm sources
    const cand = G.world.lights.filter((l) => !l.torch || l.torch.lit).map((l) => ({ l, d: l.pos.distanceToSquared(focus) })).sort((a, b) => a.d - b.d);
    pool.forEach((pl, i) => { const c = cand[i]; if (c && c.d < 60 * 60) { pl.position.copy(c.l.pos); pl.color.setHex(c.l.color); pl.distance = c.l.range; pl.intensity = c.l.intensity * (c.l.torch ? 1 : 0.9 + Math.sin(G.time * 9 + i) * 0.08); } else pl.intensity = 0; });
    B.fx.update(dt, rdt, camera, G.W, G.H);
    if (G.state === 'playing' || active) hud.update(G, rdt);
    G.flash = Math.max(0, (G.flash || 0) - rdt); G.hurtFlash = Math.max(0, (G.hurtFlash || 0) - rdt);
    $('flash').style.opacity = G.flash * 2; $('hurt').style.opacity = G.hurtFlash * 3 + (G.player && G.player.hp < 30 && active ? 0.25 + Math.sin(G.time * 5) * 0.1 : 0);
  }

  // ---------- boot ----------
  setTimeout(() => {
    try {
      newRun(FOREST_SEED);
      setState('title'); $('loading').classList.remove('on'); B.applyGlyphs();
      const ck = B.checkProgression && B.checkProgression(); if (ck && !ck.ok) console.warn('[seals] checkProgression:', ck.problems.join(' | ')); // [world]
      B.debug = { checkProgression: () => B.checkProgression(), grantPowers: (ks) => { G.extraPowers = [...new Set([...(G.extraPowers || []), ...ks])]; G.onPowersChanged(false); return [...B.ownedPowers(G)]; }, unsealAll: () => G.world.landmarks.forEach((L) => { if (L.seal) { G.world.setSealVisual(L, 'open'); L.seal.burnT = 99; if (L.puzzleObj) L.puzzleObj.sealed = false; } }), G, renderer, scene, skipTutorial, startDebug, startRecruitCS, continueCS, beginForest, startIntro, newRun, setState, recruit, castSkill, tick: (sec) => { for (let i = 0; i < sec * 30; i++) step(1 / 30); } };
    } catch (e) { $('loadTxt').textContent = 'Could not grow the forest: ' + e.message; console.error(e); }
  }, 30);
  requestAnimationFrame(frame);
})();
