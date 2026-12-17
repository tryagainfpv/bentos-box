// ============================================================
//  BENTO — HUD: bars, backpack skill bar, objective, minimap, prompts, banners
// ============================================================
(function () {
  const T = THREE;
  const $ = (id) => document.getElementById(id);
  const ICON = { camp: '▲', village: '⌂', cave: '◓', fort: '♜' };
  // ---- input glyphs: keyboard/mouse keys or Xbox buttons, swapped live ----
  const pb = (t, c) => `<i class="pb ${c}">${t}</i>`, pill = (t) => `<i class="pp">${t}</i>`;
  const dpad = (d) => `<i class="pd pd-${d}"><svg viewBox="0 0 20 20"><path d="M7 1h6v6h6v6h-6v6H7v-6H1V7h6z" fill="#2a2a30"/><path class="arm" d="${{ u: 'M7.5 1.5h5v6h-5z', r: 'M12.5 7.5h6v5h-6z', d: 'M7.5 12.5h5v6h-5z', l: 'M1.5 7.5h6v5h-6z' }[d]}" fill="#fff"/></svg></i>`;
  const PAD = {
    move: pb('L', 'ps'), camera: pb('R', 'ps'), zoom: pb('R', 'ps') + '↕', jump: pb('A', 'pA'), attack: pb('X', 'pX'), dash: pb('B', 'pB'), interact: pb('Y', 'pY'),
    parry: pill('RB'), ability: pill('RT'), pick: pb('Y', 'pY'), skill1: dpad('u'), skill2: dpad('r'), skill3: dpad('d'), skill4: dpad('l'), skill5: pill('LB'), skill6: pill('LT'),
    map: pill('View'), pause: pill('Menu'), pack: pb('Y', 'pY'), swap: pb('X', 'pX'), back: pb('B', 'pB'), next: '', confirm: pb('A', 'pA'), skip: pb('A', 'pA'), skills: dpad('u') + pill('LB') + pill('LT'),
  };
  const KB = {
    move: '<kbd>WASD</kbd>', camera: '<kbd>Q</kbd><kbd>R</kbd>', zoom: '<kbd>Wheel</kbd>', jump: '<kbd>Space</kbd>', attack: '<kbd>Click</kbd>', dash: '<kbd>Shift</kbd>', interact: '<kbd>E</kbd>',
    parry: '<kbd>R-Click</kbd>', ability: '<kbd>F</kbd>', pick: '<kbd>Tab</kbd>', map: '<kbd>M</kbd>', pause: '<kbd>Esc</kbd>', pack: '<kbd>Tab</kbd>', swap: '<kbd>X</kbd>', back: '<kbd>Esc</kbd>', next: '', confirm: '<kbd>Enter</kbd>', skip: '<kbd>Space</kbd>', skills: '<kbd>1</kbd>–<kbd>9</kbd>',
  };
  for (let i = 1; i <= 6; i++) KB['skill' + i] = `<kbd>${i}</kbd>`;
  B.g = (k) => (B.input.mode === 'pad' ? PAD : KB)[k] ?? k;
  B.gfill = (s) => s.replace(/\{(\w+)\}/g, (_, k) => B.g(k));
  B.applyGlyphs = () => {
    document.querySelectorAll('[data-g]').forEach((el) => (el.innerHTML = B.g(el.dataset.g)));
    document.querySelectorAll('[data-gt]').forEach((el) => (el.innerHTML = B.gfill(el.dataset.gt)));
  };

  class HUD {
    constructor() {
      this.el = { hp: $('hpFill'), hpTxt: $('hpTxt'), dash: $('dashPips'), umami: $('umami'), obj: $('objTitle'), sub: $('objSub'), wbar: $('waveBar'), wfill: $('waveFill'), slots: $('slots'), prompt: $('prompt'), banner: $('banner'), toast: $('toast'), cbar: $('cbar'), cfill: $('cfill'), cname: $('cname'), combo: $('combo'), pack: $('packView'), map: $('map'), mapWrap: $('mapWrap'), hold: $('holdRing'), cue: $('cue'), hits: $('hits'), hitsN: $('hitsN'), hitsBar: $('hitsBar'), moveName: $('moveName') };
      this.mapCtx = this.el.map.getContext('2d'); this.toastT = 0; this.bannerT = 0; this.big = false;
      this.drawPortrait();
    }
    drawPortrait() {
      const c = $('portrait'), x = c.getContext('2d'), s = c.width / 100;
      x.scale(s, s); x.lineWidth = 3.5; x.strokeStyle = '#2a1820'; x.lineJoin = 'round';
      x.fillStyle = '#f2d4a8';
      [[-1], [1]].forEach(([d]) => { x.beginPath(); x.moveTo(50 + d * 36, 42); x.lineTo(50 + d * 30, 8); x.lineTo(50 + d * 12, 28); x.closePath(); x.fill(); x.stroke(); });
      x.beginPath(); x.ellipse(50, 56, 40, 33, 0, 0, 7); x.fill(); x.stroke();
      x.fillStyle = '#f7a0b4'; [[-1], [1]].forEach(([d]) => { x.beginPath(); x.moveTo(50 + d * 31, 36); x.lineTo(50 + d * 28, 15); x.lineTo(50 + d * 17, 29); x.closePath(); x.fill(); });
      x.fillStyle = '#d8945a'; [44, 50, 56].forEach((px) => x.fillRect(px - 1.5, 26, 3, 9));
      x.fillStyle = '#1a1016'; [36, 64].forEach((px) => { x.beginPath(); x.ellipse(px, 56, 5.5, 7, 0, 0, 7); x.fill(); });
      x.fillStyle = '#fff'; [34, 62].forEach((px) => { x.beginPath(); x.arc(px, 53, 2, 0, 7); x.fill(); });
      x.fillStyle = 'rgba(255,122,154,.6)'; [24, 76].forEach((px) => { x.beginPath(); x.ellipse(px, 66, 6, 3.5, 0, 0, 7); x.fill(); });
      x.lineWidth = 2; x.beginPath(); x.arc(46, 66, 4, 0, Math.PI); x.arc(54, 66, 4, 0, Math.PI); x.stroke();
      x.fillStyle = '#ff5a8a'; x.lineWidth = 2.5; [[18, 16], [34, 22]].forEach(([px, py]) => { x.beginPath(); x.ellipse(px, py, 9, 6, 0.4, 0, 7); x.fill(); x.stroke(); });
    }
    renderActive(G) {
      const el = this.el.slots, r = G.roster[G.active] || (G.roster.length ? null : G.guestR);
      el.className = 'active ' + (r ? 'r-' + r.def.rarity : 'locked') + (r && r.guest ? ' guest' : '');
      el.innerHTML = r ? `<div class="ico"></div><div class="info">${B.powerTag(r.def)}<b>${r.def.name}${r.guest ? ' <i class="act">LENDING</i>' : ''}</b><span class="skn">${r.def.skill.name}</span></div><div class="key">${B.g('ability')}</div><div class="cd"></div><div class="cdt"></div>`
        : `<div class="ico"></div><div class="info"><b>No buddy yet</b><span class="skn">Rescue a bento buddy to use their power</span></div>`;
      if (r) el.querySelector('.ico').appendChild(B.bentoIcon(r.def, 58)); if (r && r.stolen) { el.classList.add('stolen'); el.querySelector('.skn').textContent = 'Stolen by a Thief — catch it!'; }
      const mini = document.createElement('div'); mini.className = 'mini';
      for (let i = 0; i < 9; i++) { const b = G.roster[i], d = document.createElement('i'); d.className = (b ? 'r-' + b.def.rarity : 'empty') + (i === G.active ? ' on' : '') + (b && b.stolen ? ' stolen' : ''); if (b) d.appendChild(B.bentoIcon(b.def, 22)); mini.appendChild(d); }
      el.appendChild(mini);
      const hint = document.createElement('div'); hint.className = 'pickhint'; hint.innerHTML = B.gfill((B.input.mode === 'pad' ? '{pick} backpack: swap buddy' : '{pick} backpack · {skills} swap') + (G.hand.length ? ` · ${G.hand.length} card${G.hand.length > 1 ? 's' : ''} in hand` : '')); el.appendChild(hint);
    }
    pulseActive() { const e = this.el.slots; e.classList.remove('fire'); void e.offsetWidth; e.classList.add('fire'); }
    buildSlots(G) {
      const s = this.el.slots; s.innerHTML = '';
      for (let i = 0; i < 6; i++) {
        const d = document.createElement('div'); d.className = 'slot locked'; d.innerHTML = `<span class="key" data-g="skill${i + 1}">${B.g('skill' + (i + 1))}</span><div class="ico"></div><div class="nm">Empty</div><div class="sk">Recruit a bento</div><div class="cd"></div>`;
        s.appendChild(d);
      }
    }
    fillSlot(i, def) {
      const d = this.el.slots.children[i]; if (!d) return; d.className = 'slot';
      const ico = d.querySelector('.ico'); ico.innerHTML = ''; ico.appendChild(B.bentoIcon(def, 56));
      d.querySelector('.nm').textContent = def.name; d.querySelector('.sk').textContent = def.power + ' · ' + def.skill.name;
      d.title = `${def.name} the ${def.kind}\n${def.power} — ${def.skill.name}: ${def.skill.desc}`;
      d.classList.add('fresh'); setTimeout(() => d.classList.remove('fresh'), 1600);
    }
    renderPack(G) {
      const list = G.roster.map((r) => `<li><canvas data-id="${r.def.id}" width="40" height="40"></canvas><div><b>${r.def.name}</b> <i>the ${r.def.kind}</i><br><span>${r.def.power} · ${r.def.skill.name}</span> — ${r.def.skill.desc}<br><em>Puzzle use: ${r.def.use}</em></div></li>`).join('');
      this.el.pack.querySelector('ul').innerHTML = list || '<li class="empty">Your bento box is empty. Solve a grove puzzle to rescue its bento buddy.</li>';
      this.el.pack.querySelectorAll('canvas').forEach((c) => { const ic = B.bentoIcon(B.bentoById(c.dataset.id), 40); c.getContext('2d').drawImage(ic, 0, 0); });
    }
    banner(title, sub = '', dur = 2.6, html = false) { this.el.banner.innerHTML = `<b></b><span></span>`; this.el.banner.querySelector('b').textContent = title; this.el.banner.querySelector('span')[html ? 'innerHTML' : 'textContent'] = sub; this.el.banner.classList.add('on'); this.bannerT = dur; }
    toast(msg, dur = 3) { this.el.toast.textContent = msg; this.el.toast.classList.add('on'); this.toastT = dur; }

    // [world] map: a shaded biome raster of the open world; minimap follows Bento, M shows everything
    buildMap(world) {
      const E = world.arena ? 70 : world.bound + 8, S = world.arena ? 384 : 768, c = (this.mapBg = document.createElement('canvas')); c.width = c.height = S;
      const x = c.getContext('2d'), img = x.createImageData(S, S), d = img.data, col = new T.Color(), GN = world.GN, H = world.HALF, k = S / (E * 2);
      this.mapE = E; this.mapS = S; this.caveMaps = {};
      const rc = (B.REGIONS || []).map((r) => new T.Color(r.g[1]));
      for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
        const wx = px / k - E, wz = py / k - E, ix = B.clamp(Math.round(wx) + H, 1, GN - 2), iz = B.clamp(Math.round(wz) + H, 1, GN - 2), i = iz * GN + ix, h = world.hgrid[i];
        col.copy(world.arena ? new T.Color(0x3e6a34) : rc[world.reg[i]] || rc[0]);
        const sh = (world.hgrid[i - 1] - world.hgrid[i + 1]) * 0.5 + (world.hgrid[i - GN] - world.hgrid[i + GN]) * 0.35;
        col.multiplyScalar(B.clamp(0.95 + sh * 0.12 + h * 0.012, 0.5, 1.4));
        if (world.blk[i] > 0) col.lerp(new T.Color(0x6a6670), 0.55).multiplyScalar(0.8);
        const lk = world.lakes && world.lakes.length && world.waterAt(wx, wz); if (lk && h < lk.level) col.setHex(lk.deep > 1 ? 0x3a78a8 : 0x4a8a90);
        const o = (py * S + px) * 4; d[o] = col.r * 255; d[o + 1] = col.g * 255; d[o + 2] = col.b * 255; d[o + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      x.strokeStyle = '#c8a46a'; x.lineCap = 'round'; x.lineJoin = 'round';
      for (const p of world.paths) { x.lineWidth = Math.max(1.5, p.width * 1.1 * k); x.beginPath(); p.pts.forEach((q, j) => (j ? x.lineTo : x.moveTo).call(x, (q.x + E) * k, (q.z + E) * k)); x.stroke(); }
      const cx = (world.spawn.x + E) * k, cz = (world.spawn.z + E) * k; x.fillStyle = '#c4382c'; x.fillRect(cx - 9, cz - 8, 18, 3); x.fillRect(cx - 7, cz - 3, 14, 2); x.fillRect(cx - 6, cz - 8, 2.5, 14); x.fillRect(cx + 3.5, cz - 8, 2.5, 14);
    }
    caveMap(world, cv) {
      if (this.caveMaps[cv.i]) return this.caveMaps[cv.i];
      const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), img = x.createImageData(S, S), d = img.data, half = 48, k = S / (half * 2);
      for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) { const wx = cv.cx + px / k - half, wz = cv.cz + py / k - half, b = wz > world.HALF - 3 ? 1 : world.blkAt(wx, wz), h = world.heightAt(wx, wz), o = (py * S + px) * 4;
        const v = b > 0 ? [26, 22, 32] : h < -3 ? [10, 8, 16] : h < -0.8 ? [50, 90, 120] : [92, 86, 104]; d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; d[o + 3] = 255; }
      x.putImageData(img, 0, 0); return (this.caveMaps[cv.i] = { c, half });
    }
    drawMap(G) {
      const cv = this.el.map, x = this.mapCtx, W = cv.width, sc = W / 200, w = G.world, pl = G.player.pos;
      x.clearRect(0, 0, W, W); let view, P;
      const inCave = G.caveIn;
      if (inCave) { const m = this.caveMap(w, inCave); view = { cx: inCave.cx, cz: inCave.cz, half: m.half }; x.drawImage(m.c, 0, 0, W, W); }
      else { const E = this.mapE, half = this.big ? E : 70; view = { cx: this.big ? 0 : B.clamp(pl.x, -E + half, E - half), cz: this.big ? 0 : B.clamp(pl.z, -E + half, E - half), half };
        const k = this.mapS / (2 * E); x.fillStyle = '#1a2620'; x.fillRect(0, 0, W, W); x.drawImage(this.mapBg, (view.cx - half + E) * k, (view.cz - half + E) * k, 2 * half * k, 2 * half * k, 0, 0, W, W); }
      P = (p) => [(p.x - view.cx + view.half) / (2 * view.half) * W, (p.z - view.cz + view.half) / (2 * view.half) * W];
      const vis = (px, py) => px > -10 && py > -10 && px < W + 10 && py < W + 10, ms = Math.max(1, sc * 0.75), font = (n) => `bold ${Math.round(n * ms)}px sans-serif`;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      if (!inCave) {
        for (const st of w.stones || []) if (st.attuned) { const [px, py] = P(st.pos); if (!vis(px, py)) continue; x.fillStyle = '#6ac8ff'; x.strokeStyle = '#102030'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, py - 5 * ms); x.lineTo(px + 4 * ms, py); x.lineTo(px, py + 5 * ms); x.lineTo(px - 4 * ms, py); x.closePath(); x.fill(); x.stroke();
          if (this.travelSel === st) { x.strokeStyle = '#ffe080'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, 11 * ms + Math.sin(performance.now() / 150) * 2, 0, 7); x.stroke(); x.font = `600 ${Math.round(13 * ms)}px Fredoka, sans-serif`; x.fillStyle = '#ffe9c8'; x.fillText(st.name, px, py - 16 * ms); } }
        for (const c of w.caves || []) if (c.discovered) { const [px, py] = P(c); if (!vis(px, py)) continue; x.fillStyle = '#2a2236'; x.beginPath(); x.arc(px, py, 7 * ms, Math.PI, 0); x.lineTo(px + 7 * ms, py + 4 * ms); x.lineTo(px - 7 * ms, py + 4 * ms); x.closePath(); x.fill(); x.strokeStyle = c.hidden && !c.hidden.found ? '#ffd060' : '#9a90b0'; x.lineWidth = 2; x.stroke();
          if (this.big) { x.font = `600 ${Math.round(7 * ms + 4)}px Fredoka, sans-serif`; x.fillStyle = '#d8d0ff'; x.fillText(c.name, px, py + 13 * ms); } }
        for (const c of w.camps || []) if (c.discovered) { const [px, py] = P(c); if (!vis(px, py)) continue; x.fillStyle = c.cleared ? (c.chest && c.chest.opened ? '#5a7a5a' : '#ffd060') : '#a050e0'; x.strokeStyle = '#120a10'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py - 7 * ms); x.lineTo(px + 6 * ms, py + 5 * ms); x.lineTo(px - 6 * ms, py + 5 * ms); x.closePath(); x.fill(); x.stroke(); }
        // groves: ? (unseen) · purple lock + lantern pips (sealed) · pulsing gold torii (ready/open) · buddy/relic icon (solved)
        const owned = B.ownedPowers ? B.ownedPowers(G) : new Set(), now = performance.now() / 1000;
        for (const L of w.landmarks) {
          const [px, py] = P(L); if (!vis(px, py)) continue; const S = L.seal, r = 7 * ms + 3, done = L.state === 'recruited';
          x.lineWidth = 2; x.strokeStyle = '#120a10';
          if (!L.discovered) { x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = 'rgba(20,20,30,.75)'; x.fill(); x.stroke(); x.fillStyle = '#fff'; x.font = font(9); x.fillText('?', px, py + 1); continue; }
          if (done) { const ic = L.creature && !L.creature.relic && L.creature.def && B.bentoIcon ? (this.iconC = this.iconC || {})[L.creature.def.id] || (this.iconC[L.creature.def.id] = B.bentoIcon(L.creature.def, 32)) : null;
            x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = '#5ab06a'; x.fill(); x.stroke(); if (ic) x.drawImage(ic, px - r * 0.85, py - r * 0.85, r * 1.7, r * 1.7); else { x.fillStyle = L.reward === 'relic' && L.relic === 'lid' ? '#ffd050' : '#ff6a8a'; x.font = font(10); x.fillText(L.reward === 'relic' ? (L.relic === 'lid' ? '◉' : '♥') : '✓', px, py + 1); } }
          else if (S && S.state === 'sealed') { x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = '#4a2a70'; x.fill(); x.stroke();
            x.fillStyle = '#d8c0ff'; x.fillRect(px - 3.5 * ms, py - 1 * ms, 7 * ms, 5.5 * ms); x.strokeStyle = '#d8c0ff'; x.lineWidth = 1.6 * ms; x.beginPath(); x.arc(px, py - 1 * ms, 2.6 * ms, Math.PI, 0); x.stroke();
            const n = S.needs.length; S.needs.forEach((k, i) => { const ax = px + (i - (n - 1) / 2) * 4.2 * ms, ay = py + r + 4 * ms; x.beginPath(); x.arc(ax, ay, 1.7 * ms, 0, 7); x.fillStyle = owned.has(k) ? '#ffd060' : '#2a1a3a'; x.fill(); x.lineWidth = 1; x.strokeStyle = '#120a10'; x.stroke(); }); }
          else { const pul = 1 + Math.sin(now * 4) * 0.12; x.beginPath(); x.arc(px, py, r * pul, 0, 7); x.fillStyle = L.state === 'free' ? '#ffd060' : '#e0a030'; x.fill(); x.stroke();
            x.fillStyle = '#c4382c'; x.fillRect(px - 4.5 * ms, py - 3.5 * ms, 9 * ms, 1.6 * ms); x.fillRect(px - 3.2 * ms, py - 3.5 * ms, 1.5 * ms, 7.5 * ms); x.fillRect(px + 1.7 * ms, py - 3.5 * ms, 1.5 * ms, 7.5 * ms); }
          if (this.big) { x.font = `600 ${Math.round(7 * ms + 4)}px Fredoka, sans-serif`; x.fillStyle = '#ffe9c8'; x.fillText(L.name, px, py + r + 10 * ms + 3); }
        }
        // rumours of hidden buddies: a faint ? swirl over the region (not the cave)
        if (this.big && G.rumours) for (const rid of G.rumours) { const R = (B.REGIONS || []).find((q) => q.id === rid); if (!R) continue; const [px, py] = P({ x: R.c[0], z: R.c[1] });
          x.save(); x.globalAlpha = 0.45 + Math.sin(now * 2) * 0.15; x.strokeStyle = '#c8b8ff'; x.lineWidth = 2; x.beginPath(); for (let a = 0; a < 12; a += 0.2) { const rr = 3 + a * 2.2 * ms; (a ? x.lineTo : x.moveTo).call(x, px + Math.cos(a + now) * rr, py + Math.sin(a + now) * rr); } x.stroke(); x.fillStyle = '#e8e0ff'; x.font = font(16); x.fillText('?', px, py); x.restore(); }
        if (this.big && !w.arena) { x.font = `600 ${Math.round(6 * ms + 5)}px Fredoka, sans-serif`; x.fillStyle = 'rgba(255,240,210,.85)'; x.textAlign = 'left'; x.fillText('Lit lanterns open a grove', 8, W - 10); x.textAlign = 'center'; }
        // [quest] gold "!" on the next puzzle (edge arrow on the minimap when it's off-screen), silver "!" on open caves
        if (!w.arena) { const drawQ = (q, main) => { let [qx, qy] = P(q), off = qx < 8 || qy < 8 || qx > W - 8 || qy > W - 8; const pul = 1 + Math.sin(now * 5) * 0.15;
            if (off) { const cx = W / 2, cy = W / 2, ang = Math.atan2(qy - cy, qx - cx), R = W / 2 - 10 * ms; qx = cx + Math.cos(ang) * R; qy = cy + Math.sin(ang) * R;
              x.save(); x.translate(qx, qy); x.rotate(ang); x.fillStyle = main ? '#ffd040' : '#dfe6ff'; x.strokeStyle = '#2a1a08'; x.lineWidth = 2; x.beginPath(); x.moveTo(8 * ms, 0); x.lineTo(-5 * ms, -6 * ms); x.lineTo(-5 * ms, 6 * ms); x.closePath(); x.fill(); x.stroke(); x.restore(); return; }
            const s0 = (main ? 9 : 7) * ms * pul; x.save(); x.translate(qx, qy - (main ? 14 : 11) * ms); x.fillStyle = main ? '#ffd040' : '#dfe6ff'; x.strokeStyle = '#2a1a08'; x.lineWidth = 2;
            x.beginPath(); x.moveTo(0, -s0); x.lineTo(s0 * 0.8, 0); x.lineTo(0, s0); x.lineTo(-s0 * 0.8, 0); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#2a1a08'; x.font = font(main ? 10 : 8); x.fillText('!', 0, 1); x.restore();
            if (main) { x.strokeStyle = 'rgba(255,208,64,.9)'; x.lineWidth = 2; x.setLineDash([4, 4]); x.beginPath(); x.arc(qx, qy, 12 * ms * pul, 0, 7); x.stroke(); x.setLineDash([]); } };
          for (const cv of G.sideQuests ? G.sideQuests() : []) if (!G.quest || G.quest.ref !== cv) drawQ(cv, false);
          if (G.quest) drawQ(G.quest, true); }
      } else { // inside a cave: the nest, chests and the way out
        const [ex, ey] = P(inCave.exit); x.fillStyle = '#dfe8ff'; x.beginPath(); x.arc(ex, ey, 4 * ms, 0, 7); x.fill();
        if (inCave.hidden && !inCave.hidden.found) { const [hx, hy] = P(inCave.hidden.pos); x.fillStyle = '#ffd060'; x.font = font(10); x.fillText('✦', hx, hy); }
        for (const c of w.chests) if (!c.opened && Math.abs(c.pos.x - inCave.cx) < 48 && c.pos.z > w.bound) { const [hx, hy] = P(c.pos); x.fillStyle = '#d8a838'; x.fillRect(hx - 3 * ms, hy - 2 * ms, 6 * ms, 4 * ms); }
      }
      for (const s of G.shades) if (s.alive && (this.big || s.pos.distanceTo(pl) < 45)) { x.fillStyle = s.kind === 'thief' ? '#ffd040' : s.kind === 'snuffer' ? '#6ab0ff' : '#c8a0ff'; const [px, py] = P(s.pos); if (!vis(px, py)) continue; x.beginPath(); x.arc(px, py, (s.kind === 'brute' ? 3 : 2) * ms, 0, 7); x.fill(); }
      const [px, py] = P(pl), a = G.player.yaw;
      x.save(); x.translate(px, py); x.rotate(-a + Math.PI); x.scale(ms, ms); x.fillStyle = '#ff7aa8'; x.strokeStyle = '#2a1018'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, -8); x.lineTo(6, 6); x.lineTo(0, 3); x.lineTo(-6, 6); x.closePath(); x.fill(); x.stroke(); x.restore();
      x.strokeStyle = 'rgba(255,240,200,.35)'; x.lineWidth = 1.5; const cy = G.cam.yaw; x.beginPath(); x.moveTo(px, py); x.lineTo(px - Math.sin(cy) * 22 * sc, py - Math.cos(cy) * 22 * sc); x.stroke();
    }
    // [world] relic counters (hearts / golden lids) under the stats panel
    renderRelics(G) {
      let el = $('relics'); if (!el) { el = document.createElement('div'); el.id = 'relics'; el.className = 'ui panel'; el.style.cssText = 'left:110px;top:118px;padding:3px 12px;font:700 14px Fredoka,sans-serif;display:flex;gap:14px;border-radius:10px'; document.body.appendChild(el); }
      const R = G.relics || { hearts: 0, lids: 0 }; el.innerHTML = `<span style="color:#e8485a">♥ ${R.hearts}</span><span style="color:#b88a10">◉ ${R.lids}</span>`;
    }

    update(G, dt) {
      const p = G.player, e = this.el;
      e.hp.style.width = (p.hp / p.maxHp) * 100 + '%'; e.hpTxt.textContent = Math.ceil(p.hp) + ' / ' + p.maxHp;
      let dp = ''; for (let i = 0; i < G.mods.dashCharges; i++) dp += `<i class="${i < p.dashCharges ? 'on' : ''}"></i>`; if (e.dash.innerHTML !== dp) e.dash.innerHTML = dp;
      const segs = e.umami.children; for (let i = 0; i < 5; i++) { const f = B.clamp(G.umami - i, 0, 1); segs[i].firstChild.style.width = f * 100 + '%'; segs[i].classList.toggle('full', f >= 1); }
      // active buddy widget
      const ar = G.roster[G.active] || (G.roster.length ? null : G.guestR), aw = e.slots;
      if (ar) { const cd = aw.querySelector('.cd'); if (cd) cd.style.height = (ar.cd > 0 ? ar.cd / ar.def.skill.cd : 0) * 100 + '%';
        aw.classList.toggle('ready', ar.cd <= 0); aw.classList.remove('poor');
        const ct = aw.querySelector('.cdt'); if (ct) ct.textContent = ar.cd > 1 ? Math.ceil(ar.cd) + 's' : ''; }
      [...aw.querySelectorAll('.mini i')].forEach((el, i) => { const r = G.roster[i]; el.classList.toggle('cool', !!r && r.cd > 0); });
      // combo pips
      if (e.combo) { const ci = (p.state === 'attack' && p.atk === B.ATK[B.CHAIN[p.chain]]) || p.comboWin > 0 ? p.chain : -1; [...e.combo.children].forEach((c, i) => c.classList.toggle('on', i <= ci)); }
      if (e.moveName) e.moveName.textContent = (p.state === 'attack' || p.state === 'twirl' || p.state === 'dashAtk' || p.state === 'dive' || p.state === 'land') && p.atk ? p.atk.name : '';
      if (G.hc >= 2) { e.hits.classList.add('on'); e.hitsN.textContent = G.hc; e.hitsBar.style.width = (G.hcT / 2.6) * 100 + '%'; e.hits.classList.toggle('hot', G.hc >= 10); } else e.hits.classList.remove('on');
      // objective
      const D = G.defense;
      if (D) {
        e.obj.textContent = 'Defend ' + D.lm.creature.def.name + '!';
        const tm = Math.max(0, Math.ceil(D.timer)), mm = String(Math.floor(tm / 60)).padStart(2, '0') + ':' + String(tm % 60).padStart(2, '0');
        e.sub.textContent = D.state === 'intro' ? 'Light the torches — the Shades are coming…' : `Wave ${Math.max(1, D.wave + 1)} / ${D.waves}  (${mm})  ·  ${D.alive() + D.queue.length} Shades`;
        e.wbar.style.display = 'block'; e.wfill.style.width = D.progress() * 100 + '%';
      } else {
        e.wbar.style.display = 'none';
        if (G.debugArena) { e.obj.textContent = 'Debug Room'; e.sub.textContent = G.signOpen ? G.signOpen.title : `Read the signs · ${G.shades.filter((s) => s.alive).length} Shades · K clear · H heal · J Thief`; e.wbar.style.display = 'none'; } else {
        const got = G.roster.length + G.hand.length, all = G.world.landmarks.filter((l) => l.reward !== 'relic').length + G.world.hidden.length;
        const L = G.world.landmarks.find((l) => l.state !== 'recruited'), cvIn = G.caveIn;
        const bd = L ? Math.hypot(L.x - p.pos.x, L.z - p.pos.z) - L.R : 1e9;
        if (cvIn) { e.obj.textContent = cvIn.name; e.sub.textContent = cvIn.hidden && !cvIn.hidden.found ? 'Someone small is hiding in here…' : 'Head for the light to leave'; }
        else if (L && bd < 6) {
          e.obj.textContent = L.name;
          e.sub.textContent = L.state === 'locked' && L.puzzleObj ? L.puzzleObj.hint(G) || 'A sealed grove…' : `${L.creature.def.name} is free!`;
        } else { const near = G.shades.filter((s) => s.alive && s.pos.distanceTo(p.pos) < 14).length; const reg = G.world.regionAt ? G.world.regionAt(p.pos.x, p.pos.z).name : 'The forest';
          e.obj.textContent = near ? 'Shades nearby!' : reg; e.sub.textContent = near ? `Defeat them with your chopsticks (${near} nearby)` : `${G.quest ? '📍 ' + G.quest.name + ' · ' + Math.round(Math.hypot(G.quest.x - p.pos.x, G.quest.z - p.pos.z)) + 'm  ·  ' : ''}buddies ${got} / ${all}`; }
        }
      }
      // creature hp bar
      if (D) {
        const c = D.lm.creature, v = c.base.clone().setY(c.base.y + 1.9).project(G.camera);
        if (v.z < 1) { e.cbar.style.display = 'block'; e.cbar.style.transform = `translate(${(v.x * 0.5 + 0.5) * G.W}px,${(-v.y * 0.5 + 0.5) * G.H}px) translate(-50%,-100%)`; e.cfill.style.width = c.hp + '%'; e.cname.textContent = c.def.name; e.cbar.classList.toggle('low', c.hp < 35); }
        else e.cbar.style.display = 'none';
      } else e.cbar.style.display = 'none';
      // prompt
      if (G.prompt) { e.prompt.innerHTML = `${B.g(G.promptKey || 'interact')} ${G.prompt}`; e.prompt.classList.add('on'); } else e.prompt.classList.remove('on');
      // contextual button popups above Squish
      let cue = null; const tk = G.token;
      if (G.counterT > 0) cue = B.g('attack') + ' Counter!';
      else if (tk && tk.alive && (tk.state === 'windup') && tk.pos.distanceTo(p.pos) < 4.5) cue = B.g('parry') + ' Parry!';
      else if (p.state === 'dash' && p.st < 0.18) cue = B.g('attack') + ' Dash Strike';
      else if (p.state === 'twirl' && !p.airDive) cue = B.g('attack') + ' Dive!';
      if (cue) { if (this.cueTxt !== cue) { e.cue.innerHTML = cue; this.cueTxt = cue; e.cue.classList.remove('pop'); void e.cue.offsetWidth; e.cue.classList.add('pop'); }
        const v = p.pos.clone().setY(p.pos.y + 2.7).project(G.camera); e.cue.style.transform = `translate(${(v.x * 0.5 + 0.5) * G.W}px,${(-v.y * 0.5 + 0.5) * G.H}px) translate(-50%,-100%)`; e.cue.classList.add('on'); }
      else { e.cue.classList.remove('on'); this.cueTxt = null; }
      e.hold.style.display = p.state === 'relight' ? 'block' : 'none'; if (p.state === 'relight') e.hold.style.setProperty('--p', p.relightP * 100 + '%');
      e.pack.classList.remove('on');
      if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) e.banner.classList.remove('on'); }
      if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) e.toast.classList.remove('on'); }
      this.drawMap(G);
    }
    bumpHits() { const e = this.el.hits; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
    setBigMap(v) { this.big = v; this.el.mapWrap.classList.toggle('big', v); const c = this.el.map; c.width = c.height = v ? 520 : 200; }
  }
  B.HUD = HUD;
})();
