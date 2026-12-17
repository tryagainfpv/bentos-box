// ============================================================
//  BENTO — late-game groves, slots 19–28 (levels-b).
//  Each course follows the verifier's numbers (verifier.md §2b): every gated section either climbs
//  out of Double Jump reach (≥5.2) or sits in a corridor walled by `slabs` (infinitely tall), so no
//  movement power (Double Jump, dodge, Glide, Speed) can skip the gate. Gliding can't gain height, so
//  after each gate the course is never lower than a spot you could glide from before it.
//  `needs` = the powers the bot `route` uses before the cage opens (Lantern Seals, director.md).
// ============================================================
(() => {
  'use strict';
  const C = B.COURSES;
  const ENTRY = ['E', 20.25, 0, 4.5, 5, 0.3];

  // ---------- grove dialogue (vague hints only) ----------
  // [levels-b] Puzzle.intro/outro/hint keep their lines in tables inside the Puzzle class. Until the
  // lead moves this lookup into the class, the small wrapper below lets course files supply their own:
  // B.COURSE_LINES[key] = { intro: [[who, text]…], outro: [[name, text]…], hint: 'text' }.
  B.COURSE_LINES = B.COURSE_LINES || {};
  if (B.Puzzle && !B.Puzzle.prototype.__courseLines) {
    const P = B.Puzzle.prototype, base = { intro: P.intro, outro: P.outro, hint: P.hint };
    ['intro', 'outro', 'hint'].forEach((k) => { P[k] = function (...a) { const L = B.COURSE_LINES[this.kind]; return L && L[k] !== undefined ? (typeof L[k] === 'function' ? L[k].call(this, ...a) : L[k]) : base[k].apply(this, a); }; });
    P.__courseLines = true;
  }
  const LINES = B.COURSE_LINES;

  // ============================================================
  // 19 · Iron Ferry — Shumai (Magnet). Featured: Swirl (two gate leaves).
  // North rail cut → swirl gate → Double Jump onto the ore shelf → Vine Grapple up the
  // smelter cliff → a guardian holds the spirit gate of the west cutting → second swirl gate →
  // the cage. Home: Magnet pulls the old ore cart over and ferries you to the south gantry.
  // ============================================================
  C.ferry = {
    needs: ['Fire', 'Double Jump', 'Vine Grapple', 'Sleepy Powder', 'Swirl'],
    cage: [-11, -9, 14.4, 7, 6], webs: true,
    blocks: [ENTRY, ['A', 15.5, 5, 3, 3, 0.9], ['A2', 14.5, 9.6, 3, 3, 1.2], ['B', 11, 12.5, 3, 3, 1.5],
      ['K', 3.75, 12.5, 9.5, 3, 1.5], ['U', -3.75, 12.5, 5.5, 4.2, 5.2],
      ['V', -13, 10.8, 3, 3, 10.8], ['Wk', -13, 1.65, 3, 15.3, 10.8],
      ['S1', 7.25, -9, 3, 3, 14.4], ['S2', 11.5, -6.5, 3, 3, 9.4], ['S3', 15.5, -3, 3, 3, 4.4]],
    slabs: [[3.5, 10.7, 10, 0.6, 6], [3.5, 14.3, 10, 0.6, 6], [-14.8, 1.65, 0.6, 15.3, 14], [-11.2, 1.65, 0.6, 15.3, 14]],
    turntables: [['tt0', 3.0, 12.5, 0.5, 3.2, 1.5, 0, 'gate'], ['tt1', -13, 3.6, 3.2, 0.5, 10.8, 0, 'gate']],
    rings: [['rg0', -11.0, 11.0, 12.2, 'V', 0, 0.8]],
    doors: [['dr0', -13, 7.0, 3.2, 'x', 10.8]],
    guardians: [['gd0', -14.0, 4.8, '+z', 6, 4.2, 'dr0']],
    carts: [['ct0', -6.5, -9, 4.5, -9, 14.4, 2.4, 2.4, 1]],
    deco: [[2, -1, 1.6, 1.6, 17, 'banner'], [-5, 3.5, 1.3, 1.3, 16], [9.5, 3, 1.2, 1.2, 16.5, 'banner'], [-1, -15, 1.5, 1.5, 18]],
    route: [['go', 'A'], ['go', 'A2'], ['go', 'B'], ['go', 'K', 2.5, 0.9], ['use', 'kamaboko', 'tt0'], ['wait', 0.6], ['go', 'K', -3.9, 0.9],
      ['active', 'mochi'], ['go', 'U', 0, 0, true], ['go', 'U', -1.6, -0.6], ['use', 'veggie', 'rg0'], ['wait', 0.6], ['go', 'V', 0, 0.6],
      ['use', 'dango', 'gd0'], ['go', 'Wk', 0.9, 2.8], ['use', 'kamaboko', 'tt1'], ['wait', 0.6], ['go', 'Wk', 0.9, -6.8],
      ['active', 'mochi'], ['go', 'PLAT', -3, 2.4, true], ['active', 'harumaki'], ['fire', 'webs']],
    after: [['magnet', 'ct0', 'S1'], ['go', 'S2'], ['go', 'S3'], ['go', 'E']],
  };
  LINES.ferry = {
    intro: [['buddy', 'Bento! Clank, clank — over here, past the old rail yard!'], ['bento', 'Shumai! Everything in here is twisted sideways…'],
      ['buddy', 'Those pink swirls used to keep the whole yard turning. Now they just stand in the way.'], ['buddy', 'And the stone dog by my cage hasn’t blinked in years. Creepy, right?']],
    outro: [['Shumai', 'Free at last! Thank you, Bento! Hmm… that rusty cart on the rail keeps rattling at me.'], ['Shumai', 'I bet it would roll right over if I asked it nicely.']],
    hint: 'Shumai is caged beyond the twisted rail yard…',
  };
  B.slot(19, { course: 'ferry', name: 'Iron Ferry' });
  // ============================================================
  // 20 · Trial V (Heart) — Cinderrail Foundry. Featured: Magnet (two ferries).
  // Pull the ore cart over the south pit → a golden shell down the long ember tunnel → shove the
  // boulder into its socket (the low rock roof stops any hop over it) → bounce up out of the
  // tunnel → ride the high rail across the back to the cage.
  // ============================================================
  C.foundry = {
    needs: ['Fire', 'Double Jump', 'Strength', 'Guard', 'Magnet'],
    cage: [-15.5, -2.5, 8.0, 6, 7], webs: true,
    blocks: [ENTRY, ['A', 15.5, -6, 3, 3, 0.9], ['D1', 13, -11, 3, 3, 1.5], ['F1', -4.4, -11, 3, 3, 2.5],
      ['Fb', -4.4, 5.75, 2.4, 4.5, 2.5], ['Ex', -4.4, 11.5, 3, 3, 3.0], ['Ex2', -4.4, 15, 3, 4, 7.0]],
    slabs: [[-5.9, 1.75, 0.6, 22.5, 9], [-2.9, 1.75, 0.6, 22.5, 9]],
    ceilings: [[-4.4, -1.89, 3.6, 15.82, 4.9, 2.6], [-4.4, 8.29, 3.6, 3.42, 4.9, 2.6]], // split over the boulder so it rests on the floor
    grates: [['gr0', -4.4, -3.0, 2.4, 13, 2.5, 'ember']],
    boulders: [['bd0', -4.4, 6.3]],
    sockets: [['sk0', -4.4, 9.0, 2.5, 2.4, 2.0]],
    carts: [['ct0', 10.3, -11, -1.7, -11, 1.5, 2.4, 2.4, 1], ['ct1', -7.3, 15.0, -13.7, 2.2, 7.0, 2.4, 2.4, 0]],
    deco: [[8, 6, 1.5, 1.5, 15, 'banner'], [-12, 12, 1.3, 1.3, 15.5], [4, -16, 1.4, 1.4, 14], [10, 13, 1.2, 1.2, 14.5, 'banner'], [-12, -13, 1.4, 1.4, 15]],
    route: [['go', 'A'], ['go', 'D1', -1.1, 0], ['magnet', 'ct0', 'F1'], ['go', 'F1', 0, 1.0], ['use', 'tempura'], ['go', 'Fb', 0, -1.5],
      ['shove', 'bd0', 0, 1], ['go', 'sk0'], ['go', 'Ex', 0, 0.6], ['active', 'mochi'], ['go', 'Ex2', 0, 0, true], ['go', 'Ex2', -0.9, 0],
      ['go', 'ct1'], ['use', 'shumai'], ['wait', 3.0], ['go', 'PLAT', 2.4, 3.0], ['active', 'harumaki'], ['fire', 'webs']],
  };
  LINES.foundry = {
    intro: [['bento', 'An old foundry… rails, carts, and a whole lot of nothing in between.'], ['bento', 'Something’s glowing in that cage at the back. A relic?'],
      ['bento', 'Everything in here is heavy, hot or rusty. Lovely.']],
    outro: [['bento', 'A Heart Relic! I feel tougher already.']],
    hint: 'A relic glows at the back of the foundry…',
  };
  B.slot(20, { course: 'foundry', name: 'Cinderrail Foundry' });
  // ============================================================
  // 21 · Sunken Shrine — Ebi (Dive). Featured: Magnet. Dark grove.
  // Freeze a road over the flooded forecourt → ferry north on the shrine cart → sunshine wakes the
  // ghost stair → blast the cracked gallery → a breeze wakes the old lift to the cage.
  // Home: Ebi dives under the rock curtain of the deep pool by the gate.
  // ============================================================
  C.shrine = {
    needs: ['Fire', 'Ice', 'Wind', 'Light', 'Bomb', 'Magnet'],
    cage: [-14, -5.25, 17.5, 6, 7.5], webs: true, dark: true,
    blocks: [ENTRY, ['F', 1, 0, 3, 3, 1.5], ['G', 1, 15.5, 3, 3, 3.0], ['H', -12, 12, 3, 3, 8.5], ['Hw', -13.5, 6.35, 2.4, 8.3, 8.5],
      ['PN', -13.5, -1.9, 2.4, 1.2, 17.55], ['S1', -8, -9.5, 3, 3, 12.5], ['S2', -3, -12, 3, 3, 7.5], ['S3', 1, -10.5, 3, 3, 1.0], ['S4', 15, -8.5, 3, 3, 0.3]],
    water: [[3, 18, -2.4, 2.4]],
    deep: [[3, 13, -13.5, -7.5]],
    curtains: [[8, -10.5, 7, 'z', 6]],
    carts: [['ct0', 1, 2.7, 1, 12.5, 1.5, 2.4, 2.4, 1]],
    ghosts: [['G1', -1.5, 15.5, 2.2, 2.2, 4.0], ['G2', -5, 15, 2.2, 2.2, 5.5], ['G3', -8.5, 14, 2.2, 2.2, 7.0]],
    slabs: [[-15.0, 4.0, 0.6, 11.0, 11], [-12.0, 4.0, 0.6, 11.0, 11]],
    walls: [['crack', -13.5, 6.0, 2.6, 'x', 8.5]],
    pinwheels: [['pw0', 'Hw', 0.6, -3.3, 'EL']],
    movers: [['EL', -13.5, 1.0, 2.2, 2.2, 8.5, 'y', 9, 7, 0, true]],
    deco: [[9, 9, 1.4, 1.4, 20, 'banner'], [-6, 4, 1.3, 1.3, 21], [10, -16, 1.2, 1.2, 4.5], [-17, 9, 1.2, 1.2, 21, 'banner'], [6, 17, 1.3, 1.3, 2.5]],
    route: [['active', 'umeboshi'], ['face', -1, 0], ['ice'], ['walkx', 3.6], ['go', 'F'], ['magnet', 'ct0', 'G'], ['use', 'tamago'], ['go', 'G1'], ['go', 'G2'], ['go', 'G3'], ['go', 'H'],
      ['go', 'Hw', 0, 3.2], ['use', 'takoyaki', 'wall0'], ['go', 'Hw', 0, -2.6], ['use', 'gyoza', 'pw0'], ['ride', 'EL', 'PN'], ['active', 'harumaki'], ['fire', 'webs']],
    after: [['go', 'S1'], ['go', 'S2'], ['go', 'S3'], ['use', 'ebi'], ['swim', 5, -10.5], ['swim', 11, -10.5], ['leap', 'S4'], ['go', 'E']],
  };
  LINES.shrine = {
    intro: [['buddy', 'Bento! Up here — way, way up! The shrine flooded and the Shades left me on top!'], ['bento', 'Ebi! It’s so dark in here…'],
      ['buddy', 'The keepers say the shrine steps only show up when the sun shines on them. Spooky!'], ['buddy', 'Brr… and that pond out front looks just one shiver away from solid.']],
    outro: [['Ebi', 'Thank you, Bento! Ooh, see the deep dark pool by the gate? That’s my favourite kind of water.'], ['Ebi', 'Hold your breath — the way home is under, not over!']],
    hint: 'Ebi is caged high above the flooded shrine…',
  };
  B.slot(21, { course: 'shrine', name: 'Sunken Shrine' });
  // ============================================================
  // 22 · Trial VI (Golden Lid) — Mistwater Cloister. Featured: Dive.
  // Dive under the cloister's rock curtain into a walled garden → raise the soft-earth stair →
  // put the stone dog to sleep to pass its gate → haul up the leafy ring to the cage terrace.
  // ============================================================
  C.cloister = {
    needs: ['Fire', 'Earth', 'Sleepy Powder', 'Vine Grapple', 'Dive'],
    cage: [-11.5, -9.5, 15.5, 6, 6], webs: true,
    blocks: [ENTRY, ['A', 16, 5, 3, 3, 0.6], ['B', 13.5, 10, 3, 3, 1.0], ['C', -1, 10, 3, 6, 0.9], ['D', -12, 10, 3, 3, 6.9],
      ['W', -12, 6.25, 3, 4.5, 6.9], ['W2', -12, 0.5, 3, 7, 7.4], ['PN', -9.2, -7.2, 1.6, 1.6, 15.55]],
    deep: [[1, 12, 7, 13]],
    curtains: [[6, 10, 7, 'z', 10]],
    slabs: [[-2.1, 6.7, 16.2, 0.6, 9], [-3.75, 13.3, 19.5, 0.6, 9], [-13.8, 2.75, 0.6, 11.5, 11], [-10.2, 2.75, 0.6, 11.5, 11]],
    soils: [['so0', -4.2, 10, 2.4], ['so1', -6.6, 10, 3.9], ['so2', -9.0, 10, 5.4]],
    doors: [['dr0', -12, 6.0, 3.2, 'x', 6.9]],
    guardians: [['gd0', -12.8, 3.0, '+z', 6, 4.2, 'dr0']],
    rings: [['rg0', -11.5, -5.9, 16.6, 'PN']],
    deco: [[8, -6, 1.5, 1.5, 3, 'banner'], [2, -14, 1.3, 1.3, 2], [-3, 1, 1.2, 1.2, 22], [10, 16, 1.2, 1.2, 12, 'banner'], [-16, 10.5, 1.2, 1.2, 14]],
    route: [['go', 'A'], ['go', 'B', -1.0, 0], ['use', 'ebi'], ['swim', 8, 10], ['swim', 2.6, 10], ['leap', 'C'],
      ['use', 'onigiri', 'so0'], ['use', 'onigiri', 'so1'], ['use', 'onigiri', 'so2'], ['go', 'so0'], ['go', 'so1'], ['go', 'so2'], ['go', 'D'],
      ['use', 'dango', 'gd0'], ['go', 'W2', 0.4, 1.5], ['go', 'W2', 0.4, -2.8], ['use', 'veggie', 'rg0'], ['wait', 0.6], ['go', 'PN'],
      ['active', 'harumaki'], ['fire', 'webs']],
  };
  LINES.cloister = {
    intro: [['bento', 'A cloister, half sunk in dark water. The walls go all the way round…'], ['bento', 'Whatever’s behind that rock curtain, it isn’t letting me walk in.'],
      ['bento', 'And something stony is watching the garden path. I can feel it staring.']],
    outro: [['bento', 'A Golden Lid! Shiny… and slightly damp.']],
    hint: 'A Golden Lid gleams above the cloister…',
  };
  B.slot(22, { course: 'cloister', name: 'Mistwater Cloister' });
  // ============================================================
  // 23 · Trial VII (Heart) — Hollowreed Aqueduct. Featured: Dive + Glide.
  // Dive under the aqueduct's rock curtain → turn the swirl gate of the west channel → blast the
  // cracked lock → ride the warm shaft straight up to the cage. A walled channel all the way, each
  // lock a step higher than the last.
  // ============================================================
  C.aqueduct = {
    needs: ['Fire', 'Dive', 'Swirl', 'Bomb', 'Glide'],
    cage: [-10.25, 11, 11.0, 7, 6], webs: true,
    blocks: [ENTRY, ['A', 15.5, -5.5, 3, 3, 0.9], ['B', 12, -10.5, 3, 3, 1.5], ['K2', -2.875, -10.5, 11.75, 3, 0.9],
      ['Wn', -10.25, -8.75, 3, 6.5, 1.4], ['Wn2', -10.25, -2.5, 3, 6, 1.9], ['Wn3', -10.25, 2.5, 3, 4, 2.4],
      ['Ve', -7.45, 6.25, 2.6, 3.5, 12], ['Vw', -13.05, 6.25, 2.6, 3.5, 12], ['PN', -7.3, 8.6, 1.2, 1.2, 11.05]],
    deep: [[3, 10.5, -12, -9]],
    curtains: [[6.75, -10.5, 3.4, 'z', 10]],
    slabs: [[1.025, -8.7, 18.95, 0.6, 7], [-0.925, -12.3, 22.85, 0.6, 7], [-12.05, -4.05, 0.6, 17.1, 9], [-8.45, -2.1, 0.6, 13.2, 9]],
    turntables: [['tt0', -10.25, -6.2, 3.2, 0.5, 1.4, 0, 'gate']],
    walls: [['crack', -10.25, -2.0, 3.2, 'x', 1.9]],
    thermals: [['th0', -10.25, 6.4, 1.2, 2.4, 12.4]],
    deco: [[8, 4, 1.5, 1.5, 16, 'banner'], [-2, 0, 1.3, 1.3, 18], [3, 12, 1.4, 1.4, 15], [14, 9, 1.2, 1.2, 14, 'banner'], [-16, -6, 1.2, 1.2, 16]],
    route: [['go', 'A'], ['go', 'B', -1.0, 0], ['use', 'ebi'], ['swim', 8.5, -10.5], ['swim', 4, -10.5], ['leap', 'K2'], ['go', 'K2', -4.5, 0],
      ['go', 'Wn', 0, -1.6], ['use', 'kamaboko', 'tt0'], ['wait', 0.6], ['go', 'Wn2', 0.8, -2.2], ['use', 'takoyaki', 'wall0'], ['go', 'Wn3', 0, 0.8],
      ['thermal', 'th0', 'PN'], ['active', 'harumaki'], ['fire', 'webs']],
  };
  LINES.aqueduct = {
    intro: [['bento', 'An old aqueduct, all walls and locks. Somebody really didn’t want visitors.'], ['bento', 'The water at the mouth is so dark I can’t see the bottom…'],
      ['bento', 'And way up the far end, warm air is shimmering. Hmm.']],
    outro: [['bento', 'A Heart Relic! Worth every soggy step.']],
    hint: 'A relic waits at the top of the aqueduct…',
  };
  B.slot(23, { course: 'aqueduct', name: 'Hollowreed Aqueduct' });
  // ============================================================
  // 24 · Trial VIII (Golden Lid) — Lanternfall Keep. Featured: Magnet + Strength.
  // Sunshine wakes the ghost stair up the east wall → haul the keep's cart over the north moat →
  // roll the giant boulder down the west canyon into its socket → a breeze wakes the old lift.
  // ============================================================
  C.keep = {
    needs: ['Fire', 'Light', 'Magnet', 'Strength', 'Wind'],
    cage: [-9.5, -11.5, 17.9, 6, 6], cageIce: true,
    blocks: [ENTRY, ['A', 15.5, 5.5, 3, 3, 0.9], ['T1', 6.5, 15.5, 3, 3, 6.9], ['F2', -9.5, 14, 3, 3, 8.4],
      ['Cn', -9.5, 7.5, 6, 10, 8.4], ['Cn2', -9.5, -3.5, 6, 4, 8.9]],
    ghosts: [['G1', 14.5, 9.5, 2.2, 2.2, 2.4], ['G2', 12.5, 12.5, 2.2, 2.2, 3.9], ['G3', 10.0, 14.8, 2.2, 2.2, 5.4]],
    carts: [['ct0', 3.8, 14.5, -6.8, 14.5, 6.9, 2.4, 2.4, 1]],
    slabs: [[-12.8, 2, 0.6, 21, 13], [-6.2, 2, 0.6, 21, 13]],
    boulders: [['bd0', -9.5, 8.5, 3.0]],
    sockets: [['sk0', -9.5, 0.5, 8.4, 6, 4]],
    pinwheels: [['pw0', 'Cn2', 2.2, 1.0, 'EL']],
    movers: [['EL', -9.5, -6.6, 2.2, 2.2, 8.9, 'y', 9, 7, 0, true]],
    dark: true,
    deco: [[8, -6, 1.5, 1.5, 22, 'banner'], [0, -3, 1.3, 1.3, 23], [4, -15, 1.4, 1.4, 2], [16, -9, 1.2, 1.2, 3, 'banner'], [-1, 6, 1.2, 1.2, 23]],
    route: [['go', 'A'], ['use', 'tamago'], ['go', 'G1'], ['go', 'G2'], ['go', 'G3'], ['go', 'T1'], ['go', 'T1', -0.8, -0.3], ['magnet', 'ct0', 'F2'],
      ['shove', 'bd0', 0, -1], ['go', 'sk0'], ['go', 'Cn2', 0.8, 0.6], ['use', 'gyoza', 'pw0'], ['ride', 'EL', 'PLAT'], ['active', 'harumaki'], ['fire', 'cage']],
  };
  LINES.keep = {
    intro: [['bento', 'A ruined keep, dark as a lantern with no candle.'], ['bento', 'Half the stairs here look like they’re only pretending to exist…'],
      ['bento', 'And that boulder in the west canyon is bigger than my whole house.']],
    outro: [['bento', 'A Golden Lid! The keep’s been saving it for me.']],
    hint: 'A Golden Lid is frozen atop the keep…',
  };
  B.slot(24, { course: 'keep', name: 'Lanternfall Keep' });
  // ============================================================
  // 25 · Trial IX (Heart) — Wasabi Ravine. Hidden powers: Speed + Shrink.
  // Charge up the first lime ramp → slip through the hairline slot in the ravine wall → haul up
  // the leafy ring → charge the second ramp to the cage. (Needs the hidden Maki and Edamame.)
  // ============================================================
  C.ravine2 = {
    needs: ['Fire', 'Vine Grapple', 'Shrink', 'Speed'],
    cage: [-12, 9.5, 19.0, 6, 9], cageIce: true,
    blocks: [ENTRY, ['A', 15.5, -5.5, 3, 3, 0.9], ['R0', 12.5, -5.5, 3, 3, 0.9], ['T1', 5, -5.5, 3, 3, 6.5], ['Sq', -0.5, -5.5, 8, 2.4, 6.5],
      ['Sq2', -6.5, -5.5, 4, 3, 8.0], ['H', -13, -5.5, 3, 5, 13.5]],
    ramps: [['RP1', 11, -5.5, 6.5, -5.5, 2.6, 0.9, 7.0], ['RP2', -13, -2.5, -13, 3.5, 2.6, 13.5, 19.5]],
    slabs: [[-0.5, -4.0, 8, 0.6, 11], [-0.5, -7.0, 8, 0.6, 11]],
    squeeze: [[0, -5.5, 3.0, 'z', 6.5]],
    rings: [['rg0', -11.0, -5.5, 14.8, 'H']],
    deco: [[8, 8, 1.5, 1.5, 24, 'banner'], [0, 6, 1.3, 1.3, 25], [6, -15, 1.4, 1.4, 2.5], [16, 6, 1.2, 1.2, 3, 'banner'], [-4, -15, 1.2, 1.2, 24]],
    route: [['go', 'A'], ['go', 'R0'], ['rush', 'RP1', 'T1'], ['go', 'T1', -1, 0], ['go', 'Sq', 2.5, 0], ['use', 'edamame'], ['go', 'Sq', -3.2, 0], ['go', 'Sq2'],
      ['go', 'Sq2', -1.2, 0], ['use', 'veggie', 'rg0'], ['wait', 0.6], ['rush', 'RP2', 'PLAT'], ['active', 'harumaki'], ['fire', 'cage']],
  };
  LINES.ravine2 = {
    intro: [['bento', 'Lime stripes on every slope… these ramps are way too steep to walk up.'], ['bento', 'And there’s a crack in that wall barely wider than a whisker.'],
      ['bento', 'I don’t think any friend I know could manage this one. Not yet, anyway.']],
    outro: [['bento', 'A Heart Relic! Zoom, squeeze, haul — done!']],
    hint: 'A relic waits at the top of the wasabi ravine…',
  };
  B.slot(25, { course: 'ravine2', name: 'Wasabi Ravine' });
  // ============================================================
  // 26 · Trial X (Golden Lid) — Foxfire Gate. Hidden power: Decoy.
  // A spirit gate that only opens while someone keeps its lattice stone pressed → the swirl gate of
  // the west walk → the stone dog's gate → the warm shaft up to the cage. (Needs the hidden Inari.)
  // ============================================================
  C.foxgate = {
    needs: ['Fire', 'Decoy', 'Swirl', 'Sleepy Powder', 'Glide'],
    cage: [-9.25, -13.25, 11.5, 6, 4.5], cageIce: true,
    blocks: [ENTRY, ['A', 15.5, 5.5, 3, 3, 0.9], ['B', 11.5, 10.5, 3, 3, 1.5], ['K', 5, 12, 10, 2.4, 1.5], ['K2', -4.25, 12, 8.5, 2.4, 2.0],
      ['Wn', -9.5, 7.6, 3, 11.2, 2.0], ['Wn2', -9.5, -1, 3, 6, 2.5], ['Wn3', -9.5, -6, 3, 4, 3.0],
      ['Ve', -6.7, -9.5, 2.6, 3, 12], ['Vw', -12.3, -9.5, 2.6, 3, 12]],
    slabs: [[-0.65, 13.5, 21.3, 0.6, 7], [1.15, 10.5, 17.7, 0.6, 7], [-11.3, 2.75, 0.6, 21.5, 9], [-7.7, 1.25, 0.6, 18.5, 9]],
    plates: [], doors: [['dr0', -0.3, 12, 3.2, 'z', 2.0], ['dr1', -9.5, 0.0, 3.2, 'x', 2.5]],
    turntables: [['tt0', -9.5, 8.0, 3.2, 0.5, 2.0, 0, 'gate']],
    guardians: [['gd0', -10.3, -2.5, '+z', 6, 4.2, 'dr1']],
    thermals: [['th0', -9.5, -9.5, 1.2, 3.0, 12.5]],
    deco: [[8, -6, 1.5, 1.5, 18, 'banner'], [0, -2, 1.3, 1.3, 19], [4, -15, 1.4, 1.4, 2.5], [16, -9, 1.2, 1.2, 3, 'banner'], [-15, 12, 1.2, 1.2, 18]],
    route: [['go', 'A'], ['go', 'B'], ['go', 'K', 3.0, 0], ['use', 'inari'], ['go', 'K2', 3.4, 0], ['go', 'K2', -1.5, 0], ['go', 'Wn', 0, 2.6], ['use', 'kamaboko', 'tt0'], ['wait', 0.6],
      ['go', 'Wn', 0.9, -2.0], ['go', 'Wn', 0.9, -3.4], ['use', 'dango', 'gd0'], ['go', 'Wn2', 0.6, 2.4], ['go', 'Wn2', 0.6, -2.4], ['thermal', 'th0', 'PLAT'], ['active', 'harumaki'], ['fire', 'cage']],
  };
  C.foxgate.plates = [['pl0', 8.0, 12, 'dr0']];
  LINES.foxgate = {
    intro: [['bento', 'Fox lanterns and lattice stones… this whole place smells of tricks.'], ['bento', 'That pink gate only seems to open while somebody waits on its stone.'],
      ['bento', 'Somebody… and somebody else. Hmm.']],
    outro: [['bento', 'A Golden Lid! Outfoxed the fox gate.']],
    hint: 'A Golden Lid waits beyond the fox gates…',
  };
  B.slot(26, { course: 'foxgate', name: 'Foxfire Gate' });
  // ============================================================
  // 27 · Trial XI (Heart) — Clockwork Grotto. Hidden power: Sticky Glue.
  // Dive into the walled grotto → the low tunnel's spinning blade log → two swinging weights to
  // pin as stepping stones → a breeze wakes the lift to the cage. (Needs the hidden Natto.)
  // ============================================================
  C.grotto = {
    needs: ['Fire', 'Dive', 'Sticky Glue', 'Wind'],
    cage: [-12.5, -8.5, 14.9, 5, 5], cageIce: true,
    blocks: [ENTRY, ['A', 16, 5, 3, 3, 0.6], ['B', 13.5, 10, 3, 3, 1.0], ['C', -1, 10, 3, 6, 0.9], ['Tf', -8.25, 10, 11.5, 2.4, 0.9],
      ['X', -15.25, 10, 2.5, 3, 1.4], ['M', -15, -2, 3, 3, 5.9]],
    deep: [[1, 12, 7, 13]],
    curtains: [[6, 10, 7, 'z', 10]],
    slabs: [[1.6, 6.7, 8.8, 0.6, 8], [1.6, 13.3, 8.8, 0.6, 8], [-2.65, 7.6, 0.6, 2.4, 8], [-2.65, 12.4, 0.6, 2.4, 8], [-8.25, 8.5, 11.5, 0.6, 6], [-8.25, 11.5, 11.5, 0.6, 6]],
    ceilings: [[-8.25, 10, 12.1, 3.6, 3.3, 2.6]],
    blades: [['bl0', -12.5, 10, 2.6, 'z', 0.9, 1.2]],
    pendulums: [['pd0', -15.25, 6.0, 'x', 2.9, 2.0, 2.4, 0], ['pd1', -15.25, 2.0, 'x', 4.4, 2.0, 2.4, 1.2]],
    pinwheels: [['pw0', 'M', 1.0, 1.0, 'EL']],
    movers: [['EL', -14, -4.6, 2.2, 2.2, 5.9, 'y', 9, 7, 0, true]],
    deco: [[8, -6, 1.5, 1.5, 21, 'banner'], [0, -3, 1.3, 1.3, 22], [5, -15, 1.4, 1.4, 2.5], [16, -8, 1.2, 1.2, 3, 'banner'], [-6, -14, 1.2, 1.2, 21]],
    route: [['go', 'A'], ['go', 'B', -1.0, 0], ['use', 'ebi'], ['swim', 8, 10], ['swim', 2.6, 10], ['leap', 'C'], ['go', 'Tf', 2, 0], ['glue', 'bl0'], ['go', 'X'],
      ['gluePend', 'pd0'], ['go', 'pd0'], ['go', 'pd0', 0, -1.0], ['gluePend', 'pd1'], ['go', 'pd1'], ['go', 'M'], ['use', 'gyoza', 'pw0'], ['ride', 'EL', 'PLAT'], ['active', 'harumaki'], ['fire', 'cage']],
  };
  LINES.grotto = {
    intro: [['bento', 'Gears, logs, swinging weights… this grotto never stops moving.'], ['bento', 'If only something would hold still for one second.'],
      ['bento', 'And the way in is under that dark water. Of course it is.']],
    outro: [['bento', 'A Heart Relic! And everything finally stopped spinning.']],
    hint: 'A relic waits atop the clockwork grotto…',
  };
  B.slot(27, { course: 'grotto', name: 'Clockwork Grotto' });
  // ============================================================
  // 28 · Trial XII (Golden Lid, finale) — Lantern Summit.
  // Freeze the forecourt → pull the summit cart over → one walled circuit round three sides of the
  // crater: dive under the curtain, burn the brambles, bounce up, drown the shadow-fire, blast the
  // crack, turn the swirl gate, wake the ghost stair, squeeze the slot, leave a fox copy on the
  // lattice stone, lull the stone dog → charge the lime ramp → ride the warm shaft to the summit.
  // 14 of the 20 powers (Wind, Earth, Strength, Guard, Vine Grapple, Sticky Glue don't fit R 21 —
  // see levels-b report).
  // ============================================================
  C.summit = {
    needs: ['Fire', 'Ice', 'Double Jump', 'Water', 'Light', 'Bomb', 'Shrink', 'Speed', 'Sleepy Powder', 'Decoy', 'Glide', 'Swirl', 'Magnet', 'Dive'],
    cage: [3.25, -5, 22, 6.5, 6], cageIce: true,
    blocks: [ENTRY, ['F', 1.5, 0, 3, 3, 1.5], ['G', 11, 12.25, 3, 3.5, 3.0], ['N2', 8, 12.5, 3, 3, 0.9], ['N3', -4, 12.5, 6, 3, 0.9], ['N5', -10.5, 12.5, 7, 3, 4.4],
      ['W1', -12.5, 5.75, 3, 10.5, 4.4], ['W2', -12.5, -7.5, 3, 7, 9.2], ['SWc', -12.5, -12.5, 3, 3, 9.2], ['S1', -4, -12.5, 14, 3, 9.2], ['S2', 6.5, -12.5, 7, 3, 9.2],
      ['SEc', 11.5, -12.5, 3, 3, 9.2], ['T', 11.5, -3.5, 3, 6, 14.7], ['Vn', 8, -2.5, 3, 2, 20], ['Vs', 8, -7.5, 3, 2, 20]],
    water: [[3.5, 18, -2.0, 2.0]],
    deep: [[-1, 6.5, 11, 14]],
    curtains: [[2.75, 12.5, 3.6, 'z', 10]],
    carts: [['ct0', 1.5, 2.7, 11, 9.1, 1.5, 2.4, 2.4, 1]],
    slabs: [[-0.9, 14.3, 26.8, 0.6, 8], [-0.9, 10.7, 20.2, 0.6, 8], [-14.3, 0, 0.6, 28.6, 13], [-10.7, 0, 0.6, 21.4, 13], [-0.65, -14.3, 27.3, 0.6, 12], [-0.35, -10.7, 20.7, 0.6, 12]],
    walls: [['thorn', -4.5, 12.5, 3.2, 'z', 0.9], ['fire', -12.5, 9.0, 3.2, 'x', 4.4], ['crack', -12.5, 4.5, 3.2, 'x', 4.4]],
    turntables: [['tt0', -12.5, 2.2, 3.2, 0.5, 4.4, 0, 'gate']],
    ghosts: [['G1', -12.5, -0.2, 2.4, 1.2, 5.6], ['G2', -12.5, -1.7, 2.4, 1.2, 6.8], ['G3', -12.5, -3.2, 2.4, 1.2, 8.0]],
    squeeze: [[-12.5, -7.0, 3.4, 'x', 9.2]],
    doors: [['dr0', -2.5, -12.5, 3.2, 'z', 9.2], ['dr1', 1.5, -12.5, 3.2, 'z', 9.2]],
    plates: [['pl0', -11.5, -12.5, 'dr0']],
    guardians: [['gd0', 5.5, -13.3, '-x', 6, 4.2, 'dr1']],
    ramps: [['RP', 11.5, -11, 11.5, -6.5, 2.6, 9.2, 15.2]],
    thermals: [['th0', 8, -5, 1.4, 14.7, 23.5]],
    deco: [[-4, 3, 1.4, 1.4, 27, 'banner'], [-5, -4, 1.3, 1.3, 26], [14, 8, 1.2, 1.2, 2.5, 'banner'], [-17, 4, 1.1, 1.1, 18], [8, 17, 1.2, 1.2, 12]],
    route: [['active', 'umeboshi'], ['face', -1, 0], ['ice'], ['walkx', 3.4], ['go', 'F'], ['go', 'F', 0, 1.0], ['magnet', 'ct0', 'G'], ['go', 'N2'], ['use', 'ebi'], ['swim', 5, 12.5], ['swim', -0.4, 12.5], ['leap', 'N3'],
      ['go', 'N3', 2, 0], ['active', 'harumaki'], ['fire', 'wall0'], ['go', 'N3', -2.4, 0], ['active', 'mochi'], ['go', 'N5', 0, 0, true], ['go', 'W1', 0, 4.6],
      ['use', 'miso', 'wall1'], ['go', 'W1', 0, 2.6], ['use', 'takoyaki', 'wall2'], ['go', 'W1', 0, -2.0], ['use', 'kamaboko', 'tt0'], ['wait', 0.6], ['go', 'W1', -0.9, -4.0], ['go', 'W1', -0.9, -5.0],
      ['use', 'tamago'], ['go', 'G1'], ['go', 'G2'], ['go', 'G3'], ['go', 'W2'], ['go', 'W2', 0, 1.6], ['use', 'edamame'], ['go', 'W2', 0, -2.6], ['go', 'SWc', 1.0, 0],
      ['use', 'inari'], ['go', 'S1', 3.0, 0.8], ['use', 'dango', 'gd0'], ['go', 'S1', 6.4, 0.9], ['go', 'S2', 0, 1.0], ['go', 'SEc'], ['rush', 'RP', 'T'], ['wait', 1.5], ['go', 'T', 0, -1.6], ['thermal', 'th0', 'PLAT'], ['active', 'harumaki'], ['fire', 'cage']],
  };
  LINES.summit = {
    intro: [['bento', 'The summit… every lantern in the forest seems to lead here.'], ['bento', 'Walls all the way round, and something different behind every turn.'],
      ['bento', 'I’ll need every friend I’ve made. Every single one.']],
    outro: [['bento', 'The last Golden Lid! The whole forest is glowing.']],
    hint: 'The last relic waits on the summit…',
  };
  B.slot(28, { course: 'summit', name: 'Lantern Summit' });
})();
