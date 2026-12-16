// ============================================================
//  BENTO — Bento Box Creatures: registry, models, world entity, skills & passives
// ============================================================
(function () {
  const T = THREE;
  const V0 = new T.Vector3();

  // ---- shared cute face ----
  function face(g, y, z, s = 1, opt = {}) {
    const eyes = [];
    [-1, 1].forEach((side) => {
      const e = new T.Group(); e.position.set(side * 0.13 * s, y, z); g.add(e);
      const ball = B.part(new T.SphereGeometry(0.07 * s, 10, 8), 0x161018, { sz: 0.55, parent: e, outline: 0, shadow: false });
      ball.material = B.basic(0x161018);
      const hl = new T.Mesh(new T.SphereGeometry(0.024 * s, 6, 4), B.basic(0xffffff)); hl.position.set(-0.022 * s, 0.025 * s, 0.035 * s); e.add(hl);
      eyes.push(e);
      const bl = new T.Mesh(new T.CircleGeometry(0.055 * s, 12), B.basic(0xff7a9a, { transparent: true, opacity: 0.65 })); bl.position.set(side * 0.23 * s, y - 0.07 * s, z - 0.005); bl.scale.y = 0.6; g.add(bl);
    });
    const mouth = new T.Mesh(new T.TorusGeometry(0.035 * s, 0.009 * s, 4, 10, Math.PI), B.basic(0x3a1a1a)); mouth.position.set(0, y - 0.075 * s, z + 0.005); mouth.rotation.z = Math.PI; g.add(mouth);
    return { eyes, mouth };
  }
  // offsets so faces sit on curved fronts
  const P = (geo, col, o) => B.part(geo, col, Object.assign({ outline: 0.022 }, o));

  // Every buddy's palette and little motif tells you its power at a glance (red = Fire, clear = Ice, white = Wind, bouncy = Double Jump …)
  B.BENTO = [
    {
      id: 'maki', rarity: 'common', name: 'Maki', kind: 'Wasabi Zip Roll', color: '#a8d02a', icon: ['#d8f07a', '#8ac01a', '#ffe040'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // SPEED · a lime wasabi roll with lightning fins
        P(new T.CylinderGeometry(0.42, 0.44, 0.62, 14), 0xd8f07a, { y: 0.31, parent: b });
        P(new T.CylinderGeometry(0.445, 0.455, 0.16, 14), 0x8ac01a, { y: 0.1, parent: b, outline: 0 });
        P(new T.CylinderGeometry(0.22, 0.22, 0.05, 10), 0xb8e02a, { y: 0.63, parent: b, outline: 0 });
        P(new T.TorusGeometry(0.12, 0.03, 4, 12, Math.PI * 1.6), 0x8ab01a, { y: 0.66, rx: Math.PI / 2, parent: b, outline: 0 });
        [-1, 1].forEach((sd) => { const z = new T.Shape(); z.moveTo(0, 0); z.lineTo(0.14, 0.05); z.lineTo(0.06, 0.08); z.lineTo(0.2, 0.18); z.lineTo(0.02, 0.1); z.lineTo(0.08, 0.06); z.lineTo(0, 0);
          const m = new T.Mesh(new T.ExtrudeGeometry(z, { depth: 0.03, bevelEnabled: false }), B.toon(0xffe040)); m.position.set(sd * 0.44, 0.38, -0.02); m.rotation.y = sd > 0 ? 0 : Math.PI; b.add(m); B.outline(m, 0.008); });
        return Object.assign({ body: b }, face(b, 0.38, 0.425));
      },
      power: 'Speed', use: 'Charge up steep wasabi-striped rush ramps that everyone else slides back down.',
      skill: { name: 'Wasabi Rush', desc: 'Zoom off along the ground in a green streak, then run super-fast for 5s. In mid-air you only get the fast feet.', cd: 1, cost: 0 },
    },
    {
      id: 'tempura', rarity: 'rare', name: 'Tempura', kind: 'Golden Shrimp', color: '#e0b030', icon: ['#f0c040', '#f05a3a', '#c89020'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // GUARD · armored in thick, glowing golden batter (a crunchy shell), with a crispy shield plate
        P(new T.IcosahedronGeometry(0.38, 1), 0xf0c040, { y: 0.48, sy: 1.35, sx: 1.0, sz: 0.9, parent: b, facet: true, emissive: 0xffa020, ei: 0.25 });
        for (let i = 0; i < 16; i++) { const a = i * 2.39, h = 0.2 + (i / 16) * 0.6; P(new T.IcosahedronGeometry(0.07, 0), 0xe0a830, { x: Math.cos(a) * 0.33, y: h, z: Math.sin(a) * 0.3, parent: b, facet: true, outline: 0 }); }
        [-0.12, 0, 0.12].forEach((x) => P(new T.ConeGeometry(0.1, 0.32, 5), 0xf0503a, { x, y: 1.0, z: -0.05, rz: x * 2.4, parent: b, facet: true }));
        P(new T.CylinderGeometry(0.2, 0.2, 0.05, 6), 0xffe080, { x: 0.32, y: 0.36, z: 0.18, rx: Math.PI / 2, rz: 0.6, parent: b, emissive: 0xffc040, ei: 0.6, outline: 0.012 });
        return Object.assign({ body: b }, face(b, 0.46, 0.35));
      },
      power: 'Guard', use: 'Walk across ember grates and spike beds while your golden shell lasts.',
      skill: { name: 'Crispy Guard', desc: 'Wrap Bento in a golden batter shell for 5s: ember grates and spike beds can’t hurt you, and neither can Shades.', cd: 1, cost: 0 },
    },
    {
      id: 'onigiri', rarity: 'common', name: 'Onigiri', kind: 'Grilled Rice Ball', color: '#a8763a', icon: ['#c08a50', '#1e2a22', '#7a5a3a'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // EARTH · a toasty brown grilled rice ball with nori and a little pebble crown
        P(new T.CylinderGeometry(0.52, 0.52, 0.42, 3), 0xc08a50, { y: 0.42, rx: -Math.PI / 2, parent: b, facet: true });
        P(new T.SphereGeometry(0.3, 10, 8), 0xb07a40, { y: 0.4, sz: 0.75, parent: b, outline: 0 });
        P(new T.BoxGeometry(0.46, 0.3, 0.45), 0x1e2a22, { y: 0.17, parent: b, outline: 0.015 });
        for (let i = 0; i < 8; i++) P(new T.BoxGeometry(0.05, 0.02, 0.02), 0x8a5a2a, { x: (Math.random() - 0.5) * 0.4, y: 0.4 + Math.random() * 0.3, z: 0.23, parent: b, outline: 0 });
        [[0, 0.84, 0.09], [0.1, 0.8, 0.06], [-0.09, 0.8, 0.055]].forEach(([x, y, r]) => P(new T.DodecahedronGeometry(r, 0), 0x8a8478, { x, y, parent: b, outline: 0.01 }));
        return Object.assign({ body: b }, face(b, 0.42, 0.22));
      },
      power: 'Earth', use: 'Raise soft-earth stumps into stone pillars.',
      skill: { name: 'Rock Pillar', desc: 'Raise a stone pillar in front of you. Stand on it to reach higher places; Shades nearby get flung away.', cd: 1, cost: 0 },
    },
    {
      id: 'harumaki', rarity: 'rare', name: 'Harumaki', kind: 'Spicy Spring Roll', color: '#e0482a', icon: ['#e0482a', '#ffb030', '#a82a18'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // FIRE · red-hot crispy roll with a little flame for a crest
        P(new T.CylinderGeometry(0.29, 0.31, 0.82, 10), 0xe0482a, { y: 0.48, parent: b, facet: true });
        P(new T.ConeGeometry(0.29, 0.2, 10), 0xc83a20, { y: 0.98, parent: b, facet: true, outline: 0.015 });
        [0.72, 0.26].forEach((y, i) => P(new T.TorusGeometry(0.3, 0.026, 4, 14), 0xa82a18, { y, rx: Math.PI / 2 + (i ? -0.15 : 0.2), parent: b, outline: 0 }));
        for (let i = 0; i < 6; i++) P(new T.SphereGeometry(0.025, 4, 3), 0x7a1a10, { x: Math.cos(i * 1.9) * 0.3, y: 0.35 + (i % 3) * 0.16, z: Math.sin(i * 1.9) * 0.3, parent: b, outline: 0 });
        P(new T.ConeGeometry(0.13, 0.36, 7), 0xff7a2a, { y: 1.22, parent: b, outline: 0.012 }); P(new T.ConeGeometry(0.07, 0.22, 6), 0xffe070, { y: 1.18, z: 0.03, parent: b, outline: 0 });
        return Object.assign({ body: b }, face(b, 0.52, 0.31, 0.9));
      },
      power: 'Fire', use: 'Burn brambles and light braziers.',
      skill: { name: 'Firecracker', desc: 'Throw a fireball. Burns brambles, lights braziers and scorches Shades.', cd: 1, cost: 0 },
    },
    {
      id: 'veggie', rarity: 'epic', name: 'Yasai', kind: 'Sprout Bundle', color: '#4aa83a', icon: ['#5aba3a', '#2e8a2a', '#a8e070'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // VINE GRAPPLE · a leafy green bundle tied with a vine, swinging a leaf lasso over its head
        P(new T.CylinderGeometry(0.34, 0.3, 0.6, 9), 0x7ac850, { y: 0.3, parent: b, facet: true });
        P(new T.CylinderGeometry(0.36, 0.36, 0.14, 12), 0x3e8a32, { y: 0.42, parent: b });
        for (let i = 0; i < 7; i++) { const a = i * 0.9; P(new T.IcosahedronGeometry(0.17, 0), i % 2 ? 0x3e9a32 : 0x5aba3a, { x: Math.cos(a) * 0.2, y: 0.8 + (i % 2) * 0.07, z: Math.sin(a) * 0.16, parent: b, facet: true }); }
        // the vine lasso: a stalk rising from the bundle to a leafy loop
        P(new T.CylinderGeometry(0.025, 0.03, 0.55, 5), 0x2e7a22, { x: 0.2, y: 1.12, rz: -0.35, parent: b, outline: 0.008 });
        P(new T.TorusGeometry(0.2, 0.035, 5, 16), 0x3aa02a, { x: 0.33, y: 1.42, rx: 1.2, parent: b, outline: 0.01 });
        for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; P(new T.SphereGeometry(0.06, 5, 4), 0x8ae060, { x: 0.33 + Math.cos(a) * 0.2, y: 1.42 + Math.sin(a) * 0.07, z: Math.sin(a) * 0.18, sx: 1.6, sy: 0.5, ry: a, parent: b, outline: 0.005 }); }
        [[-0.32, 0.2], [0.33, 0.12]].forEach(([x, y]) => P(new T.TorusGeometry(0.12, 0.022, 4, 10, Math.PI * 1.3), 0x2e7a22, { x, y: y + 0.18, ry: Math.PI / 2, parent: b, outline: 0.006 }));
        return Object.assign({ body: b }, face(b, 0.43, 0.37, 0.9));
      },
      power: 'Vine Grapple', use: 'Lasso a leafy grapple ring high on a cliff and haul yourself up.',
      skill: { name: 'Leaf Lasso', desc: 'Throw a vine at a leafy ring up to 12 steps away and get hauled up onto the ledge above it. Lashes a Shade in front of you if there’s no ring.', cd: 1, cost: 0 },
    },
    {
      id: 'tamago', rarity: 'legendary', name: 'Tamago', kind: 'Sunshine Omelet', color: '#f0c830', icon: ['#ffe04a', '#fff6c0', '#e0a820'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // LIGHT · a glowing golden omelet roll with a sunny halo
        P(new T.BoxGeometry(0.72, 0.3, 0.46), 0xfff6e0, { y: 0.15, parent: b });
        P(new T.BoxGeometry(0.8, 0.44, 0.5), 0xffe04a, { y: 0.52, parent: b, emissive: 0xffc020, ei: 0.35 });
        [0.4, 0.55, 0.68].forEach((y) => P(new T.BoxGeometry(0.81, 0.015, 0.51), 0xf0b020, { y, parent: b, outline: 0 }));
        P(new T.BoxGeometry(0.2, 0.78, 0.53), 0x1e2a22, { y: 0.4, x: -0.24, parent: b, outline: 0.012 });
        P(new T.TorusGeometry(0.26, 0.03, 6, 20), 0xffe890, { y: 1.0, rx: 1.15, parent: b, emissive: 0xffd040, ei: 0.9, outline: 0 });
        for (let k = 0; k < 6; k++) P(new T.ConeGeometry(0.03, 0.12, 4), 0xfff0a0, { x: Math.cos(k * 1.05) * 0.34, y: 1.0, z: Math.sin(k * 1.05) * 0.34, rz: -Math.cos(k * 1.05) * 1.57, rx: Math.sin(k * 1.05) * 1.57, parent: b, outline: 0 });
        return Object.assign({ body: b }, face(b, 0.5, 0.26));
      },
      power: 'Light', use: 'Reveal ghost platforms hidden in the dark.',
      skill: { name: 'Sunny Flash', desc: 'A blinding nova that stuns and hurts nearby Shades and lights every lantern around.', cd: 1, cost: 0 },
    },
    {
      id: 'gyoza', rarity: 'epic', name: 'Gyoza', kind: 'Steamed Dumpling', color: '#d8e8f0', icon: ['#f8f6f0', '#d8eef8', '#c0c8cc'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // WIND · a soft white steamed dumpling with swirls of steam curling off it
        P(new T.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xf8f6f0, { y: 0.12, sx: 1.25, sy: 1.25, sz: 0.8, parent: b });
        P(new T.CylinderGeometry(0.5, 0.48, 0.08, 14), 0xe8ecf0, { y: 0.1, sz: 0.65, parent: b, outline: 0.015 });
        for (let i = 0; i < 5; i++) P(new T.ConeGeometry(0.07, 0.16, 4), 0xeef0f2, { x: -0.3 + i * 0.15, y: 0.66, rz: (i - 2) * 0.12, parent: b, outline: 0.01 });
        [[0.2, 0.86, 0.12], [-0.12, 0.98, 0.09], [0.05, 1.12, 0.07]].forEach(([x, y, r]) => P(new T.TorusGeometry(r, 0.022, 4, 12, Math.PI * 1.5), 0xd8eef8, { x, y, rx: 0.3, parent: b, outline: 0.006 }));
        return Object.assign({ body: b }, face(b, 0.34, 0.3, 0.9));
      },
      power: 'Wind', use: 'Spin pinwheels to wake old machines.',
      skill: { name: 'Steam Gust', desc: 'A blast of steamy wind blows Shades away and spins anything in front of you.', cd: 1, cost: 0 },
    },
    {
      id: 'edamame', rarity: 'rare', name: 'Edamame', kind: 'Mini Bean', color: '#3ab8a0', icon: ['#5ad0b0', '#a8f0d8', '#2a9a80'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // SHRINK · a tiny minty pea pod (built small on purpose)
        b.scale.setScalar(0.78);
        P(new T.SphereGeometry(0.3, 12, 10), 0x5ad0b0, { y: 0.5, sx: 0.85, sy: 1.6, sz: 0.7, parent: b });
        [0.22, 0.5, 0.78].forEach((y) => P(new T.SphereGeometry(0.16, 10, 8), 0xa8f0d8, { y, z: 0.1, sx: 1.1, sy: 0.95, parent: b, outline: 0.012 }));
        P(new T.ConeGeometry(0.05, 0.2, 4), 0x2a9a80, { y: 1.02, parent: b, outline: 0.01 });
        [[-0.32, 0.5], [0.34, 0.4]].forEach(([x, y]) => P(new T.ConeGeometry(0.04, 0.1, 3), 0xc8fff0, { x, y, rz: x > 0 ? -1.57 : 1.57, parent: b, outline: 0.006 }));
        return Object.assign({ body: b }, face(b, 0.52, 0.27, 0.75));
      },
      power: 'Shrink', use: 'Slip through small gaps.',
      skill: { name: 'Tiny Bean', desc: 'Shrink down for 8s: tiny, quick and hard to hit.', cd: 1, cost: 0 },
    },
    {
      id: 'takoyaki', rarity: 'rare', name: 'Takoyaki', kind: 'Fuse Ball', color: '#4a3a3a', icon: ['#3a2a2a', '#e0601a', '#ffd040'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // BOMB · a dark, extra-crispy takoyaki with sauce drips and a sizzling toothpick fuse
        P(new T.SphereGeometry(0.42, 14, 12), 0x3e2e2a, { y: 0.42, parent: b });
        P(new T.SphereGeometry(0.4, 14, 8, 0, Math.PI * 2, 0, 1.0), 0xd8581a, { y: 0.45, parent: b, outline: 0 });
        for (let i = 0; i < 6; i++) P(new T.SphereGeometry(0.04, 5, 4), 0xd8581a, { x: Math.cos(i) * 0.38, y: 0.6 - (i % 2) * 0.08, z: Math.sin(i) * 0.38, sy: 1.6, parent: b, outline: 0 });
        P(new T.TorusGeometry(0.22, 0.02, 4, 16), 0xffffff, { y: 0.8, rx: Math.PI / 2, parent: b, outline: 0 });
        P(new T.CylinderGeometry(0.018, 0.018, 0.5, 5), 0xe8d8b0, { y: 0.98, x: 0.06, rz: -0.25, parent: b, outline: 0.01 });
        const sp = B.glow(0xffa030, 0.5, 0.95); sp.position.set(0.12, 1.24, 0); b.add(sp); P(new T.OctahedronGeometry(0.045, 0), 0xffe070, { x: 0.12, y: 1.24, parent: b, outline: 0 });
        return Object.assign({ body: b }, face(b, 0.38, 0.4, 0.95));
      },
      power: 'Bomb', use: 'Blast cracked walls apart.',
      skill: { name: 'Takoyaki Bomb', desc: 'Lob a sizzling ball ahead that explodes on landing.', cd: 1, cost: 0 },
    },
    {
      id: 'umeboshi', rarity: 'common', name: 'Umeboshi', kind: 'Frozen Plum', color: '#9ad8f8', icon: ['#c8ecff', '#ff7a9a', '#ffffff'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // ICE · a clear, glossy ice shell with the pink plum frozen inside and a snowflake on top
        P(new T.SphereGeometry(0.2, 10, 8), 0xff6a8a, { y: 0.42, parent: b, outline: 0 });
        P(new T.IcosahedronGeometry(0.42, 1), 0, { mat: B.iceMat(), y: 0.42, sy: 0.95, parent: b, facet: true, outline: 0.022 });
        for (let k = 0; k < 3; k++) P(new T.BoxGeometry(0.34, 0.035, 0.035), 0xeaf8ff, { y: 0.92, rz: (k / 3) * Math.PI, parent: b, outline: 0.008 });
        P(new T.OctahedronGeometry(0.06, 0), 0xffffff, { y: 0.92, z: 0.02, parent: b, outline: 0 });
        return Object.assign({ body: b }, face(b, 0.42, 0.41, 0.95));
      },
      power: 'Ice', use: 'Freeze a straight path across water.',
      skill: { name: 'Frost Beam', desc: 'Fire a freezing beam straight ahead. It lays an ice path across water and freezes Shades solid until something hits them.', cd: 1, cost: 0 },
    },
    {
      id: 'inari', rarity: 'epic', name: 'Inari', kind: 'Fox-Shrine Pouch', color: '#f06a90', icon: ['#f0a0b8', '#fff4f4', '#e0303a'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // DECOY · a sakura-pink tofu pouch wearing a little white kitsune mask with red markings and pointy ears
        P(new T.SphereGeometry(0.42, 12, 10), 0xf0a0b8, { y: 0.36, sx: 1.15, sy: 0.85, sz: 0.85, parent: b, facet: true });
        P(new T.SphereGeometry(0.3, 12, 8), 0xfff4f4, { y: 0.66, sx: 1.2, sy: 0.5, sz: 0.75, parent: b, outline: 0.015 });
        P(new T.SphereGeometry(0.22, 12, 8), 0xffffff, { y: 0.62, z: 0.26, sx: 1.25, sy: 0.85, sz: 0.55, parent: b, outline: 0.012 });
        [-1, 1].forEach((sd) => { P(new T.ConeGeometry(0.09, 0.26, 4), 0xffffff, { x: sd * 0.17, y: 0.86, z: 0.2, rz: -sd * 0.25, parent: b, outline: 0.01 });
          P(new T.ConeGeometry(0.045, 0.14, 4), 0xe0303a, { x: sd * 0.17, y: 0.84, z: 0.25, rz: -sd * 0.25, parent: b, outline: 0 });
          P(new T.BoxGeometry(0.1, 0.025, 0.02), 0xe0303a, { x: sd * 0.12, y: 0.7, z: 0.39, rz: sd * 0.5, parent: b, outline: 0 }); });
        P(new T.SphereGeometry(0.03, 6, 4), 0xe0303a, { y: 0.57, z: 0.39, parent: b, outline: 0 });
        // a wispy pink fox-fire floating beside it
        const ff = B.glow(0xff9ac0, 0.5, 0.8); ff.position.set(-0.42, 0.9, 0.05); b.add(ff); P(new T.SphereGeometry(0.06, 6, 5), 0xffd0e0, { x: -0.42, y: 0.9, z: 0.05, parent: b, outline: 0, emissive: 0xff9ac0, ei: 1 });
        return Object.assign({ body: b }, face(b, 0.36, 0.36, 0.95));
      },
      power: 'Decoy', use: 'Leave a fox-fire copy of Bento standing on a spirit plate to hold its door open.',
      skill: { name: 'Kitsune Double', desc: 'Leave a glowing fox-fire copy of Bento where you stand for 12s. Spirit plates count it as Bento.', cd: 1, cost: 0 },
    },
    {
      id: 'dango', rarity: 'epic', name: 'Dango', kind: 'Dreamy Skewer', color: '#9a7ad8', icon: ['#c8a8f0', '#e8d8ff', '#9a7ad8'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // SLEEPY POWDER · lavender dango in a droopy nightcap
        P(new T.CylinderGeometry(0.025, 0.025, 1.3, 5), 0xd8b880, { y: 0.6, parent: b, outline: 0.01 });
        [[0x9a7ad8, 0.28], [0xe8d8ff, 0.6], [0xc8a8f0, 0.92]].forEach(([c, y]) => P(new T.SphereGeometry(0.2, 12, 10), c, { y, parent: b, outline: 0.02 }));
        P(new T.ConeGeometry(0.17, 0.38, 10), 0x6a4ab0, { y: 1.2, x: 0.05, rz: -0.6, parent: b, outline: 0.01 }); P(new T.SphereGeometry(0.05, 6, 4), 0xffffff, { y: 1.3, x: 0.23, parent: b, outline: 0.006 });
        return Object.assign({ body: b }, face(b, 0.62, 0.19, 0.6));
      },
      power: 'Sleepy Powder', use: 'Lull stone guardians and snapping flytraps to sleep for 6s.',
      skill: { name: 'Sweet Dreams', desc: 'Puff a drifting cloud of sleepy powder. Guardian statues and flytraps up to 12 steps ahead doze off for 6s, and so do Shades in the cloud.', cd: 1, cost: 0 },
    },
    {
      id: 'karaage', rarity: 'rare', name: 'Karaage', kind: 'Power Nugget', color: '#d07a2a', icon: ['#d07a2a', '#d02a2a', '#a85a1a'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // STRENGTH · chunky fried chicken wearing a red training headband
        P(new T.IcosahedronGeometry(0.36, 0), 0xd07a2a, { y: 0.36, parent: b, facet: true });
        P(new T.IcosahedronGeometry(0.24, 0), 0xe08a3a, { y: 0.6, x: 0.18, parent: b, facet: true, outline: 0.015 });
        P(new T.IcosahedronGeometry(0.22, 0), 0xb86a22, { y: 0.55, x: -0.2, z: -0.05, parent: b, facet: true, outline: 0.015 });
        P(new T.TorusGeometry(0.3, 0.035, 4, 14), 0xd02a2a, { y: 0.56, rx: Math.PI / 2, sz: 0.9, parent: b, outline: 0.008 });
        [0.2, -0.1].forEach((rz) => P(new T.BoxGeometry(0.05, 0.22, 0.02), 0xd02a2a, { x: -0.3, y: 0.5, z: -0.15, rz, parent: b, outline: 0.006 }));
        return Object.assign({ body: b }, face(b, 0.36, 0.33, 0.9));
      },
      power: 'Strength', use: 'Shove loose boulders along a corridor into their sockets.',
      skill: { name: 'Crunch Shove', desc: 'A mighty two-paw shove: a boulder you’re touching rolls away from you, and Shades right in front go flying.', cd: 1, cost: 0 },
    },
    {
      id: 'mochi', rarity: 'common', name: 'Mochi', kind: 'Bouncy Daifuku', color: '#ff9ab8', icon: ['#ffd0dc', '#ff9ab8', '#ffffff'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // DOUBLE JUMP · a squishy pink daifuku sitting on a springy coil
        for (let k = 0; k < 3; k++) P(new T.TorusGeometry(0.17, 0.03, 5, 14), 0xffb8cc, { y: 0.04 + k * 0.07, rx: Math.PI / 2, parent: b, outline: 0.008 });
        P(new T.SphereGeometry(0.46, 16, 12), 0xffd8e2, { y: 0.42, sy: 0.72, parent: b });
        P(new T.SphereGeometry(0.2, 10, 8), 0xff9ab8, { y: 0.72, sy: 0.55, parent: b, outline: 0.012 });
        P(new T.ConeGeometry(0.06, 0.12, 5), 0x5ab04a, { y: 0.83, parent: b, outline: 0.01 });
        return Object.assign({ body: b }, face(b, 0.44, 0.42, 1));
      },
      power: 'Double Jump', use: 'Reach high ledges.',
      skill: { name: 'Mochi Bounce', desc: 'While Mochi is your active buddy, press jump again in mid-air to double jump. The power button bounces you too.', cd: 0, cost: 0 },
    },
    {
      id: 'miso', rarity: 'legendary', name: 'Miso', kind: 'Ocean Soup Bowl', color: '#3a8ae0', icon: ['#3a8ae0', '#8ad0ff', '#e0f4ff'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // WATER · a deep-blue bowl with a wave band, clear blue broth and a droplet on top
        P(new T.CylinderGeometry(0.46, 0.3, 0.5, 14), 0x3a8ae0, { y: 0.3, parent: b });
        for (let i = 0; i < 7; i++) P(new T.TorusGeometry(0.07, 0.018, 4, 8, Math.PI), 0xbfe8ff, { x: Math.cos(i * 0.9 - 1.4) * 0.42, y: 0.4, z: Math.sin(i * 0.9 - 1.4) * 0.42, ry: -(i * 0.9 - 1.4) + Math.PI / 2, parent: b, outline: 0 });
        P(new T.CylinderGeometry(0.42, 0.42, 0.04, 14), 0x6ac0f0, { y: 0.54, parent: b, outline: 0 });
        [[0.12, 0.05], [-0.12, -0.08]].forEach(([x, z]) => P(new T.BoxGeometry(0.1, 0.08, 0.1), 0xfffaf0, { x, y: 0.58, z, parent: b, outline: 0.01 }));
        P(new T.SphereGeometry(0.1, 10, 8), 0x6ac8ff, { y: 0.8, parent: b, outline: 0.012 }); P(new T.ConeGeometry(0.085, 0.16, 10), 0x6ac8ff, { y: 0.92, parent: b, outline: 0.012 });
        return Object.assign({ body: b }, face(b, 0.24, 0.42, 0.9));
      },
      power: 'Water', use: 'Douse shadow-fire and grow thirsty seeds.',
      skill: { name: 'Miso Splash', desc: 'Fire a splash of warm water that knocks Shades back.', cd: 1, cost: 0 },
    },
    {
      id: 'nori', rarity: 'rare', name: 'Nori', kind: 'Seaweed Glider', color: '#1e6a4a', icon: ['#1e4a32', '#f4f0e6', '#3a8a5a'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // GLIDE · a little rice pillow wrapped in a dark-green seaweed sheet whose ends flare out like wings
        P(new T.BoxGeometry(0.62, 0.5, 0.42, 2, 2, 2), 0xf6f2e8, { y: 0.3, parent: b, outline: 0.02 });
        P(new T.BoxGeometry(0.64, 0.36, 0.44), 0x1e4a32, { y: 0.34, parent: b, outline: 0.012 });
        for (let i = 0; i < 4; i++) P(new T.BoxGeometry(0.645, 0.012, 0.445), 0x2e6a46, { y: 0.2 + i * 0.09, parent: b, outline: 0 });
        [-1, 1].forEach((sd) => { const w = new T.Shape(); w.moveTo(0, 0); w.quadraticCurveTo(0.35, 0.28, 0.72, 0.36); w.quadraticCurveTo(0.5, 0.12, 0.6, -0.02); w.quadraticCurveTo(0.4, 0.02, 0.36, -0.1); w.quadraticCurveTo(0.2, 0.02, 0, -0.12); w.lineTo(0, 0);
          const m = new T.Mesh(new T.ExtrudeGeometry(w, { depth: 0.025, bevelEnabled: false }), B.toon(0x24563a, { side: T.DoubleSide })); m.position.set(sd * 0.3, 0.42, -0.06); m.rotation.set(0.35, sd > 0 ? 0 : Math.PI, sd * 0.1); b.add(m); B.outline(m, 0.008);
          for (let k = 0; k < 3; k++) P(new T.BoxGeometry(0.16, 0.012, 0.03), 0x3a8a5a, { x: sd * (0.42 + k * 0.1), y: 0.52 + k * 0.04, z: -0.02, rz: sd * 0.35, parent: b, outline: 0 }); });
        for (let k = 0; k < 5; k++) P(new T.SphereGeometry(0.022, 4, 3), 0xf8f0d0, { x: -0.18 + k * 0.09, y: 0.565, z: (k % 2) * 0.08 - 0.04, sy: 0.6, parent: b, outline: 0 });
        return Object.assign({ body: b }, face(b, 0.3, 0.225, 0.8));
      },
      power: 'Glide', use: 'Glide across long drops and ride warm thermals upward.',
      skill: { name: 'Seaweed Sail', desc: 'In mid-air, spread the seaweed sheet and float down slowly (press again to fold it). On the ground it jumps first. Warm thermals lift you while you glide.', cd: 1, cost: 0 },
    },
    {
      id: 'ebi', rarity: 'epic', name: 'Ebi', kind: 'Coral Shrimp', color: '#ff7a5a', icon: ['#ff8a6a', '#fff0e8', '#e0402a'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // DIVE · a curled coral-pink shrimp with striped shell, a red fan tail, little fins and a bubble trail
        [[0.3, 0.34, 0.0, 0.36], [0.24, 0.62, -0.08, 0.3], [0.17, 0.84, -0.04, 0.24]].forEach(([r, y, z, w], i) => { P(new T.SphereGeometry(r, 12, 10), 0xff8a6a, { y, z, sx: 1.15, sy: 0.85, parent: b, outline: 0.018 });
          P(new T.TorusGeometry(r * 0.98, 0.022, 4, 16), 0xfff0e8, { y: y + 0.02, z, rx: Math.PI / 2 + 0.3, sx: 1.15, parent: b, outline: 0 }); });
        [-1, 1].forEach((sd) => P(new T.ConeGeometry(0.11, 0.3, 4), 0xe0402a, { x: sd * 0.12, y: 1.06, z: 0.05, rz: -sd * 0.5, rx: -0.3, sx: 1.6, sz: 0.4, parent: b, outline: 0.01 }));
        P(new T.ConeGeometry(0.09, 0.26, 4), 0xe0402a, { y: 1.1, z: 0.02, rx: -0.2, sx: 1.4, sz: 0.4, parent: b, outline: 0.01 });
        [-1, 1].forEach((sd) => P(new T.ConeGeometry(0.07, 0.22, 3), 0x7ad8ff, { x: sd * 0.38, y: 0.3, z: 0.04, rz: sd * 1.9, sz: 0.3, parent: b, outline: 0.008, emissive: 0x3ab0e0, ei: 0.4 }));
        [-1, 1].forEach((sd) => P(new T.CylinderGeometry(0.008, 0.006, 0.4, 3), 0xe0402a, { x: sd * 0.1, y: 0.62, z: 0.36, rx: 1.1, rz: sd * 0.4, parent: b, outline: 0 }));
        [[0.36, 0.7, 0.07], [0.44, 0.92, 0.05], [0.4, 1.1, 0.035]].forEach(([x, y, r]) => P(new T.SphereGeometry(r, 8, 6), 0, { mat: B.iceMat(), x, y, z: 0.1, parent: b, outline: 0.004 }));
        return Object.assign({ body: b }, face(b, 0.36, 0.32, 0.85));
      },
      power: 'Dive', use: 'Hold your breath and swim through deep navy water — under rock walls and down to sunken levers.',
      skill: { name: 'Deep Dive', desc: 'Take a deep breath next to deep water: for 8s you can swim under it. Jump to leap out. Shallow water is too shallow to dive in.', cd: 1, cost: 0 },
    },
    {
      id: 'kamaboko', rarity: 'rare', name: 'Kamaboko', kind: 'Naruto Fishcake', color: '#ff40b0', icon: ['#fff6f4', '#ff4aa0', '#c89060'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // SWIRL · a white fishcake loaf with a pink rind, perched on its little wooden board, with a spinning naruto swirl for a crest
        P(new T.BoxGeometry(0.86, 0.08, 0.5), 0xc89060, { y: 0.04, parent: b, outline: 0.015 });
        P(new T.CylinderGeometry(0.46, 0.46, 0.46, 18, 1, false, Math.PI / 2, Math.PI), 0xff5aa8, { y: 0.08, rx: Math.PI / 2, sz: 1.12, parent: b, outline: 0.02 });
        P(new T.CylinderGeometry(0.39, 0.39, 0.52, 18, 1, false, Math.PI / 2, Math.PI), 0xffffff, { y: 0.08, rx: Math.PI / 2, sz: 1.12, parent: b, outline: 0 });
        const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff6f4'; x.beginPath(); x.arc(32, 32, 31, 0, 7); x.fill();
        x.strokeStyle = '#ff4aa0'; x.lineWidth = 6; x.beginPath(); for (let a = 0; a < 14; a += 0.1) { const r = 2 + a * 1.9; (a ? x.lineTo : x.moveTo).call(x, 32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.stroke();
        x.strokeStyle = '#ff4aa0'; x.lineWidth = 3; x.beginPath(); for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; x.lineTo(32 + Math.cos(a) * (29 + (k % 2) * 2), 32 + Math.sin(a) * (29 + (k % 2) * 2)); } x.closePath(); x.stroke();
        const tex = new T.CanvasTexture(c), crest = new T.Group(); crest.position.set(0, 0.86, 0); b.add(crest);
        P(new T.CylinderGeometry(0.24, 0.24, 0.07, 20), 0xfff6f4, { rx: Math.PI / 2, parent: crest, outline: 0.012 });
        [1, -1].forEach((sd) => { const m = new T.Mesh(new T.CircleGeometry(0.235, 20), new T.MeshBasicMaterial({ map: tex })); m.position.z = sd * 0.036; if (sd < 0) m.rotation.y = Math.PI; crest.add(m); });
        b.userData.spin = crest;
        return Object.assign({ body: b }, face(b, 0.28, 0.275, 0.85));
      },
      power: 'Swirl', use: 'Turn pink-swirl turntables a quarter turn: bridges, stair blocks and gate leaves.',
      skill: { name: 'Naruto Twirl', desc: 'Send a pink swirl at a turntable up to 8 steps away: it turns a quarter turn clockwise.', cd: 1, cost: 0 },
    },
    {
      id: 'shumai', rarity: 'epic', name: 'Shumai', kind: 'Steel Steamer Dumpling', color: '#7c8a98', icon: ['#a8b4c0', '#5a6470', '#e03040'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // MAGNET · a steel-grey steamer-basket dumpling with rivets, a pleated top and a little horseshoe magnet that glints
        P(new T.CylinderGeometry(0.4, 0.36, 0.56, 14), 0xa8b4c0, { y: 0.3, parent: b, facet: true });
        P(new T.CylinderGeometry(0.42, 0.42, 0.06, 14), 0x6a7480, { y: 0.08, parent: b, outline: 0.012 });
        P(new T.CylinderGeometry(0.41, 0.41, 0.05, 14), 0x6a7480, { y: 0.52, parent: b, outline: 0.012 });
        for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; P(new T.SphereGeometry(0.03, 5, 4), 0x4a525c, { x: Math.cos(a) * 0.405, y: 0.3, z: Math.sin(a) * 0.405, parent: b, outline: 0 }); }
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; P(new T.ConeGeometry(0.09, 0.2, 4), 0xc8d0d8, { x: Math.cos(a) * 0.25, y: 0.64, z: Math.sin(a) * 0.25, rz: -Math.cos(a) * 0.4, rx: Math.sin(a) * 0.4, parent: b, outline: 0.008 }); }
        P(new T.SphereGeometry(0.1, 8, 6), 0xffa030, { y: 0.66, parent: b, outline: 0.008 });
        const mg = new T.Group(); mg.position.set(0, 0.95, 0); b.add(mg);
        P(new T.TorusGeometry(0.13, 0.045, 6, 14, Math.PI), 0xe03040, { rz: Math.PI, parent: mg, outline: 0.01 });
        [-1, 1].forEach((sd) => P(new T.BoxGeometry(0.09, 0.08, 0.09), 0xe8eef4, { x: sd * 0.13, y: 0.03, parent: mg, outline: 0.008, emissive: 0xc8e8ff, ei: 0.6 }));
        const gl = B.glow(0xbfe0ff, 0.45, 0.8); gl.position.set(0.13, 1.0, 0.05); b.add(gl);
        return Object.assign({ body: b }, face(b, 0.3, 0.37, 0.9));
      },
      power: 'Magnet', use: 'Pull iron rail-carts to you, then ride them across and send them to the far end.',
      skill: { name: 'Iron Pull', desc: 'Pull an iron rail-cart up to 14 steps away to your end of its rail. Cast while riding it and it rushes to the far end.', cd: 1, cost: 0 },
    },
    {
      id: 'natto', rarity: 'common', name: 'Natto', kind: 'Sticky Beans', color: '#b89040', icon: ['#8a5a2a', '#f0c860', '#5a9a3a'],
      build(g) {
        const b = new T.Group(); g.add(b);
        // STICKY GLUE · a heap of brown fermented beans strung together with glossy amber strings, with a spring-onion sprig
        P(new T.SphereGeometry(0.36, 12, 10), 0x9a6a34, { y: 0.34, sx: 1.1, sy: 0.9, parent: b, outline: 0.02 });
        const beans = [[-0.28, 0.2, 0.18], [0.3, 0.22, 0.14], [-0.12, 0.62, 0.12], [0.18, 0.6, 0.18], [0.0, 0.74, -0.06], [-0.3, 0.46, -0.12], [0.32, 0.44, -0.1], [0.05, 0.16, 0.3]];
        beans.forEach(([x, y, z], i) => P(new T.SphereGeometry(0.12, 8, 6), i % 2 ? 0x8a5a2a : 0xa8743a, { x, y, z, sx: 1.25, sy: 0.85, ry: i, parent: b, outline: 0.01 }));
        const amber = new T.MeshToonMaterial({ color: 0xf0c860, gradientMap: B.ramp, emissive: 0xc08020, emissiveIntensity: 0.5, transparent: true, opacity: 0.85 });
        [[0, 1], [2, 3], [3, 4], [5, 2], [6, 3], [1, 7], [0, 5]].forEach(([i, j]) => { const a = new T.Vector3(...beans[i]), c = new T.Vector3(...beans[j]), mid = a.clone().lerp(c, 0.5); mid.y -= 0.08; mid.z += 0.06;
          const m = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, mid, c), 8, 0.012, 4), amber); b.add(m); });
        P(new T.SphereGeometry(0.035, 6, 4), 0, { mat: amber, x: 0.3, y: 0.08, z: 0.16, sy: 1.6, parent: b, outline: 0 });
        P(new T.CylinderGeometry(0.03, 0.03, 0.3, 5), 0x5a9a3a, { x: 0.06, y: 0.95, rz: -0.3, parent: b, outline: 0.008 }); P(new T.CylinderGeometry(0.06, 0.06, 0.04, 8), 0x8ad060, { x: -0.06, y: 0.86, rx: 0.6, parent: b, outline: 0.006 });
        return Object.assign({ body: b }, face(b, 0.34, 0.34, 0.85));
      },
      power: 'Sticky Glue', use: 'Glue machinery in place: drifting stones, spinning blade logs and swinging weights stick where they are hit.',
      skill: { name: 'Natto Glob', desc: 'Flick a sticky glob up to 12 steps. Moving stones, blade logs and pendulums it hits stay stuck exactly where they were for 10s.', cd: 1, cost: 0 },
    },
  ];
  B.bentoById = (id) => B.BENTO.find((d) => d.id === id);
  // rarity: ranked by how strong the skill + passive pair is; weight = chance a landmark rolls that tier
  B.RARITY = {
    common: { name: 'Common', color: '#7a9a6a', glow: 0x9ad08a, weight: 50, gem: '●' },
    rare: { name: 'Rare', color: '#3a86e0', glow: 0x6ab0ff, weight: 30, gem: '◆' },
    epic: { name: 'Epic', color: '#a050e0', glow: 0xc080ff, weight: 15, gem: '✦' },
    legendary: { name: 'Legendary', color: '#e0a018', glow: 0xffd040, weight: 5, gem: '★' },
  };
  B.badge = (def) => { const R = B.RARITY[def.rarity]; return `<span class="rar r-${def.rarity}">${R.gem} ${R.name}</span>`; };
  // pick n distinct buddies: roll a tier by weight, then a buddy of that tier
  B.rollBuddies = (rng, n) => {
    const pool = [...B.BENTO], out = [];
    while (out.length < n && pool.length) {
      const tiers = Object.keys(B.RARITY).filter((t) => pool.some((d) => d.rarity === t));
      let w = tiers.reduce((s, t) => s + B.RARITY[t].weight, 0) * rng(), tier = tiers[0];
      for (const t of tiers) { w -= B.RARITY[t].weight; if (w <= 0) { tier = t; break; } }
      const opts = pool.filter((d) => d.rarity === tier), d = opts[Math.floor(rng() * opts.length)];
      out.push(d); pool.splice(pool.indexOf(d), 1);
    }
    return out;
  };

  // ---- icon for HUD (canvas) ----
  B.bentoIcon = (def, size = 64) => {
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), s = size / 64, [a, b2, d] = def.icon;
    x.fillStyle = '#2a1f1a'; x.beginPath(); x.ellipse(32 * s, 54 * s, 20 * s, 5 * s, 0, 0, 7); x.fill();
    x.lineWidth = 3 * s; x.strokeStyle = '#1a1014';
    const blob = (fn) => { x.beginPath(); fn(); x.fill(); x.stroke(); };
    x.fillStyle = a;
    if (def.id === 'onigiri') { blob(() => { x.moveTo(32 * s, 8 * s); x.quadraticCurveTo(58 * s, 50 * s, 52 * s, 52 * s); x.lineTo(12 * s, 52 * s); x.quadraticCurveTo(6 * s, 50 * s, 32 * s, 8 * s); }); x.fillStyle = b2; x.fillRect(20 * s, 38 * s, 24 * s, 14 * s); }
    else if (def.id === 'tamago') { x.fillStyle = d === '#1e2a22' ? a : a; blob(() => x.roundRect(10 * s, 18 * s, 44 * s, 32 * s, 6 * s)); x.fillStyle = '#1e2a22'; x.fillRect(16 * s, 18 * s, 10 * s, 32 * s); }
    else if (def.id === 'tempura') { x.fillStyle = b2; blob(() => { x.moveTo(26 * s, 12 * s); x.lineTo(32 * s, 2 * s); x.lineTo(38 * s, 12 * s); }); x.fillStyle = a; blob(() => x.ellipse(32 * s, 32 * s, 16 * s, 22 * s, 0, 0, 7)); }
    else if (def.id === 'veggie') { x.fillStyle = '#9ad06a'; blob(() => x.roundRect(18 * s, 28 * s, 28 * s, 24 * s, 6 * s)); x.fillStyle = a; blob(() => x.arc(28 * s, 20 * s, 12 * s, 0, 7)); x.fillStyle = d; x.fillRect(18 * s, 34 * s, 28 * s, 6 * s); x.strokeStyle = b2; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(36 * s, 18 * s); x.quadraticCurveTo(44 * s, 4 * s, 48 * s, 10 * s); x.stroke(); x.beginPath(); x.ellipse(50 * s, 14 * s, 7 * s, 4 * s, 0.4, 0, 7); x.stroke(); x.strokeStyle = '#1a1014'; }
    else if (def.id === 'harumaki') { blob(() => x.roundRect(20 * s, 8 * s, 24 * s, 44 * s, 10 * s)); x.fillStyle = b2; x.fillRect(30 * s, 4 * s, 4 * s, 8 * s); }
    else if (def.id === 'gyoza') { blob(() => { x.moveTo(8 * s, 46 * s); x.quadraticCurveTo(32 * s, 4 * s, 56 * s, 46 * s); x.closePath(); }); x.fillStyle = b2; x.fillRect(10 * s, 44 * s, 44 * s, 6 * s); }
    else if (def.id === 'edamame') { blob(() => x.ellipse(32 * s, 30 * s, 14 * s, 24 * s, 0.2, 0, 7)); x.fillStyle = b2; [16, 30, 44].forEach((yy) => { x.beginPath(); x.arc(33 * s, yy * s, 6 * s, 0, 7); x.fill(); }); }
    else if (def.id === 'takoyaki' || def.id === 'umeboshi') { blob(() => x.arc(32 * s, 32 * s, 19 * s, 0, 7)); x.fillStyle = b2; if (def.id === 'takoyaki') { x.beginPath(); x.arc(32 * s, 28 * s, 17 * s, Math.PI * 1.05, Math.PI * 1.95); x.fill(); } else { x.beginPath(); x.ellipse(38 * s, 12 * s, 6 * s, 3 * s, -0.6, 0, 7); x.fill(); } }
    else if (def.id === 'dango') { x.fillStyle = '#d8b880'; x.fillRect(31 * s, 4 * s, 3 * s, 54 * s); [[d, 46], [b2, 32], [a, 18]].forEach(([c, yy]) => { x.fillStyle = c; blob(() => x.arc(32 * s, yy * s, 9 * s, 0, 7)); }); }
    else if (def.id === 'karaage') { [[24, 36, 14], [40, 28, 11], [36, 42, 10]].forEach(([cx, cy, rr]) => blob(() => x.arc(cx * s, cy * s, rr * s, 0, 7))); x.fillStyle = b2; blob(() => { x.moveTo(48 * s, 44 * s); x.lineTo(58 * s, 52 * s); x.lineTo(46 * s, 54 * s); }); }
    else if (def.id === 'mochi') { blob(() => x.ellipse(32 * s, 38 * s, 22 * s, 15 * s, 0, 0, 7)); }
    else if (def.id === 'miso') { blob(() => { x.moveTo(10 * s, 22 * s); x.lineTo(54 * s, 22 * s); x.lineTo(46 * s, 52 * s); x.lineTo(18 * s, 52 * s); x.closePath(); }); x.fillStyle = b2; x.fillRect(12 * s, 20 * s, 40 * s, 5 * s); x.fillStyle = d; x.fillRect(14 * s, 28 * s, 36 * s, 3 * s); }
    else if (def.id === 'inari') { blob(() => x.ellipse(32 * s, 38 * s, 22 * s, 15 * s, 0, 0, 7)); x.fillStyle = b2; [[-1], [1]].forEach(([sd]) => blob(() => { x.moveTo((32 + sd * 6) * s, 22 * s); x.lineTo((32 + sd * 14) * s, 6 * s); x.lineTo((32 + sd * 16) * s, 24 * s); })); blob(() => x.ellipse(32 * s, 24 * s, 15 * s, 8 * s, 0, 0, 7)); x.fillStyle = d; [[-1], [1]].forEach(([sd]) => x.fillRect((32 + sd * 9 - 2) * s, 21 * s, 4 * s, 2 * s)); }
    else if (def.id === 'nori') { x.fillStyle = b2; blob(() => x.roundRect(16 * s, 22 * s, 32 * s, 30 * s, 5 * s)); x.fillStyle = a; blob(() => x.roundRect(15 * s, 26 * s, 34 * s, 18 * s, 3 * s)); [[-1], [1]].forEach(([sd]) => blob(() => { x.moveTo((32 + sd * 14) * s, 30 * s); x.quadraticCurveTo((32 + sd * 24) * s, 16 * s, (32 + sd * 30) * s, 12 * s); x.quadraticCurveTo((32 + sd * 24) * s, 26 * s, (32 + sd * 16) * s, 40 * s); })); }
    else if (def.id === 'ebi') { [[30, 42, 15], [36, 28, 12], [34, 16, 9]].forEach(([cx, cy, rr]) => { x.fillStyle = a; blob(() => x.arc(cx * s, cy * s, rr * s, 0, 7)); x.strokeStyle = b2; x.lineWidth = 2 * s; x.beginPath(); x.arc(cx * s, cy * s, rr * 0.75 * s, 0.3, 2.6); x.stroke(); x.strokeStyle = '#1a1014'; x.lineWidth = 3 * s; }); x.fillStyle = d; blob(() => { x.moveTo(34 * s, 8 * s); x.lineTo(24 * s, 2 * s); x.lineTo(30 * s, 12 * s); x.lineTo(44 * s, 2 * s); x.closePath(); }); }
    else if (def.id === 'kamaboko') { x.fillStyle = d; x.fillRect(8 * s, 46 * s, 48 * s, 6 * s); x.fillStyle = b2; blob(() => { x.moveTo(10 * s, 47 * s); x.arc(32 * s, 47 * s, 22 * s, Math.PI, 0); x.closePath(); }); x.fillStyle = a; blob(() => { x.moveTo(14 * s, 47 * s); x.arc(32 * s, 47 * s, 18 * s, Math.PI, 0); x.closePath(); }); x.strokeStyle = b2; x.lineWidth = 2.5 * s; x.beginPath(); for (let k = 0; k < 9; k += 0.2) { const r = (1 + k * 0.9) * s; (k ? x.lineTo : x.moveTo).call(x, 50 * s + Math.cos(k) * r, 12 * s + Math.sin(k) * r); } x.stroke(); x.strokeStyle = '#1a1014'; x.lineWidth = 3 * s; }
    else if (def.id === 'shumai') { blob(() => { x.moveTo(14 * s, 22 * s); x.lineTo(50 * s, 22 * s); x.lineTo(46 * s, 52 * s); x.lineTo(18 * s, 52 * s); x.closePath(); }); x.fillStyle = b2; [24, 32, 40].forEach((yy) => { x.fillRect(15 * s, yy * s, 34 * s, 2 * s); }); x.fillStyle = '#ffa030'; blob(() => x.arc(32 * s, 18 * s, 5 * s, 0, 7)); x.strokeStyle = d; x.lineWidth = 4 * s; x.beginPath(); x.arc(32 * s, 9 * s, 6 * s, Math.PI, 0, true); x.stroke(); x.strokeStyle = '#1a1014'; x.lineWidth = 3 * s; }
    else if (def.id === 'natto') { [[22, 40, 10], [40, 40, 10], [30, 28, 10], [42, 26, 8], [20, 26, 8]].forEach(([cx, cy, rr], i) => { x.fillStyle = i % 2 ? a : '#a8743a'; blob(() => x.ellipse(cx * s, cy * s, rr * 1.2 * s, rr * s, 0.3, 0, 7)); }); x.strokeStyle = b2; x.lineWidth = 1.5 * s; [[22, 40, 40, 40], [30, 28, 42, 26], [20, 26, 30, 28]].forEach(([a1, b1, a2, b3]) => { x.beginPath(); x.moveTo(a1 * s, b1 * s); x.quadraticCurveTo(((a1 + a2) / 2) * s, ((b1 + b3) / 2 + 8) * s, a2 * s, b3 * s); x.stroke(); }); x.strokeStyle = '#1a1014'; x.lineWidth = 3 * s; x.fillStyle = d; x.fillRect(30 * s, 8 * s, 4 * s, 12 * s); }
    else { blob(() => x.roundRect(12 * s, 14 * s, 40 * s, 38 * s, 12 * s)); x.fillStyle = d; x.fillRect(12 * s, 42 * s, 40 * s, 8 * s); x.fillStyle = b2; x.beginPath(); x.ellipse(32 * s, 17 * s, 9 * s, 3 * s, 0, 0, 7); x.fill(); }
    if (def.id === 'umeboshi') { x.fillStyle = 'rgba(200,236,255,.55)'; blob(() => x.arc(32 * s, 32 * s, 19 * s, 0, 7)); x.fillStyle = '#ff7a9a'; x.beginPath(); x.arc(32 * s, 33 * s, 9 * s, 0, 7); x.fill(); }
    x.fillStyle = '#161018'; const ey = def.id === 'onigiri' ? 32 : 30; [26, 38].forEach((ex) => { x.beginPath(); x.arc(ex * s, ey * s, 3 * s, 0, 7); x.fill(); });
    x.fillStyle = 'rgba(255,122,154,.7)'; [21, 43].forEach((ex) => { x.beginPath(); x.ellipse(ex * s, (ey + 5) * s, 3.5 * s, 2 * s, 0, 0, 7); x.fill(); });
    const PW = B.POWER && B.POWER[def.power]; if (PW && size >= 40) { x.fillStyle = PW.col; x.strokeStyle = '#1a1014'; x.lineWidth = 2 * s; x.beginPath(); x.arc(53 * s, 11 * s, 9 * s, 0, 7); x.fill(); x.stroke(); x.font = `${11 * s}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(PW.ico, 53 * s, 12 * s); }
    return c;
  };

  // ---- creature entity living at a landmark ----
  class Creature {
    constructor(def, lm, scene) {
      this.def = def; this.lm = lm; this.hp = 100; this.state = 'sleep'; this.t = Math.random() * 5; this.flash = 0; this.zT = 0;
      this.g = new T.Group(); this.g.position.copy(lm.top); this.g.rotation.y = -lm.rot + Math.PI / 2; scene.add(this.g); this.scene = scene;
      this.m = def.build(this.g); this.base = this.g.position.clone();
      this.bang = B.glow(0xffe080, 1.4, 0); this.bang.position.y = 1.6; this.g.add(this.bang);
      B.warm(this.g, 0.3); this.mats = []; this.g.traverse((o) => { if (o.isMesh && o.material.isMeshToonMaterial && !o.userData.outline) this.mats.push(o.material); }); this.baseE = this.mats.map((m) => m.emissive.clone());
    }
    hurt(d) { this.hp = Math.max(0, this.hp - d); this.flash = 0.2; this.m.body.scale.set(1.25, 0.75, 1.25); if (Math.random() < 0.5) B.audio.play('hurt'); }
    update(dt, playerPos) {
      this.t += dt; const t = this.t, b = this.m.body;
      let sy = 1, y = 0;
      if (this.state === 'sleep') { sy = 1 + Math.sin(t * 1.5) * 0.04; this.m.eyes.forEach((e) => (e.scale.y = 0.15)); this.zT -= dt; if (this.zT <= 0 && playerPos.distanceTo(this.base) < 30) { this.zT = 1.6; B.fx.text(this.base.clone().add(new T.Vector3(0.4, 1.2, 0)), 'z', 'z'); } }
      else if (this.state === 'awake') { y = Math.abs(Math.sin(t * 4)) * 0.18; sy = 1 + Math.sin(t * 8) * 0.06; this.blink(t); this.g.rotation.y = B.dampAngle(this.g.rotation.y, Math.atan2(playerPos.x - this.base.x, playerPos.z - this.base.z), 4, dt); }
      else if (this.state === 'caged') { sy = 1 + Math.sin(t * 3) * 0.05; this.blink(t); this.g.rotation.y = B.dampAngle(this.g.rotation.y, Math.atan2(playerPos.x - this.base.x, playerPos.z - this.base.z), 3, dt); }
      else if (this.state === 'defend') { sy = 1 + Math.sin(t * 14) * 0.03; b.position.x = Math.sin(t * 30) * 0.015 * (this.hp < 40 ? 3 : 1); this.blink(t); this.g.rotation.y += dt * 0.4; }
      else if (this.state === 'happy') { y = Math.abs(Math.sin(t * 7)) * 0.5; sy = 1 + Math.sin(t * 14) * 0.12; this.g.rotation.y += dt * 6; this.m.eyes.forEach((e) => (e.scale.y = 0.3)); }
      this.g.position.y = this.base.y + y;
      b.scale.x = B.damp(b.scale.x, 1 / Math.sqrt(sy), 10, dt); b.scale.z = b.scale.x; b.scale.y = B.damp(b.scale.y, sy, 10, dt);
      this.bang.material.opacity = this.state === 'awake' ? 0.5 + Math.sin(t * 6) * 0.3 : 0;
      if (this.flash > 0) { this.flash -= dt; const k = Math.max(0, this.flash / 0.2); this.mats.forEach((m, i) => m.emissive.copy(this.baseE[i]).lerp(new T.Color(0.9, 0.2, 0.25), k)); }
    }
    blink(t) { const k = (t % 3.2) < 0.12 ? 0.15 : 1; this.m.eyes.forEach((e) => (e.scale.y = k)); }
    remove() { this.scene.remove(this.g); }
  }
  B.Creature = Creature;

  // ---- powers: every buddy has exactly one, used with the power button while that buddy is active ----
  // one entry per power: icon + colour. Puzzle elements glow in the colour of the power they want.
  B.POWER = {
    'Fire': { ico: '🔥', col: '#e0482a' }, 'Ice': { ico: '❄️', col: '#5ab8e8' }, 'Wind': { ico: '🌀', col: '#9ab0bc' }, 'Double Jump': { ico: '⏫', col: '#ff8ab0' },
    'Speed': { ico: '⚡', col: '#94bc1a' }, 'Water': { ico: '💧', col: '#2a6ae0' }, 'Earth': { ico: '🪨', col: '#8a5a2a' }, 'Sleepy Powder': { ico: '💤', col: '#9a7ad8' },
    'Light': { ico: '☀️', col: '#e8b820' }, 'Shrink': { ico: '🔹', col: '#3ab8a0' }, 'Bomb': { ico: '💥', col: '#4a3a3a' }, 'Strength': { ico: '💪', col: '#d0602a' },
    'Guard': { ico: '🛡️', col: '#d8a020' }, 'Vine Grapple': { ico: '🌿', col: '#3a9a2a' }, 'Decoy': { ico: '🦊', col: '#f06a90' }, 'Glide': { ico: '🪁', col: '#1e6a4a' },
    'Dive': { ico: '🤿', col: '#ff7a5a' }, 'Swirl': { ico: '🍥', col: '#ff40b0' }, 'Magnet': { ico: '🧲', col: '#6a7c90' }, 'Sticky Glue': { ico: '🫘', col: '#b89040' },
  };
  // the glow colour each power's puzzle elements use (cue colours)
  B.CUE = { guard: 0xffc040, grapple: 0x7aff5a, strength: 0xff8a3a, sleepy: 0xc8a8ff, decoy: 0xff8ab8, glide: 0x6affb0, dive: 0xff8a6a, swirl: 0xff5ac0, magnet: 0x9ad0ff, glue: 0xffc850, speed: 0xb8f03a };
  B.powerTag = (def) => { const P = B.POWER[def.power] || { ico: '✦', col: '#888' }; return `<span class="pw" style="background:${P.col}">${P.ico} ${def.power}</span>`; };

  // every power: what happens when you press RT. Puzzle elements each answer to exactly one power (see Puzzle hooks in puzzles.js).
  const inGrove = (G, pos, pad = 2) => (G.pz || []).some((P) => Math.hypot(P.L.x - pos.x, P.L.z - pos.z) < P.L.R + pad);
  const nearPz = (G, pos) => (G.pz || []).filter((P) => Math.hypot(P.L.x - pos.x, P.L.z - pos.z) < P.L.R + 16);
  B.castSkill = (G, def) => {
    const p = G.player, pos = p.pos, fwd = p.forward(), hand = pos.clone().setY(pos.y + 1.2).addScaledVector(fwd, 0.6);
    B.audio.play('skill');
    switch (def.id) {
      case 'harumaki': G.shoot({ from: hand, dir: G.aimDir(fwd), el: 'fire', color: 0xff8a2a, speed: 22, life: 0.38, dmg: 22, knock: 4 }); B.audio.play('ignite'); p.sq.v += 3; break;
      case 'miso': G.shoot({ from: hand, dir: G.aimDir(fwd, 'water'), el: 'water', color: 0x5ab8ff, speed: 19, life: 0.8, dmg: 10, knock: 16, size: 1.2 }); B.audio.play('swish'); p.sq.v += 3; break;
      case 'mochi': G.doubleJump(true); break;
      // [powers] Speed: the dash only happens on the ground (an air cast just gives the fast feet)
      case 'maki': if (p.onGround && !p.swimming) { p.startDash(fwd, 30, 0.42, true); G.wasabi = { t: 0.42, hit: new Set() }; } else B.fx.burst(pos.clone().setY(pos.y + 0.6), 0x9aff6a, 12, 3, 0.25, 0.4); G.speedT = 5; break;
      // [powers] Guard: a 5 s golden shell — hazard floors are safe and Shades can't hurt you
      case 'tempura': G.guardT = 5; p.shield = 5; B.fx.ring(pos, 0xffc040, 3, 0.4); B.fx.burst(pos.clone().setY(pos.y + 1), 0xffd060, 20, 4, 0.3, 0.5); break;
      case 'onigiri': {
        const at = pos.clone().addScaledVector(fwd, 2.6); at.y = G.world.heightAt(at.x, at.z);
        if (G.pz && G.pz.some((P) => P.earth(pos, p.yaw))) break;
        // [powers] no generic pillar inside a grove: only soft-earth stumps rise there
        if (inGrove(G, pos)) { B.fx.smoke(at.clone().setY(pos.y + 0.2), 8, 0x8a7a64, 0.8, 1, 0.5); G.hud.toast('The rock here is too hard… look for glowing soft earth.', 2.5); break; }
        if (G.hazardAt && G.hazardAt(at)) { G.hud.toast('The ground is too far down here… look for soft earth.', 2.5); break; }
        G.world.raisePillar(at.x, at.z, 1.6, 8); B.fx.smoke(at.clone().setY(at.y + 0.3), 16, 0x8a7a64, 1.2, 2, 0.6); B.fx.shake(0.35); B.audio.play('heavy');
        G.shadesNear(at, 2.6).forEach((s) => s.damage(18, at, 14, G));
        break;
      }
      // [powers] Vine Grapple: lasso the best leafy ring in reach and get hauled onto its ledge
      case 'veggie': {
        let best = null; for (const P of nearPz(G, pos)) { const r = P.grapple(pos, p.yaw); if (r && (!best || r.score < best.score)) best = r; }
        if (best) { G.vineTo(best); break; }
        const tip = pos.clone().addScaledVector(fwd, 3.2).setY(pos.y + 1); G.vineLine(hand, tip, 0.25); B.audio.play('swish');
        G.shades.forEach((s) => { if (!s.alive || s.spawnT > 0) return; const dx = s.pos.x - pos.x, dz = s.pos.z - pos.z, d = Math.hypot(dx, dz); if (d < 4 && Math.abs(B.angDiff(p.yaw, Math.atan2(dx, dz))) < 0.6) { s.damage(10, s.pos.clone().addScaledVector(fwd, 1), -6, G); s.stun(0.8); } });
        if (nearPz(G, pos).length) G.hud.toast('No leafy ring to grab up there…', 1.6);
        break;
      }
      case 'tamago': {
        B.fx.ring(pos, 0xffe070, 9.5, 0.7, 1); B.fx.ring(pos, 0xffffff, 6, 0.4, 0.5); B.fx.burst(pos.clone().setY(pos.y + 1), 0xfff0a0, 40, 12, 0.5, 0.7);
        G.flash = 0.35; B.fx.shake(0.5); B.fx.hitstop(0.08);
        G.shadesNear(pos, 9.5).forEach((s) => { s.lightT = 5; s.damage(30, pos, 9, G); s.stun(2); });
        G.world.torches.forEach((t) => { if (t.pos.distanceTo(pos) < 45 && !t.lit && !(G.pz && G.pz.some((P) => P.lamps.some((l) => l.tc === t)))) t.setLit(true); });
        G.pz && G.pz.forEach((P) => P.light(pos));
        break;
      }
      case 'gyoza': {
        for (let i = 0; i < 26; i++) { const k = Math.random(), sd = (Math.random() - 0.5) * 2.4 * k; B.fx.raw(false, pos.clone().addScaledVector(fwd, 1 + k * 7).add(new T.Vector3(-fwd.z * sd, 0.6 + Math.random() * 1.2, fwd.x * sd)), { color: 0xeef4f0, size: 0.9, size1: 1.6, life: 0.45, alpha: 0.5, vx: fwd.x * 12, vz: fwd.z * 12 }); }
        G.shades.forEach((s) => { if (!s.alive || s.spawnT > 0) return; const dx = s.pos.x - pos.x, dz = s.pos.z - pos.z, d = Math.hypot(dx, dz); if (d < 8.5 && Math.abs(B.angDiff(p.yaw, Math.atan2(dx, dz))) < 0.75) { s.stun(1.2); s.damage(8, pos, 26, G); } });
        G.pz && G.pz.forEach((P) => P.gust(pos, p.yaw));
        B.audio.play('swishBig'); B.fx.shake(0.2); break;
      }
      case 'edamame': G.shrinkT = 8; B.fx.burst(pos.clone().setY(pos.y + 0.8), 0x9ad86a, 20, 4, 0.3, 0.5); p.sq.v -= 6; break;
      case 'takoyaki': G.lob(pos.clone().setY(pos.y + 1.2), pos.clone().addScaledVector(fwd, 6.5), 0.55, 4.2, 35, 0xc8843a); break;
      case 'umeboshi': G.shoot({ from: hand, dir: fwd, el: 'ice', color: 0xbfefff, speed: 24, life: 0.75, dmg: 0, knock: 0, size: 1.3 }); B.audio.play('swish'); p.sq.v += 3; break;
      // [powers] Decoy: a fox-fire copy of Bento that holds spirit plates for 12 s
      case 'inari': G.placeDecoy(); break;
      // [powers] Sleepy Powder: a drifting cloud; guardians and flytraps up to 12 ahead doze for 6 s
      case 'dango': {
        const c = pos.clone().addScaledVector(fwd, 3); B.fx.smoke(c.clone().setY(c.y + 0.8), 30, 0xffb8e0, 1.4, 3, 0.55);
        for (let k = 0; k < 14; k++) { const f = 3 + k * 0.65; B.fx.raw(false, pos.clone().addScaledVector(fwd, f).setY(pos.y + 1 + Math.random()), { color: 0xd8c0ff, size: 1.1, size1: 2, life: 0.6 + k * 0.04, alpha: 0.4, vx: fwd.x * 3, vz: fwd.z * 3 }); }
        G.shadesNear(c, 4.2).forEach((s) => { s.stun(6); s.asleep = true; B.fx.text(s.pos.clone().setY(s.pos.y + 2.2), 'Zzz', 'z'); });
        nearPz(G, pos).forEach((P) => P.lull(pos, p.yaw));
        break;
      }
      // [powers] Strength: shove a boulder you're touching; Shades right in front go flying
      case 'karaage': {
        let moved = false; nearPz(G, pos).forEach((P) => { if (P.shove(pos, p.yaw)) moved = true; });
        B.fx.burst(pos.clone().addScaledVector(fwd, 1.2).setY(pos.y + 1), 0xff8a3a, 22, 5, 0.35, 0.5); B.fx.shake(moved ? 0.45 : 0.2); B.audio.play('heavy'); p.sq.v -= 5;
        G.shades.forEach((s) => { if (!s.alive || s.spawnT > 0) return; const dx = s.pos.x - pos.x, dz = s.pos.z - pos.z, d = Math.hypot(dx, dz); if (d < 2.8 && Math.abs(B.angDiff(p.yaw, Math.atan2(dx, dz))) < 0.9) s.damage(20, pos, 18, G); });
        break;
      }
      // [powers] Glide: spread the seaweed sail (in the air); on the ground it hops first
      case 'nori': G.toggleGlide(true); break;
      // [powers] Dive: a deep breath, only next to deep (navy) water
      case 'ebi': G.startDive(); break;
      // [powers] Swirl: turn the turntable you face a quarter turn clockwise
      case 'kamaboko': {
        let hit = null; for (const P of nearPz(G, pos)) { hit = P.swirl(pos, p.yaw); if (hit) break; }
        const at = hit || pos.clone().addScaledVector(fwd, 3).setY(pos.y + 1);
        B.fx.ring(at, 0xff5ac0, 2.2, 0.45, 0.3); B.fx.burst(V0.copy(at).setY(at.y + 0.6), 0xff8ad0, 18, 4, 0.3, 0.5); G.vineLine(hand, V0.clone(), 0.2, 0xff5ac0);
        G.shadesNear(pos, 2.6).forEach((s) => { s.stun(1); s.damage(8, pos, 8, G); });
        if (!hit && nearPz(G, pos).length) G.hud.toast('Nothing here wants a twirl…', 1.6);
        break;
      }
      // [powers] Magnet: pull an iron rail-cart to your end of its rail, or send the one you ride to the far end
      case 'shumai': {
        let hit = null; for (const P of nearPz(G, pos)) { hit = P.magnet(pos, p.yaw); if (hit) break; }
        if (hit) { G.vineLine(hand, hit, 0.4, 0x9ad0ff); B.fx.burst(hit, 0xbfe0ff, 16, 4, 0.25, 0.5); B.audio.play('wave'); }
        else { B.fx.ring(pos, 0x9ad0ff, 2.5, 0.3, 0.4); if (nearPz(G, pos).length) G.hud.toast('No iron cart in reach…', 1.6); }
        break;
      }
      // [powers] Sticky Glue: a glob that pins machinery where it is hit
      case 'natto': G.shoot({ from: hand, dir: G.aimDir(fwd, 'glue'), el: 'glue', color: 0xf0c050, speed: 20, life: 0.6, dmg: 4, knock: 0, size: 1.0 }); B.audio.play('swish'); p.sq.v += 3; break;
    }
  };
})();
