// ============================================================
//  BENTO — Puzzle groves: hand-built obstacle courses carved into craters.
//  The clearing is a deep chasm (with hanging pools of water); everything you stand on is a rock pillar,
//  lily pad, drifting stone, bridge, mushroom or raised stump. The caged buddy waits on a plateau at the back.
//  Local coords: +x points out to the entrance path; the clearing radius is about 21.
//
//  Spec keys (all optional except blocks/cage):
//   cage [x,z,h,w,d]            plateau under the cage          blocks [name,x,z,w,d,h]
//   water [[x0,x1,z0,z1]]       rounded pools (ice can bridge)  pads [name,x,z]
//   movers [name,x,z,w,d,h,axis,amp,period,phase,idle]  axis x|z|y; idle = waits for a pinwheel
//   walls [kind,x,z,len,axis,h] thorn (Fire) · ice (Fire) · fire (Water) · crack (Bomb); h=null on the ground
//   lamps [[block,ox,oz]] (Fire)  pinwheels [name,block,ox,oz,link] (Wind) → a bridge or an idle mover
//   bridges [name,x0,z0,x1,z1,width,h]   seeds [name,x,z,top] (Water grows a mushroom)
//   soils [name,x,z,top] (Earth raises a pillar)   ghosts [name,x,z,w,d,h] (Light reveals them)
//   deco [x,z,w,d,h,kind]  crystal · banner · falls      cageIce / webs   dark
//   route / after: the solution, used by the automated playtest
// ============================================================
(function () {
  const T = THREE;
  const V = new T.Vector3();
  const SEAL = 0x9a5aff, GOLD = 0xffd060;
  const ENTRY = ['E', 20.25, 0, 4.5, 5, 0.3];

  const COURSES = {
    // 1 · Harumaki lends Fire — a loop around both sides lighting four dark lamps
    lamps: {
      cage: [-15, 0, 2.5, 9, 9],
      blocks: [ENTRY, ['A', 15, 0, 2.5, 2.5, 0.8], ['B', 12.5, 4, 2, 2, 1.6], ['C', 12, 9.5, 2, 4, 1.6], ['D', 7.5, 13, 3, 2, 2.6], ['F', -5.5, 13, 4.5, 3, 2.6], ['G', -9, 9.5, 2.5, 2.5, 3.6],
        ['H', -8, -6, 2, 2, 2.0], ['I', -4, -9, 2, 2, 1.0], ['J', 4, -15, 2, 3, 1.8], ['K', 8.5, -12, 2, 2, 2.6], ['L', 12, -8, 2.5, 2.5, 1.6], ['N', 14.5, -3.5, 2, 2, 1.0]],
      movers: [['M1', 1.5, 14, 2.2, 2.2, 2.6, 'x', 2.5, 6, 0], ['M2', 0, -13, 2.2, 2.2, 1.0, 'z', 2.5, 5.5, 1.5]],
      lamps: [['C', 0.4, 1.4], ['G', -0.6, 0.6], ['J', 0.4, -0.9], ['K', 0.5, -0.5]],
      walls: [['thorn', -5.5, 13, 3.2, 'z', 2.6]],
      deco: [[-2, 4, 1.4, 1.4, 7], [3, -3, 1.2, 1.2, 8.5], [-13, -13, 1.6, 1.6, 6], [6, 18, 1.3, 1.3, 7.5]],
      route: [['go', 'A'], ['go', 'B'], ['go', 'C'], ['fire', 'lamp0'], ['go', 'D'], ['ride', 'M1', 'F'], ['fire', 'wall0'], ['go', 'F', -1.2], ['go', 'G'], ['fire', 'lamp1'], ['go', 'PLAT'], ['go', 'H'], ['go', 'I'], ['ride', 'M2', 'J'], ['fire', 'lamp2'], ['go', 'K'], ['fire', 'lamp3']],
      after: [['go', 'H'], ['go', 'I'], ['ride', 'M2', 'J'], ['go', 'K'], ['go', 'L'], ['go', 'N'], ['go', 'A'], ['go', 'E']],
    },
    // 2 · Umeboshi (Ice) — ice door, lily pads, an ice wall, a drifting stone, the frozen cage; Ice bridges home
    pond: {
      cage: [-15, 0, 3.0, 9, 9],
      blocks: [ENTRY, ['A', 16, 5, 2.5, 2.5, 0.9], ['B', 13, 9, 2, 2, 1.8], ['C', -5, 13, 4, 3, 0.8], ['D', -9.5, 10.5, 2, 2, 1.8]],
      pads: [['p1', 8.6, 12.5], ['p2', 5.4, 14.2], ['p3', 2.0, 12.8], ['p4', -1.0, 15.0]],
      water: [[-3, 11, 7, 17.4], [-10.5, 18, -2.2, 2.2]],
      movers: [['M1', -14, 8.5, 2.2, 2.2, 2.0, 'z', 2.8, 6.5, 0]],
      walls: [['ice', 23.5, 0, 8.8, 'z', null], ['ice', -5, 13, 3.0, 'z', 0.8]],
      cageIce: true,
      deco: [[6, -9, 1.6, 1.6, 6], [-4, -14, 1.4, 1.4, 7.5], [12, -14, 1.3, 1.3, 5.5], [-12, -12, 1.8, 1.8, 6.5], [2, 6, 1.2, 1.2, 8]],
      route: [['fire', 'wall0'], ['go', 'E'], ['go', 'A'], ['go', 'B'], ['go', 'p1'], ['go', 'p2'], ['go', 'p3'], ['go', 'p4'], ['go', 'C', 1.2], ['fire', 'wall1'], ['go', 'C', -1.2], ['go', 'D'], ['ride', 'M1', 'PLAT'], ['fire', 'cage']],
      after: [['active', 'umeboshi'], ['face', 1, 0], ['ice'], ['walkx', 8], ['ice'], ['walkx', 19.5]],
    },
    // 3 · Mochi (Double Jump) — ice moat, thorn walkway, drifting stone, ice pool, elevator stone, webbed cage
    ravine: {
      cage: [-16, 0, 5.5, 8.5, 8.5],
      blocks: [ENTRY, ['A', 10.5, 0, 3, 4, 0.4], ['B', 10, 5, 2, 2, 1.4], ['C', 6.5, 8.5, 2, 2, 2.4], ['D', 1, 11, 7, 2.2, 2.4], ['F', -10, 5, 2.4, 2.4, 3.2], ['G', -10, -6, 2.4, 2.4, 0.6], ['H', -14.5, -7.5, 2.2, 2.2, 1.6],
        ['X1', -4.6, 0, 1.8, 1.8, 5.5], ['X2', 4.5, 0, 1.8, 1.8, 4.5], ['X3', 13.8, 3.5, 1.8, 1.8, 4.0]],
      water: [[12, 18, -6, 6], [-12.5, -6, -3.5, 3.5]],
      movers: [['M1', -6, 10, 2.2, 2.2, 2.4, 'z', 3.5, 6.5, 0], ['EL', -18.5, -6, 2.2, 2.2, 1.6, 'y', 3.9, 7, 0]],
      walls: [['thorn', 1, 11, 2.4, 'z', 2.4]],
      webs: true,
      deco: [[4, -9, 1.6, 1.6, 7], [10, -13, 1.4, 1.4, 6], [-2, -15, 1.5, 1.5, 8], [14, 11, 1.3, 1.3, 6.5]],
      route: [['active', 'umeboshi'], ['face', -1, 0], ['ice'], ['go', 'A'], ['active', 'harumaki'], ['go', 'B'], ['go', 'C'], ['go', 'D', 2.5, 0], ['fire', 'wall0'], ['go', 'D', -1.6, 0], ['ride', 'M1', 'F'],
        ['active', 'umeboshi'], ['face', 0, -1], ['ice'], ['drop', -10, -2.6], ['go', 'G'], ['go', 'H'], ['ride', 'EL', 'PLAT'], ['active', 'harumaki'], ['fire', 'webs']],
      after: [['active', 'mochi'], ['go', 'X1', 0, 0, true], ['go', 'X2', 0, 0, true], ['go', 'X3', 0, 0, true], ['go', 'E']],
    },
    // 4 · Gyoza (Wind) — Double Jump up a spiral of spires; then Wind unfurls a sky bridge home
    spires: {
      cage: [-15, -2, 9.5, 7, 7],
      blocks: [ENTRY, ['A', 4.5, 0, 3, 3, 0.5], ['B', 1.5, 6, 2, 2, 3.8], ['C', -3.5, 10, 2, 2, 7.0], ['D', -9.5, 12, 4, 2.4, 7.0], ['Q', 2, -3, 3, 3, 9.5]],
      water: [[6.5, 17.5, -4.5, 4.5]],
      movers: [['M1', -15.5, 8, 2.2, 2.2, 7.0, 'z', 3, 6.5, 0]],
      walls: [['thorn', -9.5, 12, 2.6, 'z', 7.0]],
      pinwheels: [['pw0', 'PLAT', 2.7, -3.0, 'br0']], cageIce: true,
      bridges: [['br0', -11.5, -3, 0.5, -3, 2.0, 9.5]],
      deco: [[6, 13, 1.4, 1.4, 8], [-6, 3, 1.2, 1.2, 12, 'banner'], [9, -10, 1.6, 1.6, 6], [-5, -12, 1.4, 1.4, 12.5, 'banner'], [12, 10, 1.3, 1.3, 5, 'banner']],
      route: [['active', 'umeboshi'], ['face', -1, 0], ['ice'], ['go', 'A'], ['active', 'mochi'], ['go', 'B', 0, 0, true], ['go', 'C', 0, 0, true], ['go', 'D', 1.2, 0], ['active', 'harumaki'], ['fire', 'wall0'], ['go', 'D', -1.2, 0],
        ['active', 'mochi'], ['ride', 'M1', 'PLAT', true], ['active', 'harumaki'], ['fire', 'cage']],
      after: [['use', 'gyoza', 'pw0'], ['go', 'br0', 4, 0], ['go', 'Q'], ['go', 'A'], ['active', 'umeboshi'], ['face', 1, 0], ['ice'], ['walkx', 19.5]],
    },
    // 5 · Miso (Water) — Wind bridge in, ice across the lake, thorns, Double Jump, a Wind-powered elevator; Water opens the way home
    falls: {
      cage: [-15.5, 3, 9.0, 8, 8],
      blocks: [ENTRY, ['A', 3.5, 0, 4, 4, 0.3], ['B', -2, 16.5, 4, 2.5, 0.3], ['C', -8.5, 15, 2, 2, 3.7], ['D', -13, 11.5, 2.4, 2.4, 3.7], ['WK', -6.5, 1, 13, 2, 9.0]],
      water: [[-8, 4, 5, 18]],
      movers: [['EL', -16, 9, 2.2, 2.2, 3.7, 'y', 5.3, 7, 0, true]],
      pinwheels: [['pw0', 'E', -1.2, -2.0, 'br0'], ['pw1', 'D', 0.6, 0.6, 'EL']], webs: true,
      bridges: [['br0', 18, 0, 5.5, 0, 2.2, 0.3]],
      walls: [['thorn', -2, 16.5, 2.7, 'z', 0.3], ['fire', -6, 1, 2.4, 'z', 9.0]],
      deco: [[3, 16.5, 1.8, 1.8, 8, 'falls'], [9, 10, 1.4, 1.4, 7], [-12, -9, 1.6, 1.6, 8], [4, -12, 1.4, 1.4, 6.5], [12, -8, 1.3, 1.3, 5]],
      route: [['use', 'gyoza', 'pw0'], ['go', 'A', -1.4, 1.4], ['active', 'umeboshi'], ['faceTo', 'B', 1.2, 0], ['ice'], ['go', 'B', 1.2, 0], ['active', 'harumaki'], ['fire', 'wall0'], ['go', 'B', -1.2, 0], ['active', 'mochi'], ['go', 'C', 0, 0, true], ['go', 'D'],
        ['use', 'gyoza', 'pw1'], ['ride', 'EL', 'PLAT'], ['active', 'harumaki'], ['fire', 'webs']],
      after: [['use', 'miso', 'wall1'], ['go', 'WK', 5.5, 0], ['go', 'A'], ['go', 'E']],
    },
    // 6 · Onigiri (Earth) — Water grows mushrooms and drowns shadow-fire, Wind bridge, Double Jump; Earth raises stairs home
    terraces: {
      cage: [-15.5, -4, 13.0, 6, 6],
      blocks: [ENTRY, ['A', 13.5, 0, 3, 3, 0.3], ['B', 5, 8, 2.4, 2.4, 7.5], ['C', -1, 11, 6, 2.2, 7.5], ['D', -17.5, 8, 2, 3, 7.5]],
      seeds: [['sd0', 9, 3.5, 4.0], ['sd1', -17, 2.5, 11.0]],
      walls: [['fire', -0.5, 11, 2.4, 'z', 7.5]],
      pinwheels: [['pw0', 'C', -2.2, 0.6, 'br0']], cageIce: true,
      bridges: [['br0', -4, 9.7, -16.5, 9.7, 1.8, 7.5]],
      soils: [['so0', -6, -8, 10], ['so1', 2, -11, 6.5], ['so2', 8.5, -8, 4], ['so3', 14, -4.5, 2]],
      deco: [[10, 13, 1.4, 1.4, 9], [-8, 2, 1.2, 1.2, 15, 'banner'], [-12, -14, 1.6, 1.6, 6], [16, 8, 1.3, 1.3, 4]],
      route: [['go', 'A'], ['use', 'miso', 'sd0'], ['active', 'mochi'], ['go', 'sd0', 0, 0, true], ['go', 'B', 0, 0, true], ['go', 'C', 1.4, 0], ['use', 'miso', 'wall0'], ['go', 'C', -2.2, 0], ['use', 'gyoza', 'pw0'], ['go', 'D'],
        ['use', 'miso', 'sd1'], ['active', 'mochi'], ['go', 'sd1', 0, 0, true], ['go', 'PLAT', 0, 0, true], ['active', 'harumaki'], ['fire', 'cage']],
      after: [['use', 'onigiri', 'so0'], ['active', 'mochi'], ['go', 'so0', 0, 0, true], ['use', 'onigiri', 'so1'], ['active', 'mochi'], ['go', 'so1', 0, 0, true], ['use', 'onigiri', 'so2'], ['active', 'mochi'], ['go', 'so2', 0, 0, true],
        ['use', 'onigiri', 'so3'], ['go', 'so3', 0, 0, true], ['go', 'E', 0, 0, true]],
    },
    // 7 · Tamago (Light) — a dark hollow: Earth stump, thorns, a Water mushroom, a Wind bridge; Light reveals the ghost path home
    roots: {
      cage: [-15, 5, 10.5, 8, 8], dark: true, webs: true,
      blocks: [ENTRY, ['A', 9, -11, 2.4, 2.4, 7.5], ['B', 3, -13.5, 5, 2.2, 7.5], ['K', -9.5, -12.5, 2.2, 2.2, 10.5], ['D', -15, -11.2, 2.4, 2.4, 10.5]],
      soils: [['so0', 13.5, -6, 4.0]],
      seeds: [['sd0', -3.5, -10, 10.5]],
      walls: [['thorn', 3, -13.5, 2.4, 'z', 7.5]],
      pinwheels: [['pw0', 'D', 0.7, -0.7, 'br0']],
      bridges: [['br0', -15, -10, -15, 2, 2.0, 10.5]],
      ghosts: [['G1', -6, 5, 2.4, 2.4, 9.5], ['G2', 0, 3, 2.4, 2.4, 8.0], ['G3', 6, 1, 2.4, 2.4, 6.0], ['G4', 11.5, -1, 2.4, 2.4, 3.5]],
      deco: [[6, 12, 1.4, 1.4, 9], [-4, -2, 1.2, 1.2, 14], [14, 9, 1.4, 1.4, 6]],
      route: [['use', 'onigiri', 'so0'], ['active', 'mochi'], ['go', 'so0', 0, 0, true], ['go', 'A', 0, 0, true], ['go', 'B', 1.6, 0], ['active', 'harumaki'], ['fire', 'wall0'], ['go', 'B', -1.8, 0], ['use', 'miso', 'sd0'], ['active', 'mochi'],
        ['go', 'sd0', 0, 0, true], ['go', 'K'], ['go', 'D'], ['use', 'gyoza', 'pw0'], ['go', 'PLAT'], ['active', 'harumaki'], ['fire', 'webs']],
      after: [['use', 'tamago'], ['go', 'G1'], ['go', 'G2'], ['use', 'tamago'], ['go', 'G3'], ['go', 'G4'], ['go', 'E']],
    },
    // 8 · Takoyaki (Bomb) — Light ghosts, an Earth stump, Water on shadow-fire, a Wind elevator, Fire on webs; Bomb breaks the ruined road home
    ruins: {
      cage: [-15.5, 0, 16.5, 8, 10],
      blocks: [ENTRY, ['A', -1, 13.5, 3, 3, 4.5], ['B', -11.5, 12, 4, 2.4, 11], ['RB', -6, 0, 10, 2.2, 16.5], ['S1', 3, -2, 2.2, 2.2, 13], ['S2', 8, -4, 2.2, 2.2, 9.5], ['S3', 13, -3, 2.2, 2.2, 7]],
      ghosts: [['G1', 14, 5, 2.2, 2.2, 1.5], ['G2', 9.5, 8.5, 2.2, 2.2, 3.0], ['G3', 4.5, 11, 2.2, 2.2, 4.5]],
      soils: [['so0', -6.5, 15.5, 8.0]],
      walls: [['fire', -11.5, 12, 2.6, 'z', 11], ['crack', -6, 0, 2.6, 'z', 16.5]],
      pinwheels: [['pw0', 'B', -1.5, 0.6, 'EL']],
      movers: [['EL', -15.5, 8, 2.2, 2.2, 11, 'y', 5.5, 7, 0, true]],
      webs: true,
      deco: [[12, 13, 1.4, 1.4, 8, 'banner'], [-9, -12, 1.6, 1.6, 10], [4, -14, 1.4, 1.4, 7], [16, -9, 1.3, 1.3, 4], [-3, 6, 1.2, 1.2, 21, 'banner']],
      route: [['use', 'tamago'], ['go', 'G1'], ['use', 'tamago'], ['go', 'G2'], ['go', 'G3'], ['go', 'A'], ['use', 'onigiri', 'so0'], ['active', 'mochi'], ['go', 'so0', 0, 0, true], ['go', 'B', 1.2, 0, true],
        ['use', 'miso', 'wall0'], ['go', 'B', -1.4, 0], ['use', 'gyoza', 'pw0'], ['ride', 'EL', 'PLAT'], ['active', 'harumaki'], ['fire', 'webs']],
      after: [['go', 'RB', -4, 0], ['active', 'takoyaki'], ['face', 1, 0], ['bomb'], ['go', 'RB', 4, 0], ['go', 'S1'], ['go', 'S2'], ['go', 'S3'], ['go', 'E']],
    },
    // DEBUG · The Gauntlet — one huge loop with every obstacle in the game, a sign before each, and the cage on a tower in the middle
    mega: {
      cage: [0, 0, 12, 8, 8], webs: true,
      blocks: [['E', 37.25, 0, 4.5, 5, 0.3], ['A', 31.5, 0, 3, 3, 0.8], ['B', 27.5, 3.5, 2.5, 2.5, 1.8], ['C', 27, 8.5, 3, 3, 2.6], ['D', 21.5, 19.5, 13, 3, 2.6],
        ['G', -1.5, 22.5, 3, 3, 0.8], ['H', -13, 22.5, 3, 3, 0.3], ['I', -24, 20.5, 3, 3, 0.8], ['J', -25.5, 5.5, 3, 3, 1.6], ['K1', -26, 0, 3, 3, 4.4], ['K2', -25, -6, 3, 3, 7.0],
        ['L', -24.5, -19, 3, 3, 7], ['N', -10, -19, 3, 3, 7], ['O', -3, -21, 10, 2.6, 7], ['P', 9.5, -21, 3, 3, 9], ['Q', 23, -11, 3, 10, 9],
        // [powers] the inner loop: Light → Speed → Glide → Sleepy → Decoy → Strength → Swirl → Guard → Glue → Magnet → Dive → Grapple → Glide (thermal) → Fire
        ['R2', 24, 12, 3, 3, 10.5], ['C1', 16, 12, 4, 3, 16], ['X', -19.5, -12, 3, 3, 4], ['S1', -7.5, 12, 3, 3, 7], ['S2', -10.5, 12, 3, 2.6, 7], ['S3', -13.5, 9.5, 3, 7, 7], ['S4', -13.5, -1, 2.6, 10, 7],
        ['S5', -13.5, -9, 3, 3, 4], ['Ka', -9, -9, 6, 2.4, 4], ['Kb', -2, -9, 4, 2.4, 4], ['Kc', 2.5, -9, 5, 3.2, 4], ['Kd', 16, -9, 4, 2.4, 4], ['Ke', 19.75, -9, 3.5, 3, 4],
        ['Kf', 19.75, 9, 3, 3, 5], ['D1', 7.5, -1.5, 3, 2.5, 0.6], ['U1', 7.5, -4.6, 3, 2.6, 6.5]],
      water: [[1, 14, 17, 28], [-11.3, -3.2, 18.5, 26.5]],
      deep: [[6, 18.3, 1, 9.8]],
      pads: [['p1', 12.5, 21], ['p2', 9.5, 23.2], ['p3', 6.3, 21.6], ['p4', 3.2, 23.4]],
      movers: [['M1', -18.5, 22, 2.2, 2.2, 0.8, 'x', 2.5, 6, 0], ['M2', -25, 13, 2.2, 2.2, 0.8, 'z', 3, 6.5, 0], ['M3', -17.5, -19, 2.4, 2.4, 7, 'x', 3, 6, 0, true]],
      lamps: [['C', -0.8, 0.8, 'br0']],
      bridges: [['br0', 27, 10, 27, 18, 2.0, 2.6], ['br1', -25, -7.5, -25, -17.5, 2.0, 7]],
      walls: [['thorn', 24, 19.5, 3.2, 'z', 2.6], ['ice', 18, 19.5, 3.2, 'z', 2.6], ['fire', -3, -21, 2.8, 'z', 7], ['crack', 23, -13.5, 3.2, 'x', 9]],
      pinwheels: [['pw0', 'K2', 1.0, -1.0, 'br1'], ['pw1', 'L', -1.0, -1.0, 'M3']],
      seeds: [['sd0', 5.5, -21, 8]],
      soils: [['so0', 13.5, -21, 9], ['so1', 16.8, -19.5, 9], ['so2', 20.3, -18, 9]],
      squeeze: [[23, -9, 3, 'x', 9]],
      ghosts: [['G1', 23, -2, 2.4, 2.4, 9.5], ['G2', 23.5, 2.5, 2.4, 2.4, 10], ['G3', 24, 7, 2.4, 2.4, 10.5]],
      ramps: [['RP', 22.5, 12, 18, 12, 2.6, 10.5, 16.5]],
      guardians: [['gd0', -14.3, 12, '+x', 6, 3]],
      doors: [['dr0', -13.5, -1.5, 3.4, 'x', 7]],
      plates: [['pl0', -13.5, 7.3, 'dr0']],
      slabs: [[-6.5, -7.35, 11, 0.9, 10.5], [-6.5, -10.65, 11, 0.9, 10.5], [2.5, -6.95, 5, 0.9, 10.5], [2.5, -11.05, 5, 0.9, 10.5], [16, -7.35, 4, 0.9, 10.5], [16, -10.65, 4, 0.9, 10.5], [-9, 10.05, 6, 0.9, 12]], // [playtest] south side of the sleepy lane
      sockets: [['sk0', -5, -9, 4, 2, 2.4]],
      boulders: [['bd0', -9.5, -9]],
      turntables: [['tt0', 2.5, -9, 0.5, 3.2, 4, 0, 'gate']],
      grates: [['gr0', 9.5, -9, 9, 2.6, 4, 'ember']],
      ceilings: [[11.5, -9, 13, 3.4, 6.4, 5.5]], // [playtest] y is above y0, not above the grate: 2.4 put the rock under the floor so it never blocked jumps/glides
      blades: [['bl0', 16.6, -9, 2.4, 'z', 4, 1.2]],
      carts: [['ct0', 19.75, -6.2, 19.75, 6.2, 4, 2.4, 2.4, 0]], // [playtest] parked at the near end: parked at the far end it was a glide landing pad (Glide skipped Magnet)
      curtains: [[12, 3.4, 20.4, 'z', 10]],
      rings: [['rg0', 7.5, -3.3, 8.6, 'U1']],
      thermals: [['th0', 5, -2.2, 1.3, 5.5, 13.5]],
      flytraps: [['ft0', -19.5, -12]], pendulums: [['pd0', -17.2, -14.5, 'z', 3, 2.4, 2.4]], // off-route, for the power cross-matrix test
      deco: [[8, 29, 2, 1.6, 7, 'falls']],
      signs: [
        ['E', 0.6, 1.9, 'The Gauntlet', 'Every buddy is with you: 9 in the backpack, 11 as spare cards. Open it with Y (Tab), pick a buddy, then use its power with RT (F). Read the sign before each obstacle. Fall in and you pop back onto the last safe ledge.'],
        ['A', 0.9, 1.0, 'Jumping', 'Press A (Space) to jump. Hop up the steps, one ledge at a time.'],
        ['C', 0.9, -0.9, 'Dark lamp', 'Harumaki (Fire): face the lamp and press RT. A lit lamp wakes the old bridge.'],
        ['D', 4.6, -1.0, 'Thorns and ice', 'Harumaki’s Fire burns the bramble wall, and it melts the ice wall after it too.'],
        ['D', -5.6, 1.0, 'Lily pads', 'Only the lily pads float. Jump from pad to pad, and don’t swim!'],
        ['G', 0.9, -1.0, 'Open water', 'Umeboshi (Ice): face straight across the pale water and press RT. The beam freezes a path you can walk on.'],
        ['H', 0.9, -1.0, 'Moving stones', 'Wait for the stone to drift close, hop on, ride it across, then hop off.'],
        ['J', 0.9, 1.0, 'Too tall!', 'Mochi (Double Jump): jump, then press A again in mid-air (RT also launches you).'],
        ['K2', -1.0, 1.0, 'Pinwheel', 'Gyoza (Wind): face the pinwheel and press RT. Its breeze wakes up the bridge.'],
        ['L', 1.0, 1.0, 'Sleeping stone', 'This pinwheel wakes a stone that hasn’t moved in ages. Blow on it with Gyoza (Wind).'],
        ['N', 0, 1.0, 'Shadow-fire', 'Purple fire swallows fireballs. Miso (Water) puts it out.'],
        ['O', 4.0, 1.0, 'Thirsty seed', 'Splash the glowing seed pod below with Miso (Water) and a giant mushroom grows.'],
        ['P', 0.9, 1.1, 'Soft earth', 'Onigiri (Earth): face a glowing stump and press RT to raise it into a pillar.'],
        ['Q', 1.0, -4.2, 'Cracked rocks', 'Takoyaki (Bomb): stand back a few steps, face the rocks and press RT to lob a bomb.'],
        ['Q', 1.0, -0.4, 'Narrow slot', 'Edamame (Shrink): press RT to turn tiny for a while and slip through the gap.'],
        ['Q', 1.0, 4.3, 'Ghost ledges', 'Tamago (Light): press RT to make the ghost ledges ahead solid for a while. Shine again when they flicker!'],
        ['R2', 1.0, 1.0, 'Rush ramp', 'Maki (Speed): this lime-striped ramp is too steep and slippery to walk or jump up. Face it, press RT on the ground and charge straight up.'],
        ['C1', 1.4, 1.0, 'Long drop', 'Nori (Glide): jump off toward the far ledge, then press RT (or A) in mid-air to spread the seaweed sail and float across.'],
        ['S1', 1.0, -1.0, 'Stone guardian', 'Dango (Sleepy Powder): its glare blows you back down the lane. Face it and press RT to put it to sleep for 6 seconds, then hurry past.'],
        ['S3', 1.0, -1.3, 'Spirit gate', 'Inari (Decoy): the pink gate only opens while someone stands on the lattice plate. Stand on the plate, press RT to leave a fox-fire copy there, then walk to the gate.'],
        ['S5', 0.9, 1.0, 'Boulder', 'Karaage (Strength): walk up against the boulder, face it and press RT to shove it down the corridor into its socket.'],
        ['Kb', 0.6, 0.9, 'Turning gate', 'Kamaboko (Swirl): face the pink-swirl hub and press RT. The gate turns a quarter turn.'],
        ['Kc', 1.8, 1.2, 'Ember grate', 'Tempura (Guard): the grate is red-hot and the ceiling is too low to jump. Press RT for a 5-second golden shell and walk across.'],
        ['Kd', -1.6, 0.8, 'Blade log', 'Natto (Sticky Glue): spinning blades knock you back. Shoot a glob with RT when the blades lie flat; they stay stuck for 10 seconds.'],
        ['Ke', 1.0, -1.0, 'Iron cart', 'Shumai (Magnet): face the cart at the far end of the rail and press RT to pull it here. Climb in and press RT again to ride it across.'],
        ['Kf', 1.0, 1.0, 'Deep water', 'Ebi (Dive): the navy water is far too deep to swim or freeze. Press RT at the edge to take a breath, jump in and swim under the rock wall. Jump to leap out.'],
        ['D1', 1.0, 0.9, 'Leafy ring', 'Yasai (Vine Grapple): face the leafy ring up on the cliff and press RT to get hauled up.'],
        ['U1', -1.0, 0.9, 'Warm air', 'Nori (Glide): jump into the shimmering warm air and spread the sail in mid-air. It lifts you; then glide over to the tower.'],
        ['PLAT', 2.6, -2.6, 'The last seal', 'Sticky webs wrap the cage. You already know what burns…'],
      ],
      route: [['go', 'A'], ['go', 'B'], ['go', 'C'], ['active', 'harumaki'], ['fire', 'lamp0'], ['go', 'br0', 0, 2], ['go', 'D', 5.5, 0], ['fire', 'wall0'], ['go', 'D', 0.6, 0], ['fire', 'wall1'], ['go', 'D', -5.6, 0],
        ['go', 'p1'], ['go', 'p2'], ['go', 'p3'], ['go', 'p4'], ['go', 'G'], ['active', 'umeboshi'], ['face', -1, 0], ['ice'], ['walkx', -13], ['go', 'H'], ['ride', 'M1', 'I'], ['ride', 'M2', 'J'],
        ['active', 'mochi'], ['go', 'K1', 0, 0, true], ['go', 'K2', 0, 0, true], ['use', 'gyoza', 'pw0'], ['go', 'br1', 0, -4], ['go', 'L'], ['use', 'gyoza', 'pw1'], ['ride', 'M3', 'N'],
        ['go', 'O', -4, 0], ['use', 'miso', 'wall2'], ['go', 'O', 4, 0], ['use', 'miso', 'sd0'], ['go', 'sd0'], ['go', 'P'], ['use', 'onigiri', 'so0'], ['go', 'so0'], ['use', 'onigiri', 'so1'], ['go', 'so1'], ['use', 'onigiri', 'so2'], ['go', 'so2'],
        ['use', 'takoyaki', 'wall3'], ['go', 'Q', 0, -4.6], ['go', 'Q', 0, -2.4], ['use', 'edamame'], ['go', 'Q', 0, 4.5],
        // [powers] the inner loop (verbs for the new powers are in /home/claude/test/powers/botp.py)
        ['use', 'tamago'], ['go', 'G1'], ['go', 'G2'], ['use', 'tamago'], ['go', 'G3'], ['go', 'R2'], ['rush', 'RP', 'C1'], ['glide', 'S1', 0.8, 0],
        ['use', 'dango', 'gd0'], ['go', 'S2'], ['go', 'S3', 0, -2.2], ['use', 'inari'], ['go', 'S4', 0, -4], ['go', 'S5'], ['shove', 'bd0', 1, 0], ['go', 'Ka'], ['go', 'Kb'],
        ['use', 'kamaboko', 'tt0'], ['go', 'Kc', -2.2, 1.0], ['go', 'Kc', 2.1, 1.0], ['go', 'Kc', 2.1, 0], ['use', 'tempura'], ['go', 'Kd', -1.5, 0], ['glue', 'bl0'], ['go', 'Ke', 0, 1.3],
        ['magnet', 'ct0', 'Kf'], ['go', 'Kf', -1.1, -1], ['use', 'ebi'], ['swim', 14, 4], ['swim', 8, 2.0], ['leap', 'D1'], ['use', 'veggie', 'rg0'], ['wait', 0.5], ['thermal', 'th0', 'PLAT'],
        ['active', 'harumaki'], ['fire', 'webs']],
      after: [],
    },
  };
  B.COURSES = COURSES;

  // a little wooden sign with a glowing "!" that Bento can read
  B.buildSign = (parent, x, y, z, ry) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    B.part(new T.CylinderGeometry(0.07, 0.09, 1.25, 6), 0x5a3c24, { y: 0.62, parent: g, outline: 0.02 });
    B.part(new T.BoxGeometry(1.05, 0.66, 0.1), 0xb08a58, { y: 1.22, parent: g, outline: 0.025, facet: true });
    B.part(new T.BoxGeometry(1.15, 0.08, 0.14), 0x7a5634, { y: 1.57, parent: g, outline: 0.015 });
    const c = document.createElement('canvas'); c.width = 128; c.height = 80; const x2 = c.getContext('2d');
    x2.fillStyle = '#4a3020'; for (let k = 0; k < 3; k++) x2.fillRect(22, 18 + k * 18, 70 - k * 14, 7); x2.font = 'bold 58px sans-serif'; x2.fillStyle = '#ffd060'; x2.textAlign = 'center'; x2.fillText('!', 106, 62);
    const tex = new T.CanvasTexture(c); for (const sd of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(0.98, 0.6), new T.MeshBasicMaterial({ map: tex, transparent: true })); m.position.set(0, 1.22, sd * 0.056); if (sd < 0) m.rotation.y = Math.PI; g.add(m); }
    const gl = B.glow(0xffd060, 1.1, 0.45); gl.position.set(0.38, 1.25, 0); g.add(gl);
    return { g, gl };
  };

  const webTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = 'rgba(240,240,255,.9)'; x.lineWidth = 2;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(a) * 70, 64 + Math.sin(a) * 70); x.stroke(); }
    for (let r = 10; r < 64; r += 10) { x.beginPath(); for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI * 2, rr = r + (i % 2) * 3; (i ? x.lineTo : x.moveTo).call(x, 64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } x.stroke(); }
    return new T.CanvasTexture(c);
  })();
  function beam(parent, a, b, color) {
    const len = a.distanceTo(b), m = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, len, 6, 1, true), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), V.subVectors(b, a).normalize()); parent.add(m); return m;
  }
  const DEEP = 9; // how far the chasm drops below the course
  // [powers] deep water: navy, slow heavy swell, rising bubbles; reads clearly different from the pale shallow water Ice can freeze
  let dm = null;
  const deepMat = () => dm || (dm = new T.ShaderMaterial({
    uniforms: { uT: B.shaderT, uFogC: B.fogU.c, uFogN: B.fogU.n, uFogF: B.fogU.f }, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `attribute float edge; varying float vEdge; varying vec2 vW; varying float vFog;
      void main(){ vEdge = edge; vec4 wp = modelMatrix * vec4(position,1.); vW = wp.xz; vec4 mv = viewMatrix * wp; vFog = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT; uniform vec3 uFogC; uniform float uFogN, uFogF; varying float vFog; varying float vEdge; varying vec2 vW;
      void main(){ vec2 p = vW; float n = sin(p.x*0.7 + uT*0.6)*sin(p.y*0.6 - uT*0.5) + 0.4*sin((p.x-p.y)*1.3 + uT);
        vec3 c = mix(vec3(0.02,0.05,0.16), vec3(0.06,0.14,0.32), 0.5 + 0.3*n + 0.3*(1.-vEdge));
        float b = fract(sin(dot(floor(p*3.), vec2(12.9898,78.233))) * 43758.5453); float bb = step(0.93, b) * smoothstep(0.35, 0.0, length(fract(p*3. + vec2(0., uT*0.4))-.5));
        c += bb * vec3(0.5,0.7,0.9) * 0.6;
        float foam = smoothstep(0.12, 0.0, vEdge) * (0.5 + 0.3*sin(uT*2. + p.x*4.)); c = mix(c, vec3(0.95,0.62,0.5), foam*0.55);
        gl_FragColor = vec4(c, 0.93); gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogC, smoothstep(uFogN, uFogF, vFog)); }`,
  }));

  class Puzzle {
    constructor(G, L) {
      this.G = G; this.L = L; this.W = G.world; this.kind = L.puzzle; this.spec = COURSES[this.kind]; this.t = 0; this.solved = false; this.lend = L.order === 0;
      this.y0 = L.y0; this.Rw = L.R + 1.2; this.introR = L.R + 4; this.seed = L.order * 101 + 7;
      this.c = Math.cos(L.rot); this.s = Math.sin(L.rot); this.named = {}; this.r = B.rng(this.seed);
      this.lamps = []; this.burn = []; this.movers = []; this.pads = []; this.waters = []; this.wheels = []; this.bridges = []; this.seeds = []; this.soils = []; this.ghosts = []; this.anims = [];
      // [powers] new element lists
      this.rings = []; this.grates = []; this.ceilings = []; this.guardians = []; this.traps = []; this.plates = []; this.doors = []; this.boulders = []; this.sockets = [];
      this.carts = []; this.tables = []; this.blades = []; this.pends = []; this.thermals = []; this.deeps = []; this.curtains = []; this.levers = []; this.ramps = [];
      this.root = new T.Group(); this.W.root.add(this.root);
      const S = this.spec, cg = S.cage;
      (S.water || []).forEach((w) => this.waters.push(this.poolShape(...w)));
      (S.deep || []).forEach((w) => { const d = this.poolShape(...w, 'deep'); this.waters.push(d); this.deeps.push(d); }); // [powers] Dive water
      this.carve(); this.buildRim(); this.buildCage(); this.cageMid = L.top.clone().setY(L.top.y + 0.9);
      this.waters.forEach((w) => this.buildPool(w));
      this.block('PLAT', cg[0], cg[1], cg[3], cg[4], cg[2]);
      S.blocks.forEach((b) => this.block(...b));
      (S.pads || []).forEach((p) => this.pad(...p));
      (S.movers || []).forEach((m) => this.mover(...m));
      (S.deco || []).forEach((d) => this.deco(...d));
      (S.walls || []).forEach((w, i) => this.wall('wall' + i, ...w));
      (S.bridges || []).forEach((b) => this.bridge(...b));
      (S.lamps || []).forEach(([bn, ox, oz, link], i) => this.lamp('lamp' + i, bn, ox, oz, link));
      (S.squeeze || []).forEach((q, i) => this.squeeze('sq' + i, ...q));
      this.signs = []; (S.signs || []).forEach((q) => this.sign(...q));
      (S.pinwheels || []).forEach((p) => this.pinwheel(...p));
      (S.seeds || []).forEach((s) => this.seedPod(...s));
      (S.soils || []).forEach((s) => this.soil(...s));
      (S.ghosts || []).forEach((g) => this.ghost(...g));
      // [powers] new elements (each answers to exactly one power)
      (S.slabs || []).forEach((q) => this.slab(...q));
      (S.ceilings || []).forEach((q) => this.ceiling(...q));
      (S.crawl || []).forEach((q, i) => this.squeeze('cr' + i, ...q, true));
      (S.grates || []).forEach((q) => this.grate(...q));
      (S.rings || []).forEach((q) => this.ring(...q));
      (S.doors || []).forEach((q) => this.door(...q));
      (S.plates || []).forEach((q) => this.plate(...q));
      (S.guardians || []).forEach((q) => this.guardian(...q));
      (S.flytraps || []).forEach((q) => this.flytrap(...q));
      (S.sockets || []).forEach((q) => this.socket(...q));
      (S.boulders || []).forEach((q) => this.boulder(...q));
      (S.carts || []).forEach((q) => this.cart(...q));
      (S.turntables || []).forEach((q) => this.turntable(...q));
      (S.blades || []).forEach((q) => this.blade(...q));
      (S.pendulums || []).forEach((q) => this.pendulum(...q));
      (S.thermals || []).forEach((q) => this.thermal(...q));
      (S.curtains || []).forEach((q, i) => this.curtain('cu' + i, ...q));
      (S.levers || []).forEach((q) => this.lever(...q));
      (S.ramps || []).forEach((q) => this.ramp(...q));
      if (S.cageIce) this.cageIce(); if (S.webs) this.webs();
      this.W.lights.push({ pos: L.top.clone().setY(L.top.y + 1.5), color: 0xb090ff, intensity: 14, range: 14 });
      if (S.dark) for (let k = 0; k < 24; k++) { const a = this.r() * 6.28, d = this.r.range(3, 19), w = this.at(Math.cos(a) * d, Math.sin(a) * d), f = B.glow(0xd8ff7a, 0.5, 0.8); f.position.set(w.x, this.y0 + this.r.range(1, 12), w.z); f.userData = { ph: this.r() * 6, y: f.position.y }; this.root.add(f); this.anims.push((t) => { f.position.y = f.userData.y + Math.sin(t + f.userData.ph) * 0.6; f.material.opacity = 0.4 + 0.5 * Math.max(0, Math.sin(t * 2 + f.userData.ph)); }); }
    }
    at(lx, lz) { return this.W.at(lx, lz, this.L, this.L.rot); }
    local(x, z) { const dx = x - this.L.x, dz = z - this.L.z; return { x: dx * this.c + dz * this.s, z: -dx * this.s + dz * this.c }; }
    playerLocal() { return this.local(this.G.player.pos.x, this.G.player.pos.z); }
    hazardAt(x, z) {
      const l = this.local(x, z); if (l.x * l.x + l.z * l.z > this.Rw * this.Rw) return null;
      for (const w of this.waters) if (w.inside(l.x, l.z, 0)) return w;
      return this.pit;
    }

    // ---------- the crater ----------
    poolShape(x0, x1, z0, z1, kind = 'water') {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = (x1 - x0) / 2, b = (z1 - z0) / 2, n = 6;
      const inside = (lx, lz, m) => Math.pow(Math.abs(lx - cx) / (a + m), n) + Math.pow(Math.abs(lz - cz) / (b + m), n) < 1 && lx * lx + lz * lz < (this.Rw - 0.3) * (this.Rw - 0.3);
      return { kind, y: this.y0 - 0.05, cx, cz, a, b, n, inside, x0, x1, z0, z1 };
    }
    carve() {
      const y0 = this.y0, Rw = this.Rw, deep = y0 - DEEP, rock = new T.Color(0x5a5048), dark = new T.Color(0x140f1c), teal = new T.Color(0x1e4a50), L = this.L;
      const f = (x, z, h) => { const l = this.local(x, z), r = Math.hypot(l.x, l.z); if (r > Rw + 0.8) return null;
        let d = deep; for (const w of this.waters) if (w.inside(l.x, l.z, 1.2)) d = Math.max(d, y0 - (w.kind === 'deep' ? 3.8 : 1.4));
        const t = B.smooth(B.clamp((r - (Rw - 2.6)) / 1.6, 0, 1)); return B.lerp(d, Math.min(h, y0 - 0.1), t); };
      const col = (x, z, y, c) => { const k = B.clamp((y0 - y) / DEEP, 0, 1), n = Math.sin(x * 1.7) * Math.sin(z * 1.3) * 0.08; const l = this.local(x, z);
        const wt = this.waters.find((w) => w.inside(l.x, l.z, 1.2)); if (wt && wt.kind === 'deep' && y > y0 - 5) c.setHex(0x0e1a3a); else if (wt && y > y0 - 2) c.copy(teal); else c.copy(rock).lerp(dark, Math.pow(k, 0.6)).multiplyScalar(0.92 + n); };
      this.W.sculpt(L.x, L.z, Rw + 1, f, col);
      this.pit = { kind: 'pit', y: y0 };
      // depth glow and drifting purple mist down in the chasm
      this.mist = []; for (let k = 0; k < 12; k++) { const a = this.r() * 6.28, d = Math.sqrt(this.r()) * Rw * 0.85, w = this.at(Math.cos(a) * d, Math.sin(a) * d), sp = B.glow(this.spec.dark ? 0x3a1a6a : 0x6a2ac0, 7 + this.r() * 5, 0.22); sp.position.set(w.x, deep + 2 + this.r() * 3, w.z); this.root.add(sp); this.mist.push({ sp, ph: this.r() * 6 }); }
    }
    // natural rim: rocks, tufts and roots hanging over the edge (left open at the entrance)
    buildRim() {
      const parts = [], r = this.r, R = this.Rw;
      const gap = 0.3 * 21 / this.L.R, N = Math.round(90 * this.L.R / 21);
      for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; if (Math.abs(B.angDiff(a, 0)) < gap) continue; const lx = Math.cos(a), lz = Math.sin(a);
        const s = r.range(0.4, 1.2), d = R + r.range(-0.2, 0.9), w = this.at(lx * d, lz * d), y = this.W.heightAt(w.x, w.z);
        parts.push({ geo: new T.DodecahedronGeometry(s, 0), color: r.pick([0x77736c, 0x6c6a72, 0x827d74]), m: B.M(w.x, Math.max(y, this.y0 - 0.4) + s * 0.25, w.z, r() * 3, r() * 3, 0, 1, 0.7, 1), jit: 0.1 });
        if (r() < 0.6) parts.push({ geo: new T.DodecahedronGeometry(s * 0.7, 0), color: 0x4e6e30, m: B.M(w.x, Math.max(y, this.y0 - 0.4) + s * 0.55, w.z, 0, r() * 3, 0, 1, 0.35, 1) });
        if (r() < 0.5) { const rw = this.at(lx * (R - 0.6), lz * (R - 0.6)), len = r.range(1, 3.5); parts.push({ geo: new T.ConeGeometry(0.1, len, 4), color: r() < 0.5 ? 0x5a4430 : 0x3e6a30, m: B.M(rw.x, this.y0 - 0.5 - len / 2, rw.z, Math.PI + (r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3) }); } }
      const m = B.vcMesh(B.merge(parts), 0.03); this.root.add(m);
      // a solid ring of rock along the lip so nobody can tiptoe around the edge
      for (let a = 0; a < Math.PI * 2; a += 0.045 * 21 / this.L.R) { if (Math.abs(B.angDiff(a, 0)) < gap) continue; const w = this.at(Math.cos(a) * (R - 1.2), Math.sin(a) * (R - 1.2)); this.W.addCircle(w.x, w.z, 0.9); }
    }

    // ---------- pieces ----------
    block(name, x, z, w, d, h) {
      const p = this.at(x, z), top = this.y0 + h, H = h + DEEP + 1, seed = Math.abs(Math.round(x * 13 + z * 7 + this.seed)) % 997;
      const g = new T.Group(); g.position.set(p.x, top, p.z); g.rotation.y = -this.L.rot; this.root.add(g);
      g.add(B.vcMesh(B.rockColumn(w, d, H, seed), 0.04));
      g.add(B.vcMesh(B.rockDecor(w, d, seed, { vines: h > 2.5 ? h + 3 : 0, mush: h > 4 && seed % 3 === 0, grass: name === 'PLAT' ? 0x6a944a : undefined }), 0));
      const b = this.W.addPlatform(p.x, p.z, w / 2, d / 2, -this.L.rot, top, name === 'E' ? { noWall: true, step: 1.6 } : {}); b.safe = true;
      this.named[name] = { name, x, z, w, d, h, b, g, top };
      return this.named[name];
    }
    pad(name, x, z) {
      const w = this.waters[0], top = w.y + 0.14, p = this.at(x, z), g = new T.Group(); g.position.set(p.x, top - 0.12, p.z); g.rotation.y = this.r() * 6; this.root.add(g);
      B.part(new T.CylinderGeometry(1.05, 1.0, 0.12, 14, 1, false, 0.35, Math.PI * 2 - 0.35), 0x4a9a3a, { y: 0.06, parent: g, outline: 0.025 });
      B.part(new T.CylinderGeometry(0.75, 0.75, 0.02, 14), 0x5aae46, { y: 0.13, parent: g, outline: 0 });
      for (let k = 0; k < 5; k++) B.part(new T.BoxGeometry(0.02, 0.01, 0.9), 0x3e8a32, { y: 0.135, ry: (k / 5) * Math.PI, parent: g, outline: 0 });
      if (this.pads.length % 2) for (let k = 0; k < 6; k++) B.part(new T.ConeGeometry(0.1, 0.3, 4), 0xffb8d8, { x: 0.3 + Math.cos(k) * 0.12, y: 0.25, z: 0.2 + Math.sin(k) * 0.12, rz: Math.cos(k) * 0.6, rx: Math.sin(k) * 0.6, parent: g, outline: 0.01 });
      const b = this.W.addPlatform(p.x, p.z, 0.8, 0.8, 0, top, { noWall: true, step: 1.1 }); b.safe = true;
      const o = { name, x, z, w: 1.6, d: 1.6, h: top - this.y0, b, g, base: top - 0.12, ph: this.pads.length * 1.7, top }; this.pads.push(o); this.named[name] = o;
    }
    mover(name, x, z, w, d, h, axis, amp, per, ph, idle) {
      const g = new T.Group(); this.root.add(g); const seed = (this.seed + name.length * 17) % 97;
      g.add(B.vcMesh(B.rockColumn(w, d, 0.6, seed, 0x8a8690), 0.04)); g.add(B.vcMesh(B.rockDecor(w, d, seed + 3), 0));
      B.part(new T.ConeGeometry(Math.min(w, d) * 0.4, 1.3, 6), 0x6c6a74, { y: -1.15, rx: Math.PI, parent: g, facet: true, outline: 0.03 });
      for (const sx of [-1, 1]) B.part(new T.BoxGeometry(0.08, 0.08, d * 0.7), 0x9ad8ff, { x: sx * (w / 2 + 0.04), y: -0.3, parent: g, emissive: 0x9ad8ff, ei: 1, outline: 0 });
      const rune = B.glow(0x9ad8ff, 2, 0.6); rune.position.y = -0.6; g.add(rune);
      const p = this.at(x, z), b = this.W.addPlatform(p.x, p.z, w / 2, d / 2, -this.L.rot, this.y0 + h, { noWall: true, step: 1.1 });
      const o = { name, x, z, w, d, h, axis, amp, per, ph, b, g, rune, top: this.y0 + h, mover: true, idle: !!idle, clock: 0 }; this.movers.push(o); this.named[name] = o; this.moveTo(o);
      if (idle) rune.material.opacity = 0.15;
    }
    moveTo(m) {
      const k = m.idle ? -1 : Math.sin((m.clock / m.per) * Math.PI * 2 + m.ph), lx = m.axis === 'x' ? m.x + k * m.amp : m.x, lz = m.axis === 'z' ? m.z + k * m.amp : m.z;
      const top = m.axis === 'y' ? this.y0 + m.h + (k * 0.5 + 0.5) * m.amp : this.y0 + m.h, w = this.at(lx, lz), dx = w.x - m.b.x, dz = w.z - m.b.z, dy = top - m.b.top;
      m.b.x = w.x; m.b.z = w.z; m.b.top = top; m.top = top; m.g.position.set(w.x, top, w.z); m.g.rotation.y = -this.L.rot; m.lx = lx; m.lz = lz;
      return { dx, dz, dy };
    }
    deco(x, z, w, d, h, kind) {
      const o = this.block('deco' + this.anims.length + '_' + Math.round(x), x, z, w, d, h);
      const top = o.top, p = this.at(x, z);
      if (kind === 'banner') {
        B.part(new T.CylinderGeometry(0.07, 0.09, 3.2, 6), 0x5a3c24, { x: p.x, y: top + 1.6, z: p.z, parent: this.root, outline: 0.02 });
        const cloth = new T.Mesh(new T.PlaneGeometry(1.6, 0.9, 8, 1), B.toon([0xc4382c, 0x3a7ae0, 0xf0b820, 0xff7aa8][this.anims.length % 4], { side: T.DoubleSide })); cloth.position.set(p.x, top + 2.7, p.z); cloth.geometry.translate(0.8, 0, 0); this.root.add(cloth); B.outline(cloth, 0.02);
        const base = cloth.geometry.attributes.position.array.slice(), ph = this.r() * 6;
        this.anims.push((t) => { const a = cloth.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const u = base[i * 3]; a.setZ(i, Math.sin(t * 4 + u * 3 + ph) * 0.18 * u); a.setY(i, base[i * 3 + 1] - u * 0.06); } a.needsUpdate = true; cloth.rotation.y = Math.sin(t * 0.7 + ph) * 0.5 - this.L.rot; });
      } else if (kind === 'falls' && this.waters && this.waters[0]) { // [lead] no pool, no waterfall
        const wt = this.waters[0], drop = top - wt.y + 0.1, fall = new T.Mesh(new T.PlaneGeometry(1.6, drop, 1, 8), B.fallMat()); const inward = this.at(x - Math.sign(x) * 1.0, z - Math.sign(z) * 1.0);
        fall.position.set(inward.x, top - drop / 2 + 0.05, inward.z); fall.lookAt(this.at(0, 0).x, fall.position.y, this.at(0, 0).z); this.root.add(fall);
        const foam = B.glow(0xe8f8ff, 3.2, 0.5); foam.position.set(inward.x, wt.y + 0.3, inward.z); this.root.add(foam);
        this.anims.push((t) => { foam.scale.setScalar(3 + Math.sin(t * 6) * 0.3); if (Math.random() < 0.3) B.fx.raw(false, V.set(inward.x + (Math.random() - 0.5), wt.y + 0.2, inward.z + (Math.random() - 0.5)), { color: 0xeaf6ff, size: 0.6, size1: 1.4, life: 0.7, alpha: 0.5, vy: 1.2 }); });
      } else {
        const col = this.spec.dark ? 0x7a5aff : this.r() < 0.5 ? 0x4ae0e0 : 0x9a7aff, parts = [];
        for (let j = 0; j < 4; j++) parts.push({ geo: new T.OctahedronGeometry(0.32, 0), color: col, m: B.M((this.r() - 0.5) * w * 0.6, 0.35, (this.r() - 0.5) * d * 0.6, 0, 0, (this.r() - 0.5) * 0.7, 1, 2.3, 1) });
        const m = new T.Mesh(B.merge(parts), new T.MeshToonMaterial({ vertexColors: true, gradientMap: B.ramp, emissive: col, emissiveIntensity: 0.7 })); m.position.copy(o.g.position); this.root.add(m); B.outline(m, 0.02);
        const gl = B.glow(col, 3.4, 0.5); gl.position.set(p.x, top + 0.8, p.z); this.root.add(gl); this.W.lights.push({ pos: new T.Vector3(p.x, top + 1, p.z), color: col, intensity: 10, range: 12 });
      }
    }
    buildPool(w) {
      // fan of the rounded pool shape: edge=0 on the shoreline (foam), 1 in the middle
      const N = 72, P = [], E = [], y = w.y, c = this.at(w.cx, w.cz), pts = [];
      for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); let lx = w.cx + Math.sign(ca) * Math.pow(Math.abs(ca), 2 / w.n) * w.a, lz = w.cz + Math.sign(sa) * Math.pow(Math.abs(sa), 2 / w.n) * w.b;
        const wob = 1 + Math.sin(a * 7 + w.cx) * 0.02; lx = w.cx + (lx - w.cx) * wob; lz = w.cz + (lz - w.cz) * wob; const rr = Math.hypot(lx, lz), lim = this.Rw - 0.3; if (rr > lim) { lx *= lim / rr; lz *= lim / rr; } pts.push([lx, lz]); }
      for (let i = 0; i < N; i++) { const p = this.at(...pts[i]), q = this.at(...pts[(i + 1) % N]); P.push(c.x, y, c.z, p.x, y, p.z, q.x, y, q.z); E.push(1, 0, 0); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(E, 1));
      const mesh = new T.Mesh(g, w.kind === 'deep' ? deepMat() : B.waterMat()); mesh.renderOrder = 2; this.root.add(mesh); w.mesh = mesh;
      if (w.kind === 'deep') this.dressDeep(w, pts);
      const parts = []; pts.forEach(([lx, lz], i) => { if (i % 2) return; const p = this.at(lx, lz), s = this.r.range(0.25, 0.6); parts.push({ geo: new T.DodecahedronGeometry(s, 0), color: this.r.pick([0x6c6a72, 0x77736c, 0x5e6a5a]), m: B.M(p.x, y - 0.05, p.z, this.r() * 3, this.r() * 3, 0, 1, 0.6, 1) }); });
      this.root.add(B.vcMesh(B.merge(parts), 0.02)); w.pts = pts; w.ripT = 0;
    }
    // a barrier line across a block: thorn (Fire) · ice (Fire) · fire (Water) · crack (Bomb). h=null stands on the ground
    wall(name, kind, x, z, len, axis, h) {
      const c0 = this.at(x, z), baseY = h === null ? this.W.heightAt(c0.x, c0.z) : this.y0 + h, g = new T.Group(); this.root.add(g);
      const nP = Math.ceil(len / 0.55), pts = []; for (let k = 0; k <= nP; k++) { const u = -len / 2 + (k / nP) * len; pts.push(axis === 'z' ? [x, z + u] : [x + u, z]); }
      const along = (u) => (axis === 'z' ? [x, z + u] : [x + u, z]), ry = -this.L.rot + (axis === 'z' ? 0 : Math.PI / 2), o = { name, kind, g, baseY, center: c0, fx: [] };
      if (kind === 'thorn') { const cols = [0x2e4a26, 0x3e2a4a, 0x25381e], parts = [];
        pts.forEach(([lx, lz], i) => { const w = this.at(lx + (this.r() - 0.5) * 0.4, lz), hh = 1.4 + this.r() * 1.2;
          parts.push({ geo: new T.ConeGeometry(0.24, hh, 5), color: cols[i % 3], m: B.M(w.x, baseY + hh * 0.42, w.z, (this.r() - 0.5) * 0.9, 0, (this.r() - 0.5) * 0.9) });
          if (i % 2) parts.push({ geo: new T.ConeGeometry(0.06, 0.32, 4), color: 0xc8b8d8, m: B.M(w.x, baseY + hh * 0.5, w.z, 0, this.r() * 6, Math.PI / 2) }); });
        const m = new T.Mesh(B.merge(parts), new T.MeshToonMaterial({ vertexColors: true, gradientMap: B.ramp })); B.outline(m, 0.02); g.add(m); o.mat = m.material;
      } else if (kind === 'ice') { const n = Math.max(2, Math.round(len / 2.4));
        for (let k = 0; k < n; k++) { const [lx, lz] = along(-len / 2 + ((k + 0.5) / n) * len), w = this.at(lx, lz), hh = h === null ? 3.6 + (k % 2) * 0.7 : 2.2 + (k % 2) * 0.4;
          B.part(new T.BoxGeometry(1.2, hh, len / n + 0.2, 1, 2, 1), 0, { mat: B.iceMat(), x: w.x, y: baseY + hh / 2 - 0.1, z: w.z, ry: ry + (this.r() - 0.5) * 0.15, rz: (this.r() - 0.5) * 0.08, parent: g, facet: true, outline: 0.04 });
          for (let j = 0; j < 2; j++) B.part(new T.OctahedronGeometry(0.45, 0), 0, { mat: B.iceMat(), x: w.x + (this.r() - 0.5) * 0.6, y: baseY + hh + 0.05, z: w.z + (this.r() - 0.5) * 0.6, sy: 1.7, rz: (this.r() - 0.5) * 0.5, parent: g, outline: 0.02 }); }
      } else if (kind === 'fire') {
        pts.forEach(([lx, lz], i) => { const w = this.at(lx, lz), hh = 1.5 + this.r() * 1.0, f = new T.Mesh(new T.ConeGeometry(0.32, hh, 6), new T.MeshBasicMaterial({ color: i % 2 ? 0xb04aff : 0xff4ad0, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }));
          f.position.set(w.x, baseY + hh / 2, w.z); g.add(f); const cr = new T.Mesh(new T.ConeGeometry(0.15, hh * 0.6, 5), B.basic(0xffd8f8)); cr.position.set(w.x, baseY + hh * 0.3, w.z); g.add(cr); o.fx.push({ f, cr, hh, ph: this.r() * 6, w }); });
        [0, 0.5, 1].forEach((k) => { const w = this.at(...along(-len / 2 + k * len)), gl = B.glow(0xc050ff, 3.5, 0.7); gl.position.set(w.x, baseY + 1, w.z); g.add(gl); });
        this.W.lights.push({ pos: new T.Vector3(c0.x, baseY + 1.2, c0.z), color: 0xb050ff, intensity: 16, range: 10 });
      } else if (kind === 'crack') { const parts = [], n = Math.max(2, Math.round(len / 1.3));
        for (let k = 0; k < n; k++) { const [lx, lz] = along(-len / 2 + ((k + 0.5) / n) * len), w = this.at(lx, lz), hh = 2.6 + this.r() * 0.8;
          parts.push({ geo: new T.DodecahedronGeometry(0.85, 0), color: this.r.pick([0x7a7068, 0x6e665e]), m: B.M(w.x, baseY + hh * 0.35, w.z, this.r() * 3, this.r() * 3, 0, 1, hh / 1.6, 1) });
          for (let j = 0; j < 3; j++) parts.push({ geo: new T.BoxGeometry(0.06, 0.9, 0.06), color: 0xffa040, m: B.M(w.x + (this.r() - 0.5) * 0.9, baseY + 0.6 + j * 0.7, w.z + (this.r() - 0.5) * 0.9, 0, this.r() * 3, (this.r() - 0.5) * 1.4) }); }
        const m = new T.Mesh(B.merge(parts), new T.MeshToonMaterial({ vertexColors: true, gradientMap: B.ramp, emissive: 0x3a1a08, emissiveIntensity: 0.5 })); B.outline(m, 0.03); g.add(m);
        const gl = B.glow(0xffa040, 2.6, 0.5); gl.position.set(c0.x, baseY + 1.2, c0.z); g.add(gl); o.fx.push({ gl });
      }
      o.cl = pts.map(([lx, lz]) => { const w = this.at(lx, lz); return this.W.addCircle(w.x, w.z, kind === 'thorn' ? 0.72 : 0.8); });
      const seg = (q) => { const l = this.local(q.x, q.z); return { along: axis === 'z' ? l.z - z : l.x - x, across: axis === 'z' ? l.x - x : l.z - z }; };
      o.hit = (p) => { const s = seg(p); return Math.abs(s.across) < 1.4 && Math.abs(s.along) < len / 2 + 0.5 && p.y > baseY - 1 && p.y < baseY + 4; };
      o.touch = (P) => { const s = seg(P); return Math.abs(s.across) < 2.6 && Math.abs(s.along) < len / 2 + 1 && Math.abs(P.y - baseY) < 2; };
      o.near = (P, r) => { const s = seg(P); return Math.abs(s.across) < r && Math.abs(s.along) < len / 2 + r && Math.abs(P.y - baseY) < 4; };
      this.burnable(o);
    }
    lamp(name, bn, ox, oz, link) {
      const bl = this.named[bn], p = this.at(bl.x + ox, bl.z + oz), tc = new B.Torch(this.W, p.x, p.z, this.L, bl.top); this.W.torches.push(tc); tc.updTop();
      const l = { name, tc, top: tc.top.clone(), done: false, ph: this.r() * 6, link };
      const to = link && this.named[link] ? (() => { const o = this.named[link], w = this.at(o.x, o.z); return new T.Vector3(w.x, o.top + 0.2, w.z); })() : this.cageMid;
      l.beam = beam(this.root, l.top, to, SEAL); l.wisp = B.glow(SEAL, 1.0, 0.5); l.wisp.position.copy(l.top); this.root.add(l.wisp);
      this.lamps.push(l); this.named[name] = l;
    }
    // Wind: a pinwheel on a post; a gust spins it and wakes whatever it's linked to
    pinwheel(name, bn, ox, oz, link) {
      const bl = this.named[bn], lx = bl.x + ox, lz = bl.z + oz, p = this.at(lx, lz), g = new T.Group(); g.position.set(p.x, bl.top, p.z); g.rotation.y = -this.L.rot; this.root.add(g);
      B.part(new T.CylinderGeometry(0.07, 0.1, 2.2, 6), 0x6a4a2e, { y: 1.1, parent: g, outline: 0.02 });
      const hub = new T.Group(); hub.position.set(0.12, 2.2, 0); g.add(hub);
      const cols = [0xff7aa8, 0x5ad0c0, 0xffd060, 0x9a7aff];
      for (let k = 0; k < 4; k++) { const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0.75, 0.15); sh.lineTo(0.2, 0.62); sh.lineTo(0, 0);
        const m = new T.Mesh(new T.ShapeGeometry(sh), B.toon(cols[k], { side: T.DoubleSide })); m.rotation.set(0, Math.PI / 2, (k / 4) * Math.PI * 2); hub.add(m); B.outline(m, 0.015); }
      B.part(new T.SphereGeometry(0.12, 8, 6), 0xf3e8d0, { x: 0.05, parent: hub, outline: 0.015 });
      this.W.addCircle(p.x, p.z, 0.3);
      const o = { name, lx, lz, top: new T.Vector3(p.x, bl.top + 2.2, p.z), hub, link, spin: 0, done: false }; this.wheels.push(o); this.named[name] = o;
    }
    bridge(name, x0, z0, x1, z1, width, h) {
      const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0) ? 'x' : 'z', len = Math.hypot(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, top = this.y0 + h, parts = [];
      const n = Math.round(len / 0.55); for (let k = 0; k < n; k++) { const u = -len / 2 + (k + 0.5) * (len / n); parts.push({ geo: new T.BoxGeometry(0.48, 0.12, width + (this.r() - 0.5) * 0.15), color: this.r.pick([0x8a6238, 0x7a5432, 0x96703e]), m: B.M(u, -0.06, 0, 0, (this.r() - 0.5) * 0.06, (this.r() - 0.5) * 0.04) }); }
      for (const sd of [-1, 1]) { parts.push({ geo: new T.CylinderGeometry(0.035, 0.035, len, 4), color: 0xc8a878, m: B.M(0, 0.75, sd * width / 2, 0, 0, Math.PI / 2) });
        for (let k = 0; k <= Math.round(len / 2.5); k++) parts.push({ geo: new T.CylinderGeometry(0.06, 0.07, 0.9, 5), color: 0x5a3c24, m: B.M(-len / 2 + k * (len / Math.round(len / 2.5)), 0.35, sd * width / 2, 0, 0, 0) }); }
      const g = new T.Group(), dir = ax === 'x' ? Math.sign(x1 - x0) : Math.sign(z1 - z0), s0 = this.at(x0, z0); g.position.set(s0.x, top, s0.z); this.root.add(g);
      const inner = new T.Group(); g.add(inner); const mesh = B.vcMesh(B.merge(parts), 0.025); mesh.position.x = len / 2; inner.add(mesh);
      g.rotation.y = -this.L.rot + (ax === 'x' ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? -Math.PI / 2 : Math.PI / 2)); inner.scale.x = 0.001; g.visible = false;
      const pc = this.at(cx, cz), b = this.W.addPlatform(pc.x, pc.z, ax === 'x' ? len / 2 : width / 2, ax === 'x' ? width / 2 : len / 2, -this.L.rot, top, { noWall: true, step: 0.6 }); b.off = true; b.safe = true;
      const o = { name, x: cx, z: cz, w: ax === 'x' ? len : width, d: ax === 'x' ? width : len, h, top, b, g, inner, t: -1, bridge: true }; this.bridges.push(o); this.named[name] = o;
    }
    // Water: a glowing seed pod on a little stump in the chasm; watered, it bursts into a giant mushroom
    seedPod(name, x, z, topH) {
      const p = this.at(x, z), stumpTop = this.y0 - 0.5, g = new T.Group(); g.position.set(p.x, stumpTop, p.z); this.root.add(g);
      g.add(B.vcMesh(B.rockColumn(1.4, 1.4, DEEP - 0.5, 11 + name.length, 0x7a5a3a), 0.03));
      const pod = B.part(new T.SphereGeometry(0.32, 10, 8), 0x7ad0a0, { y: 0.3, sy: 1.3, parent: g, emissive: 0x3ab080, ei: 0.8, outline: 0.02 });
      const glow = B.glow(0x7affc0, 1.8, 0.6); glow.position.y = 0.5; g.add(glow);
      const top = this.y0 + topH, cap = new T.Group(); cap.position.set(p.x, top, p.z); this.root.add(cap); const H = top - stumpTop;
      const parts = [{ geo: new T.CylinderGeometry(0.42, 0.6, H, 8), color: 0xf0e6d8, m: B.M(0, -H / 2, 0) }, { geo: new T.SphereGeometry(1.55, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), color: 0x3ab0b0, m: B.M(0, -0.25, 0, 0, 0, 0, 1, 0.55, 1) },
        { geo: new T.CylinderGeometry(1.5, 1.2, 0.25, 14), color: 0xe8f8f0, m: B.M(0, -0.32, 0) }];
      for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 0.5 + (k % 3) * 0.35; parts.push({ geo: new T.SphereGeometry(0.16, 6, 4), color: 0xc8fff0, m: B.M(Math.cos(a) * r, 0.42 - r * 0.25, Math.sin(a) * r, 0, 0, 0, 1, 0.5, 1) }); }
      const mm = new T.Mesh(B.merge(parts), new T.MeshToonMaterial({ vertexColors: true, gradientMap: B.ramp, emissive: 0x1a5a5a, emissiveIntensity: 0.6 })); B.outline(mm, 0.03); cap.add(mm); cap.scale.set(0.01, 0.01, 0.01); cap.visible = false;
      const cgl = B.glow(0x7affe0, 4, 0.5); cgl.position.y = 0.3; cap.add(cgl);
      const b = this.W.addPlatform(p.x, p.z, 1.2, 1.2, 0, top, { noWall: true, step: 0.6 }); b.off = true; b.safe = true;
      const o = { name, x, z, w: 2.4, d: 2.4, h: topH, top, b, g, cap, pod, glow, t: -1, seed: true, pos: new T.Vector3(p.x, stumpTop, p.z) }; this.seeds.push(o); this.named[name] = o;
    }
    // Earth: a soft-earth stump down in the chasm that rises into a stone pillar
    soil(name, x, z, topH) {
      const p = this.at(x, z), low = this.y0 - 0.6, g = new T.Group(); g.position.set(p.x, low, p.z); this.root.add(g); const H = topH + DEEP + 1;
      g.add(B.vcMesh(B.rockColumn(1.8, 1.8, H, 23 + name.length * 3, 0x8a6a48), 0.04)); g.add(B.vcMesh(B.rockDecor(1.8, 1.8, 41 + name.length, { grass: 0x7a5a38 }), 0));
      const runes = []; for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4, gl = B.part(new T.BoxGeometry(0.5, 0.08, 0.08), 0xffb050, { x: Math.cos(a) * 0.55, y: 0.14, z: Math.sin(a) * 0.55, ry: -a, parent: g, emissive: 0xff9a30, ei: 1, outline: 0 }); runes.push(gl); }
      const glow = B.glow(0xffb050, 2.2, 0.5); glow.position.y = 0.4; g.add(glow);
      const b = this.W.addPlatform(p.x, p.z, 0.9, 0.9, 0, low, {}); b.safe = false;
      const o = { name, x, z, w: 1.8, d: 1.8, h: topH, top: low, target: this.y0 + topH, b, g, glow, t: -1, soil: true, pos: new T.Vector3(p.x, low, p.z) }; this.soils.push(o); this.named[name] = o;
    }
    // Light: a ghost platform — faintly shimmering until light makes it solid for a while
    ghost(name, x, z, w, d, h) {
      const p = this.at(x, z), top = this.y0 + h, g = new T.Group(); g.position.set(p.x, top, p.z); g.rotation.y = -this.L.rot; this.root.add(g);
      const mat = B.ghostMat(), m = new T.Mesh(B.rockColumn(w, d, 2.6, 31 + name.length), mat); g.add(m);
      const rim = new T.Mesh(new T.BoxGeometry(w + 0.1, 0.06, d + 0.1), new T.MeshBasicMaterial({ color: 0xffe8a0, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); rim.position.y = 0.02; g.add(rim);
      const b = this.W.addPlatform(p.x, p.z, w / 2, d / 2, -this.L.rot, top, { noWall: true, step: 0.6 }); b.off = true;
      const o = { name, x, z, w, d, h, top, b, g, mat, rim, lit: 0, ghost: true, pos: new T.Vector3(p.x, top, p.z) }; this.ghosts.push(o); this.named[name] = o;
    }
    // Shrink: two tall rock slabs leaving a slot only a tiny Bento fits through
    squeeze(name, x, z, len, axis, h, crawl) {
      const baseY = this.y0 + h, gap = 0.9, seg = (len - gap) / 2 + 0.7, H = 5.6; // [powers] slabs 5.6 high: Double Jump (4.5) can't clear them
      for (const sd of [-1, 1]) { const u = sd * (gap / 2 + seg / 2), lx = axis === 'x' ? x + u : x, lz = axis === 'x' ? z : z + u, w = axis === 'x' ? seg : 0.9, d = axis === 'x' ? 0.9 : seg, p = this.at(lx, lz);
        const g = new T.Group(); g.position.set(p.x, baseY + H, p.z); g.rotation.y = -this.L.rot; this.root.add(g); g.add(B.vcMesh(B.rockColumn(w, d, H + 0.2, 57 + (sd > 0 ? 3 : 0), 0x7c7680), 0.04)); g.add(B.vcMesh(B.rockDecor(w, d, 61 + sd, { vines: 3 }), 0));
        this.W.addPlatform(p.x, p.z, w / 2, d / 2, -this.L.rot, baseY + H); }
      const c = this.at(x, z), lin = new T.Group(); lin.position.set(c.x, baseY, c.z); lin.rotation.y = -this.L.rot + (axis === 'x' ? 0 : Math.PI / 2); this.root.add(lin);
      B.part(new T.BoxGeometry(gap + 0.9, 0.3, 1.0), 0x8a8478, { y: 1.35, parent: lin, facet: true, outline: 0.02 });
      B.part(new T.BoxGeometry(gap + 1.1, 0.12, 1.1), 0x5ad0b0, { y: 1.56, parent: lin, emissive: 0x3ab8a0, ei: 0.6, outline: 0.01 });
      const gl = B.glow(0x5ad0b0, 1.6, 0.45); gl.position.y = 0.7; lin.add(gl);
      if (crawl) { B.part(new T.BoxGeometry(gap + 1.6, 4.2, 1.1), 0x7c7680, { y: 1.0 + 2.1, parent: lin, facet: true, outline: 0.03 }); lin.children[0].position.y = 0.95; lin.children[1].position.y = 1.0; } // a crawlspace: rock down to 1.0 above the floor
      // the slot itself: the side slabs only steer you, so an invisible gate fills the gap unless Bento is tiny
      const gate = this.W.addPlatform(c.x, c.z, axis === 'x' ? gap / 2 + 0.05 : 0.45, axis === 'x' ? 0.45 : gap / 2 + 0.05, -this.L.rot, baseY + H);
      (this.squeezes = this.squeezes || []).push({ gate, gl }); this.named[name] = { name, x, z, lin, gate };
    }
    // a readable sign on a block ('PLAT' is the cage plateau)
    sign(bn, ox, oz, title, text) {
      const bl = this.named[bn], lx = bl.x + ox, lz = bl.z + oz, p = this.at(lx, lz), top = bl.top ?? bl.b.top;
      const o = B.buildSign(this.root, p.x, top, p.z, -this.L.rot + Math.PI / 2); // two-sided board this.W.addCircle(p.x, p.z, 0.25);
      const sg = { title, text, pos: new T.Vector3(p.x, top, p.z), g: o.g, gl: o.gl }; this.signs.push(sg); (this.G.signs = this.G.signs || []).push(sg);
    }
    cageIce() {
      const cg = new T.Group(); cg.position.copy(this.L.top); this.root.add(cg);
      B.part(new T.BoxGeometry(2.3, 2.7, 2.3, 1, 2, 1), 0, { mat: B.iceMat(), y: 1.05, ry: 0.3, parent: cg, facet: true, outline: 0.04 });
      for (let k = 0; k < 6; k++) B.part(new T.OctahedronGeometry(0.45, 0), 0, { mat: B.iceMat(), x: Math.cos(k * 1.1) * 1.2, y: 2.4 + (k % 2) * 0.3, z: Math.sin(k * 1.1) * 1.2, sy: 1.8, rz: Math.cos(k) * 0.4, parent: cg, outline: 0.02 });
      const c = this.L.top; this.bars.forEach((b) => b.material.emissive.setHex(0x4a90c0));
      this.burnable({ name: 'cage', kind: 'ice', g: cg, solves: true, center: c, hit: (p) => Math.hypot(p.x - c.x, p.z - c.z) < 1.9 && Math.abs(p.y - c.y - 1) < 2.4, touch: (P) => Math.hypot(P.x - c.x, P.z - c.z) < 3.8 && Math.abs(P.y - c.y) < 2 });
    }
    webs() {
      const wg = new T.Group(); this.root.add(wg); const n = 9, wr = 2.4, c = this.L.top, cl = [];
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = c.x + Math.cos(a) * wr, z = c.z + Math.sin(a) * wr;
        const m = new T.Mesh(new T.PlaneGeometry(2.0, 2.8), new T.MeshBasicMaterial({ map: webTex, transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false })); m.position.set(x, c.y + 0.3, z); m.rotation.y = -a + Math.PI / 2; m.rotation.z = (Math.random() - 0.5) * 0.3; wg.add(m);
        cl.push(this.W.addCircle(x, z, 0.75)); }
      const roof = new T.Mesh(new T.CircleGeometry(2.5, 18), new T.MeshBasicMaterial({ map: webTex, transparent: true, opacity: 0.7, side: T.DoubleSide, depthWrite: false })); roof.rotation.x = -Math.PI / 2; roof.position.copy(c).setY(c.y + 1.75); wg.add(roof);
      this.burnable({ name: 'webs', kind: 'web', g: wg, cl, solves: true, center: c, hit: (p) => Math.hypot(p.x - c.x, p.z - c.z) < wr + 1 && Math.abs(p.y - c.y) < 3, touch: (P) => Math.hypot(P.x - c.x, P.z - c.z) < wr + 2.6 && Math.abs(P.y - c.y) < 2.5 });
    }
    burnable(o) { const b = Object.assign({ done: false, t: 0, cl: [] }, o); this.burn.push(b); this.named[o.name] = b; return b; }
    buildCage() {
      const g = (this.cage = new T.Group()); g.position.copy(this.L.top); this.root.add(g);
      const iron = 0x2a2236, n = 10; this.bars = [];
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, bar = B.part(new T.CylinderGeometry(0.05, 0.05, 1.75, 5), iron, { x: Math.cos(a) * 0.82, y: 0.88, z: Math.sin(a) * 0.82, parent: g, outline: 0.015, emissive: SEAL, ei: 0.25 }); bar.userData.a = a; this.bars.push(bar); }
      [0.06, 1.72].forEach((y) => B.part(new T.TorusGeometry(0.84, 0.06, 5, 20), iron, { y, rx: Math.PI / 2, parent: g, outline: 0.015, emissive: SEAL, ei: 0.25 }));
      this.roof = B.part(new T.ConeGeometry(1.0, 0.55, 10), 0x3a2a4a, { y: 2.0, parent: g, outline: 0.03, facet: true });
      this.lock = B.part(new T.OctahedronGeometry(0.2, 0), SEAL, { y: 0.9, z: 0.86, parent: g, emissive: SEAL, ei: 1, outline: 0.015 });
      this.cageGlow = B.glow(SEAL, 3.2, 0.35); this.cageGlow.position.y = 0.9; g.add(this.cageGlow);
    }

    // ======================= [powers] new interactive elements =======================
    // the top you'd stand on at local (x,z) right now (block, pad, mushroom…) or the crater floor
    topAt(x, z) { const w = this.at(x, z); return this.W.groundAt(w.x, w.z, 999); }
    // local axis unit vector -> world direction
    dirW(ux, uz) { const a = this.at(0, 0), b = this.at(ux, uz); return { x: b.x - a.x, z: b.z - a.z }; }
    pushOut(p, cx, cz, r) { const dx = p.pos.x - cx, dz = p.pos.z - cz, d = Math.hypot(dx, dz), m = r + (this.G.shrinkT > 0 ? 0.3 : 0.55); if (d < m && d > 1e-4) { p.pos.x = cx + (dx / d) * m; p.pos.z = cz + (dz / d) * m; return true; } return false; }
    cue(color, size, op = 0.6) { return B.glow(color, size, op); }

    // a sheer rock wall you can't stand on top of (jagged crest, infinitely tall collider)
    slab(x, z, w, d, h) {
      const p = this.at(x, z), top = this.y0 + h, H = h + DEEP + 1, seed = Math.abs(Math.round(x * 11 + z * 5 + this.seed)) % 997;
      const g = new T.Group(); g.position.set(p.x, top, p.z); g.rotation.y = -this.L.rot; this.root.add(g);
      g.add(B.vcMesh(B.rockColumn(w, d, H, seed, 0x76707a), 0.04));
      const parts = [], n = Math.max(2, Math.round(Math.max(w, d) / 0.55)), r = this.r;
      for (let k = 0; k < n; k++) { const u = -0.5 + (k + 0.5) / n, hh = r.range(0.6, 1.3); parts.push({ geo: new T.ConeGeometry(Math.min(w, d) * 0.45, hh, 5), color: r.pick([0x6c6872, 0x7a7680, 0x645e68]), m: B.M(w >= d ? u * w : 0, hh / 2 - 0.05, w >= d ? 0 : u * d, (r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.3) }); }
      g.add(B.vcMesh(B.merge(parts), 0.02));
      this.W.addBox(p.x, p.z, w / 2, d / 2, -this.L.rot);
    }
    // a low rock ceiling: you can't jump (or open a glider) underneath it
    ceiling(x, z, w, d, y, th = 1.2) {
      const p = this.at(x, z), under = this.y0 + y, top = under + th, g = new T.Group(); g.position.set(p.x, top, p.z); g.rotation.y = -this.L.rot; this.root.add(g);
      g.add(B.vcMesh(B.rockColumn(w, d, th, 77 + Math.round(x), 0x6c6870), 0.04)); g.add(B.vcMesh(B.rockDecor(w, d, 79 + Math.round(z), { vines: 1.2 }), 0));
      const b = this.W.addPlatform(p.x, p.z, w / 2, d / 2, -this.L.rot, top, { noWall: true, step: 0.6 }); b.safe = true; b.bot = under; this.W.boxes.push(b); // [playtest] side faces: no jumping/gliding into the rock from the side
      this.ceilings.push({ x, z, w, d, under, top, b });
    }
    ceilAt(x, z, y) { const l = this.local(x, z); let best = null; for (const c of this.ceilings) if (Math.abs(l.x - c.x) <= c.w / 2 + 0.3 && Math.abs(l.z - c.z) <= c.d / 2 + 0.3 && y < c.under - 0.2 && (best === null || c.under < best)) best = c.under; return best; }

    // GUARD · an ember grate or spike bed: standing on it sends you back unless Tempura's shell is on (i-frames don't help)
    grate(name, x, z, w, d, h, kind = 'ember') {
      const p = this.at(x, z), top = this.y0 + h, g = new T.Group(); g.position.set(p.x, top, p.z); g.rotation.y = -this.L.rot; this.root.add(g);
      g.add(B.vcMesh(B.rockColumn(w, d, h + DEEP + 1, 91 + name.length, 0x4a4246), 0.04));
      const fx = [];
      if (kind === 'spike') {
        B.part(new T.BoxGeometry(w, 0.1, d), 0x3a3438, { y: -0.03, parent: g, outline: 0 });
        const parts = []; for (let i = 0; i < Math.round(w / 0.45); i++) for (let j = 0; j < Math.round(d / 0.45); j++) parts.push({ geo: new T.ConeGeometry(0.11, 0.42, 4), color: (i + j) % 2 ? 0xb8c0c8 : 0x9aa2ac, m: B.M(-w / 2 + (i + 0.5) * (w / Math.round(w / 0.45)), 0.2, -d / 2 + (j + 0.5) * (d / Math.round(d / 0.45)), 0, (i * 7 + j) % 3) });
        const m = new T.Mesh(B.merge(parts), new T.MeshToonMaterial({ vertexColors: true, gradientMap: B.ramp, emissive: 0x402030, emissiveIntensity: 0.4 })); B.outline(m, 0.01); g.add(m);
      } else {
        const bed = new T.Mesh(new T.PlaneGeometry(w - 0.1, d - 0.1), new T.MeshBasicMaterial({ color: 0xff5a1a })); bed.rotation.x = -Math.PI / 2; bed.position.y = -0.12; g.add(bed); fx.push(bed);
        const parts = []; for (let i = 0; i <= Math.round(w / 0.35); i++) parts.push({ geo: new T.BoxGeometry(0.07, 0.1, d), color: 0x2a2226, m: B.M(-w / 2 + i * (w / Math.round(w / 0.35)), -0.02, 0) });
        for (let j = 0; j <= Math.round(d / 1.2); j++) parts.push({ geo: new T.BoxGeometry(w, 0.12, 0.09), color: 0x3a3034, m: B.M(0, -0.03, -d / 2 + j * (d / Math.max(1, Math.round(d / 1.2)))) });
        g.add(B.vcMesh(B.merge(parts), 0.012));
        const gl = B.glow(0xff6a20, Math.max(w, d) * 0.9, 0.35); gl.position.y = 0.3; g.add(gl); fx.push(gl);
      }
      // Guard cue: gold trim and two gold posts at the ends
      const rim = []; for (const sd of [-1, 1]) { rim.push({ geo: new T.BoxGeometry(w + 0.16, 0.08, 0.1), color: 0xe0a830, m: B.M(0, 0.02, sd * (d / 2 + 0.03)) }); rim.push({ geo: new T.BoxGeometry(0.1, 0.08, d + 0.16), color: 0xe0a830, m: B.M(sd * (w / 2 + 0.03), 0.02, 0) }); }
      const rm = new T.Mesh(B.merge(rim), new T.MeshToonMaterial({ vertexColors: true, gradientMap: B.ramp, emissive: 0xffb020, emissiveIntensity: 0.7 })); g.add(rm);
      const long = w >= d; for (const sd of [-1, 1]) { const px = long ? sd * (w / 2 + 0.25) : 0, pz = long ? 0 : sd * (d / 2 + 0.25); B.part(new T.CylinderGeometry(0.09, 0.11, 1.1, 6), 0x8a6a2a, { x: px, y: 0.5, z: pz, parent: g, outline: 0.015 });
        B.part(new T.OctahedronGeometry(0.16, 0), 0xffd060, { x: px, y: 1.15, z: pz, parent: g, emissive: B.CUE.guard, ei: 1, outline: 0.01 }); const cg = this.cue(B.CUE.guard, 1.1, 0.6); cg.position.set(px, 1.15, pz); g.add(cg); }
      const b = this.W.addPlatform(p.x, p.z, w / 2, d / 2, -this.L.rot, top); b.safe = false; b.grate = true;
      const o = { name, x, z, w, d, h, top, b, g, kind, fx, grate: true }; this.grates.push(o); this.named[name] = o;
    }

    // VINE GRAPPLE · a leafy hoop pinned high on a cliff; the vine hauls you onto the ledge it belongs to
    ring(name, x, z, h, land, lox = 0, loz = 0) {
      const p = this.at(x, z), y = this.y0 + h, L = this.named[land], lp = this.at(L.x + lox, L.z + loz), g = new T.Group(); g.position.set(p.x, y, p.z); this.root.add(g);
      g.rotation.y = Math.atan2(p.x - lp.x, p.z - lp.z); // the hoop faces away from its ledge
      B.part(new T.TorusGeometry(0.6, 0.09, 6, 20), 0x3a8a2a, { parent: g, outline: 0.02 });
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; B.part(new T.SphereGeometry(0.12, 6, 4), k % 2 ? 0x7ad04a : 0x5ab83a, { x: Math.cos(a) * 0.62, y: Math.sin(a) * 0.62, z: 0.04, sx: 1.6, sy: 0.6, rz: a + 0.6, parent: g, outline: 0.008 }); }
      B.part(new T.CylinderGeometry(0.06, 0.08, 1.4, 5), 0x5a3c24, { y: 0, z: -0.7, rx: Math.PI / 2, parent: g, outline: 0.015 });
      for (let k = 0; k < 4; k++) B.part(new T.BoxGeometry(0.14, 0.22, 0.04), 0x3e7a30, { x: (k - 1.5) * 0.18, y: -0.7 - k * 0.15, parent: g, rz: k * 0.4, outline: 0.005 });
      const gl = this.cue(B.CUE.grapple, 2.2, 0.5); g.add(gl);
      const o = { name, x, z, h, pos: new T.Vector3(p.x, y, p.z), land: new T.Vector3(lp.x, L.top, lp.z), landB: L.b, g, gl, pull: 0, ring: true }; this.rings.push(o); this.named[name] = o;
    }
    // [playtest] the haul flies a curve with no collision: refuse a ring whose haul would pass through anything Bento collides with (slabs, doors, gates, walls)
    haulClear(pos, r) {
      const W = this.W, c = r.pos.clone().setY(Math.max(r.pos.y, r.land.y) + 1.2), q = new T.Vector3(), rad = 0.3;
      const hitC = (o, x, z) => Math.hypot(x - o.x, z - o.z) < o.r + rad, hitB = (b, x, z, y) => { if ((b.top !== undefined && y >= b.top - 0.35) || (b.bot !== undefined && y + 1.45 <= b.bot)) return false; const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz > (b.R + rad) ** 2) return false; const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; return Math.abs(lx) < b.hx + rad && Math.abs(lz) < b.hz + rad; };
      const atLand = new Set(); { const cx = Math.floor(r.land.x / 4), cz = Math.floor(r.land.z / 4); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = W.cells.get(cx + i + ',' + (cz + j)); if (a) for (const o of a) if (hitC(o, r.land.x, r.land.z)) atLand.add(o); } for (const b of W.boxes) if (hitB(b, r.land.x, r.land.z, r.land.y + 0.05)) atLand.add(b);
        const LB = r.landB || W.boxes.concat(W.platforms || []).find((b) => b.top !== undefined && Math.abs(b.top - r.land.y) < 0.3 && (() => { const dx = r.land.x - b.x, dz = r.land.z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; return Math.abs(lx) <= b.hx + 0.05 && Math.abs(lz) <= b.hz + 0.05; })()); if (LB) { atLand.add(LB); const onLB = (x, z) => { const dx = x - LB.x, dz = z - LB.z, lx = dx * LB.c - dz * LB.s, lz = dx * LB.s + dz * LB.c; return Math.abs(lx) < LB.hx + 0.2 && Math.abs(lz) < LB.hz + 0.2; };
          for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = W.cells.get(cx + i + ',' + (cz + j)); if (a) for (const o of a) if (onLB(o.x, o.z)) atLand.add(o); } for (const b of W.boxes) if (b !== LB && onLB(b.x, b.z) && b.top !== undefined && b.top <= LB.top + 3.5) atLand.add(b); } } // whatever stands on the landing ledge (cage, webs, deco) isn't a barrier on the way there
      for (let k = 1; k < 40; k++) { const u = k / 40, w = 1 - u; q.set(w * w * pos.x + 2 * u * w * c.x + u * u * r.land.x, w * w * pos.y + 2 * u * w * c.y + u * u * r.land.y, w * w * pos.z + 2 * u * w * c.z + u * u * r.land.z);
        const cx = Math.floor(q.x / 4), cz = Math.floor(q.z / 4);
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = W.cells.get(cx + i + ',' + (cz + j)); if (a) for (const o of a) if (!o.off && !atLand.has(o) && hitC(o, q.x, q.z)) return false; }
        for (const b of W.boxes) if (!b.off && !atLand.has(b) && hitB(b, q.x, q.z, q.y)) return false; }
      return true;
    }
    grapple(pos, yaw) {
      if (this.sealed) return null; // [powers] Lantern Seals: a sealed grove ignores every power
      let best = null;
      for (const r of this.rings) { const dx = r.pos.x - pos.x, dz = r.pos.z - pos.z, d = Math.hypot(dx, dz), dy = r.pos.y - pos.y; if (d > 12 || dy < 1.5 || pos.y > r.land.y - 0.5) continue;
        const ang = Math.abs(B.angDiff(yaw, Math.atan2(dx, dz))); if (ang > 1.1 && d > 3) continue; const sc = d + ang * 3; if ((!best || sc < best.score) && this.haulClear(pos, r)) best = { ring: r, pos: r.pos, land: r.land, score: sc }; }
      return best;
    }

    // SLEEPY · a stone komainu guardian whose glowing gaze blows you back down its lane (even mid-air); only sleep stops it
    guardian(name, x, z, dir, lane = 6, width = 3, door) {
      const ang = typeof dir === 'number' ? dir : { '+x': 0, '-x': Math.PI, '+z': Math.PI / 2, '-z': -Math.PI / 2 }[dir], ux = Math.cos(ang), uz = Math.sin(ang);
      const p = this.at(x, z), top = this.topAt(x, z), dw = this.dirW(ux, uz), g = new T.Group(); g.position.set(p.x, top, p.z); g.rotation.y = Math.atan2(dw.x, dw.z); this.root.add(g);
      const st = 0x9a968e, st2 = 0x84807a, parts = [];
      parts.push({ geo: new T.BoxGeometry(1.4, 0.7, 1.4), color: 0x76726c, m: B.M(0, 0.35, 0) });
      parts.push({ geo: new T.BoxGeometry(0.9, 0.9, 1.1), color: st, m: B.M(0, 1.1, -0.1) });
      parts.push({ geo: new T.SphereGeometry(0.55, 8, 6), color: st, m: B.M(0, 1.85, 0.2) });
      for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; parts.push({ geo: new T.DodecahedronGeometry(0.2, 0), color: st2, m: B.M(Math.cos(a) * 0.5, 1.85 + Math.sin(a) * 0.5, -0.05) }); }
      for (const sd of [-1, 1]) { parts.push({ geo: new T.BoxGeometry(0.25, 0.6, 0.3), color: st2, m: B.M(sd * 0.3, 0.95, 0.42) }); parts.push({ geo: new T.ConeGeometry(0.14, 0.3, 4), color: st2, m: B.M(sd * 0.3, 2.35, 0.1) }); }
      parts.push({ geo: new T.BoxGeometry(0.5, 0.18, 0.3), color: 0x5a3a3a, m: B.M(0, 1.62, 0.62) });
      g.add(B.vcMesh(B.merge(parts), 0.035));
      const eyes = [-1, 1].map((sd) => B.part(new T.SphereGeometry(0.1, 8, 6), 0xe8d8ff, { x: sd * 0.2, y: 1.95, z: 0.7, parent: g, emissive: B.CUE.sleepy, ei: 1.2, outline: 0.01 }));
      const eg = this.cue(B.CUE.sleepy, 2.2, 0.7); eg.position.set(0, 1.95, 0.8); g.add(eg);
      // the gaze lane: a faint shimmering strip on the ground
      const strip = new T.Mesh(new T.PlaneGeometry(width, lane - 0.6), new T.MeshBasicMaterial({ color: B.CUE.sleepy, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); strip.rotation.x = -Math.PI / 2; strip.position.set(0, 0.08 - (top - top), 0.6 + (lane - 0.6) / 2); g.add(strip);
      this.W.addCircle(p.x, p.z, 0.8);
      const o = { name, x, z, ux, uz, lane, width, top, door, sleepT: 0, g, eyes, eg, strip, dw, pos: new T.Vector3(p.x, top + 1.5, p.z), guardian: true }; this.guardians.push(o); this.named[name] = o;
      if (door && this.named[door] && this.named[door].door) this.named[door].guards.push(o);
    }
    inLane(o, P) { const l = this.local(P.x, P.z), rx = l.x - o.x, rz = l.z - o.z, al = rx * o.ux + rz * o.uz, ac = -rx * o.uz + rz * o.ux; return al > 0.5 && al < o.lane && Math.abs(ac) < o.width / 2 && P.y > o.top - 1.2 && P.y < o.top + 5; }
    // SLEEPY · a snapping flytrap that bars a path; asleep it droops out of the way
    flytrap(name, x, z) {
      const p = this.at(x, z), top = this.topAt(x, z), g = new T.Group(); g.position.set(p.x, top, p.z); g.rotation.y = Math.atan2(p.x - this.at(0, 0).x, p.z - this.at(0, 0).z); this.root.add(g);
      B.part(new T.CylinderGeometry(0.12, 0.18, 1.1, 6), 0x3e7a30, { y: 0.55, parent: g, outline: 0.02 });
      for (const sd of [-1, 1]) B.part(new T.ConeGeometry(0.35, 0.9, 4), 0x4a9a3a, { x: sd * 0.4, y: 0.25, rz: sd * 1.1, sz: 0.4, parent: g, outline: 0.015 });
      const head = new T.Group(); head.position.y = 1.15; g.add(head); const jaws = [];
      for (const sd of [-1, 1]) { const j = new T.Group(); head.add(j); B.part(new T.SphereGeometry(0.55, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x5aae3a, { rx: sd > 0 ? 0 : Math.PI, sy: 0.7, parent: j, outline: 0.02 });
        B.part(new T.CircleGeometry(0.5, 12), 0xff7aa8, { rx: -Math.PI / 2 * sd, y: 0.01 * sd, parent: j, outline: 0 });
        for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; B.part(new T.ConeGeometry(0.05, 0.2, 3), 0xfff8e8, { x: Math.cos(a) * 0.5, z: Math.sin(a) * 0.5, y: 0.08 * sd, rx: sd > 0 ? 0 : Math.PI, parent: j, outline: 0 }); }
        for (let k = 0; k < 3; k++) B.part(new T.SphereGeometry(0.07, 5, 4), 0xd8c0ff, { x: (k - 1) * 0.25, y: 0.3 * sd, z: 0.2, parent: j, emissive: B.CUE.sleepy, ei: 0.8, outline: 0 }); jaws.push(j); }
      const c = this.W.addCircle(p.x, p.z, 1.0);
      const o = { name, x, z, top, g, head, jaws, c, sleepT: 0, snap: 0, pos: new T.Vector3(p.x, top + 1, p.z), trap: true }; this.traps.push(o); this.named[name] = o;
    }
    lull(pos, yaw) {
      if (this.sealed) return 0; // [powers] Lantern Seals: a sealed grove ignores every power
      let n = 0;
      for (const o of [...this.guardians, ...this.traps]) { const dx = o.pos.x - pos.x, dz = o.pos.z - pos.z, d = Math.hypot(dx, dz); if (d > 12 || Math.abs(o.pos.y - pos.y - 1) > 5) continue; if (d > 4.5 && Math.abs(B.angDiff(yaw, Math.atan2(dx, dz))) > 0.7) continue;
        o.sleepT = 6; n++; B.fx.text(o.pos.clone().setY(o.pos.y + 1.4), 'Zzz…', 'z'); B.fx.smoke(o.pos, 12, 0xe0c8ff, 1.2, 1.5, 0.5); }
      if (n) this.say('lull', 'Its eyes droop… it’s fast asleep!');
      return n;
    }

    // DECOY · a spirit gate (lattice door) held open only while every one of its spirit plates is pressed
    door(name, x, z, len, axis, h) {
      const c0 = this.at(x, z), baseY = this.y0 + h, g = new T.Group(); g.position.set(c0.x, baseY, c0.z); g.rotation.y = -this.L.rot + (axis === 'z' ? Math.PI / 2 : 0); this.root.add(g);
      for (const sd of [-1, 1]) { B.part(new T.CylinderGeometry(0.14, 0.17, 3.6, 7), 0xc4382c, { x: sd * (len / 2 + 0.1), y: 1.8, parent: g, outline: 0.02 }); B.part(new T.OctahedronGeometry(0.18, 0), 0xffd0e0, { x: sd * (len / 2 + 0.1), y: 3.75, parent: g, emissive: B.CUE.decoy, ei: 1, outline: 0.01 }); }
      B.part(new T.BoxGeometry(len + 0.9, 0.22, 0.3), 0xc4382c, { y: 3.55, parent: g, outline: 0.02 });
      const panel = new T.Group(); g.add(panel); const pm = new T.MeshBasicMaterial({ color: B.CUE.decoy, transparent: true, opacity: 0.75, blending: T.AdditiveBlending, depthWrite: false });
      for (let i = 0; i <= Math.round(len / 0.45); i++) { const m = new T.Mesh(new T.BoxGeometry(0.06, 3.2, 0.06), pm); m.position.set(-len / 2 + i * (len / Math.round(len / 0.45)), 1.7, 0); panel.add(m); }
      for (let j = 0; j < 7; j++) { const m = new T.Mesh(new T.BoxGeometry(len, 0.06, 0.06), pm); m.position.set(0, 0.25 + j * 0.48, 0); panel.add(m); }
      const fill = new T.Mesh(new T.PlaneGeometry(len, 3.2), new T.MeshBasicMaterial({ color: 0xff9ac8, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); fill.position.y = 1.7; panel.add(fill);
      const cl = []; const n = Math.ceil(len / 0.6); for (let k = 0; k <= n; k++) { const u = -len / 2 + (k / n) * len, w = this.at(axis === 'z' ? x : x + u, axis === 'z' ? z + u : z); cl.push(this.W.addCircle(w.x, w.z, 0.6)); }
      const o = { name, x, z, len, axis, baseY, g, panel, pm, cl, plates: [], guards: [], forced: false, open: false, k: 0, door: true, center: c0 }; this.doors.push(o); this.named[name] = o;
    }
    plate(name, x, z, door) {
      const p = this.at(x, z), top = this.topAt(x, z), g = new T.Group(); g.position.set(p.x, top, p.z); this.root.add(g);
      const disc = B.part(new T.CylinderGeometry(0.95, 1.0, 0.14, 16), 0x9a948a, { y: 0.05, parent: g, outline: 0.02 });
      const rimM = new T.MeshToonMaterial({ color: 0xffb8d8, gradientMap: B.ramp, emissive: B.CUE.decoy, emissiveIntensity: 0.8 });
      const rim = new T.Mesh(new T.TorusGeometry(1.0, 0.06, 4, 24), rimM); rim.rotation.x = Math.PI / 2; rim.position.y = 0.12; g.add(rim);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, m = new T.Mesh(new T.BoxGeometry(0.06, 0.04, 0.7), rimM); m.position.set(Math.cos(a) * 0.62, 0.13, Math.sin(a) * 0.62); m.rotation.y = -a; g.add(m); }
      const gl = this.cue(B.CUE.decoy, 2.4, 0.3); gl.position.y = 0.3; g.add(gl);
      const o = { name, x, z, top, g, disc, gl, door, pressed: false, pos: new T.Vector3(p.x, top, p.z), plate: true }; this.plates.push(o); this.named[name] = o;
      const d = this.named[door]; if (d && d.door) d.plates.push(o);
    }

    // STRENGTH · a socket in the floor that a shoved boulder drops into, flush (then you can walk over it)
    socket(name, x, z, h, w = 2, d = 2.4) {
      const p = this.at(x, z), top = this.y0 + h, g = new T.Group(); g.position.set(p.x, top, p.z); g.rotation.y = -this.L.rot; this.root.add(g);
      const curb = []; for (const sd of [-1, 1]) { curb.push({ geo: new T.BoxGeometry(0.22, 0.14, d + 0.4), color: 0x6a645c, m: B.M(sd * (w / 2 + 0.05), 0.03, 0) }); }
      g.add(B.vcMesh(B.merge(curb), 0.015));
      const rm = new T.MeshToonMaterial({ color: 0xffa060, gradientMap: B.ramp, emissive: B.CUE.strength, emissiveIntensity: 0.9 });
      for (const sd of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(0.06, 0.04, d), rm); m.position.set(sd * (w / 2 - 0.02), 0.11, 0); g.add(m); }
      const pit = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ color: 0x0a0608 })); pit.rotation.x = -Math.PI / 2; pit.position.y = -1.2; g.add(pit);
      const gl = this.cue(B.CUE.strength, 2.2, 0.35); gl.position.y = -0.4; g.add(gl);
      const b = this.W.addPlatform(p.x, p.z, w / 2, d / 2, -this.L.rot, top, { noWall: true, step: 0.6 }); b.off = true; b.safe = true;
      const o = { name, x, z, w, d, h, top, b, g, gl, filled: false, socket: true }; this.sockets.push(o); this.named[name] = o;
    }
    // STRENGTH · a round loose boulder: can't be climbed, only Karaage's shove rolls it (straight along the corridor)
    boulder(name, x, z, R = 1.15) {
      const base = this.topAt(x, z), p = this.at(x, z), g = new T.Group(); g.position.set(p.x, base + R, p.z); this.root.add(g);
      const geo = B.facet(new T.IcosahedronGeometry(R, 1)), pos = geo.attributes.position, cols = [], c = new T.Color(); for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); c.setHex(0x8a8278).lerp(new T.Color(0x5a7a3a), y > R * 0.55 ? 0.6 : 0).multiplyScalar(0.85 + ((i * 7) % 5) * 0.04); cols.push(c.r, c.g, c.b); }
      geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); const m = B.vcMesh(geo, 0.04); g.add(m);
      const rm = new T.MeshToonMaterial({ color: 0xffa060, gradientMap: B.ramp, emissive: B.CUE.strength, emissiveIntensity: 1 });
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4, f = new T.Group(); f.position.set(Math.cos(a) * R * 0.97, 0.1, Math.sin(a) * R * 0.97); f.lookAt(Math.cos(a) * 3, 0.1, Math.sin(a) * 3); g.add(f);
        for (let j = 0; j < 4; j++) { const q = new T.Mesh(new T.BoxGeometry(0.09, 0.22, 0.04), rm); q.position.set(-0.15 + j * 0.1, 0.1, 0); f.add(q); } const q = new T.Mesh(new T.BoxGeometry(0.34, 0.12, 0.04), rm); q.position.y = -0.06; f.add(q); }
      const gl = this.cue(B.CUE.strength, 1.6, 0.25); g.add(gl);
      const o = { name, x, z, lx: x, lz: z, R, base, g, gl, v: 0, ux: 0, uz: 0, socketed: null, pos: new T.Vector3(p.x, base, p.z), boulder: true, w: 2 * R, d: 2 * R, top: base + 2 * R }; this.boulders.push(o); this.named[name] = o;
    }
    shove(pos, yaw) {
      if (this.sealed) return false; // [powers] Lantern Seals: a sealed grove ignores every power
      for (const o of this.boulders) { if (o.socketed || o.v > 0) continue; const w = o.g.position, dx = w.x - pos.x, dz = w.z - pos.z, d = Math.hypot(dx, dz);
        if (d > o.R + 0.55 + 1.1 || Math.abs(o.base - pos.y) > 1.5 || Math.abs(B.angDiff(yaw, Math.atan2(dx, dz))) > 1.0) continue;
        const pl = this.local(pos.x, pos.z), lx = o.lx - pl.x, lz = o.lz - pl.z; if (Math.abs(lx) > Math.abs(lz)) { o.ux = Math.sign(lx); o.uz = 0; } else { o.ux = 0; o.uz = Math.sign(lz); }
        o.v = 7; B.fx.burst(V.set(w.x, o.base + 0.4, w.z), 0xff9a50, 18, 4, 0.3, 0.5); B.fx.smoke(V, 10, 0x8a7a64, 1, 1.5, 0.5); this.say('shove', 'Hnngh… it rolls!'); return true; }
      return false;
    }

    // MAGNET · an iron cart on a straight rail: pulled to your end, or sent to the far end while you ride it
    cart(name, x0, z0, x1, z1, h, w = 2.4, d = 2.4, at = 0) {
      const top = this.y0 + h, len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, ra = Math.atan2(uz, ux), a0 = this.at(x0, z0);
      // rails: two iron bars on sleepers, held by stone posts at both ends; glowing magnet caps
      const rg = new T.Group(); rg.position.set(a0.x, top - 0.55, a0.z); rg.rotation.y = -this.L.rot - ra; this.root.add(rg); const parts = [];
      for (const sd of [-1, 1]) parts.push({ geo: new T.BoxGeometry(len + 2.6, 0.12, 0.12), color: 0x5a646e, m: B.M(len / 2, 0, sd * 0.7) });
      for (let k = 0; k <= Math.round((len + 2.4) / 1.1); k++) parts.push({ geo: new T.BoxGeometry(0.22, 0.1, 1.9), color: 0x6a4a2e, m: B.M(-1.2 + k * 1.1, -0.1, 0) });
      rg.add(B.vcMesh(B.merge(parts), 0.012));
      for (const e of [-1.3, len + 1.3]) { B.part(new T.CylinderGeometry(0.25, 0.3, 1.0, 6), 0x7a7680, { x: e, y: 0.1, parent: rg, facet: true, outline: 0.02 }); B.part(new T.SphereGeometry(0.2, 8, 6), 0xd0e8ff, { x: e, y: 0.7, parent: rg, emissive: B.CUE.magnet, ei: 1, outline: 0.01 }); const cg = this.cue(B.CUE.magnet, 1.4, 0.6); cg.position.set(e, 0.7, 0); rg.add(cg); }
      const g = new T.Group(); this.root.add(g); const tub = [];
      tub.push({ geo: new T.BoxGeometry(w, 0.5, d), color: 0x6a7480, m: B.M(0, -0.3, 0) });
      for (const sd of [-1, 1]) { tub.push({ geo: new T.BoxGeometry(w + 0.1, 0.12, 0.12), color: 0x4a525c, m: B.M(0, -0.04, sd * d / 2) }); tub.push({ geo: new T.BoxGeometry(0.12, 0.12, d + 0.1), color: 0x4a525c, m: B.M(sd * w / 2, -0.04, 0) }); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) tub.push({ geo: new T.CylinderGeometry(0.2, 0.2, 0.12, 10), color: 0x3a3e44, m: B.M(sx * w * 0.32, -0.6, sz * 0.72, Math.PI / 2, 0, 0) });
      for (let k = 0; k < 8; k++) tub.push({ geo: new T.SphereGeometry(0.04, 4, 3), color: 0xc8d0d8, m: B.M(-w / 2 + 0.2 + (k % 4) * (w - 0.4) / 3, -0.3, (k < 4 ? 1 : -1) * (d / 2 + 0.01)) });
      g.add(B.vcMesh(B.merge(tub), 0.025)); const gl = this.cue(B.CUE.magnet, 1.8, 0.3); gl.position.y = -0.3; g.add(gl);
      const b = this.W.addPlatform(a0.x, a0.z, w / 2, d / 2, -this.L.rot, top, { noWall: true, step: 1.1 }); b.safe = false;
      const o = { name, x0, z0, x1, z1, len, ux, uz, h, w, d, top, u: at, target: at, b, g, gl, cart: true }; this.carts.push(o); this.named[name] = o; this.placeCart(o);
    }
    placeCart(o) { const lx = o.x0 + (o.x1 - o.x0) * o.u, lz = o.z0 + (o.z1 - o.z0) * o.u, w = this.at(lx, lz), dx = w.x - o.b.x, dz = w.z - o.b.z; o.b.x = w.x; o.b.z = w.z; o.g.position.set(w.x, o.top, w.z); o.g.rotation.y = -this.L.rot; o.lx = lx; o.lz = lz; o.x = lx; o.z = lz; o.pos = new T.Vector3(w.x, o.top, w.z); return { dx, dz }; }
    magnet(pos, yaw) {
      if (this.sealed) return null; // [powers] Lantern Seals: a sealed grove ignores every power
      const p = this.G.player;
      for (const o of this.carts) if (p.onGround && p.plat === o.b) { o.target = o.u < 0.5 ? 1 : 0; return o.pos.clone(); }
      let best = null, bd = 1e9;
      for (const o of this.carts) { const dx = o.pos.x - pos.x, dz = o.pos.z - pos.z, d = Math.hypot(dx, dz); if (d > 14 || Math.abs(o.top - pos.y) > 6) continue; if (d > 4 && Math.abs(B.angDiff(yaw, Math.atan2(dx, dz))) > 0.9) continue; if (d < bd) { bd = d; best = o; } }
      if (!best) return null; const A = this.at(best.x0, best.z0), Bp = this.at(best.x1, best.z1); best.target = Math.hypot(A.x - pos.x, A.z - pos.z) < Math.hypot(Bp.x - pos.x, Bp.z - pos.z) ? 0 : 1; return best.pos.clone();
    }

    // SWIRL · a turntable on a pink-swirl hub; each Swirl cast turns it a quarter turn clockwise (span bridge, stair block or gate leaf)
    turntable(name, x, z, w, d, h, q = 0, kind = 'span') {
      const p = this.at(x, z), top = this.y0 + h, g = new T.Group(); g.position.set(p.x, top, p.z); this.root.add(g); const sg = new T.Group(); g.add(sg);
      const gateH = 6;
      if (kind === 'span') { const parts = []; const n = Math.max(2, Math.round(w / 0.5)); for (let k = 0; k < n; k++) parts.push({ geo: new T.BoxGeometry(w / n - 0.04, 0.2, d), color: this.r.pick([0x8a6238, 0x7a5432, 0x96703e]), m: B.M(-w / 2 + (k + 0.5) * (w / n), -0.1, 0) }); for (const sd of [-1, 1]) parts.push({ geo: new T.BoxGeometry(w, 0.12, 0.14), color: 0xff6ab8, m: B.M(0, 0.02, sd * (d / 2 - 0.07)) }); sg.add(B.vcMesh(B.merge(parts), 0.02)); { const m = B.vcMesh(B.rockColumn(1.3, 1.3, DEEP + h, 5, 0x7a7680), 0.03); m.position.y = -0.2; g.add(m); } }
      else if (kind === 'block') { sg.add(B.vcMesh(B.rockColumn(w, d, h + DEEP + 1, 13 + name.length), 0.04)); sg.add(B.vcMesh(B.rockDecor(w, d, 17 + name.length), 0)); }
      else { { const m = B.vcMesh(B.rockColumn(w, d, gateH, 19 + name.length, 0x8a7a6a), 0.04); m.position.y = gateH; sg.add(m); } for (const sd of [-1, 1]) B.part(new T.BoxGeometry(Math.max(0.1, w - 0.2), gateH * 0.8, 0.04), 0xff6ab8, { y: gateH / 2, z: sd * (d / 2 + 0.02), parent: sg, emissive: B.CUE.swirl, ei: 0.5, outline: 0 }); }
      // the pink swirl hub
      const c = document.createElement('canvas'); c.width = c.height = 64; const x2 = c.getContext('2d'); x2.fillStyle = '#fff6f4'; x2.beginPath(); x2.arc(32, 32, 31, 0, 7); x2.fill(); x2.strokeStyle = '#ff4aa0'; x2.lineWidth = 6; x2.beginPath(); for (let a = 0; a < 14; a += 0.1) { const r = 2 + a * 1.9; (a ? x2.lineTo : x2.moveTo).call(x2, 32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x2.stroke();
      const hub = new T.Mesh(new T.CircleGeometry(0.62, 24), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c) })); hub.rotation.x = -Math.PI / 2; hub.position.y = (kind === 'gate' ? gateH : 0) + 0.04; sg.add(hub);
      const gl = this.cue(B.CUE.swirl, 2.2, 0.45); gl.position.y = (kind === 'gate' ? gateH : 0) + 0.4; g.add(gl);
      const ang = -this.L.rot - q * Math.PI / 2; sg.rotation.y = ang;
      const b = this.W.addPlatform(p.x, p.z, w / 2, d / 2, ang, top + (kind === 'gate' ? gateH : 0), kind === 'span' ? { noWall: true, step: 0.6 } : {}); b.safe = kind !== 'gate';
      const o = { name, x, z, w: kind === 'gate' ? 1 : w, d: kind === 'gate' ? 1 : d, h, top, q, qv: q, b, g, sg, kind, gl, pos: new T.Vector3(p.x, top, p.z), table: true }; this.tables.push(o); this.named[name] = o;
    }
    swirl(pos, yaw) {
      if (this.sealed) return null; // [powers] Lantern Seals: a sealed grove ignores every power
      let best = null, bd = 1e9;
      for (const o of this.tables) { const dx = o.pos.x - pos.x, dz = o.pos.z - pos.z, d = Math.hypot(dx, dz); if (d > 8 || Math.abs(o.top - pos.y) > 6 || o.qv !== o.q) continue; if (d > 3 && Math.abs(B.angDiff(yaw, Math.atan2(dx, dz))) > 1.0) continue; if (d < bd) { bd = d; best = o; } }
      if (!best) return null; best.q += 1; B.audio.play('wave'); this.say('swirl', 'Grrrind… it turns!'); return best.pos.clone().setY(best.top + 0.5);
    }

    // STICKY GLUE · a spinning blade log across a path: spinning, it knocks you back; glued, it stops where it was hit
    blade(name, x, z, len, axis, h, period = 1.2) {
      const baseY = this.y0 + h, p = this.at(x, z), g = new T.Group(); g.position.set(p.x, baseY + 0.5, p.z); g.rotation.y = -this.L.rot + (axis === 'z' ? Math.PI / 2 : 0); this.root.add(g);
      B.part(new T.CylinderGeometry(0.28, 0.28, len, 10), 0x6a4a2e, { rz: Math.PI / 2, parent: g, outline: 0.025 });
      for (const sd of [-1, 1]) { B.part(new T.BoxGeometry(0.4, 1.2, 0.5), 0x7a7680, { x: sd * (len / 2 + 0.2), y: -0.1, parent: g, facet: true, outline: 0.02 }); B.part(new T.CylinderGeometry(0.2, 0.2, 0.12, 10), 0xffd070, { x: sd * (len / 2 + 0.03), rz: Math.PI / 2, parent: g, emissive: B.CUE.glue, ei: 1, outline: 0.01 }); }
      const spin = new T.Group(); g.add(spin);
      for (const sd of [-1, 1]) { B.part(new T.BoxGeometry(len * 0.92, 1.25, 0.08), 0x9aa2ac, { y: sd * 0.72, parent: spin, outline: 0.015 }); B.part(new T.BoxGeometry(len * 0.92, 0.08, 0.1), 0xffc850, { y: sd * 1.33, parent: spin, emissive: B.CUE.glue, ei: 0.6, outline: 0 }); }
      const glob = B.part(new T.SphereGeometry(0.35, 8, 6), 0xf0c050, { parent: g, emissive: 0xc08020, ei: 0.5, outline: 0.01 }); glob.visible = false;
      const o = { name, x, z, len, axis, h, baseY, period, ang: 0.3, pinT: 0, g, spin, glob, pos: new T.Vector3(p.x, baseY + 0.8, p.z), machine: true, blade: true }; this.blades.push(o); this.named[name] = o;
    }
    bladeBlocks(o) { return Math.abs(Math.sin(o.ang)) > 0.64; } // a blade standing roughly upright bars the way
    // STICKY GLUE · a heavy weight swinging across a gap: glued, its flat top becomes a stepping stone
    pendulum(name, x, z, axis, h, amp = 2.6, period = 2.4, ph = 0) {
      const top = this.y0 + h, piv = top + 5.5, p = this.at(x, z), g = new T.Group(); this.root.add(g);
      const beam = new T.Group(); beam.position.set(p.x, piv, p.z); beam.rotation.y = -this.L.rot + (axis === 'z' ? -Math.PI / 2 : 0); this.root.add(beam);
      B.part(new T.BoxGeometry(0.5, 0.5, 0.5), 0x5a4a3a, { parent: beam, outline: 0.02 }); B.part(new T.SphereGeometry(0.18, 8, 6), 0xffd070, { z: 0.3, parent: beam, emissive: B.CUE.glue, ei: 1, outline: 0.01 });
      const arm = new T.Group(); beam.add(arm); B.part(new T.CylinderGeometry(0.06, 0.06, 5.2, 5), 0x3a3a40, { y: -2.6, parent: arm, outline: 0.012 });
      const bob = new T.Group(); bob.position.y = -5.5; arm.add(bob); bob.add(B.vcMesh(B.rockColumn(2.2, 2.2, 0.8, 41, 0x8a8478), 0.03)); bob.add(B.vcMesh(B.rockDecor(2.2, 2.2, 43), 0));
      for (let k = 0; k < 4; k++) B.part(new T.SphereGeometry(0.08, 5, 4), 0xffd070, { x: (k % 2 ? 1 : -1) * 0.9, y: -0.4, z: (k < 2 ? 1 : -1) * 1.11, parent: bob, emissive: B.CUE.glue, ei: 1, outline: 0 });
      const glob = B.part(new T.SphereGeometry(0.4, 8, 6), 0xf0c050, { y: -0.4, z: 1.1, parent: bob, emissive: 0xc08020, ei: 0.5, outline: 0.01 }); glob.visible = false;
      const b = this.W.addPlatform(p.x, p.z, 1.1, 1.1, -this.L.rot, top, { noWall: true, step: 0.6 }); b.off = true; b.safe = false;
      const o = { name, x, z, axis, h, amp, period, ph, clock: 0, pinT: 0, top, piv, b, beam, arm, bob, glob, w: 2.2, d: 2.2, lx: x, lz: z, pos: new T.Vector3(p.x, top, p.z), machine: true, pend: true }; this.pends.push(o); this.named[name] = o;
    }

    // GLIDE · a column of warm rising air over a vent: lifts you only while you glide
    thermal(name, x, z, r = 1.4, base = 0, top = 8) {
      const p = this.at(x, z), y0 = this.y0 + base, y1 = this.y0 + top, g = new T.Group(); g.position.set(p.x, y0, p.z); this.root.add(g);
      { const m = B.vcMesh(B.rockColumn(1.6, 1.6, base + DEEP, 61, 0x6c6470), 0.03); m.position.y = -0.7; g.add(m); }
      const vent = B.part(new T.TorusGeometry(0.75, 0.12, 6, 18), 0x5a5a5a, { y: -0.6, rx: Math.PI / 2, parent: g, outline: 0.015 }); B.part(new T.CircleGeometry(0.7, 16), 0xffb070, { y: -0.58, rx: -Math.PI / 2, parent: g, emissive: 0xff8a40, ei: 1, outline: 0 });
      const ring = B.part(new T.TorusGeometry(0.95, 0.05, 4, 24), 0x9affd0, { y: -0.5, rx: Math.PI / 2, parent: g, emissive: B.CUE.glide, ei: 1, outline: 0 });
      const col = new T.Mesh(new T.CylinderGeometry(r, r * 0.8, y1 - y0, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: 0.07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); col.position.y = (y1 - y0) / 2; g.add(col);
      const gl = this.cue(B.CUE.glide, 2.6, 0.5); gl.position.y = -0.3; g.add(gl);
      const o = { name, x, z, r, base: y0, top: y1, g, col, vent, ring, pos: new T.Vector3(p.x, y0, p.z), thermal: true }; this.thermals.push(o); this.named[name] = o;
    }
    thermalAt(P) { if (this.sealed) return null;  for (const o of this.thermals) if (Math.hypot(P.x - o.pos.x, P.z - o.pos.z) < o.r && P.y > o.base - 0.6 && P.y < o.top + 2) return o; return null; }

    // DIVE · deep navy water: kelp, bubbles and coral at the shore. Ice can't freeze it; only Dive swims it
    dressDeep(w, pts) {
      const parts = [];
      pts.forEach(([lx, lz], i) => { if (i % 6) return; const k = 0.82, q = this.at(w.cx + (lx - w.cx) * k, w.cz + (lz - w.cz) * k), hh = this.r.range(1.2, 2.6); parts.push({ geo: new T.ConeGeometry(0.12, hh, 4), color: i % 12 ? 0x2a6a3a : 0x3a7a3a, m: B.M(q.x, w.y - hh / 2 - 0.05, q.z, (this.r() - 0.5) * 0.3, 0, (this.r() - 0.5) * 0.3) }); });
      if (parts.length) this.root.add(B.vcMesh(B.merge(parts), 0));
      pts.forEach(([lx, lz], i) => { if (i % 9 !== 4) return; const q = this.at(lx, lz), f = new T.Group(); f.position.set(q.x, w.y + 0.05, q.z); this.root.add(f);
        for (let k = 0; k < 3; k++) B.part(new T.ConeGeometry(0.07, 0.5, 4), 0xff8a6a, { x: (k - 1) * 0.12, y: 0.22, rz: (k - 1) * 0.5, parent: f, emissive: B.CUE.dive, ei: 0.6, outline: 0.008 }); });
      w.bub = 0;
    }
    deepAt(x, z) { const l = this.local(x, z); for (const w of this.deeps) if (w.inside(l.x, l.z, 0)) return w; return null; }
    deepNear(P, r) { if (this.sealed) return false;  const l = this.local(P.x, P.z); return this.deeps.some((w) => w.inside(l.x, l.z, r) && Math.abs(P.y - w.y) < 6); }
    shallowNear(P, r) { const l = this.local(P.x, P.z); return this.waters.some((w) => w.kind === 'water' && w.inside(l.x, l.z, r) && Math.abs(P.y - w.y) < 6); }
    // DIVE · a rock wall standing in deep water that stops short of the pool floor: the only way past is underneath
    curtain(name, x, z, len, axis, top = 10, th = 1.0) {
      const p = this.at(x, z), yT = this.y0 + top, yB = this.y0 - 0.65, g = new T.Group(); g.position.set(p.x, yT, p.z); g.rotation.y = -this.L.rot; this.root.add(g);
      const w = axis === 'x' ? len : th, d = axis === 'x' ? th : len;
      g.add(B.vcMesh(B.rockColumn(w, d, yT - yB, 71 + name.length, 0x6a6672), 0.04)); g.add(B.vcMesh(B.rockDecor(w, d, 73, { vines: 3 }), 0));
      for (const sd of [-1, 1]) { const q = this.at(axis === 'x' ? x : x + sd * (th / 2 + 0.05), axis === 'x' ? z + sd * (th / 2 + 0.05) : z), cg = this.cue(B.CUE.dive, 2.4, 0.45); cg.position.set(q.x, this.y0 - 0.35, q.z); this.root.add(cg); }
      const o = { name, x, z, w, d, yT, yB, g, curtain: true }; this.curtains.push(o); this.named[name] = o;
    }
    // DIVE · a sunken lever on the floor of deep water; swim up to it to pull it
    lever(name, x, z, link) {
      const p = this.at(x, z), y = this.y0 - 3.7, g = new T.Group(); g.position.set(p.x, y, p.z); this.root.add(g);
      B.part(new T.CylinderGeometry(0.5, 0.6, 0.3, 8), 0x6a6460, { y: 0.15, parent: g, outline: 0.02 }); const arm = new T.Group(); arm.position.y = 0.3; arm.rotation.z = 0.6; g.add(arm);
      B.part(new T.CylinderGeometry(0.06, 0.06, 1.2, 5), 0x8a8a90, { y: 0.6, parent: arm, outline: 0.01 }); B.part(new T.SphereGeometry(0.16, 8, 6), 0xff8a6a, { y: 1.2, parent: arm, emissive: B.CUE.dive, ei: 1, outline: 0.01 });
      const gl = this.cue(B.CUE.dive, 2, 0.6); gl.position.y = 1.4; g.add(gl);
      const o = { name, x, z, link, g, arm, gl, done: false, pos: new T.Vector3(p.x, y, p.z), lever: true }; this.levers.push(o); this.named[name] = o;
    }

    // SPEED · a steep wasabi-striped rush ramp: you slide back down it unless Wasabi Rush is on
    ramp(name, x0, z0, x1, z1, w, h0, h1) {
      const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, y0 = this.y0 + h0, y1 = this.y0 + h1, a = this.at(x0, z0), b2 = this.at(x1, z1);
      const g = new T.Group(); g.position.set((a.x + b2.x) / 2, (y0 + y1) / 2, (a.z + b2.z) / 2); g.rotation.y = -this.L.rot - Math.atan2(uz, ux); this.root.add(g);
      const pitch = Math.atan2(y1 - y0, len), sl = Math.hypot(len, y1 - y0), slab = new T.Group(); slab.rotation.z = pitch; g.add(slab);
      slab.add(B.vcMesh(B.rockColumn(sl, w, 0.9, 83, 0x7a7a6a), 0.04));
      const sm = new T.MeshToonMaterial({ color: 0xd0f060, gradientMap: B.ramp, emissive: B.CUE.speed, emissiveIntensity: 0.7 });
      for (let k = 0; k < Math.floor(sl / 0.9); k++) for (const sd of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(0.16, 0.05, w * 0.5), sm); m.position.set(-sl / 2 + 0.5 + k * 0.9 + 0.12, 0.03, sd * w * 0.22); m.rotation.y = sd * 0.6; slab.add(m); }
      // a rock wedge underneath
      const H = Math.max(y0, y1) - (this.y0 - DEEP); { const m = B.vcMesh(B.rockColumn(len * 0.6, w * 0.9, H, 85, 0x6c6870), 0.03); m.position.set(len * 0.2, (y1 - y0) / 2 - 0.5, 0); g.add(m); }
      const b = { safe: false, ramp: true, top: y1 };
      const o = { name, x0, z0, x1, z1, w, y0, y1, len, ux, uz, b, g, x: (x0 + x1) / 2, z: (z0 + z1) / 2, d: w, top: y1, dw: this.dirW(-ux, -uz), ramp: true }; this.ramps.push(o); this.named[name] = o;
    }
    rampAt(x, z, y) {
      if (this.sealed) return null; // [powers] Lantern Seals: a sealed grove ignores every power
      const l = this.local(x, z); let best = null;
      for (const o of this.ramps) { const rx = l.x - o.x0, rz = l.z - o.z0, t = (rx * o.ux + rz * o.uz) / o.len, s = -rx * o.uz + rz * o.ux; if (t < 0 || t > 1 || Math.abs(s) > o.w / 2) continue;
        const ry = B.lerp(o.y0, o.y1, t); if (y < ry - 1.6) continue; if (!best || ry > best.y) best = { y: ry, dx: o.dw.x, dz: o.dw.z, b: o.b, o }; }
      return best;
    }
    // ======================= [powers] END new elements =======================

    // ---------- story lines (hints only, never instructions) ----------
    intro() {
      return ({
        lamps: [['buddy', 'Bento!! Way back here! The Shades locked me in this cage!'], ['bento', 'Harumaki! Hang on, I’m coming!'], ['buddy', 'It’s so dark… Shades just can’t stand a warm glow, you know.'], ['buddy', 'I can’t get out… but maybe my spark can still reach you through the bars.']],
        pond: [['buddy', 'Mmmf… B-Bento? Is that y-you out there?'], ['bento', 'Umeboshi?! You’re frozen solid!'], ['buddy', 'The Shades f-froze everything… the door, the c-cage… my t-toes…'], ['buddy', 'Wh-whatever you do… don’t go for a swim. Only the lily pads float.']],
        ravine: [['buddy', 'Bento! Over here! …Well, way over THERE. Past the water. And the thorns. And the big hole.'], ['bento', 'Mochi! How did you even get up there?!'], ['buddy', 'The Shades carried me up, then wrapped me up like a little snack. Rude!'], ['buddy', 'Some of these stones like to wander… even up and down. Timing is everything, hehe.']],
        spires: [['buddy', 'Bentooo! Up here, on top of the windy one!'], ['bento', 'Gyoza! Those spires are so tall…'], ['buddy', 'Tall is just a lot of short stacked up! Somebody bouncy could manage it.'], ['buddy', 'And mind the prickly bits. They hate a little heat.']],
        falls: [['buddy', 'Bento! Can you hear me over the waterfall?!'], ['bento', 'Miso! I’m coming — somehow!'], ['buddy', 'The old folks built this place to run on breezes. Everything here loves a good gust.'], ['buddy', 'Oh, and that lake gets awfully chilly. Brrr.']],
        terraces: [['buddy', 'Bento! The fire up here is the wrong colour… and it won’t go out!'], ['bento', 'Onigiri! Purple fire?!'], ['buddy', 'Those little sprouts look so thirsty. Everything here is thirsty!'], ['buddy', 'Please hurry — rice balls don’t do well in the heat!']],
        roots: [['buddy', 'B-Bento…? It’s so dark down here… I can’t even see my own shine.'], ['bento', 'Tamago! Keep talking, I’ll follow your voice!'], ['buddy', 'There’s soft earth around here… the roots keep whispering to grow.'], ['buddy', 'Some paths only show themselves to those who bring light, they say.']],
        mega: [['buddy', 'Bento! Welcome to the Gauntlet — every obstacle in the forest, all in one big loop!'], ['bento', 'Maki?! And everyone’s already in my backpack!'], ['buddy', 'Read the signs as you go. Make it all the way round, then come find me on the tower in the middle!']],
        ruins: [['buddy', 'Bento! Up on the old road! The really, really high one!'], ['bento', 'Takoyaki! How do I even get up there?'], ['buddy', 'The road home is all cracked and blocked… if only something went BOOM.'], ['buddy', 'But first! The way in only appears when it’s bright. Spooky, right?']],
      })[this.kind];
    }
    outro() {
      return ({
        pond: [['Umeboshi', 'Brrr! Thank you, Bento! Ice is MY thing — brr-illiant, right?'], ['Umeboshi', 'Hmm… that water down the middle sure looks straight. I bet I could freeze us a path right back to the door!']],
        ravine: [['Mochi', 'Boing! Thanks, Bento! Those tall pillars out front? With me, they’re just stepping stones!']],
        spires: [['Gyoza', 'Whoosh! Thanks, Bento! See that pinwheel? I bet it’s just waiting for a good puff.']],
        falls: [['Miso', 'Ahh, warm again! Thank you, Bento! That purple fire on the walkway won’t stand a splash.']],
        terraces: [['Onigiri', 'Phew, thank you, Bento! Feel that soft earth down there? I can make it stand up tall!']],
        roots: [['Tamago', 'Light! Glorious light! Thank you, Bento! Watch — paths love to appear when I shine.']],
        ruins: [['Takoyaki', 'Sizzle! Thanks, Bento! That cracked wall on the old road? Leave it to me — BOOM!']],
      })[this.kind] || [];
    }
    hint() {
      if (this.kind === 'lamps') { const d = this.lamps.filter((l) => l.done).length; return 'The seal hums in the darkness…' + (d ? `  (${d}/${this.lamps.length})` : ''); }
      return ({ pond: this.named.wall0 && this.named.wall0.done ? 'Umeboshi is frozen at the back of the pond…' : 'A wall of ice blocks the way in…', ravine: 'Mochi is stuck somewhere high up at the back…',
        spires: 'Gyoza waits atop the windiest spire…', mega: 'Follow the loop and read every sign…', falls: 'Miso is trapped beyond the falls…', terraces: 'Onigiri is sweltering on the highest terrace…', roots: 'Tamago is lost somewhere in the dark…', ruins: 'Takoyaki is up on the old road…' })[this.kind];
    }

    // ======================= [powers] per-frame logic of the new elements =======================
    updatePowerEls(dt, t) {
      const G = this.G, p = G.player, P = p.pos, sealed = !!this.sealed;
      // Guard floors: a respawn hazard that ignores i-frames; only the golden shell makes them safe
      for (const o of this.grates) {
        for (const f of o.fx) if (f.material) f.material.opacity = f.isSprite ? 0.28 + Math.sin(t * 5 + o.x) * 0.08 : 1;
        if (o.kind !== 'spike' && Math.random() < dt * 6) B.fx.ember(V.set(o.b.x + (Math.random() - 0.5) * o.w * 0.8, o.top, o.b.z + (Math.random() - 0.5) * o.d * 0.8), 0xff7a2a);
        if (!sealed && p.onGround && p.plat === o.b && p.state !== 'dead') {
          if (G.guardT > 0) { if (Math.random() < dt * 12) B.fx.spark(V.copy(P).setY(P.y + 0.2), 0xffd060, 2, 2, 0.12); }
          else G.respawn({ kind: 'grate', y: o.top }, o.kind === 'spike' ? 'Ouch! Those spikes are far too sharp to walk on…' : 'Yeeow! That grate is red-hot!');
        }
      }
      // grapple rings sway; flash when pulled
      for (const o of this.rings) { o.g.rotation.z = Math.sin(t * 1.3 + o.x) * 0.08; o.pull = Math.max(0, o.pull - dt * 2); o.gl.material.opacity = 0.4 + Math.sin(t * 3 + o.x) * 0.15 + o.pull * 0.5; o.g.scale.setScalar(1 + o.pull * 0.15); }
      // guardians: the gaze blows you back down its lane (mid-air too) until lulled
      for (const o of this.guardians) {
        const awake = !(o.sleepT > 0); if (!awake) { o.sleepT -= dt; if (Math.random() < dt * 0.8) B.fx.text(o.pos.clone().setY(o.pos.y + 1.4), 'z', 'z'); }
        o.eyes.forEach((e) => (e.scale.y = B.damp(e.scale.y, awake ? 1 : 0.1, 8, dt))); o.eg.material.opacity = awake ? 0.6 + Math.sin(t * 6) * 0.15 : 0; o.strip.material.opacity = awake ? 0.1 + Math.sin(t * 4) * 0.04 : 0;
        if (awake && Math.random() < dt * 14) { const al = 0.6 + Math.random() * (o.lane - 0.6), ac = (Math.random() - 0.5) * o.width, q = this.at(o.x + o.ux * al - o.uz * ac, o.z + o.uz * al + o.ux * ac); B.fx.raw(true, V.set(q.x, o.top + 0.4 + Math.random() * 2, q.z), { color: 0xe0d0ff, size: 0.3, size1: 0, life: 0.5, alpha: 0.6, vx: o.dw.x * 9, vz: o.dw.z * 9 }); }
        if (awake && p.state !== 'grapple' && this.inLane(o, P)) { P.x += o.dw.x * 20 * dt; P.z += o.dw.z * 20 * dt; p.vel.x = o.dw.x * 8; p.vel.z = o.dw.z * 8; if (p.state === 'dash') { p.state = 'move'; } this.say('gaze', 'Whoosh! The guardian’s glare blows you right back!'); }
      }
      for (const o of this.traps) {
        const awake = !(o.sleepT > 0); if (!awake) o.sleepT -= dt; o.c.off = !awake; o.snap = Math.max(0, o.snap - dt);
        const open = awake ? (o.snap > 0 ? 0.05 : 0.5 + Math.sin(t * 3) * 0.08) : 0.9; o.jaws[0].rotation.x = B.damp(o.jaws[0].rotation.x, -open, 14, dt); o.jaws[1].rotation.x = B.damp(o.jaws[1].rotation.x, open, 14, dt);
        o.head.rotation.z = B.damp(o.head.rotation.z, awake ? Math.sin(t * 2) * 0.1 : 1.1, 4, dt); o.head.position.y = B.damp(o.head.position.y, awake ? 1.15 : 0.6, 4, dt);
        if (awake && o.snap <= 0) { const dx = P.x - o.pos.x, dz = P.z - o.pos.z, d = Math.hypot(dx, dz); if (d < 2.3 && Math.abs(P.y - o.top) < 2.5) { o.snap = 0.6; const k = 1 / (d || 1); P.x = o.pos.x + dx * k * 2.4; P.z = o.pos.z + dz * k * 2.4; p.vel.set(dx * k * 9, 0, dz * k * 9); p.vy = 5; p.onGround = false; B.audio.play('hit'); B.fx.spark(o.pos.clone().setY(o.top + 1.2), 0xd8ffb0, 10, 4); this.say('trap', 'SNAP! The flytrap won’t let you by.'); } }
      }
      // spirit plates & doors
      for (const o of this.plates) { const D = G.decoy; let on = (p.onGround && Math.hypot(P.x - o.pos.x, P.z - o.pos.z) < 1.0 && Math.abs(P.y - o.top) < 0.6) || (D && Math.hypot(D.pos.x - o.pos.x, D.pos.z - o.pos.z) < 1.0 && Math.abs(D.pos.y - o.top) < 0.6);
        if (sealed) on = false; if (on && !o.pressed) B.audio.play('click'); o.pressed = !!on; o.disc.position.y = B.damp(o.disc.position.y, on ? -0.02 : 0.05, 12, dt); o.gl.material.opacity = on ? 0.75 : 0.25 + Math.sin(t * 2.5) * 0.08; }
      for (const o of this.doors) {
        const want = o.forced || (o.plates.length > 0 && o.plates.every((q) => q.pressed)) || (o.guards.length > 0 && o.guards.every((g) => g.sleepT > 0));
        if (want !== o.open) { o.open = want; o.cl.forEach((c) => (c.off = want)); B.audio.play(want ? 'wave' : 'click'); if (want) this.say('door', 'The spirit gate shimmers open…'); }
        o.k = B.damp(o.k, o.open ? 1 : 0, 6, dt); o.panel.position.y = -o.k * 3.3; o.pm.opacity = 0.75 * (1 - o.k * 0.85); o.panel.visible = o.k < 0.98;
      }
      // boulders: roll until a wall, an edge or a socket stops them; Bento can't walk through them
      for (const o of this.boulders) {
        if (o.socketed) continue;
        if (o.v > 0) {
          const step = o.v * dt, nx = o.lx + o.ux * step, nz = o.lz + o.uz * step, w = this.at(nx, nz), dw = this.dirW(o.ux, o.uz); let stop = false;
          const sk = this.sockets.find((s) => !s.filled && Math.abs(nx - s.x) < s.w / 2 && Math.abs(nz - s.z) < s.d / 2 && Math.abs(s.top - o.base) < 0.8);
          if (sk) { o.socketed = sk; o.v = 0; sk.filled = true; sk.b.off = false; const c = this.at(sk.x, sk.z); o.g.position.set(c.x, sk.top + 0.12 - o.R * 0.8, c.z); o.g.scale.set(Math.min(1, sk.w / (2 * o.R)) * 1.02, 0.8, Math.min(1, sk.d / (2 * o.R)) * 1.02); o.gl.visible = false; sk.gl.material.opacity = 0;
            B.fx.smoke(V.set(c.x, sk.top + 0.3, c.z), 24, 0x8a7a64, 1.4, 2, 0.6); B.fx.shake(0.5); B.audio.play('heavy'); this.say('sock', 'THUD! The boulder drops snugly into its socket.'); continue; }
          const test = { x: w.x, z: w.z, y: o.base + 0.3 }; this.W.collide(test, o.R * 0.92, false); if ((test.x - w.x) * dw.x + (test.z - w.z) * dw.z < -0.01) stop = true;
          const gy = this.W.groundAt(w.x, w.z, o.base + 0.5); if (Math.abs(gy - o.base) > 0.4) stop = true;
          for (const q of this.boulders) if (q !== o && !q.socketed && Math.hypot(q.g.position.x - w.x, q.g.position.z - w.z) < o.R + q.R) stop = true;
          if (stop) { o.v = 0; B.fx.smoke(V.set(o.g.position.x, o.base + 0.3, o.g.position.z), 6, 0x8a7a64, 0.8, 1, 0.4); B.audio.play('land'); }
          else { o.lx = nx; o.lz = nz; o.x = nx; o.z = nz; o.g.position.set(w.x, o.base + o.R, w.z); o.pos.set(w.x, o.base, w.z); const ax = V.set(dw.z, 0, -dw.x).normalize(); o.g.rotateOnWorldAxis(ax, step / o.R); if (Math.random() < 0.5) B.fx.smoke(V.set(w.x, o.base + 0.1, w.z), 1, 0x8a7a64, 0.6, 0.6, 0.4); }
        }
        if (Math.abs(P.y - o.base) < 2.2) { const bx = P.x, bz = P.z; this.pushOut(p, o.g.position.x, o.g.position.z, o.R);
          if ((P.x !== bx || P.z !== bz) && p.prevPos) { const t2 = { x: P.x, z: P.z, y: P.y }; this.W.collide(t2, 0.5, false); if (Math.hypot(t2.x - P.x, t2.z - P.z) > 0.05) { P.x = p.prevPos.x; P.z = p.prevPos.z; } } } // [playtest] a boulder pinned against a wall squeezed a dashing Bento through the wall; stay put instead
      }
      // carts glide along their rails, carrying whoever rides them
      for (const o of this.carts) { if (o.u !== o.target) { const du = Math.sign(o.target - o.u) * (6 / o.len) * dt; o.u = du > 0 ? Math.min(o.target, o.u + du) : Math.max(o.target, o.u + du); const d = this.placeCart(o); if (p.plat === o.b && p.onGround) { P.x += d.dx; P.z += d.dz; } if (Math.random() < 0.5) B.fx.spark(V.set(o.b.x, o.top - 0.6, o.b.z), 0xd0e8ff, 1, 2, 0.1); } o.gl.material.opacity = 0.25 + Math.sin(t * 4) * 0.1 + (o.u !== o.target ? 0.3 : 0); }
      // turntables turn a quarter at a time
      for (const o of this.tables) { if (o.qv < o.q) { const q0 = o.qv; o.qv = Math.min(o.q, o.qv + dt / 0.6); const ang = -this.L.rot - o.qv * Math.PI / 2, da = -(o.qv - q0) * Math.PI / 2; o.sg.rotation.y = ang; o.b.c = Math.cos(ang); o.b.s = Math.sin(ang);
          if (p.plat === o.b && p.onGround) { const dx = P.x - o.pos.x, dz = P.z - o.pos.z, c = Math.cos(da), sn = Math.sin(da); P.x = o.pos.x + dx * c + dz * sn; P.z = o.pos.z - dx * sn + dz * c; p.yaw -= da; } }
        o.gl.material.opacity = 0.35 + Math.sin(t * 3 + o.x) * 0.1; }
      // blade logs: spinning knocks you back; glued, an upright blade still bars the way
      for (const o of this.blades) {
        if (o.pinT > 0) o.pinT -= dt; else o.ang += (Math.PI * 2 / o.period) * dt; o.spin.rotation.x = o.ang; o.glob.visible = o.pinT > 0;
        const l = this.local(P.x, P.z), s = o.axis === 'z' ? l.x - o.x : l.z - o.z, u = o.axis === 'z' ? l.z - o.z : l.x - o.x;
        if (Math.abs(u) < o.len / 2 + 0.4 && Math.abs(s) < 1.5 && P.y > o.baseY - 0.8 && P.y < o.baseY + 2.4 && p.state !== 'grapple') {
          const sd = s >= 0 ? 1 : -1, ac = o.axis === 'z' ? this.dirW(1, 0) : this.dirW(0, 1);
          if (!(o.pinT > 0)) { const m = 1.6 - Math.abs(s); P.x += ac.x * sd * m; P.z += ac.z * sd * m; p.vel.set(ac.x * sd * 9, 0, ac.z * sd * 9); if (p.onGround) { p.vy = 5; p.onGround = false; } if (p.state === 'dash') p.state = 'move'; B.audio.play('hit'); B.fx.spark(V.copy(P).setY(P.y + 1), 0xe0e8f0, 10, 5); this.say('blade', 'Whoa! The spinning blades bat you away!'); }
          else if (this.bladeBlocks(o) && Math.abs(s) < 0.65) { const m = 0.65 - Math.abs(s); P.x += ac.x * sd * m; P.z += ac.z * sd * m; }
        }
      }
      // pendulums: swinging, they knock you off; glued, the flat top is a stepping stone
      for (const o of this.pends) {
        if (o.pinT > 0) o.pinT -= dt; else o.clock += dt; o.glob.visible = o.pinT > 0;
        const d = o.amp * Math.sin((o.clock / o.period) * Math.PI * 2 + o.ph), th = Math.asin(B.clamp(d / 5.5, -1, 1)); o.arm.rotation.z = th; o.bob.rotation.z = -th;
        const lx = o.axis === 'x' ? o.x + d : o.x, lz = o.axis === 'z' ? o.z + d : o.z, w = this.at(lx, lz), top = o.piv - 5.5 * Math.cos(th), ddx = w.x - o.b.x, ddz = w.z - o.b.z;
        o.b.x = w.x; o.b.z = w.z; o.b.top = top; o.lx = lx; o.lz = lz; o.top = top; o.pos.set(w.x, top, w.z); o.b.off = !(o.pinT > 0);
        if (!(o.pinT > 0) && p.state !== 'grapple') { const dx = P.x - w.x, dz = P.z - w.z, dd = Math.hypot(dx, dz); if (dd < 1.6 && P.y > top - 2.2 && P.y < top + 1.6) { const k = 1 / (dd || 1); P.x = w.x + dx * k * 1.7; P.z = w.z + dz * k * 1.7; p.vel.set(dx * k * 10, 0, dz * k * 10); p.vy = 5; p.onGround = false; B.audio.play('hit'); this.say('pend', 'Oof! The swinging weight shoves you away!'); } }
        else if (p.plat === o.b && p.onGround) { P.x += ddx; P.z += ddz; }
      }
      // thermals shimmer; leaves ride the warm air
      for (const o of this.thermals) { o.col.material.opacity = 0.06 + Math.sin(t * 3 + o.x) * 0.025; o.ring.rotation.z += dt; if (Math.random() < dt * 10) { const a = Math.random() * 6.28, r = Math.random() * o.r; B.fx.raw(false, V.set(o.pos.x + Math.cos(a) * r, o.base + Math.random() * 2, o.pos.z + Math.sin(a) * r), { color: Math.random() < 0.5 ? 0x8ad060 : 0xc8e070, size: 0.22, size1: 0.18, life: 1.6, vy: 4 + Math.random() * 2, alpha: 0.9 }); }
        if (Math.random() < dt * 8) B.fx.raw(true, V.set(o.pos.x + (Math.random() - 0.5) * o.r, o.base, o.pos.z + (Math.random() - 0.5) * o.r), { color: 0xffd8a0, size: 0.6, size1: 1.2, life: 1.2, vy: 4, alpha: 0.15 }); }
      // deep water bubbles
      for (const w of this.deeps) { w.bub -= dt; if (w.bub <= 0) { w.bub = 0.15; const q = w.pts[Math.floor(Math.random() * w.pts.length)], k = Math.random() * 0.8, at = this.at(B.lerp(w.cx, q[0], k), B.lerp(w.cz, q[1], k)); B.fx.raw(false, V.set(at.x, w.y - 0.1, at.z), { color: 0xa8d8ff, size: 0.16, size1: 0.05, life: 0.6, vy: 0.6, alpha: 0.8 }); } }
      // curtain walls: solid unless you're swimming underneath them
      for (const o of this.curtains) { if (p.swimming && P.y < o.yB - 0.3) continue; if (P.y > o.yT) continue;
        const l = this.local(P.x, P.z), rr = this.G.shrinkT > 0 ? 0.3 : 0.55, ex = o.w / 2 + rr - Math.abs(l.x - o.x), ez = o.d / 2 + rr - Math.abs(l.z - o.z);
        if (ex > 0 && ez > 0) { let nx = l.x, nz = l.z; if (ex < ez) nx += Math.sign(l.x - o.x || 1) * ex; else nz += Math.sign(l.z - o.z || 1) * ez; const w = this.at(nx, nz); P.x = w.x; P.z = w.z; } }
      // sunken levers: swim up to pull
      for (const o of this.levers) { o.arm.rotation.z = B.damp(o.arm.rotation.z, o.done ? -0.6 : 0.6, 6, dt); o.gl.material.opacity = o.done ? 0.15 : 0.5 + Math.sin(t * 4) * 0.15;
        if (!sealed && !o.done && p.swimming && Math.hypot(P.x - o.pos.x, P.z - o.pos.z) < 1.8) { o.done = true; B.audio.play('wave'); B.fx.burst(o.pos.clone().setY(o.pos.y + 1.4), 0xff8a6a, 16, 3, 0.25, 0.5); this.activate(o.link); } }
      // glued movers show their glob
      for (const m of this.movers) if (m.glob) m.glob.visible = m.pinT > 0;
    }
    // what a cast changed, for tests: a short state string per element
    stateOf(name) {
      const o = this.named[name]; if (!o) return '?';
      if (o.boulder) return o.socketed ? 'sock' : o.lx.toFixed(1) + ',' + o.lz.toFixed(1);
      if (o.socket) return o.filled ? 'filled' : 'empty'; if (o.cart) return 'u' + o.target; if (o.table) return 'q' + o.q; if (o.machine) return o.pinT > 0 ? 'pinned' : 'free';
      if (o.mover) return (o.pinT > 0 ? 'pinned' : 'free') + (o.idle ? '-idle' : ''); if (o.guardian || o.trap) return o.sleepT > 0 ? 'asleep' : 'awake';
      if (o.door) return o.open ? 'open' : 'shut'; if (o.plate) return o.pressed ? 'down' : 'up'; if (o.lever) return o.done ? 'pulled' : 'set';
      if (o.ghost) return o.lit > 0 ? 'lit' : 'dark'; if (o.seed || o.soil || o.bridge) return o.t >= 0 ? 'on' : 'off';
      if (o.tc) return o.done ? 'lit' : 'dark'; if (o.hub && o.link !== undefined) return o.done ? 'spun' : 'still';
      if (o.done !== undefined) return o.done ? 'done' : 'intact'; return '-';
    }

    // ---------- interactions ----------
    aimTargets(el) {
      if (this.sealed) return []; // [powers] Lantern Seals: a sealed grove ignores every power
      const out = [];
      if (el === 'fire') { for (const l of this.lamps) if (!l.done) out.push(l.top); for (const b of this.burn) if (!b.done && b.kind !== 'fire' && b.kind !== 'crack') out.push(new T.Vector3(b.center.x, (b.baseY ?? b.center.y) + 1, b.center.z)); }
      if (el === 'water') { for (const b of this.burn) if (!b.done && b.kind === 'fire') out.push(new T.Vector3(b.center.x, b.baseY + 1, b.center.z)); for (const s of this.seeds) if (s.t < 0) out.push(s.pos); }
      if (el === 'glue') { for (const m of this.movers) if (!m.idle) out.push(m.g.position); for (const o of this.blades) out.push(o.pos); for (const o of this.pends) out.push(o.pos); } // [powers]
      return out;
    }
    projectile(el, p) {
      if (this.sealed) return false; // [powers] Lantern Seals: a sealed grove ignores every power
      if (el === 'fire' && !this.solved) {
        for (const l of this.lamps) if (!l.done && Math.hypot(p.x - l.top.x, p.z - l.top.z) < 1.3 && Math.abs(p.y - l.top.y) < 1.9) { this.lightLamp(l); return true; }
        for (const b of this.burn) if (!b.done && b.kind !== 'fire' && b.kind !== 'crack' && b.hit(p)) { this.ignite(b, p); return true; }
        for (const b of this.burn) if (!b.done && b.kind === 'fire' && b.hit(p)) { B.fx.burst(V.copy(p), 0xc050ff, 10, 3, 0.3, 0.4); this.say('fire', 'The purple flames just swallow the fireball…'); return true; }
      }
      if (el === 'glue') { // [powers] Sticky Glue: machinery only — pinned exactly where it was hit
        const pin = (o, at) => { o.pinT = 10; B.fx.burst(V.copy(at), 0xf0c050, 18, 3, 0.3, 0.5); B.audio.play('land'); this.say('glue', 'Splat! It’s stuck fast.'); return true; };
        for (const m of this.movers) { const l = this.local(p.x, p.z), lx = m.lx ?? m.x, lz = m.lz ?? m.z; if (Math.abs(l.x - lx) < m.w / 2 + 0.4 && Math.abs(l.z - lz) < m.d / 2 + 0.4 && p.y > m.top - 1.8 && p.y < m.top + 1.4) { if (!m.glob) { m.glob = B.part(new T.SphereGeometry(0.4, 8, 6), 0xf0c050, { y: 0.1, z: m.d / 2, parent: m.g, emissive: 0xc08020, ei: 0.5, outline: 0.01 }); } return pin(m, p); } }
        for (const o of this.blades) { const l = this.local(p.x, p.z), sx = o.axis === 'z' ? l.x - o.x : l.z - o.z, u = o.axis === 'z' ? l.z - o.z : l.x - o.x; if (Math.abs(sx) < 1.5 && Math.abs(u) < o.len / 2 + 0.3 && p.y > o.baseY - 0.5 && p.y < o.baseY + 2.2) return pin(o, p); }
        for (const o of this.pends) if (Math.hypot(p.x - o.pos.x, p.z - o.pos.z) < 1.7 && p.y > o.top - 1.6 && p.y < o.top + 2.2) return pin(o, p); // [playtest] was top+1.4: a glue shot from a ledge 1 u above the bob flew over it
      }
      if (el === 'water') {
        for (const g of this.grates) { const l = this.local(p.x, p.z); if (Math.abs(l.x - g.x) < g.w / 2 && Math.abs(l.z - g.z) < g.d / 2 && Math.abs(p.y - g.top) < 1.2) { B.fx.smoke(V.copy(p), 12, 0xe0e0e8, 1, 1.5, 0.6); B.audio.play('snuff'); this.say('grate', 'Hssss… the water just boils away on the hot grate.'); return true; } } // [powers]
        for (const b of this.burn) if (!b.done && b.kind === 'fire' && b.hit(p)) { this.douse(b, p); return true; }
        for (const s of this.seeds) if (s.t < 0 && Math.hypot(p.x - s.pos.x, p.z - s.pos.z) < 1.8) { this.grow(s); return true; }
      }
      return false;
    }
    say(key, msg) { const G = this.G; G.pzSay = G.pzSay || {}; if (!G.pzSay[key] || G.time > G.pzSay[key]) { G.pzSay[key] = G.time + 4; G.hud.toast(msg, 2.2); } }
    strike(A, pl) {
      if (this.sealed) return 0; // [powers] Lantern Seals: a sealed grove ignores every power
      const P = pl.pos, G = this.G;
      for (const b of this.burn) if (!b.done && b.touch(P)) {
        this.say('touch', b.kind === 'ice' ? 'Thunk! Solid ice.' : b.kind === 'thorn' ? 'Ouch! Way too thorny.' : b.kind === 'fire' ? 'Yowch! That fire bites!' : b.kind === 'crack' ? 'Clonk. It’s cracked, but way too tough for chopsticks.' : 'Ew, sticky! The webs won’t tear.'); B.audio.play('hit');
        B.fx.spark(V.copy(P).setY(P.y + 1).addScaledVector(pl.forward(), 1.2), b.kind === 'ice' ? 0xd8f4ff : 0xe0d8f0, 8, 4); return 1;
      }
      for (const w of this.wheels) if (!w.done && Math.hypot(w.top.x - P.x, w.top.z - P.z) < 2.6) { this.say('wheel', 'The pinwheel wobbles… it wants a proper breeze.'); w.spin = Math.max(w.spin, 3); return 1; }
      for (const o of this.boulders) if (!o.socketed && Math.hypot(o.g.position.x - P.x, o.g.position.z - P.z) < o.R + 2) { this.say('bstrike', 'Clonk. Way too heavy to budge with chopsticks.'); B.audio.play('hit'); return 1; } // [powers]
      for (const o of this.guardians) if (Math.hypot(o.pos.x - P.x, o.pos.z - P.z) < 2.6) { this.say('gstrike', 'Clonk. Solid stone — and it’s glaring at you.'); B.audio.play('hit'); return 1; }
      return 0;
    }
    gust(pos, yaw) {
      if (this.sealed) return ; // [powers] Lantern Seals: a sealed grove ignores every power
      for (const w of this.wheels) { const dx = w.top.x - pos.x, dz = w.top.z - pos.z, d = Math.hypot(dx, dz); if (d < 10 && Math.abs(w.top.y - pos.y - 1) < 4 && Math.abs(B.angDiff(yaw, Math.atan2(dx, dz))) < 0.9) { w.spin = 40; if (!w.done) { w.done = true; this.activate(w.link); } } }
      for (const g of this.ghosts) { /* wind doesn't help ghosts */ }
    }
    activate(name) {
      const o = this.named[name]; if (!o) return; B.audio.play('wave');
      if (o.bridge && o.t < 0) { o.t = 0; o.g.visible = true; this.say('act', 'Something creaks into place!'); }
      if (o.mover && o.idle) { o.idle = false; o.clock = o.per * 0.75; o.rune.material.opacity = 0.6; this.say('act', 'A stone rumbles awake!'); }
      if (o.door) o.forced = true; if (o.cart) o.target = o.u < 0.5 ? 1 : 0; if (o.table) o.q += 1; if (name === 'cage' && !this.solved) this.solve(); // [powers] lever links
    }
    earth(pos, yaw) {
      if (this.sealed) return false; // [powers] Lantern Seals: a sealed grove ignores every power
      let best = null, bd = 1e9; for (const s of this.soils) { if (s.t >= 0) continue; const dx = s.pos.x - pos.x, dz = s.pos.z - pos.z, d = Math.hypot(dx, dz); if (d > 10) continue; const ang = Math.abs(B.angDiff(yaw, Math.atan2(dx, dz))); if (d > 2.5 && ang > 1.0) continue; if (d + ang * 3 < bd) { bd = d + ang * 3; best = s; } }
      if (!best) return false; best.t = 0; B.audio.play('heavy'); B.fx.shake(0.4); return true;
    }
    light(pos) { if (this.sealed) return 0;  let n = 0; for (const g of this.ghosts) if (Math.hypot(g.pos.x - pos.x, g.pos.z - pos.z) < 16) { g.lit = 12; g.b.off = false; n++; } return n; }
    blast(pos, r) { if (this.sealed) return ;  for (const b of this.burn) if (!b.done && b.kind === 'crack' && b.near(pos, r)) { b.done = true; b.t = 0.001; b.cl.forEach((c) => (c.off = true)); B.fx.burst(V.set(b.center.x, b.baseY + 1.2, b.center.z), 0x8a7a6a, 40, 9, 0.45, 0.8); B.fx.smoke(V, 20, 0x6a5a4a, 1.6, 2.5, 0.7); B.audio.play('heavy'); this.say('boom', 'The cracked wall crumbles away!'); } }
    douse(b, p) { b.done = true; b.t = 0.001; b.cl.forEach((c) => (c.off = true)); B.fx.smoke(V.copy(p), 30, 0xe0d8f0, 1.6, 3, 0.7); B.audio.play('snuff'); this.say('douse', 'Hsssss… the shadow-fire goes out!'); }
    grow(s) { s.t = 0; s.cap.visible = true; s.pod.visible = false; B.audio.play('recruit'); B.fx.burst(s.pos.clone().setY(s.pos.y + 0.6), 0x7affc0, 24, 5, 0.3, 0.6); }
    lightLamp(l) {
      l.done = true; l.tc.setLit(true); l.wisp.visible = false; l.beam.material.color.setHex(GOLD); l.beam.material.opacity = 0.9;
      if (l.link) { this.activate(l.link); setTimeout(() => (l.beam.visible = false), 1500); return; } // this lamp wakes a piece of the course instead of the seal
      const left = this.lamps.filter((x) => !x.done && !x.link).length; if (left) this.G.hud.toast(left === 1 ? 'The seal flickers…' : 'The seal shudders…', 1.8); else this.solve();
    }
    ignite(b, p) {
      b.done = true; b.t = 0.001; b.cl.forEach((c) => (c.off = true));
      B.audio.play('ignite'); B.audio.play(b.kind === 'ice' ? 'snuff' : 'heavy');
      if (b.kind === 'ice') { B.fx.smoke(V.copy(p), 30, 0xe8f4ff, 1.6, 3, 0.6); B.fx.burst(V.copy(p), 0x9ad8ff, 24, 6, 0.3, 0.6); } else B.fx.burst(V.copy(p), 0xff8a2a, 30, 6, 0.4, 0.7);
      if (b.solves) this.solve();
    }
    solve() {
      if (this.solved) return; this.solved = true; this.openT = 0; const c = this.L.creature;
      B.audio.play('wave'); this.G.hud.banner('Seal broken!', `${c.def.name} is free!`, 2.2);
      this.G.onPuzzleSolved && this.G.onPuzzleSolved(this.L);
    }
    rescueSpot() { const cg = this.spec.cage; return this.at(cg[0] + Math.min(4, cg[3] / 2 - 0.6), cg[1]); }

    update(dt) {
      const G = this.G, p = G.player, far = Math.hypot(p.pos.x - this.L.x, p.pos.z - this.L.z) > 80; this.root.visible = !far; if (far && this.t > 0) return;
      this.t += dt; const t = this.t;
      for (const f of this.anims) f(t);
      for (const l of this.lamps) if (!l.done) { l.wisp.material.opacity = 0.35 + Math.sin(t * 4 + l.ph) * 0.15; l.beam.material.opacity = 0.35 + Math.sin(t * 5 + l.ph) * 0.2; }
      for (const m of this.mist) m.sp.material.opacity = 0.16 + Math.sin(t * 0.7 + m.ph) * 0.08;
      for (const w of this.waters) { w.ripT -= dt; if (w.ripT <= 0) { w.ripT = w.kind === 'deep' ? 0.6 : 0.35; const q = w.pts[Math.floor(Math.random() * w.pts.length)], k = Math.random() * 0.85, at = this.at(B.lerp(w.cx, q[0], k), B.lerp(w.cz, q[1], k)); B.fx.ring(V.set(at.x, w.y + 0.03, at.z), 0xcfefff, 0.8 + Math.random() * 1.2, 1.1, 0.15); } }
      for (const pd of this.pads) { pd.g.position.y = pd.base + Math.sin(t * 1.6 + pd.ph) * 0.03; if (Math.random() < dt * 0.6) B.fx.ring(V.copy(pd.g.position).setY(pd.base + 0.05), 0xcfefff, 1.8, 1.0, 1.1); }
      for (const m of this.movers) { if (m.pinT > 0) m.pinT -= dt; else if (!m.idle) m.clock += dt; const d = this.moveTo(m); if (p.plat === m.b && p.onGround) { p.pos.x += d.dx; p.pos.z += d.dz; if (d.dy > 0) p.pos.y = Math.max(p.pos.y, m.top); } }
      this.updatePowerEls(dt, t); // [powers]
      for (const q of this.squeezes || []) { q.gate.off = G.shrinkT > 0; q.gl.material.opacity = G.shrinkT > 0 ? 0.8 : 0.4; }
      for (const w of this.wheels) { w.spin = Math.max(w.done ? 2.2 : 0.6, w.spin - dt * 12); w.hub.rotation.x += w.spin * dt; }
      for (const b of this.bridges) if (b.t >= 0 && b.t < 1) { b.t = Math.min(1, b.t + dt / 1.3); b.inner.scale.x = B.smooth(b.t); if (b.t >= 1) b.b.off = false; if (Math.random() < 0.5) B.fx.raw(false, V.set(b.g.position.x, b.top + 0.3, b.g.position.z), { color: 0xc8a878, size: 0.3, life: 0.4, vy: 1 }); }
      for (const s of this.seeds) if (s.t >= 0 && s.t < 1) { s.t = Math.min(1, s.t + dt / 1.4); const k = s.t < 0.7 ? B.smooth(s.t / 0.7) * 1.08 : 1.08 - 0.08 * B.smooth((s.t - 0.7) / 0.3); s.cap.scale.set(Math.min(1, k), k, Math.min(1, k)); s.cap.position.y = s.top - (1 - k) * 0; if (s.t >= 1) { s.b.off = false; s.cap.scale.setScalar(1); } } else if (s.t < 0) { s.pod.scale.setScalar(1 + Math.sin(t * 3) * 0.08); s.glow.material.opacity = 0.4 + Math.sin(t * 3) * 0.2; }
      for (const s of this.soils) { if (s.t >= 0 && s.t < 1) { s.t = Math.min(1, s.t + dt / 1.2); const y = B.lerp(this.y0 - 0.6, s.target, B.smooth(s.t)), dy = y - s.b.top; s.b.top = y; s.top = y; s.g.position.y = y; if (p.plat === s.b) p.pos.y = Math.max(p.pos.y, y); if (Math.random() < 0.6) B.fx.smoke(V.set(s.pos.x, y - 0.4, s.pos.z), 2, 0x8a6a48, 0.8, 1, 0.5); if (s.t >= 1) s.b.safe = true; } else if (s.t < 0) s.glow.material.opacity = 0.35 + Math.sin(t * 2.5 + s.x) * 0.2; }
      for (const g of this.ghosts) { if (g.lit > 0) { g.lit -= dt; const fl = g.lit < 2.5 ? (Math.sin(g.lit * 18) > 0 ? 1 : 0.35) : 1; g.mat.uniforms.uOn.value = B.damp(g.mat.uniforms.uOn.value, fl, 10, dt); g.rim.material.opacity = 0.6 * fl; if (g.lit <= 0) { g.b.off = true; g.lit = 0; } } else { g.mat.uniforms.uOn.value = B.damp(g.mat.uniforms.uOn.value, 0, 6, dt); g.rim.material.opacity = 0; if (Math.random() < dt * 1.5) B.fx.mote(V.set(g.pos.x + (Math.random() - 0.5) * g.w, g.top + 0.2, g.pos.z + (Math.random() - 0.5) * g.d), 0xb090ff, 0.2, 0.6, 0.8); } }
      for (const b of this.burn) {
        if (b.kind === 'fire' && !b.done) { for (const f of b.fx) { const k = 1 + Math.sin(t * 14 + f.ph) * 0.15 + Math.sin(t * 23 + f.ph) * 0.08; f.f.scale.set(2 - k, k, 2 - k); f.cr.scale.y = k; } if (Math.random() < dt * 14) { const f = b.fx[Math.floor(Math.random() * b.fx.length)]; B.fx.raw(true, V.set(f.w.x, b.baseY + 0.6 + Math.random(), f.w.z), { color: Math.random() < 0.5 ? 0xc050ff : 0xff6ad8, size: 0.4, size1: 0, life: 0.6, vy: 2.5 }); } }
        if (b.kind === 'crack' && !b.done && b.fx[0]) b.fx[0].gl.material.opacity = 0.35 + Math.sin(t * 3) * 0.15;
        if (b.t > 0) {
          b.t += dt; const k = Math.min(1, b.t / 1.1);
          b.g.children.forEach((ch) => { ch.scale.y = Math.max(0.01, 1 - k * (b.kind === 'thorn' ? 0.95 : 1)); });
          if (b.mat && b.mat.color) b.mat.color.lerp(new T.Color(0x1a1010), dt * 3);
          if (b.kind === 'ice' && Math.random() < dt * 25 && b.center) B.fx.smoke(V.set(b.center.x + (Math.random() - 0.5) * 3, (b.baseY ?? b.center.y) + 1 + Math.random(), b.center.z + (Math.random() - 0.5) * 3), 1, 0xf0f8ff, 0.8, 0.5, 0.4);
          if (b.kind === 'thorn' && Math.random() < dt * 40) B.fx.raw(true, V.set(b.center.x + (Math.random() - 0.5) * 3, b.baseY + Math.random() * 2, b.center.z + (Math.random() - 0.5) * 3), { color: Math.random() < 0.5 ? 0xff8a2a : 0xffd060, size: 0.55, size1: 0, life: 0.5, vy: 3 });
          if (k >= 1) { b.t = 0; b.g.visible = false; }
        }
      }
      if (!this.solved) { this.lock.rotation.y += dt * 2; this.cageGlow.material.opacity = 0.3 + Math.sin(t * 3) * 0.1; }
      else if (this.openT < 1.2) {
        this.openT += dt; const k = Math.min(1, this.openT / 1.0);
        this.bars.forEach((b) => { const a = b.userData.a; b.position.set(Math.cos(a) * (0.82 + k * 4), 0.88 + Math.sin(k * Math.PI) * 2, Math.sin(a) * (0.82 + k * 4)); b.rotation.set(k * 6, 0, k * 4); b.scale.setScalar(1 - k); });
        this.roof.position.y = 2.0 + k * 4; this.roof.scale.setScalar(1 - k); this.lock.scale.setScalar(Math.max(0.01, 1 - k * 2)); this.cageGlow.material.opacity = 0.9 * (1 - k);
        this.lamps.forEach((l) => (l.beam.material.opacity = 0.9 * (1 - k)));
        if (!this.burst) { this.burst = 1; B.fx.burst(this.cageMid, 0xffe080, 40, 8, 0.4, 0.8); B.fx.ring(this.L.top, GOLD, 5, 0.5); B.fx.shake(0.4); }
        if (k >= 1) { this.cage.visible = false; this.lamps.forEach((l) => (l.beam.visible = false)); }
      }
    }
  }
  B.Puzzle = Puzzle;
})();
