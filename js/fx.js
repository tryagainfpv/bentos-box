// ============================================================
//  BENTO — FX: GPU point particles, slash arcs, shock rings, damage text, hitstop, shake
// ============================================================
(function () {
  const T = THREE;
  const FX = B.fx = {};

  function makePool(n, additive) {
    const geo = new T.BufferGeometry();
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), alpha = new Float32Array(n), size = new Float32Array(n);
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.setAttribute('alpha', new T.BufferAttribute(alpha, 1));
    geo.setAttribute('size', new T.BufferAttribute(size, 1));
    const mat = new T.ShaderMaterial({
      uniforms: { uScale: { value: 400 } },
      vertexShader: `attribute float alpha; attribute float size; attribute vec3 color; varying vec3 vC; varying float vA; uniform float uScale;
        void main(){ vC=color; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*uScale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: additive
        ? `varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); a=a*a; gl_FragColor=vec4(vC*a*vA*1.6,a*vA); }`
        : `varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.15,d); if(a<.02) discard; gl_FragColor=vec4(vC,a*vA); }`,
      transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending,
    });
    const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = additive ? 5 : 4;
    const P = { n, pts, pos, col, alpha, size, live: [], free: [], data: [] };
    for (let i = n - 1; i >= 0; i--) { P.free.push(i); P.data[i] = { vx: 0, vy: 0, vz: 0, life: 0, max: 1, s0: 1, s1: 1, g: 0, drag: 0, a0: 1 }; alpha[i] = 0; }
    return P;
  }

  FX.init = (scene) => {
    FX.scene = scene;
    FX.add = makePool(2600, true); FX.norm = makePool(1800, false);
    scene.add(FX.add.pts); scene.add(FX.norm.pts);
    FX.slashes = []; FX.rings = []; FX.timeScale = 1; FX.stop = 0; FX.shakeA = 0;
    const _unused = (() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 8; const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,1)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 8); return new T.CanvasTexture(c);
    })();
    for (let i = 0; i < 12; i++) {
      const mat = new T.ShaderMaterial({
        uniforms: { uColor: { value: new T.Color() }, uHead: { value: 0 }, uOp: { value: 0 } },
        vertexShader: 'attribute vec2 st; varying vec2 vSt; void main(){ vSt = st; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: `uniform vec3 uColor; uniform float uHead; uniform float uOp; varying vec2 vSt;
          void main(){ float t = vSt.x, r = vSt.y; if (t > uHead + 0.02) discard;
            float trail = smoothstep(uHead - 1.0, uHead, t);
            float band = smoothstep(0.0, 0.3, r) * smoothstep(1.0, 0.85, r);
            float a = min(1.0, trail * 1.3) * trail * band * uOp; vec3 c = mix(uColor, vec3(1.0), smoothstep(0.55, 0.95, trail) * smoothstep(0.55, 0.85, r));
            gl_FragColor = vec4(c * a * 1.4, a); }`,
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      });
      const m = new T.Mesh(new T.BufferGeometry(), mat); m.visible = false; m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
      FX.slashes.push({ m, t: 0, dur: 0.2 });
      const r = new T.Mesh(new T.RingGeometry(0.85, 1, 40), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
      r.rotation.x = -Math.PI / 2; r.visible = false; scene.add(r); FX.rings.push({ m: r, t: 0, dur: 0.4, r0: 0.5, r1: 4 });
    }
    FX.texts = []; FX.layer = document.getElementById('fxText');
  };

  const tmpC = new T.Color();
  function emit(P, x, y, z, o) {
    if (!P.free.length) return;
    const i = P.free.pop(), d = P.data[i];
    P.pos[i * 3] = x; P.pos[i * 3 + 1] = y; P.pos[i * 3 + 2] = z;
    tmpC.set(o.color === undefined ? 0xffffff : o.color);
    P.col[i * 3] = tmpC.r; P.col[i * 3 + 1] = tmpC.g; P.col[i * 3 + 2] = tmpC.b;
    d.vx = o.vx || 0; d.vy = o.vy || 0; d.vz = o.vz || 0; d.life = d.max = o.life || 0.6;
    d.s0 = o.size || 0.3; d.s1 = o.size1 === undefined ? d.s0 * 0.2 : o.size1; d.g = o.g || 0; d.drag = o.drag || 0; d.a0 = o.alpha === undefined ? 1 : o.alpha;
    P.alpha[i] = d.a0; P.size[i] = d.s0; P.live.push(i);
  }
  FX.spark = (p, color = 0xffe7a0, n = 12, speed = 7, size = 0.22) => {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2 - 0.2, s = speed * (0.4 + Math.random() * 0.8);
      emit(FX.add, p.x, p.y, p.z, { color, vx: Math.cos(a) * Math.cos(e) * s, vy: Math.sin(e) * s + 2, vz: Math.sin(a) * Math.cos(e) * s, life: 0.25 + Math.random() * 0.3, size, size1: 0.02, g: -14, drag: 3 });
    }
  };
  FX.smoke = (p, n = 6, color = 0x1a1026, size = 0.9, spread = 0.5, alpha = 0.55) => {
    for (let k = 0; k < n; k++) emit(FX.norm, p.x + (Math.random() - 0.5) * spread, p.y + Math.random() * spread, p.z + (Math.random() - 0.5) * spread,
      { color, vx: (Math.random() - 0.5) * 1.2, vy: 0.6 + Math.random() * 1.2, vz: (Math.random() - 0.5) * 1.2, life: 0.7 + Math.random() * 0.7, size: size * (0.6 + Math.random() * 0.6), size1: size * 1.6, alpha, drag: 1.5 });
  };
  FX.ember = (p, color = 0xffa040) => emit(FX.add, p.x + (Math.random() - 0.5) * 0.25, p.y, p.z + (Math.random() - 0.5) * 0.25, { color, vx: (Math.random() - 0.5) * 0.6, vy: 1.4 + Math.random() * 1.5, vz: (Math.random() - 0.5) * 0.6, life: 0.6 + Math.random() * 0.6, size: 0.14, size1: 0.02 });
  FX.mote = (p, color, size = 0.25, vy = 1, life = 1) => emit(FX.add, p.x, p.y, p.z, { color, vx: (Math.random() - 0.5) * 0.8, vy: vy * (0.5 + Math.random()), vz: (Math.random() - 0.5) * 0.8, life, size, size1: 0 });
  FX.burst = (p, color, n, speed, size = 0.3, life = 0.6) => {
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; emit(FX.add, p.x, p.y, p.z, { color, vx: Math.cos(a) * speed, vy: 0.5 + Math.random(), vz: Math.sin(a) * speed, life, size, size1: 0.02, drag: 2.5 }); }
  };
  FX.raw = (additive, p, o) => emit(additive ? FX.add : FX.norm, p.x, p.y, p.z, o);

  // sweeping slash ribbon. a = arc centre direction, b = sweep direction (both unit, perpendicular)
  function arcGeo(arc, inner) {
    const n = 32, P = [], S = [], I = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, ang = -arc / 2 + arc * t, c = Math.cos(ang), s = Math.sin(ang);
      P.push(c * inner, s * inner, 0, c, s, 0); S.push(t, 0, t, 1);
      if (i < n) { const k = i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('st', new T.Float32BufferAttribute(S, 2)); g.setIndex(I); return g;
  }
  const M4 = new T.Matrix4(), N3 = new T.Vector3();
  FX.arc = (center, a, b, radius, color = 0xfff0c0, arc = 2.6, dur = 0.2, inner = 0.42) => {
    const s = FX.slashes.find((q) => q.t <= 0) || FX.slashes.reduce((x, y) => (x.t < y.t ? x : y));
    s.m.geometry.dispose(); s.m.geometry = arcGeo(arc, inner);
    N3.crossVectors(a, b); M4.makeBasis(a, b, N3); s.m.quaternion.setFromRotationMatrix(M4);
    s.m.position.copy(center); s.m.scale.setScalar(radius); s.m.material.uniforms.uColor.value.set(color);
    s.m.visible = true; s.t = s.dur = dur;
  };
  // legacy helper: horizontal sweep around a yaw
  FX.slash = (center, yaw, radius = 2, tilt = 0, color = 0xfff0c0, flip = false, arc = Math.PI) => {
    const a = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), b = new T.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)).multiplyScalar(flip ? -1 : 1);
    FX.arc(center, a, b, radius, color, Math.min(arc, Math.PI * 1.98), 0.25);
  };
  FX.ring = (p, color = 0xffffff, r1 = 4, dur = 0.4, r0 = 0.4) => {
    const s = FX.rings.find((q) => q.t <= 0) || FX.rings[0];
    s.m.position.set(p.x, p.y + 0.08, p.z); s.m.material.color.set(color); s.m.visible = true; s.t = s.dur = dur; s.r0 = r0; s.r1 = r1;
  };
  FX.hitstop = (t) => { FX.stop = Math.max(FX.stop, t); };
  FX.shake = (a) => { FX.shakeA = Math.max(FX.shakeA, a); };

  FX.text = (worldPos, str, cls = '') => {
    const el = document.createElement('div'); el.className = 'ftxt ' + cls; el.textContent = str; FX.layer.appendChild(el);
    FX.texts.push({ el, p: worldPos.clone(), t: 0, dur: cls.includes('big') ? 1.2 : 0.8, ox: (Math.random() - 0.5) * 30 });
  };

  const v = new T.Vector3();
  FX.update = (dt, rdt, camera, W, H) => {
    for (const P of [FX.add, FX.norm]) {
      for (let k = P.live.length - 1; k >= 0; k--) {
        const i = P.live[k], d = P.data[i];
        d.life -= dt;
        if (d.life <= 0) { P.alpha[i] = 0; P.live[k] = P.live[P.live.length - 1]; P.live.pop(); P.free.push(i); continue; }
        const f = Math.exp(-d.drag * dt); d.vx *= f; d.vz *= f; d.vy = d.vy * f + d.g * dt;
        P.pos[i * 3] += d.vx * dt; P.pos[i * 3 + 1] += d.vy * dt; P.pos[i * 3 + 2] += d.vz * dt;
        const t = 1 - d.life / d.max;
        P.size[i] = d.s0 + (d.s1 - d.s0) * t; P.alpha[i] = d.a0 * (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85);
      }
      const g = P.pts.geometry; g.attributes.position.needsUpdate = g.attributes.alpha.needsUpdate = g.attributes.size.needsUpdate = g.attributes.color.needsUpdate = true;
      P.pts.material.uniforms.uScale.value = H * 0.9;
    }
    for (const s of FX.slashes) if (s.t > 0) { s.t -= rdt; const k = 1 - Math.max(0, s.t) / s.dur, u = s.m.material.uniforms; u.uHead.value = Math.min(1.25, k * 2.6); u.uOp.value = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55; if (s.t <= 0) s.m.visible = false; }
    for (const s of FX.rings) if (s.t > 0) { s.t -= dt; const k = 1 - Math.max(0, s.t) / s.dur; s.m.scale.setScalar(B.lerp(s.r0, s.r1, 1 - (1 - k) * (1 - k))); s.m.material.opacity = (1 - k) * 0.9; if (s.t <= 0) s.m.visible = false; }
    for (let i = FX.texts.length - 1; i >= 0; i--) {
      const t = FX.texts[i]; t.t += rdt; const k = t.t / t.dur;
      if (k >= 1) { t.el.remove(); FX.texts.splice(i, 1); continue; }
      v.copy(t.p); v.y += k * 1.2; v.project(camera);
      if (v.z > 1) { t.el.style.opacity = 0; continue; }
      const x = (v.x * 0.5 + 0.5) * W + t.ox * k, y = (-v.y * 0.5 + 0.5) * H;
      const sc = k < 0.15 ? 0.6 + k / 0.15 * 0.7 : 1.3 - Math.min(0.3, (k - 0.15) * 1.5);
      t.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${sc})`; t.el.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
    }
  };
  FX.clear = () => {
    for (const P of [FX.add, FX.norm]) { for (const i of P.live) { P.alpha[i] = 0; P.free.push(i); } P.live.length = 0; }
    FX.texts.forEach((t) => t.el.remove()); FX.texts.length = 0;
  };
})();
