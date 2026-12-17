// ============================================================
//  BENTO — Progression: which course and which reward sits in each of the 28 grove slots.
//  ONE table drives the open world (js/world.js places slot k; slot 0 is next to spawn,
//  later slots spiral outward into further / harder regions).
//
//  Entry fields:
//    course : key of B.COURSES (js/puzzles.js, js/courses_a.js, js/courses_b.js). If the course does not
//             exist yet the slot is SKIPPED (logged to the console) so the game still runs.
//    buddy  : bento id caged in the grove (reward:'buddy'). The first slot's buddy also lends its power.
//    reward : 'buddy' | 'relic'
//    relic  : 'heart' (+20 max HP) | 'lid' (Golden Lid collectible) — only for reward:'relic' (default 'heart')
//    name   : optional display name (otherwise the world names it after its region)
//
//  Levels agents: replace the `grove09`…`grove28` placeholder keys with your real course keys (and buddy ids).
// ============================================================
(function () {
  B.GROVE_ORDER = [
    { course: 'lamps', buddy: 'harumaki', reward: 'buddy', name: 'Ember Grove' },
    { course: 'pond', buddy: 'umeboshi', reward: 'buddy', name: 'Frostbite Pond' },
    { course: 'ravine', buddy: 'mochi', reward: 'buddy', name: 'Tangled Hollow' },
    { course: 'spires', buddy: 'gyoza', reward: 'buddy', name: 'Whistling Spires' },
    { course: 'falls', buddy: 'miso', reward: 'buddy', name: 'Pinwheel Falls' },
    { course: 'terraces', buddy: 'onigiri', reward: 'buddy', name: 'Cinder Terraces' },
    { course: 'roots', buddy: 'tamago', reward: 'buddy', name: 'Rootdeep Hollow' },
    { course: 'ruins', buddy: 'takoyaki', reward: 'buddy', name: 'Moonshadow Ruins' },
    // ---- slots 9-28 (verifier report §3): placeholder course keys until the levels agents add their courses ----
    { course: 'g09', reward: 'relic', relic: 'heart', name: 'Trial I' },
    { course: 'g10', buddy: 'karaage', reward: 'buddy', name: 'Boulder Gulch' },
    { course: 'g11', buddy: 'tempura', reward: 'buddy', name: 'Ember Works' },
    { course: 'g12', reward: 'relic', relic: 'lid', name: 'Trial II' },
    { course: 'g13', buddy: 'veggie', reward: 'buddy', name: 'Vine Cliffs' },
    { course: 'g14', buddy: 'dango', reward: 'buddy', name: 'Guardian Steps' },
    { course: 'g15', reward: 'relic', relic: 'heart', name: 'Trial III' },
    { course: 'g16', buddy: 'nori', reward: 'buddy', name: 'Windward Drop' },
    { course: 'g17', buddy: 'kamaboko', reward: 'buddy', name: 'Swirl Garden' },
    { course: 'g18', reward: 'relic', relic: 'lid', name: 'Trial IV' },
    { course: 'g19', buddy: 'shumai', reward: 'buddy', name: 'Iron Ferry' },
    { course: 'g20', reward: 'relic', relic: 'heart', name: 'Trial V' },
    { course: 'g21', buddy: 'ebi', reward: 'buddy', name: 'Sunken Shrine' },
    { course: 'g22', reward: 'relic', relic: 'lid', name: 'Trial VI' },
    { course: 'g23', reward: 'relic', relic: 'heart', name: 'Trial VII' },
    { course: 'g24', reward: 'relic', relic: 'lid', name: 'Trial VIII' },
    { course: 'g25', reward: 'relic', relic: 'heart', name: 'Trial IX' },
    { course: 'g26', reward: 'relic', relic: 'lid', name: 'Trial X' },
    { course: 'g27', reward: 'relic', relic: 'heart', name: 'Trial XI' },
    { course: 'g28', reward: 'relic', relic: 'lid', name: 'Trial XII' },
  ];
  // slot k is 1-based; level files call B.slot(k, {...}) to fill a placeholder without editing this table
  B.slot = (k, o) => Object.assign(B.GROVE_ORDER[k - 1], o);


  // Four buddies hidden in the open world's caves (verifier report §3). `cave` = index into the world's CAVES:
  //   cave 0 Glimmer Cave   (Whispering Woods, near spawn) gate: Fire thorns + Ice over shallow water — after grove 2
  //   cave 1 Echo Cave      (Craghorn Highlands)          gate: Double Jump ledge + Wind pinwheel bridge — after grove 4
  //   cave 2 Moonstone Cave (Old Ruins, dark)             gate: Light ghost ledges + Bomb cracked wall — after grove 8
  //   cave 3 Fermenting Cave(Misty Marsh)                 gate: Vine Grapple + Sleepy guardian — after grove 14
  //   cave 4 Crystal Depths (Bamboo Vale)                 relics only: Double Jump + Bomb
  // A buddy id that is not in B.BENTO yet is skipped (logged).
  // every cave is locked until Bento owns all of these (cave index = order in world.js CAVES)
  B.CAVE_NEEDS = [['Fire', 'Ice'], ['Double Jump', 'Wind'], ['Light', 'Bomb'], ['Vine Grapple', 'Sleepy Powder'], ['Double Jump', 'Bomb']];
  B.HIDDEN_BUDDIES = [
    { id: 'edamame', cave: 0, power: 'Shrink', needs: ['Fire', 'Ice'], region: 'forest' },
    { id: 'maki', cave: 1, power: 'Speed', needs: ['Double Jump', 'Wind'], region: 'highlands' },
    { id: 'inari', cave: 2, power: 'Decoy', needs: ['Light', 'Bomb'], region: 'ruins' },
    { id: 'natto', cave: 3, power: 'Sticky Glue', needs: ['Vine Grapple', 'Sleepy Powder'], region: 'marsh' },
  ];

  // ============================================================
  //  LANTERN SEALS (director.md): a grove's gate opens once Bento owns every power its course needs
  // ============================================================
  // teaching order (lantern order, first-missing sense line)
  B.POWER_ORDER = ['Fire', 'Ice', 'Double Jump', 'Wind', 'Water', 'Earth', 'Light', 'Bomb', 'Strength', 'Guard', 'Vine Grapple', 'Sleepy Powder', 'Glide', 'Swirl', 'Magnet', 'Dive', 'Shrink', 'Speed', 'Decoy', 'Sticky Glue'];
  B.HIDDEN_POWERS = ['Shrink', 'Speed', 'Decoy', 'Sticky Glue'];
  // starting `needs` for the 8 existing courses (used until the course spec declares its own `needs`)
  const DEFAULT_NEEDS = { lamps: ['Fire'], pond: ['Fire'], ravine: ['Fire', 'Ice'], spires: ['Fire', 'Ice', 'Double Jump'], falls: ['Fire', 'Ice', 'Double Jump', 'Wind'],
    terraces: ['Fire', 'Double Jump', 'Wind', 'Water'], roots: ['Fire', 'Double Jump', 'Wind', 'Water', 'Earth'], ruins: ['Fire', 'Double Jump', 'Wind', 'Water', 'Earth', 'Light'] };
  const powerOf = (id) => { const d = B.bentoById && B.bentoById(id); return d ? d.power : null; };
  // derive needs from a bot route (same rule as test/bot3.py)
  function routeNeeds(spec) {
    const out = new Set(), steps = spec.route || [];
    for (const st of steps) { if (st[0] === 'active' || st[0] === 'use') { const p = powerOf(st[1]); if (p) out.add(p); } if (st[0] === 'fire') out.add('Fire'); if (st[0] === 'ice') out.add('Ice'); if ((st[0] === 'go' && st[4] === true) || (st[0] === 'ride' && st.length > 3 && st[3])) out.add('Double Jump'); }
    return [...out];
  }
  const warned = {};
  B.courseNeeds = (course, ent) => {
    const spec = B.COURSES && B.COURSES[course]; if (ent && ent.needs) return ent.needs.slice();
    if (spec && spec.needs) return spec.needs.slice();
    if (DEFAULT_NEEDS[course]) return DEFAULT_NEEDS[course].slice();
    if (spec) { if (!warned[course]) { warned[course] = 1; console.warn('[seals] course "' + course + '" has no `needs` — derived from its route'); } return routeNeeds(spec); }
    return [];
  };
  // a grove's lock: its course needs (slot override wins), minus the power its own caged buddy lends (grove 1)
  B.sealNeeds = (L) => {
    const ent = (B.GROVE_ORDER || [])[L.order] || {}; let n = B.courseNeeds(L.puzzle, ent);
    if (L.order === 0) { const lend = powerOf(L.buddy || ent.buddy); n = n.filter((k) => k !== lend); }
    return B.POWER_ORDER.filter((k) => n.includes(k)).concat(n.filter((k) => !B.POWER_ORDER.includes(k)));
  };
  // every power Bento owns: box + hand (a stolen buddy still counts) + debug grants
  B.ownedPowers = (G) => { const s = new Set(); for (const r of [...(G.roster || []), ...(G.hand || [])]) if (r.def && r.def.power) s.add(r.def.power); (G.extraPowers || []).forEach((k) => s.add(k)); return s; };
  B.sealOpen = (G, L) => { const o = B.ownedPowers(G); return B.sealNeeds(L).every((k) => o.has(k)); };
  // never-stuck simulation + lints. Returns { ok, problems[], order[] }
  B.checkProgression = () => {
    const P = [], order = B.GROVE_ORDER || [], owned = new Set(), done = new Set(), found = new Set(), seq = [];
    const taught = (i) => { const e = order[i]; return e && e.reward !== 'relic' ? powerOf(e.buddy) : null; };
    order.forEach((e, i) => {
      if (!(B.COURSES && B.COURSES[e.course])) { P.push(`slot ${i + 1}: course "${e.course}" missing`); return; }
      const spec = B.COURSES[e.course], needs = B.courseNeeds(e.course, e);
      if (!spec.needs && !e.needs && !DEFAULT_NEEDS[e.course]) P.push(`slot ${i + 1} (${e.course}): no \`needs\``);
      needs.forEach((k) => { if (B.POWER && !B.POWER[k]) P.push(`slot ${i + 1}: unknown power "${k}"`); if (B.HIDDEN_POWERS.includes(k) && i < 24) P.push(`slot ${i + 1}: hidden power "${k}" before slot 25`); });
      const earlier = new Set(); for (let j = 0; j < i; j++) { const t = taught(j); if (t) earlier.add(t); } if (i === 0 && taught(0)) earlier.add(taught(0));
      if (i >= 24) B.HIDDEN_POWERS.forEach((k) => earlier.add(k));
      needs.forEach((k) => { if (!earlier.has(k)) P.push(`slot ${i + 1}: needs "${k}" which no earlier slot teaches`); });
      if (e.reward !== 'relic') { let pj = -1; for (let j = i - 1; j >= 0; j--) if (order[j].reward !== 'relic' && taught(j)) { pj = j; break; } if (pj >= 0 && i > 0 && !needs.includes(taught(pj))) P.push(`slot ${i + 1}: spine — doesn't use "${taught(pj)}" taught by slot ${pj + 1}`); }
      if (e.reward !== 'relic' && !powerOf(e.buddy)) P.push(`slot ${i + 1}: buddy "${e.buddy}" not in B.BENTO`);
    });
    for (let changed = true; changed;) { changed = false;
      order.forEach((e, i) => { if (done.has(i) || !(B.COURSES && B.COURSES[e.course])) return; let n = B.courseNeeds(e.course, e); if (i === 0) n = n.filter((k) => k !== taught(0)); if (n.every((k) => owned.has(k))) { done.add(i); seq.push('grove ' + (i + 1)); const t = taught(i); if (t) owned.add(t); changed = true; } });
      (B.HIDDEN_BUDDIES || []).forEach((h) => { if (found.has(h.id)) return; if ((h.needs || []).every((k) => owned.has(k))) { found.add(h.id); seq.push(h.id); owned.add(h.power || powerOf(h.id)); changed = true; } }); }
    const builtN = order.filter((e) => B.COURSES && B.COURSES[e.course]).length;
    if (done.size < builtN) P.push(`stuck: only ${done.size}/${builtN} built groves can be opened (${order.map((e, i) => (B.COURSES && B.COURSES[e.course] && !done.has(i) ? i + 1 : null)).filter((x) => x).join(', ')} never open)`);
    const hid = B.HIDDEN_BUDDIES || []; if (found.size < hid.length) P.push(`hidden buddies never reachable: ${hid.filter((h) => !found.has(h.id)).map((h) => h.id).join(', ')}`);
    const ok = !P.some((q) => q.startsWith('stuck') || q.includes('unknown power') || q.includes('spine') || q.includes('no earlier slot'));
    return { ok, problems: P, order: seq };
  };

  // ---------- seal dialogue (vague hints only) ----------
  B.SEAL_LINES = {
    Fire: 'It’s cold and dark past this gate… nothing in there has been warm in ages.',
    Ice: 'I can hear water sloshing in there. Lots of it. Way too much to wade through.',
    'Double Jump': 'Everything in there is just a little too high. Like the whole grove is on tiptoe.',
    Wind: 'Listen… little blades creaking in there, waiting for a breeze.',
    Water: 'Ugh, purple smoke. And something in there smells thirsty.',
    Earth: 'The ground in there sounds hollow… like it wants to stand up.',
    Light: 'Some paths in there look see-through. Like they’re only half awake.',
    Bomb: 'So many cracks in that stone. It’s practically begging for a big noise.',
    Strength: 'Big round boulders, all sitting in the wrong places. Hmph.',
    Guard: 'The floor in there glows like a stove top. My paws hurt just looking.',
    'Vine Grapple': 'Those cliffs go straight up… and something leafy keeps waving from the top.',
    'Sleepy Powder': 'Stone dogs with wide-open eyes. They haven’t napped in a hundred years.',
    Glide: 'The far side is sooo far. The air in there feels floaty, though.',
    Swirl: 'Pink swirls on everything, and all of it pointing the wrong way.',
    Magnet: 'Iron carts on rusty rails, just out of reach. Clank… clank…',
    Dive: 'The water in there is dark and deep. Whatever’s down there is under, not over.',
    Shrink: 'There are gaps in that rock a mouse would love. Not a cat, though.',
    Speed: 'Those slopes are so steep you’d have to be a blur to stay on them.',
    Decoy: 'Those lattice stones want someone standing on them… and someone else by the door.',
    'Sticky Glue': 'Swinging logs, spinning blades… if only they’d hold still for one second.',
  };
  B.HIDDEN_RUMOURS = {
    Shrink: { region: 'forest', line: 'I heard teeny-tiny footsteps somewhere deep in the Whispering Woods…' },
    Speed: { region: 'highlands', line: 'Something lime-green zipped past way up in the Craghorn crags!' },
    Decoy: { region: 'ruins', line: 'They say fox lights flicker in the Old Ruins when it’s dark.' },
    'Sticky Glue': { region: 'marsh', line: 'Something sticky and stinky is brewing out in the Misty Marsh.' },
  };
  B.SEAL_TEXT = {
    firstBento: 'Locked tight… these lanterns only light up for the right friends.',
    firstBuddy: 'Then let’s go find more friends! We’ll come back.',
    unknown: 'That lantern… I don’t know that face. Is there a buddy out there I haven’t met?',
    loosens: ['Did you feel that? Something out toward the {region} just went warm.', 'A lantern lit up somewhere… I can feel it in my rice!'],
    unseal: 'Every lantern’s lit! It’s open!',
    push: 'The shadow seal pushes you back.',
    sealed: (n) => `${n} lantern${n === 1 ? '' : 's'} stay${n === 1 ? 's' : ''} dark`,
  };
})();
