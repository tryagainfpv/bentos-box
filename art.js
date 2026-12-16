// ============================================================
//  BENTO — Art kit for puzzle groves
//  Standards: nothing is a bare box. Rock is layered and uneven with mossy caps, drips, tufts and vines;
//  water ripples, shimmers and foams at its edges; ice is glossy with a moving sheen; ghosts flicker.
//  Small parts are merged into one vertex-coloured mesh per object to keep draw calls low.
// ============================================================
(function () {
  const T = THREE;
  B.shaderT = { value: 0 };
  B.fogU = { c: { value: new T.Color(0x152029) }, n: { value: 20 }, f: { value: 75 } };
  const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

  // ---- merge many small coloured parts into one geometry ----
  B.merge = (parts) => {
    const P = [], C = [], col = new T.Color();
    for (const p of parts) {
      const g = (p.geo.index ? p.geo.toNonIndexed() : p.geo.clone()); if (p.m) g.applyMatrix4(p.m);
      const pos = g.attributes.position, pc = g.attributes.color; col.set(p.color ?? 0xffffff);
      for (let i = 0; i < pos.count; i++) { P.push(pos.getX(i), pos.getY(i), pos.getZ(i)); if (pc && p.color === undefined) C.push(pc.getX(i), pc.getY(i), pc.getZ(i)); else { const j = p.jit ? 1 + (h3(i, P.length, 3) - 0.5) * p.jit : 1; C.push(col.r * j, col.g * j, col.b * j); } }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
  };
  const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
  B.M = M;
  let vcm = null; B.vcMat = () => vcm || (vcm = new T.MeshToonMaterial({ vertexColors: true, gradientMap: B.ramp }));
  B.vcMesh = (geo, outline = 0.035) => { const m = new T.Mesh(geo, B.vcMat()); m.castShadow = true; m.receiveShadow = true; if (outline) B.outline(m, outline); return m; };

  // ---- an uneven, layered rock column; its top face is flat at y = 0 (matches the collider) ----
  B.rockColumn = (w, d, H, seed, tone) => {
    const sx = Math.max(2, Math.round(w / 0.7)), sy = Math.max(2, Math.round(H / 0.8)), sz = Math.max(2, Math.round(d / 0.7));
    const g = new T.BoxGeometry(w, H, d, sx, sy, sz); g.translate(0, -H / 2, 0);
    const p = g.attributes.position, cols = [], base = new T.Color(tone ?? [0x8d8a84, 0x847e75, 0x948d82][seed % 3]), c = new T.Color(), moss = new T.Color(0x4e6e34);
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ex = Math.abs(Math.abs(x) - w / 2) < 1e-3, ez = Math.abs(Math.abs(z) - d / 2) < 1e-3;
      if (y < -0.08) { const n = (h3(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50) + seed) - 0.45) * 0.32 + Math.sin(y * 1.7 + seed) * 0.06;
        if (ex) x += Math.sign(x) * n; if (ez) z += Math.sign(z) * n; if (y < -H + 0.5) { x *= 0.92; z *= 0.92; } }
      p.setXYZ(i, x, y, z);
      const band = Math.floor((y + seed * 0.37) / 0.6), k = 0.84 + 0.16 * ((band * 7 + seed) % 3) / 2, dk = Math.max(0.28, 1 - Math.min(0.72, -y * 0.075));
      c.copy(base).multiplyScalar(k * dk); if (y > -0.7) c.lerp(moss, 0.55 * (1 + y / 0.7)); cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    const n = g.toNonIndexed(); n.computeVertexNormals(); return n;
  };
  // ---- grassy cap, moss drips, tufts, flowers and hanging vines for a w×d top ----
  B.rockDecor = (w, d, seed, opts = {}) => {
    const r = B.rng(seed * 31 + 7), parts = [], grass = opts.grass ?? 0x5f8a3a;
    parts.push({ geo: new T.BoxGeometry(w + 0.16, 0.16, d + 0.16, 2, 1, 2), color: grass, m: M(0, 0.02, 0), jit: 0.12 });
    const per = 2 * (w + d), nd = Math.round(per / 0.42);
    for (let i = 0; i < nd; i++) { let u = (i / nd) * per, x, z; if (u < w) { x = -w / 2 + u; z = -d / 2 - 0.09; } else if ((u -= w) < d) { x = w / 2 + 0.09; z = -d / 2 + u; } else if ((u -= d) < w) { x = w / 2 - u; z = d / 2 + 0.09; } else { u -= w; x = -w / 2 - 0.09; z = d / 2 - u; }
      const L = r.range(0.18, 0.75); parts.push({ geo: new T.ConeGeometry(r.range(0.07, 0.15), L, 4), color: r() < 0.5 ? 0x3e5e2a : 0x4a6e30, m: M(x, -0.05 - L / 2, z, Math.PI, r() * 3) }); }
    const nt = Math.round(w * d * 0.9) + 3;
    for (let i = 0; i < nt; i++) { const x = r.range(-w / 2 + 0.1, w / 2 - 0.1), z = r.range(-d / 2 + 0.1, d / 2 - 0.1); if (Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z)) > 0.55 && r() < 0.7) continue;
      for (let k = 0; k < 3; k++) parts.push({ geo: new T.ConeGeometry(0.05, r.range(0.25, 0.5), 3), color: r() < 0.5 ? 0x6e9a40 : 0x7aae48, m: M(x + (k - 1) * 0.07, 0.25, z, (r() - 0.5) * 0.5, 0, (k - 1) * 0.35) });
      if (r() < 0.28) parts.push({ geo: new T.IcosahedronGeometry(0.08, 0), color: r.pick([0xffb8d0, 0xfff4e0, 0xffe070, 0xb8c8ff]), m: M(x + 0.12, 0.33, z) }); }
    if (opts.vines) for (let v = 0; v < Math.min(3, 1 + (seed % 3)); v++) {
      const side = (seed + v) % 4, along = r.range(-0.4, 0.4), len = Math.min(opts.vines, r.range(1.5, 4));
      for (let y = 0; y < len; y += 0.28) { const sx = side === 0 ? w / 2 + 0.06 : side === 1 ? -w / 2 - 0.06 : along * w, sz = side === 2 ? d / 2 + 0.06 : side === 3 ? -d / 2 - 0.06 : along * d;
        parts.push({ geo: new T.BoxGeometry(0.16, 0.2, 0.05), color: r() < 0.5 ? 0x3e7a30 : 0x58923a, m: M(sx + Math.sin(y * 3) * 0.05, -0.15 - y, sz, 0, side < 2 ? Math.PI / 2 : 0, Math.sin(y * 5) * 0.5) }); }
    }
    if (opts.mush) for (let k = 0; k < 2; k++) { const x = r.range(-w / 2, w / 2) * 0.8, z = d / 2 + 0.05; parts.push({ geo: new T.SphereGeometry(0.16, 6, 4, 0, 6.3, 0, 1.6), color: 0xd06a8a, m: M(x, -r.range(0.6, 2), z, Math.PI / 2, 0, 0, 1, 1, 0.6) }); }
    return B.merge(parts);
  };
  // ---- trees for the grove gates ----
  B.treeGeo = (kind, seed) => {
    const r = B.rng(seed * 13 + 5), parts = [], trunk = 0x6a4a2e;
    if (kind === 'pine') {
      parts.push({ geo: new T.CylinderGeometry(0.22, 0.32, 2.4, 6), color: trunk, m: M(0, 1.2, 0) });
      [[2.3, 2.6, 2.0], [1.85, 2.3, 3.3], [1.35, 2.0, 4.5], [0.8, 1.5, 5.5]].forEach(([rad, h, y], i) => parts.push({ geo: new T.ConeGeometry(rad, h, 7), color: [0x2e5a34, 0x386a3a, 0x2a5030, 0x3a7040][i], m: M(0, y + h / 2 - 0.4, 0, 0, r() * 3), jit: 0.1 }));
    } else {
      parts.push({ geo: new T.CylinderGeometry(0.28, 0.4, 3.0, 6), color: trunk, m: M(0, 1.5, 0) });
      parts.push({ geo: new T.CylinderGeometry(0.1, 0.14, 1.4, 5), color: trunk, m: M(0.4, 2.8, 0, 0, 0, -0.7) });
      for (let k = 0; k < 4; k++) parts.push({ geo: new T.IcosahedronGeometry(r.range(1.1, 1.6), 0), color: r.pick([0x4a7a38, 0x568a40, 0x3e6a30, 0x6a8a3a]), m: M(r.range(-0.9, 0.9), r.range(3.3, 4.6), r.range(-0.9, 0.9), r() * 3, r() * 3, 0), jit: 0.12 });
    }
    return B.merge(parts);
  };

  // ---- water: ripples, moving caustics, shimmer sparkles and foamy edges ----
  const fogV = 'varying float vFog;', fogF = 'uniform vec3 uFogC; uniform float uFogN, uFogF; varying float vFog;';
  const fogApply = 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogC, smoothstep(uFogN, uFogF, vFog));';
  let wm = null;
  B.waterMat = () => wm || (wm = new T.ShaderMaterial({
    uniforms: { uT: B.shaderT, uFogC: B.fogU.c, uFogN: B.fogU.n, uFogF: B.fogU.f },
    transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `attribute float edge; varying float vEdge; varying vec2 vW; ${fogV}
      void main(){ vEdge = edge; vec4 wp = modelMatrix * vec4(position,1.); vW = wp.xz; vec4 mv = viewMatrix * wp; vFog = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT; varying float vEdge; varying vec2 vW; ${fogF}
      float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 p = vW;
        float n = sin(p.x*1.3 + uT*1.1)*sin(p.y*1.1 - uT*0.9) + 0.5*sin((p.x+p.y)*2.3 + uT*1.7) + 0.3*sin(length(p*0.7)*3. - uT*2.);
        vec3 deep = vec3(0.06,0.22,0.36), shal = vec3(0.15,0.45,0.62);
        vec3 c = mix(deep, shal, 0.5 + 0.22*n + 0.25*(1.-vEdge));
        float cau = pow(abs(sin(p.x*2.1 + n*1.8 + uT*0.9) * sin(p.y*1.9 - n*1.8 + uT*0.7)), 5.);
        c += cau * vec3(0.24,0.4,0.45);
        vec2 cell = floor(p*4.); float tw = hs(cell + floor(uT*2.5));
        float sp = step(0.965, tw) * smoothstep(0.5, 0.0, length(fract(p*4.)-.5));
        c += sp * vec3(0.9,1.,1.);
        float foam = smoothstep(0.16, 0.0, vEdge) * (0.65 + 0.35*sin(uT*3. + p.x*5. + p.y*3.));
        c = mix(c, vec3(0.88,0.96,1.), foam*0.85);
        gl_FragColor = vec4(c, 0.86 + foam*0.14);
        ${fogApply}
      }`,
  }));
  // falling water for waterfalls
  let fm = null;
  B.fallMat = () => fm || (fm = new T.ShaderMaterial({
    uniforms: { uT: B.shaderT, uFogC: B.fogU.c, uFogN: B.fogU.n, uFogF: B.fogU.f }, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `varying vec2 vU; ${fogV} void main(){ vU = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vFog = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT; varying vec2 vU; ${fogF}
      void main(){ float s = sin(vU.x*40. + sin(vU.x*13.)*3.) * 0.5 + 0.5; float f = fract(vU.y*3. + uT*1.6 + s*0.4);
        vec3 c = mix(vec3(0.3,0.62,0.8), vec3(0.92,0.98,1.), smoothstep(0.55,1.,f) * (0.6+0.4*s));
        float a = (0.65 + 0.3*s) * smoothstep(0.,0.08,vU.x) * smoothstep(1.,0.92,vU.x);
        gl_FragColor = vec4(c, a); ${fogApply} }`,
  }));
  // ---- ice: glossy, faceted, with a sheen sweeping across it ----
  let im = null;
  B.iceMat = () => im || (im = new T.ShaderMaterial({
    uniforms: { uT: B.shaderT, uFogC: B.fogU.c, uFogN: B.fogU.n, uFogF: B.fogU.f }, transparent: true,
    vertexShader: `varying vec3 vN, vV, vW; ${fogV}
      void main(){ vec4 wp = modelMatrix * vec4(position,1.); vW = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); vec4 mv = viewMatrix * wp; vFog = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT; varying vec3 vN, vV, vW; ${fogF}
      void main(){ vec3 N = normalize(vN), V = normalize(vV), L = normalize(vec3(-0.4,0.85,0.35));
        float fr = pow(1. - abs(dot(N,V)), 2.2);
        vec3 c = mix(vec3(0.55,0.8,0.97), vec3(0.3,0.55,0.88), 0.5 + 0.5*N.y*-0.6);
        c *= 0.8 + 0.25*max(dot(N,L),0.);
        float sheen = smoothstep(0.1, 0.0, abs(fract((vW.x + vW.y*0.7 + vW.z)*0.11 - uT*0.18) - 0.5));
        float spec = pow(max(dot(reflect(-L,N), V), 0.), 36.);
        float crack = smoothstep(0.035, 0.0, abs(sin(vW.x*3.1 + sin(vW.y*4.)*1.3) * sin(vW.z*2.7 - vW.y*1.7))) * 0.35;
        c += fr*vec3(0.75,0.9,1.) + sheen*0.45 + spec*1.2 + crack;
        gl_FragColor = vec4(c, 0.8 + fr*0.18); ${fogApply} }`,
  }));
  // ---- ghost platforms: faint shimmer when hidden, glowing solid when revealed (uniform per material) ----
  B.ghostMat = () => new T.ShaderMaterial({
    uniforms: { uT: B.shaderT, uOn: { value: 0 }, uFogC: B.fogU.c, uFogN: B.fogU.n, uFogF: B.fogU.f }, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vN, vV, vW; ${fogV}
      void main(){ vec4 wp = modelMatrix * vec4(position,1.); vW = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); vec4 mv = viewMatrix * wp; vFog = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT, uOn; varying vec3 vN, vV, vW; ${fogF}
      void main(){ float fr = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.6);
        float scan = 0.5 + 0.5*sin(vW.y*9. - uT*4.);
        vec3 off = vec3(0.55,0.4,0.95), on = vec3(1.,0.86,0.55);
        vec3 c = mix(off, on, uOn) * (0.55 + 0.6*fr) + scan*0.12;
        float a = mix(0.05 + 0.12*fr*(0.6+0.4*sin(uT*2.+vW.x)), 0.78 + 0.2*fr, uOn);
        gl_FragColor = vec4(c, a); ${fogApply} }`,
  });
})();
