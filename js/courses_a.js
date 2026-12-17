// ============================================================
//  BENTO — mid-game groves, slots 9–18 (levels-a).
//  Rules (verifier.md §2b): a gate is either a climb out of Double Jump reach (≥5.2 above everything you
//  could stand on before it) or a barrier inside a corridor of `slabs` (infinitely tall) / under a `ceilings`
//  rock (no jumping, no gliding). Gliding can't gain height, so after each vertical gate the course never
//  drops below a spot you could glide from before it. Trials (relic groves) are built as if Glide were owned.
//  `needs` = the powers the bot `route` uses before the cage opens (Lantern Seals, director.md).
//  Dialogue (B.COURSE_LINES) gives vague hints only — never instructions.
// ============================================================
(() => {
  'use strict';
  const C = B.COURSES;
  const ENTRY = ['E', 20.25, 0, 4.5, 5, 0.3];

  // ---------- grove dialogue ----------
  // Puzzle.intro/outro/hint keep their own lines in tables inside the Puzzle class. Course files supply theirs via
  // B.COURSE_LINES[key] = { intro: [[who, text]…], outro: [[name, text]…], hint: 'text' | fn }.
  // [levels-a] same wrapper as levels-b's (shared flag, so only the first file to load installs it).
  B.COURSE_LINES = B.COURSE_LINES || {};
  if (B.Puzzle && !B.Puzzle.prototype.__courseLines) {
    const P = B.Puzzle.prototype, base = { intro: P.intro, outro: P.outro, hint: P.hint };
    ['intro', 'outro', 'hint'].forEach((k) => { P[k] = function (...a) { const L = B.COURSE_LINES[this.kind]; return L && L[k] !== undefined ? (typeof L[k] === 'function' ? L[k].call(this, ...a) : L[k]) : base[k].apply(this, a); }; });
    P.__courseLines = true;
  }
  const LINES = B.COURSE_LINES;

  // ============================================================
  // 9 · Trial I — Cloudstep Trial (Heart). needs Fire · Double Jump · Wind (opens after grove 4).
  // Low road round the south (one bouncy ledge) → a dark lamp wakes a sleeping lift → the middle walk
  // through the centre of the crater → a pinwheel wakes the second lift → a sky road of pillars along the
  // north rim swings back round to the webbed relic at the back. Three tiers, each ≥5.4 above the last.
  // ============================================================
  C.cloudstep = {
    needs: ['Fire', 'Double Jump', 'Wind'],
    cage: [-15, 1, 16.6, 7, 8], webs: true,
    blocks: [ENTRY, ['A', 14.5, -6, 2.5, 2.5, 1.0], ['B', 9, -11, 3, 2.5, 1.8], ['C', 2, -15, 3, 3, 5.4],
      ['D', -7.5, -12, 3, 3, 10.8], ['M1', -4, -6, 2.5, 2.5, 10.8], ['M2', 1.5, -1.5, 2.5, 2.5, 11.0], ['M3', 4.5, 4.5, 2.5, 2.5, 11.0], ['N', 8, 10, 3, 3, 11.0],
      ['H', 9, 15.5, 2.5, 2.5, 16.6], ['S1', 3.5, 17, 2.4, 2.4, 16.6], ['S2', -2.5, 17, 2.4, 2.4, 16.6], ['S3', -8, 14.5, 2.4, 2.4, 16.6], ['S4', -12.5, 9.5, 2.4, 2.4, 16.6]],
    movers: [['EL1', -3, -15.5, 2.2, 2.2, 5.4, 'y', 5.4, 7, 0, true], ['EL2', 12.8, 11.5, 2.2, 2.2, 11.0, 'y', 5.6, 7, 0, true]],
    lamps: [['C', -0.9, 0.9, 'EL1']],
    pinwheels: [['pw0', 'N', 0.9, -0.9, 'EL2']],
    deco: [[12, -15, 1.4, 1.4, 1.2], [-14, -14, 1.5, 1.5, 7.5, 'banner'], [16, 8, 1.3, 1.3, 6, 'banner'], [-3, 9, 1.2, 1.2, 6.5], [6, -8, 1.2, 1.2, 0.6]],
    route: [['go', 'A'], ['go', 'B'], ['active', 'mochi'], ['go', 'C', 0, 0, true], ['active', 'harumaki'], ['fire', 'lamp0'], ['ride', 'EL1', 'D'],
      ['go', 'M1'], ['go', 'M2'], ['go', 'M3'], ['go', 'N'], ['use', 'gyoza', 'pw0'], ['ride', 'EL2', 'H'],
      ['go', 'S1'], ['go', 'S2'], ['go', 'S3'], ['go', 'S4'], ['go', 'PLAT'], ['active', 'harumaki'], ['fire', 'webs']],
    after: [['go', 'S4'], ['go', 'S3'], ['go', 'S2'], ['go', 'S1'], ['go', 'N'], ['go', 'M3'], ['go', 'M2'], ['go', 'M1'], ['go', 'D'], ['go', 'C'], ['go', 'B'], ['go', 'A'], ['go', 'E']],
  };
  LINES.cloudstep = {
    intro: [['bento', 'Ooh… something’s glowing way up at the back, all wrapped in webs.'], ['bento', 'Three whole layers of stone, stacked like a bento box. The top one’s up in the clouds!'],
      ['bento', 'Those two stones look like they’ve been asleep forever. Maybe they just need a little nudge…']],
    outro: [['Bento', 'A heart-shaped lantern! I feel tougher already!']],
    hint: 'Something glows high above the cloud steps…',
  };
  B.slot(9, { course: 'cloudstep', name: 'Cloudstep Trial' });

  // ============================================================
  // 10 · Boulder Gulch — Karaage (Strength). Featured: Bomb (two cracked walls). Also Ice, Double Jump, Water, Fire.
  // A canyon runs all the way round a walled-off mesa: a cracked wall at the mouth → a long frozen-over pool
  // along the south → a bouncy ledge and shadow-fire up the west → a seed pod → cracked rocks and brambles
  // along the north → a hop through the gap in the mesa wall → the iced-in cage on the mesa.
  // Home: a boulder plugs the low tunnel through the mesa's east wall (Strength).
  // ============================================================
  C.gulch = {
    needs: ['Fire', 'Ice', 'Double Jump', 'Water', 'Bomb'],
    cage: [-6, 0, 13.6, 6, 7], cageIce: true,
    blocks: [ENTRY, ['B1', 15.5, -3.5, 3, 3, 0.3], ['CW', 15, -8.25, 6, 5.5, 0.3], ['SE', 12, -13.5, 3, 2.6, 0.3], ['SW', -12, -13.5, 3, 2.6, 0.3],
      ['W1', -15, -8, 3, 3, 3.6], ['W2', -15, -2, 7.5, 6, 3.6], ['W4', -13.5, 12, 3, 3, 9.6], ['N1', -8, 14.5, 3, 3, 9.6], ['N2', -0.5, 15, 11, 4.5, 9.6],
      ['I1', 5.25, 7.8, 3, 3, 12.8], ['I2', 0.5, 3.5, 2.5, 2.5, 12.8],
      ['I3', -2, -5.5, 2.5, 2.5, 10.2], ['I4', 2.5, -6.5, 2.5, 2.5, 6.8], ['I5', 5.5, -3.2, 2.5, 2.5, 3.4], ['TN', 8.4, 0, 4.8, 2.4, 0.3], ['TE', 14.65, 0, 3.7, 2.4, 0.3]],
    water: [[-10.5, 10.5, -17.3, -12.0]],
    seeds: [['sd0', -15, 6.8, 6.8]],
    walls: [['crack', 14.5, -8, 7.2, 'x', 0.3], ['fire', -15.2, -2.5, 8.5, 'x', 3.6], ['crack', -2.5, 15.25, 8.5, 'z', 9.6], ['thorn', 2.0, 15.25, 8.5, 'z', 9.6]],
    // the mesa: four sheer walls (a gap in the north wall, a tunnel through the east wall)
    slabs: [[0, -10.5, 22.2, 1.2, 7.5], [-10.5, 0, 1.2, 22.2, 14], [-3.8, 10.5, 14.6, 1.2, 16], [9.05, 10.5, 4.1, 1.2, 16],
      [10.5, -6.75, 1.2, 8.7, 7.5], [10.5, 6.75, 1.2, 8.7, 8.5], [10, 1.8, 6, 1.2, 6.2], [10, -1.8, 6, 1.2, 6.2]],
    ceilings: [[11.1, 0, 3.8, 4.8, 2.6, 3.0]], // starts just past the boulder (a boulder under a ceiling would sit on its roof)
    boulders: [['bd0', 8.6, 0]],
    sockets: [['sk0', 11.8, 0, 0.3, 2, 2.4]],
    deco: [[15, 9.5, 1.4, 1.4, 5, 'banner'], [-5.5, -6.5, 1.3, 1.3, 7, 'banner'], [3, -1.5, 1.2, 1.2, 9.5]],
    route: [['go', 'B1'], ['active', 'takoyaki'], ['face', 0, -1], ['bomb'], ['go', 'CW', 0, -1.8], ['go', 'SE'], ['active', 'umeboshi'], ['face', -1, 0], ['ice'], ['walkx', -3], ['ice'], ['go', 'SW'],
      ['active', 'mochi'], ['go', 'W1', 0, 0, true], ['go', 'W2', 0, -2], ['use', 'miso', 'wall1'], ['go', 'W2', 0, 2.3], ['use', 'miso', 'sd0'], ['active', 'mochi'], ['go', 'sd0', 0, 0, true], ['go', 'W4', 0, 0, true],
      ['go', 'N1'], ['go', 'N2', -4.5, 0], ['active', 'takoyaki'], ['face', 1, 0], ['bomb'], ['go', 'N2', 0, 0], ['active', 'harumaki'], ['fire', 'wall3'], ['go', 'N2', 4.6, -1.2],
      ['active', 'mochi'], ['go', 'I1', 0, 0, true], ['go', 'I2'], ['go', 'PLAT'], ['active', 'harumaki'], ['fire', 'cage']],
    after: [['go', 'I3'], ['go', 'I4'], ['go', 'I5'], ['go', 'TN', -1.9, 0], ['shove', 'bd0', 1, 0], ['go', 'TE'], ['go', 'E']],
  };
  LINES.gulch = {
    intro: [['buddy', 'Bento! Up here, on top of the big flat rock! Brrr, they froze me in AGAIN…'], ['bento', 'Karaage! How do I even get up there? It’s walls all the way round!'],
      ['buddy', 'The canyon goes right around the rock. Cracks everywhere, like it wants something to go BOOM.'], ['buddy', 'And there’s a big round boulder stuck in a hole somewhere. Rude! I could move it, if I were out…']],
    outro: [['Karaage', 'Hah! Free! Thank you, Bento! Feel these muscles? Nothing is too heavy now!'], ['Karaage', 'That boulder plugging the little tunnel down there? One good shove and it’s gone.']],
    hint: 'Karaage is iced in on top of the walled mesa…',
  };
  B.slot(10, { course: 'gulch', name: 'Boulder Gulch' });

  // ============================================================
  // 11 · Ember Works — Tempura (Guard). Featured: Strength (two boulder runs). Also Earth, Light, Double Jump, Fire.
  // An old foundry round a smoking cage mesa: a low boulder run under the south wall → a soft-earth stump up to
  // the west terraces → past the mesa's back → a high boulder run along the north wall (brambles at its mouth) →
  // a stair of ghost ledges over the middle → the webbed cage on the mesa.
  // Home: drop to the foot of the mesa and cross the long ember causeway (Guard) straight to the gate.
  // ============================================================
  C.embers = {
    needs: ['Fire', 'Double Jump', 'Earth', 'Light', 'Strength'],
    cage: [-8, 0, 16.5, 6, 8], webs: true,
    blocks: [ENTRY, ['A1', 15, -5.5, 3, 3, 0.3], ['A2', 15.6, -10.3, 2.4, 2.6, 0.3], ['K1', 7.8, -13, 13.6, 2.2, 0.3], ['K2', -4, -13, 6, 2.2, 0.3],
      ['W1', -15, -5.5, 3, 3, 8.0], ['W2', -16.5, 0.5, 3, 3, 8.0], ['W3', -15.5, 6.5, 3, 3, 8.0], ['NWb', -12.5, 10.2, 3, 3, 8.0],
      ['K3a', -6.25, 14, 12.5, 2.2, 8.0], ['K3b', 6.25, 14, 8.5, 2.2, 8.0], ['NE1', 12, 10, 2.5, 2.5, 8.0], ['X1', -9.5, -6.5, 2.4, 2, 0.3]],
    soils: [['so0', -10.5, -10.5, 4.2]],
    ghosts: [['G1', 8.5, 6.5, 2.4, 2.4, 9.5], ['G2', 4.5, 5, 2.4, 2.4, 11.0], ['G3', 0.5, 4, 2.4, 2.4, 12.5], ['G4', -3, 3, 2.4, 2.4, 14.0]],
    slabs: [[4, -11.3, 18.8, 1.2, 6.5], [4, -14.7, 18.8, 1.2, 6.5], [-1, 12.3, 20, 1.2, 13.5], [-1, 15.7, 20, 1.2, 13.5]],
    ceilings: [[10.7, -13, 5.4, 4.6, 2.6, 3.2], [-8.2, 14, 5.6, 4.6, 10.6, 3.2]],
    boulders: [['bd0', 7.4, -13], ['bd1', -4.8, 14]],
    sockets: [['sk0', 0, -13, 0.3, 2, 2.2], ['sk1', 1, 14, 8.0, 2, 2.2]],
    walls: [['thorn', 7, 14, 2.6, 'z', 8.0]],
    grates: [['gr0', 2.6, -6.5, 21.8, 2, 0.3, 'ember']],
    deco: [[-17, -12, 1.5, 1.5, 3, 'banner'], [16, 9, 1.3, 1.3, 0.8, 'banner'], [-1, 9, 1.4, 1.4, 4]],
    route: [['go', 'A1'], ['go', 'A2'], ['go', 'K1', 6, 0], ['shove', 'bd0', -1, 0], ['go', 'K2'], ['use', 'onigiri', 'so0'], ['active', 'mochi'], ['go', 'so0', 0, 0, true], ['go', 'W1', 0, 0, true],
      ['go', 'W2'], ['go', 'W3'], ['go', 'NWb'], ['go', 'K3a', -5, 0], ['shove', 'bd1', 1, 0], ['go', 'K3b', -2.5, 0], ['active', 'harumaki'], ['fire', 'wall0'], ['go', 'K3b', 3.2, 0], ['go', 'NE1'],
      ['use', 'tamago'], ['go', 'G1'], ['go', 'G2'], ['use', 'tamago'], ['go', 'G3'], ['go', 'G4'], ['active', 'mochi'], ['go', 'PLAT', 0, 0, true], ['active', 'harumaki'], ['fire', 'webs']],
    after: [['go', 'X1'], ['use', 'tempura'], ['go', 'A1'], ['go', 'E']],
  };
  LINES.embers = {
    intro: [['buddy', 'Bento! In here! It’s like an oven, and they wrapped me in sticky webs on top of it all!'], ['bento', 'Tempura! Hang on — this place is all walls and old boulders…'],
      ['buddy', 'The big round stones keep the old furnace tunnels shut. Somebody strong could get them rolling.'], ['buddy', 'And the way up to me only shows itself when it’s bright. The Shades hate that.']],
    outro: [['Tempura', 'Crunchy and free! Thank you, Bento! My golden shell can take any heat.'], ['Tempura', 'That glowing walkway at the bottom? Red-hot. With me, it’s a stroll straight home.']],
    hint: 'Tempura is webbed up atop the furnace mesa…',
  };
  B.slot(11, { course: 'embers', name: 'Ember Works' });

  // ============================================================
  // 12 · Trial II — Forge Trial (Golden Lid). needs Fire · Double Jump · Earth · Light · Guard (opens after grove 11).
  // The crater is split by a sheer wall. East half: low stepping stones round the south → a bouncy ledge → a
  // soft-earth stump up to the forge mouth. A red-hot grate tunnel runs under a low roof through the wall
  // (glide can't open under the roof, and the grate is longer than a glide can stay up). West half: ghost
  // ledges climb to the webbed lid. Built as if Glide were owned: the course only climbs, and the far half
  // is walled off.
  // ============================================================
  C.forge = {
    needs: ['Fire', 'Double Jump', 'Earth', 'Light', 'Guard'],
    cage: [-12.5, -7.5, 15.6, 6, 6], webs: true,
    blocks: [ENTRY, ['S1', 14.5, -6.5, 2.6, 2.6, 0.6], ['S2', 9, -11, 2.6, 2.6, 1.0], ['S3', 3, -13.5, 3, 2.6, 1.4], ['O2', -2, -9.5, 3, 3, 4.6],
      ['O3', 6, -0.5, 3, 3, 10.2], ['O4', 4.25, 4, 3.5, 2.4, 10.2], ['L1', -16.1, 4, 3.2, 2.4, 10.2]],
    soils: [['so0', 1.5, -4.5, 7.8]],
    ghosts: [['G1', -14.5, -0.5, 2.4, 2.4, 11.6], ['G2', -10.5, -1, 2.4, 2.4, 13.0]],
    grates: [['gr0', -6, 4, 17, 2.4, 10.2, 'ember']],
    ceilings: [[-6, 4, 17, 4.8, 12.8, 4]],
    // the dividing wall (gap for the tunnel) and the tunnel's sides
    slabs: [[-6, -8.2, 1.2, 20.8, 14], [-6, 12.2, 1.2, 12.8, 14], [-6, 2.2, 17, 1.2, 13], [-6, 5.8, 17, 1.2, 13]],
    deco: [[12, 10, 1.4, 1.4, 3, 'banner'], [-10, 12, 1.4, 1.4, 6, 'banner'], [10, -16, 1.2, 1.2, 0.5], [-13, -16, 1.2, 1.2, 9]],
    route: [['go', 'S1'], ['go', 'S2'], ['go', 'S3'], ['active', 'mochi'], ['go', 'O2', 0, 0, true], ['use', 'onigiri', 'so0'], ['active', 'mochi'], ['go', 'so0', 0, 0, true], ['go', 'O3', 0, 0, true],
      ['go', 'O4', 1, 0], ['use', 'tempura'], ['go', 'L1'], ['use', 'tamago'], ['go', 'G1'], ['go', 'G2'], ['active', 'mochi'], ['go', 'PLAT', 2.4, 2.4, true], ['active', 'harumaki'], ['fire', 'webs']], // [playtest] PLAT 1.5,1.5 was inside the web ring
    after: [['use', 'tamago'], ['go', 'G2'], ['go', 'G1'], ['go', 'L1'], ['use', 'tempura'], ['go', 'O4'], ['go', 'O3'], ['go', 'so0'], ['go', 'O2'], ['go', 'S3'], ['go', 'S2'], ['go', 'S1'], ['go', 'E']],
  };
  LINES.forge = {
    intro: [['bento', 'Something shiny is tucked away on the far side of that wall, all wrapped in webs.'], ['bento', 'The only way through is that glowing tunnel… it’s practically an oven in there.'],
      ['bento', 'And the stones past it look see-through. Like they’re only half there.']],
    outro: [['Bento', 'A Golden Lid! It still feels warm from the forge.']],
    hint: 'Something gleams behind the forge wall…',
  };
  B.slot(12, { course: 'forge', name: 'Forge Trial' });

  // ============================================================
  // 13 · Vine Cliffs — Yasai (Vine Grapple). Featured: Guard (two hot floors). Also Double Jump, Wind, Water, Fire.
  // A spike-bed tunnel under a heavy rock overhang along the south → a bouncy ledge → a pinwheel wakes a sleeping
  // lift up to the cliff-top walk that winds round the middle → shadow-fire and an ember grate in the low tunnel
  // through the great west cliff → the webbed cage in the walled-off back corner.
  // Home: a leafy ring hauls you up onto the overhang roof, which leads back out over the cliff (Vine Grapple).
  // ============================================================
  C.vines = {
    needs: ['Fire', 'Double Jump', 'Wind', 'Water', 'Guard'],
    cage: [-13.5, 2, 9.4, 5, 4.6], webs: true,
    blocks: [ENTRY, ['A', 14.5, -5.5, 3, 3, 0.3], ['A2', 15.5, -8.5, 2.4, 2.6, 0.3], ['K0', 12.75, -12, 3.5, 2.2, 0.6], ['S2', -10.75, -12, 4.5, 2.2, 0.6], ['S3', -14.5, -6.5, 3, 3, 4.0],
      ['M1', -6.5, -4.5, 2.5, 2.5, 9.4], ['M1b', -2, -1.5, 2.5, 2.5, 9.4], ['M1c', 2.5, 1.5, 2.5, 2.5, 9.4], ['M1d', 5.5, 5.5, 2.5, 2.5, 9.4], ['M2', 2.2, 9, 2.4, 2.4, 9.4], ['T0', -2.6, 8, 5.2, 2.4, 9.4],
      ['L1', -14.6, 8, 2.8, 2.6, 9.4], ['X1', -9.8, 5.3, 2.4, 2, 15.0]],
    movers: [['EL1', -11, -5, 2.2, 2.2, 4.0, 'y', 5.4, 7, 0, true]],
    pinwheels: [['pw0', 'S3', -0.9, 0.9, 'EL1']],
    walls: [['fire', -3.6, 8, 2.6, 'z', 9.4]],
    grates: [['gr0', 1.25, -12, 19.5, 2.2, 0.6, 'spike'], ['gr1', -9.2, 8, 8, 2.4, 9.4, 'ember']],
    // south tunnel sides; the two cliff walls that fence off the back corner (gap for the low tunnel); the low tunnel's outer sides
    slabs: [[1.25, -10.3, 22.5, 1.2, 9.6], [1.25, -13.7, 22.5, 1.2, 9.6], [-12.8, -1, 13.6, 1.2, 16], [-6, 2.6, 1.2, 7.2, 16], [-6, 14.2, 1.2, 8.8, 16],
      [-4.25, 6.2, 3.5, 1.2, 15.4], [-4.25, 9.8, 3.5, 1.2, 15.4]],
    ceilings: [[1.25, -12, 22.5, 4.6, 3.2, 6.0], [-7.85, 8, 10.7, 4.8, 12.0, 3.0]],
    rings: [['rg0', -10.5, 4.0, 15.8, 'X1']],
    deco: [[15, 9, 1.4, 1.4, 1.0, 'banner'], [-16, 0.5, 1.4, 1.4, 4, 'banner'], [8, -16.5, 1.2, 1.2, 0.8], [9, 13, 1.4, 1.4, 3]],
    route: [['go', 'A'], ['go', 'A2'], ['go', 'K0'], ['use', 'tempura'], ['go', 'S2', -0.5, 0], ['active', 'mochi'], ['go', 'S3', 0, 0, true], ['use', 'gyoza', 'pw0'], ['ride', 'EL1', 'M1'],
      ['go', 'M1b'], ['go', 'M1c'], ['go', 'M1d'], ['go', 'M2'], ['go', 'T0', 1.6, 0], ['use', 'miso', 'wall0'], ['go', 'T0', -1.8, 0], ['use', 'tempura'], ['go', 'L1'], ['active', 'harumaki'], ['fire', 'webs'], ['go', 'PLAT', -1.5, 1.2]],
    after: [['use', 'veggie', 'rg0'], ['wait', 0.6], ['go', 'X1'], ['drop', -11, 8], ['drop', -3, 8], ['go', 'M2'], ['go', 'M1d'], ['go', 'M1c'], ['go', 'M1b'], ['go', 'M1'], ['ride', 'EL1', 'S3'],
      ['go', 'S2', -0.5, 0], ['use', 'tempura'], ['go', 'K0'], ['go', 'A2'], ['go', 'A'], ['go', 'E']],
  };
  LINES.vines = {
    intro: [['buddy', 'Bento! Waaay back here, behind the big cliff! They tangled me up in sticky webs!'], ['bento', 'Yasai! There’s a whole wall of rock in the way…'],
      ['buddy', 'The only ways through are low and hot. Spikes, embers… ouch, ouch, ouch.'], ['buddy', 'Somebody with a tough shell would just stroll on through, I bet.']],
    outro: [['Yasai', 'Sprouted and free! Thank you, Bento! See that leafy ring up on the rock behind me?'], ['Yasai', 'Hold on tight — my vines can pull us right up there, and then it’s all downhill home!']],
    hint: 'Yasai is tangled up behind the great cliff…',
  };
  B.slot(13, { course: 'vines', name: 'Vine Cliffs' });

  // ============================================================
  // 14 · Guardian Steps — Dango (Sleepy Powder). Featured: Vine Grapple (two cliffs). Also Double Jump, Light, Fire.
  // A bouncy step off the south shore → a leafy ring up the first cliff → a causeway of ghost stones all the way
  // round the west and north (too far to jump) → a last leafy ring up onto the cage mesa in the middle.
  // Home: a stone guardian glares across the mesa's east walk; lull it and hop down the shortcut (Sleepy Powder).
  // ============================================================
  C.guardian = {
    needs: ['Fire', 'Double Jump', 'Light', 'Vine Grapple'],
    cage: [-4, 2, 15.4, 6, 6], webs: true,
    blocks: [ENTRY, ['A', 14.5, -6, 2.5, 2.5, 0.8], ['B', 10, -10.5, 3, 3, 4.2], ['C', 4, -13.5, 3, 2.6, 4.2], ['D', -3, -14, 3, 3, 9.8], ['D2', -10, -11, 3, 3, 9.8],
      ['N1', -4.5, 14, 3, 3, 9.8], ['N2', 2, 15.5, 3, 3, 9.8], ['N3', 7, 10.5, 3, 3, 9.8],
      ['X', 3, 1.5, 8, 2.4, 15.4], ['GP', 3.5, 4.0, 1.6, 1.4, 15.4], ['Y', 13, -3, 2.5, 2.5, 4.0]],
    ghosts: [['G1', -15, -6, 2.4, 2.4, 9.8], ['G2', -16, 0, 2.4, 2.4, 9.8], ['G3', -14.5, 6, 2.4, 2.4, 9.8], ['G4', -10, 10.5, 2.4, 2.4, 9.8]],
    rings: [['rg0', -0.5, -13.8, 10.8, 'D'], ['rg1', -0.5, 3.5, 16.2, 'PLAT']],
    guardians: [['gd0', 3.5, 4.0, '-z', 6, 3]],
    deco: [[-14, -14, 1.5, 1.5, 5, 'banner'], [15, 9, 1.3, 1.3, 1.2, 'banner'], [-14, 13, 1.4, 1.4, 4], [9, -16.5, 1.2, 1.2, 2]],
    route: [['go', 'A'], ['active', 'mochi'], ['go', 'B', 0, 0, true], ['go', 'C'], ['use', 'veggie', 'rg0'], ['wait', 0.6], ['go', 'D'], ['go', 'D2'],
      ['use', 'tamago'], ['go', 'G1'], ['go', 'G2'], ['use', 'tamago'], ['go', 'G3'], ['go', 'G4'], ['go', 'N1'], ['go', 'N2'], ['go', 'N3'],
      ['use', 'veggie', 'rg1'], ['wait', 0.6], ['go', 'PLAT', -1, 0], ['active', 'harumaki'], ['fire', 'webs']],
    after: [['go', 'X', -3, 0], ['use', 'dango', 'gd0'], ['go', 'X', 3.6, 0], ['go', 'Y'], ['go', 'E']],
  };
  LINES.guardian = {
    intro: [['buddy', 'Bentooo… up here, on the big rock in the middle… *yawn*… they webbed me in…'], ['bento', 'Dango! How do I get all the way up there?'],
      ['buddy', 'Leafy friends hang on the cliffs, I think… and the stones out west only wake up when it’s bright.'], ['buddy', 'Oh, and the old stone dog next to me never, ever sleeps. Poor thing. So grumpy.']],
    outro: [['Dango', 'Mmm… free at last. Thank you, Bento… that grumpy stone dog is still glaring at us.'], ['Dango', 'Leave him to me. One little sprinkle and he’ll be snoring, and we can stroll right past.']],
    hint: 'Dango is dozing atop the middle mesa…',
  };
  B.slot(14, { course: 'guardian', name: 'Guardian Steps' });

  // ============================================================
  // 15 · Trial III — Komainu Trial (Heart). needs Fire · Double Jump · Sleepy Powder · Vine Grapple (opens after grove 14).
  // East half climbs: a bouncy ledge → a dark lamp wakes a lift → the cliff walk. A sheer wall cuts off the back
  // of the crater; its only gap is guarded by a stone komainu whose glare blows you back out (mid-air too, and
  // nothing in the east half is high enough to sail over it). Inside, a leafy ring up to the relic.
  // Built as if Glide were owned: the course only climbs, and the back is walled off.
  // ============================================================
  C.komainu = {
    needs: ['Fire', 'Double Jump', 'Sleepy Powder', 'Vine Grapple'],
    cage: [-11, 10, 15.4, 5, 5], webs: true,
    blocks: [ENTRY, ['A', 14.5, -6, 2.5, 2.5, 0.8], ['B', 9, -11, 3, 3, 4.2], ['C', 1, -9, 3, 3, 9.8], ['C2', -1, -3.5, 2.5, 2.5, 9.8], ['K', -4.3, 0, 4.6, 2.4, 9.8], ['K2', -10.05, 0, 6.9, 2.4, 9.8], ['L1', -9.5, 3.6, 2.5, 2.4, 9.8]],
    movers: [['EL', 4.2, -12, 2.2, 2.2, 4.2, 'y', 5.6, 7, 0, true]],
    lamps: [['B', 0.9, 0.9, 'EL']],
    guardians: [['gd0', -12.5, 0, '+x', 8.5, 3.6]],
    rings: [['rg0', -14.5, 11, 16.0, 'PLAT']],
    slabs: [[-6, -10.2, 1.2, 16.8, 15.5], [-6, 10.2, 1.2, 16.8, 15.5]],
    deco: [[-15, -9, 1.5, 1.5, 6, 'banner'], [12, 10, 1.4, 1.4, 1.5, 'banner'], [5, 12, 1.3, 1.3, 3], [-16, 4, 1.2, 1.2, 4]],
    route: [['go', 'A'], ['active', 'mochi'], ['go', 'B', 0, 0, true], ['active', 'harumaki'], ['fire', 'lamp0'], ['ride', 'EL', 'C'], ['go', 'C2'], ['go', 'K', 1.5, 0],
      ['use', 'dango', 'gd0'], ['go', 'K2', 0.5, 0], ['go', 'L1'], ['use', 'veggie', 'rg0'], ['wait', 0.6], ['go', 'PLAT'], ['active', 'harumaki'], ['fire', 'webs']],
    after: [['go', 'L1'], ['go', 'K', 1.5, 0], ['go', 'C2'], ['go', 'C'], ['ride', 'EL', 'B'], ['go', 'A'], ['go', 'E']],
  };
  LINES.komainu = {
    intro: [['bento', 'A great stone wall cuts the crater in two… and something warm is glowing behind it, all webbed up.'], ['bento', 'There’s a gap in the wall — but a stone dog is sitting right in it, wide awake.'],
      ['bento', 'Its eyes haven’t closed in a hundred years. It must be soooo tired.']],
    outro: [['Bento', 'A heart-shaped lantern! Thank you, grumpy stone dog. Sweet dreams.']],
    hint: 'A stone guardian watches over something behind the great wall…',
  };
  B.slot(15, { course: 'komainu', name: 'Komainu Trial' });

  // ============================================================
  // 16 · Windward Drop — Nori (Glide). Featured: Sleepy Powder (a guardian holds the high ledge). Also Water,
  // Double Jump, Vine Grapple, Fire.
  // A seed pod grows a stepping cap up the south cliff → a stone guardian glares down the only ledge up to the
  // west walk (its gaze covers the whole ledge, mid-air too) → a leafy ring up to the windy cage cliff at the back.
  // Home: from the cliff top it’s one long glide all the way back to the gate (Glide).
  // ============================================================
  C.windward = {
    needs: ['Fire', 'Double Jump', 'Water', 'Sleepy Powder', 'Vine Grapple'],
    cage: [-9, 9.5, 16.0, 5, 5], webs: true,
    blocks: [ENTRY, ['A', 14.5, -6, 2.5, 2.5, 0.8], ['B', 10, -10, 3, 3, 1.2], ['C', -0.5, -14.5, 3, 3, 7.0], ['D', -7, -11, 3, 3, 7.0],
      ['E2', -13, -6.5, 2.5, 2.5, 10.4], ['W1', -16, -0.5, 2.5, 2.5, 10.4], ['W2', -14.5, 5, 2.5, 2.5, 10.4]],
    seeds: [['sd0', 4.5, -14, 4.4]],
    guardians: [['gd0', -13.8, -6.0, -0.57, 6, 4.2]],
    rings: [['rg0', -12.3, 8.0, 16.6, 'PLAT']],
    deco: [[5, 16, 1.5, 1.5, 2, 'banner'], [14, 9, 1.3, 1.3, 2, 'banner'], [3, 5, 1.4, 1.4, 3], [-16, -11, 1.3, 1.3, 4]],
    route: [['go', 'A'], ['go', 'B'], ['use', 'miso', 'sd0'], ['active', 'mochi'], ['go', 'sd0', 0, 0, true], ['go', 'C', 0, 0, true], ['go', 'D'],
      ['use', 'dango', 'gd0'], ['active', 'mochi'], ['go', 'E2', 0.5, -0.5, true], ['go', 'W1'], ['go', 'W2'], ['use', 'veggie', 'rg0'], ['wait', 0.6], ['go', 'PLAT'], ['active', 'harumaki'], ['fire', 'webs']],
    after: [['go', 'PLAT', 2, 0], ['glide', 'E']],
  };
  LINES.windward = {
    intro: [['buddy', 'Bento! Up on the windy cliff at the back! Whoooa, it’s breezy up here!'], ['bento', 'Nori! That’s so high… and so far!'],
      ['buddy', 'There’s a thirsty little pod down by the south wall. And a stone dog who glares at anyone who climbs near him.'], ['buddy', 'Once I’m out, getting home will be a breeze. Literally!']],
    outro: [['Nori', 'Free as the wind! Thank you, Bento! Feel that breeze?'], ['Nori', 'Hold on to me and jump. We’ll float all the way back to the gate!']],
    hint: 'Nori flutters atop the windy back cliff…',
  };
  B.slot(16, { course: 'windward', name: 'Windward Drop' });

  // ============================================================
  // 17 · Swirl Garden — Kamaboko (Swirl). Featured: Glide (two warm-air thermals). Also Sleepy Powder, Double Jump, Fire.
  // Glide-proof: every step up is a thermal or a guarded bouncy ledge, and nothing is lower than a spot you could
  // glide from before it. Low south shore → the first thermal lifts you to the south terrace → a stone guardian glares
  // over the only ledge up the west cliff (the whole ledge, mid-air too) → from there the second thermal, whose
  // base is higher than any glide from the terrace can reach, rises beside the cage terrace at the back.
  // Home: glide down to the garden by the gate and turn the swirl bridge (Swirl).
  // ============================================================
  C.swirl = {
    needs: ['Fire', 'Double Jump', 'Sleepy Powder', 'Glide'],
    cage: [-9, 2, 15.4, 6, 6], webs: true,
    blocks: [ENTRY, ['A', 14.5, -6, 2.5, 2.5, 0.8], ['B', 9.5, -10.5, 3, 3, 0.8], ['C', 0.5, -15.5, 3, 3, 6.4], ['D', -5, -12.5, 3, 3, 6.4],
      ['W1', -10.5, -7.5, 2.5, 2.5, 9.8], ['Y', 9, 3, 2.5, 2.5, 0.8]],
    thermals: [['th0', 5, -13.5, 1.4, 0.5, 8.0], ['th1', -12.5, -2.5, 1.4, 11.6, 17.5]],
    guardians: [['gd0', -11.2, -6.9, -0.735, 7, 4.2]],
    turntables: [['tt0', 14.5, 3, 5, 1.8, 0.3, 1, 'span']],
    deco: [[-4, -4, 1.4, 1.4, 3, 'banner'], [15, 10, 1.3, 1.3, 1.5, 'banner'], [-16, 9, 1.3, 1.3, 4], [3, 16, 1.4, 1.4, 2]],
    route: [['go', 'A'], ['go', 'B'], ['thermal', 'th0', 'C'], ['go', 'D'], ['use', 'dango', 'gd0'], ['active', 'mochi'], ['go', 'W1', 0.6, -0.6, true],
      ['thermaldj', 'th1', 'PLAT', -1.8, -1.8], ['active', 'harumaki'], ['fire', 'webs']],
    after: [['glide', 'Y'], ['use', 'kamaboko', 'tt0'], ['wait', 0.8], ['go', 'tt0'], ['go', 'E']],
  };
  LINES.swirl = {
    intro: [['buddy', 'Bento! Up at the back, on the highest terrace! Everything here is all twisty-turny!'], ['bento', 'Kamaboko! How do I even get up there? There are no stairs!'],
      ['buddy', 'Feel that warm air shimmering up from the garden? Something floaty could ride it.'], ['buddy', 'And watch out for the stone dog on the west steps. He hasn’t napped in forever.']],
    outro: [['Kamaboko', 'Round and round and free! Thank you, Bento! See the pink swirls down by the gate?'], ['Kamaboko', 'They’re all pointing the wrong way. One spin from me and they’ll line right up!']],
    hint: 'Kamaboko twirls atop the highest terrace…',
  };
  B.slot(17, { course: 'swirl', name: 'Swirl Garden' });

  // ============================================================
  // 18 · Trial IV — Turnstile Trial (Golden Lid). needs Fire · Double Jump · Glide · Swirl (opens after grove 17).
  // A warm-air thermal lifts you off the low shore to the south terrace. Two sheer walls fence off the back of the
  // crater, one behind the other; each gap is shut by a pink-swirl gate leaf taller than anything you can reach
  // in front of it. Between them, a bouncy ledge; behind the second, one more up to the lid.
  // Built as if Glide were owned: the course only climbs, and both back sections are walled off.
  // ============================================================
  C.turnstile = {
    needs: ['Fire', 'Double Jump', 'Glide', 'Swirl'],
    cage: [-15.3, 2, 13.2, 5.4, 6], webs: true,
    blocks: [ENTRY, ['A', 14.5, -6, 2.5, 2.5, 0.8], ['B', 9.5, -10.5, 3, 3, 0.8], ['C', 0.5, -15.5, 3, 3, 6.4], ['D', 1.5, -9.5, 3, 3, 6.4], ['D2', -1, -4.5, 2.5, 2.5, 6.4],
      ['K', -2.5, 0, 5, 4.4, 6.4], ['K2', -6.5, 0, 4, 4.4, 6.4], ['L2', -9.5, -5.5, 5, 4.4, 9.8], ['L3', -14.5, -5.5, 4, 4.4, 9.8]],
    thermals: [['th0', 5, -13.5, 1.4, 0.5, 8.0]],
    // each leaf hangs on a hub at one side of its gap and swings open along the passage (1.2 thick so a dash can't tunnel through)
    turntables: [['tg0', -4, 2.2, 1.2, 8.8, 6.4, 0, 'gate'], ['tg1', -12, -7.7, 1.2, 8.8, 9.8, 0, 'gate']],
    slabs: [[-4, -10.65, 1.2, 16.9, 14], [-4, 10.65, 1.2, 16.9, 14], [-12, -11.7, 1.2, 8.0, 17], [-12, 6.05, 1.2, 18.7, 17]],
    deco: [[13, 10, 1.4, 1.4, 1.2, 'banner'], [6, 4, 1.3, 1.3, 0.8], [-8, 10, 1.4, 1.4, 5, 'banner'], [-17, -11, 1.3, 1.3, 7]],
    route: [['go', 'A'], ['go', 'B'], ['thermal', 'th0', 'C'], ['go', 'D'], ['go', 'D2'], ['go', 'K', 1.5, -1], ['use', 'kamaboko', 'tg0'], ['wait', 0.8], ['go', 'K2', 0, -1],
      ['active', 'mochi'], ['go', 'L2', 1, 0.6, true], ['use', 'kamaboko', 'tg1'], ['wait', 0.8], ['go', 'L3', 0, 0.6], ['active', 'mochi'], ['go', 'PLAT', 2.4, -2.4, true], ['active', 'harumaki'], ['fire', 'webs']], // [playtest] PLAT 1.8,-2 was inside the web ring
    after: [['go', 'L3', 0, 0.6], ['go', 'L2', -1, 0.6], ['go', 'K2', 0, -1], ['go', 'K', 0, -1], ['go', 'D2'], ['glide', 'E']],
  };
  LINES.turnstile = {
    intro: [['bento', 'Two great walls, one behind the other… and something gleaming right at the very back.'], ['bento', 'Each gap has a pink-swirled stone standing in it, turned the wrong way round.'],
      ['bento', 'And the first terrace is so high… but the air down by the shore feels warm and floaty.']],
    outro: [['Bento', 'A Golden Lid! It spins like a top when I flick it. Hehe.']],
    hint: 'Something gleams behind two swirling gates…',
  };
  B.slot(18, { course: 'turnstile', name: 'Turnstile Trial' });
})();
