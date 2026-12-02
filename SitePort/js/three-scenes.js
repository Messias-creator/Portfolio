/* Cenas 3D do portfólio: modelos provisórios, miniaturas, hero e visualizador. */
window.P3D = (() => {
  const T = window.THREE;
  if (!T) return null;

  /* ---------- utilidades ---------- */
  const lin = c => new T.Color(c).convertSRGBToLinear();
  const M = (c, o) => { o = Object.assign({ roughness: 0.6, metalness: 0.05 }, o || {}); if (o.emissive) o.emissive = lin(o.emissive); return new T.MeshStandardMaterial(Object.assign(o, { color: lin(c) })); };
  const shade = (c, l, s) => { const k = new T.Color(c); k.offsetHSL(0, s || 0, l); return '#' + k.getHexString(); };
  function mesh(g, m, p, r, s) {
    const o = new T.Mesh(g, m);
    if (p) o.position.set(p[0], p[1], p[2]);
    if (r) o.rotation.set(r[0], r[1], r[2]);
    if (s) o.scale.set(s[0], s[1], s[2]);
    return o;
  }
  const lathe = (pts, seg) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg || 40);
  function rng(seed) { let s = seed % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }
  const glow = (c, i) => M(c, { emissive: c, emissiveIntensity: i || 1.2, roughness: 0.3 });

  /* ---------- modelos provisórios (até o artista enviar os próprios) ---------- */
  const SHAPES = {
    bust(c) {
      const g = new T.Group(), skin = M(c, { roughness: 0.5 }), cloth = M(shade(c, -0.42, -0.25)),
        metal = M('#9aa0a8', { metalness: 0.85, roughness: 0.32 }), gold = M('#c9a24a', { metalness: 0.9, roughness: 0.3 });
      g.add(mesh(new T.SphereGeometry(0.62, 40, 28), skin, [0, 1.2, 0], null, [0.86, 1.08, 0.94]));
      g.add(mesh(new T.ConeGeometry(0.1, 0.26, 16), skin, [0, 1.12, 0.56], [Math.PI / 2.3, 0, 0]));
      g.add(mesh(new T.SphereGeometry(0.2, 20, 14), skin, [0, 0.78, 0.22], null, [1.1, 0.7, 1]));
      g.add(mesh(new T.CylinderGeometry(0.24, 0.32, 0.55, 24), skin, [0, 0.55, 0]));
      g.add(mesh(new T.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), cloth, [0, 0.02, 0], null, [1.25, 0.8, 0.75]));
      [-1, 1].forEach(sd => {
        g.add(mesh(new T.SphereGeometry(0.42, 28, 18, 0, Math.PI * 2, 0, Math.PI / 1.8), metal, [sd * 0.92, 0.5, 0], [0, 0, sd * -0.45], [0.95, 0.75, 0.95]));
        g.add(mesh(new T.TorusGeometry(0.4, 0.035, 10, 40), gold, [sd * 0.92, 0.52, 0], [Math.PI / 2, sd * 0.45, 0]));
      });
      g.add(mesh(new T.TorusGeometry(0.57, 0.06, 12, 48), gold, [0, 1.42, 0], [Math.PI / 2 - 0.2, 0, 0]));
      g.add(mesh(new T.OctahedronGeometry(0.1), glow('#ff7a3a', 1.4), [0, 1.53, 0.55]));
      g.add(mesh(new T.CylinderGeometry(0.9, 1.05, 0.12, 40), M('#2a2a30', { roughness: 0.4 }), [0, -0.06, 0]));
      return g;
    },
    lantern(c) {
      const g = new T.Group(), metal = M(c, { metalness: 0.75, roughness: 0.38 }), glass = M('#ffd9a0', { transparent: true, opacity: 0.35, roughness: 0.1 });
      g.add(mesh(lathe([[0, 0], [0.62, 0], [0.66, 0.08], [0.5, 0.16], [0.46, 0.22], [0, 0.22]]), metal));
      g.add(mesh(new T.CylinderGeometry(0.42, 0.42, 1.2, 24, 1, true), glass, [0, 0.82, 0]));
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(mesh(new T.BoxGeometry(0.07, 1.24, 0.07), metal, [Math.cos(a) * 0.44, 0.82, Math.sin(a) * 0.44], [0, -a, 0])); }
      g.add(mesh(lathe([[0, 1.42], [0.56, 1.42], [0.5, 1.5], [0.2, 1.86], [0.08, 1.95], [0, 1.95]]), metal));
      g.add(mesh(new T.TorusGeometry(0.22, 0.04, 10, 32), metal, [0, 2.15, 0]));
      g.add(mesh(new T.SphereGeometry(0.16, 20, 14), glow('#ffb347', 2), [0, 0.7, 0]));
      g.add(mesh(new T.CylinderGeometry(0.05, 0.05, 0.4, 12), M('#eee8d8'), [0, 0.45, 0]));
      return g;
    },
    rover(c) {
      const g = new T.Group(), body = M(c, { roughness: 0.45 }), dark = M('#2b2d33', { roughness: 0.7 }), acc = M('#e0a030', { roughness: 0.4 });
      g.add(mesh(new T.BoxGeometry(2.2, 0.5, 1.2), body, [0, 0.75, 0]));
      g.add(mesh(new T.BoxGeometry(1.2, 0.4, 1), body, [-0.3, 1.18, 0]));
      g.add(mesh(new T.BoxGeometry(0.5, 0.06, 1.24), acc, [0.6, 1.01, 0]));
      [-0.8, 0, 0.8].forEach(x => [-0.72, 0.72].forEach(z => {
        g.add(mesh(new T.CylinderGeometry(0.32, 0.32, 0.26, 24), dark, [x, 0.32, z], [Math.PI / 2, 0, 0]));
        g.add(mesh(new T.CylinderGeometry(0.14, 0.14, 0.28, 12), body, [x, 0.32, z], [Math.PI / 2, 0, 0]));
      }));
      g.add(mesh(new T.CylinderGeometry(0.05, 0.05, 0.8, 10), dark, [0.7, 1.4, -0.35]));
      g.add(mesh(new T.BoxGeometry(0.4, 0.22, 0.3), body, [0.7, 1.85, -0.35]));
      g.add(mesh(new T.SphereGeometry(0.07, 12, 8), glow('#5ee0ff', 1.6), [0.92, 1.85, -0.35]));
      g.add(mesh(new T.SphereGeometry(0.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 3.2), M('#d8d8d8', { side: T.DoubleSide, metalness: 0.5 }), [-0.5, 1.55, 0.2], [0.6, 0, 0.4]));
      return g;
    },
    ruins(c) {
      const g = new T.Group(), st = M(c, { roughness: 0.9 }), st2 = M(shade(c, -0.08), { roughness: 0.9 }), r = rng(7);
      g.add(mesh(new T.BoxGeometry(3.4, 0.2, 2.4), st2, [0, 0.1, 0]));
      [[-1.2, -0.7, 1.9], [-0.4, -0.7, 1.1], [0.4, -0.7, 2.2], [1.2, -0.7, 0.6], [-1.2, 0.7, 0.9], [1.2, 0.7, 1.6]].forEach(([x, z, h]) => {
        g.add(mesh(new T.CylinderGeometry(0.2, 0.23, h, 16), st, [x, 0.2 + h / 2, z], [0, 0, (r() - 0.5) * 0.06]));
        g.add(mesh(new T.BoxGeometry(0.56, 0.12, 0.56), st2, [x, 0.26, z]));
        if (h > 1.5) g.add(mesh(new T.BoxGeometry(0.56, 0.14, 0.56), st2, [x, 0.2 + h, z]));
      });
      g.add(mesh(new T.BoxGeometry(1.6, 0.22, 0.5), st2, [-0.8, 2.15, -0.7], [0, 0, -0.04]));
      g.add(mesh(new T.TorusGeometry(0.6, 0.16, 10, 24, Math.PI), st, [0.4, 0.26, 0.6], [-Math.PI / 2 + 0.25, 0, 0.3]));
      for (let i = 0; i < 9; i++) g.add(mesh(new T.DodecahedronGeometry(0.06 + r() * 0.14), st2, [(r() - 0.5) * 3, 0.26, (r() - 0.5) * 2]));
      return g;
    },
    mushroom(c) {
      const g = new T.Group(), cap = M(c, { roughness: 0.45 }), stem = M('#efe3cc', { roughness: 0.6 }), dot = M('#fff6e6');
      g.add(mesh(lathe([[0, 0], [0.42, 0], [0.36, 0.3], [0.3, 0.8], [0.34, 1.2], [0, 1.25]]), stem));
      g.add(mesh(new T.SphereGeometry(0.95, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), cap, [0, 1.15, 0], null, [1, 0.72, 1]));
      g.add(mesh(new T.CircleGeometry(0.95, 40), M('#d9c3a0', { side: T.DoubleSide }), [0, 1.15, 0], [Math.PI / 2, 0, 0]));
      const r = rng(11);
      for (let i = 0; i < 11; i++) { const a = r() * Math.PI * 2, t = 0.3 + r() * 0.9; g.add(mesh(new T.SphereGeometry(0.07 + r() * 0.07, 12, 8), dot, [Math.cos(a) * Math.sin(t) * 0.95, 1.15 + Math.cos(t) * 0.69, Math.sin(a) * Math.sin(t) * 0.95], null, [1, 0.5, 1])); }
      [-0.13, 0.13].forEach(x => { g.add(mesh(new T.SphereGeometry(0.075, 14, 10), M('#1b1b1f', { roughness: 0.2 }), [x, 0.82, 0.33])); });
      g.add(mesh(new T.TorusGeometry(0.08, 0.02, 8, 16, Math.PI), M('#1b1b1f'), [0, 0.66, 0.36], [0, 0, Math.PI]));
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.3; g.add(mesh(new T.ConeGeometry(0.06, 0.4 + r() * 0.25, 6), M('#6cae5a'), [Math.cos(a) * 0.62, 0.2, Math.sin(a) * 0.62], [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5])); }
      return g;
    },
    helmet(c) {
      const g = new T.Group(), sh = M(c, { metalness: 0.6, roughness: 0.42 }), dk = M('#1e2126', { metalness: 0.4, roughness: 0.5 });
      g.add(mesh(new T.SphereGeometry(1, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.62), sh, [0, 0.4, 0], null, [0.9, 1.05, 1.05]));
      g.add(mesh(new T.SphereGeometry(0.93, 40, 16, -Math.PI * 0.32, Math.PI * 0.64, Math.PI * 0.42, Math.PI * 0.2), glow('#ff6a2b', 0.9), [0, 0.42, 0.04], null, [0.9, 1.05, 1.08]));
      [-1, 1].forEach(sd => {
        g.add(mesh(new T.CylinderGeometry(0.3, 0.3, 0.16, 24), dk, [sd * 0.88, 0.25, 0], [0, 0, Math.PI / 2]));
        g.add(mesh(new T.BoxGeometry(0.08, 0.5, 0.12), sh, [sd * 0.95, 0.85, -0.12], [0, 0, sd * 0.25]));
      });
      g.add(mesh(new T.BoxGeometry(0.16, 0.2, 1.5), dk, [0, 1.42, -0.1], [0.12, 0, 0]));
      g.add(mesh(new T.CylinderGeometry(0.88, 0.95, 0.24, 40, 1, true), dk, [0, -0.1, 0], null, [0.92, 1, 1.05]));
      return g;
    },
    vase(c) {
      const g = new T.Group(), cer = M(c, { roughness: 0.35 }), gold = M('#d8b46a', { metalness: 0.8, roughness: 0.35 });
      g.add(mesh(lathe([[0, 0], [0.4, 0], [0.42, 0.06], [0.36, 0.14], [0.6, 0.6], [0.82, 1.1], [0.74, 1.5], [0.42, 1.9], [0.34, 2.2], [0.5, 2.4], [0.46, 2.44], [0.3, 2.3], [0, 2.3]], 48), cer));
      [0.16, 1.1, 2.36].forEach((y, i) => g.add(mesh(new T.TorusGeometry([0.38, 0.82, 0.48][i], 0.03, 8, 48), gold, [0, y, 0], [Math.PI / 2, 0, 0])));
      [-1, 1].forEach(sd => g.add(mesh(new T.TorusGeometry(0.26, 0.05, 10, 24, Math.PI * 1.2), cer, [sd * 0.62, 1.85, 0], [0, 0, sd > 0 ? -1.1 : Math.PI + 1.1 - Math.PI * 0.2])));
      return g;
    },
    spirit(c) {
      const g = new T.Group(), b = M(c, { roughness: 0.3, emissive: shade(c, -0.2), emissiveIntensity: 0.25 });
      g.add(mesh(new T.TorusKnotGeometry(0.75, 0.24, 160, 20, 2, 3), b, [0, 1.25, 0]));
      const r = rng(5);
      for (let i = 0; i < 14; i++) g.add(mesh(new T.IcosahedronGeometry(0.04 + r() * 0.09, 1), glow(shade(c, 0.2), 1.3), [(r() - 0.5) * 2.6, r() * 2.6, (r() - 0.5) * 1.6]));
      g.add(mesh(new T.CylinderGeometry(0.55, 0.7, 0.14, 32), M('#2a2a30'), [0, 0.07, 0]));
      return g;
    },
    city(c) {
      const g = new T.Group(), r = rng(21), cols = ['#ff3d7f', '#38d5ff', '#ffb02e'];
      g.add(mesh(new T.BoxGeometry(3.6, 0.1, 2.8), M('#202024'), [0, 0.05, 0]));
      for (let x = -3; x <= 3; x++) for (let z = -2; z <= 2; z++) {
        if (x === 0 || z === 0) continue;
        const h = 0.4 + r() * r() * 2.6, w = 0.34 + r() * 0.12;
        g.add(mesh(new T.BoxGeometry(w, h, w), M(shade(c, (r() - 0.5) * 0.12), { roughness: 0.7 }), [x * 0.5, 0.1 + h / 2, z * 0.5]));
        if (r() > 0.55) g.add(mesh(new T.BoxGeometry(w * 1.02, 0.04, w * 1.02), glow(cols[Math.floor(r() * 3)], 1.6), [x * 0.5, 0.1 + h * (0.3 + r() * 0.6), z * 0.5]));
      }
      return g;
    }
  };

  /* ---------- modos de material ---------- */
  const CLAY = M('#bdb8b0', { roughness: 0.75 });
  function setMode(obj, mode, ac, clip) {
    obj.traverse(o => {
      if (!o.isMesh) return;
      if (!o.userData.orig) o.userData.orig = o.material;
      let m;
      if (mode === 'wire') m = new T.MeshBasicMaterial({ color: lin(ac), wireframe: true, transparent: true, opacity: 0.8 });
      else if (mode === 'clay') m = CLAY.clone();
      else m = Array.isArray(o.userData.orig) ? o.userData.orig.map(x => x.clone()) : o.userData.orig.clone();
      if (clip) (Array.isArray(m) ? m : [m]).forEach(x => { x.clippingPlanes = clip; x.side = T.DoubleSide; });
      o.material = m;
    });
    return obj;
  }

  /* centraliza e escala para ~2.4 de altura, base apoiada no chão */
  function normalize(src) {
    const box = new T.Box3().setFromObject(src), size = box.getSize(new T.Vector3()), ctr = box.getCenter(new T.Vector3());
    const k = 2.4 / Math.max(size.x, size.y, size.z, 1e-6);
    const g = new T.Group(); src.position.sub(ctr); g.add(src); g.scale.setScalar(k);
    return g;
  }

  function lights(scene, ac) {
    scene.add(new T.HemisphereLight('#c9cfdc', '#1a1512', 0.7));
    const k = new T.DirectionalLight('#fff1e0', 1.25); k.position.set(3, 5, 4); scene.add(k);
    const r = new T.DirectionalLight(lin(ac || '#ff6a2b'), 1.1); r.position.set(-4, 2, -3); scene.add(r);
    const f = new T.DirectionalLight('#9fb4ff', 0.35); f.position.set(-3, -1, 4); scene.add(f);
  }

  function fit(cam, obj, aspect, pad) {
    const sph = new T.Box3().setFromObject(obj).getBoundingSphere(new T.Sphere());
    const v = T.MathUtils.degToRad(cam.fov), h = 2 * Math.atan(Math.tan(v / 2) * aspect);
    const d = sph.radius / Math.sin(Math.min(v, h) / 2) * (pad || 1.05);
    const dir = new T.Vector3(0.62, 0.32, 1).normalize();
    cam.position.copy(sph.center).addScaledVector(dir, d);
    cam.near = d / 50; cam.far = d * 10; cam.aspect = aspect; cam.updateProjectionMatrix();
    cam.lookAt(sph.center);
    return sph;
  }

  function dispose(obj) {
    obj.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m !== CLAY && m.dispose());
    });
  }

  /* ---------- modelos enviados (.glb) ---------- */
  const cache = {};
  function loadGLB(url) {
    if (!cache[url]) cache[url] = new Promise((res, rej) => new T.GLTFLoader().load(url, g => res(g.scene), undefined, rej));
    return cache[url].then(s => s.clone(true));
  }
  function getObject(p, url) {
    if (url) return loadGLB(url).then(normalize);
    const f = SHAPES[p && p.shape] || SHAPES.vase;
    return Promise.resolve(normalize(f((p && p.color) || '#999')));
  }

  /* ---------- miniaturas (render, wireframe, clay) ---------- */
  let TR = null;
  const thumbCache = {};
  function thumb(p, mode, ac, w) {
    const ratio = p.ratio || 1, h = Math.round(w * ratio), key = [p.shape, p.color, ratio, mode, ac, w].join('|');
    if (thumbCache[key]) return thumbCache[key];
    try {
      if (!TR) { TR = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); TR.outputEncoding = T.sRGBEncoding; TR.setPixelRatio(1); }
      TR.setSize(w, h, false);
      const sc = new T.Scene(); sc.background = new T.Color(mode === 'wire' ? '#0b0b0d' : '#18181d');
      lights(sc, ac);
      const obj = setMode(normalize((SHAPES[p.shape] || SHAPES.vase)(p.color)), mode, ac);
      obj.rotation.y = -0.35; sc.add(obj);
      if (mode !== 'wire') sc.add(mesh(new T.CircleGeometry(1.7, 64), new T.MeshBasicMaterial({ color: lin('#0f0f13') }), [0, -1.21, 0], [-Math.PI / 2, 0, 0]));
      const cam = new T.PerspectiveCamera(30, w / h); fit(cam, obj, w / h, 0.92);
      TR.render(sc, cam);
      const url = TR.domElement.toDataURL('image/jpeg', 0.86);
      dispose(sc);
      return (thumbCache[key] = url);
    } catch (e) { return ''; }
  }

  /* texturas de exemplo para o breakdown (substituídas pelas enviadas) */
  function swatches(color) {
    const out = [], S = 256, r = rng(3);
    const mk = (label, draw) => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); draw(x); out.push([label, c.toDataURL('image/jpeg', 0.8)]); };
    const blobs = (x, n, col, a) => { for (let i = 0; i < n; i++) { x.fillStyle = col(i); x.globalAlpha = a; x.beginPath(); x.arc(r() * S, r() * S, 4 + r() * 30, 0, 7); x.fill(); } x.globalAlpha = 1; };
    mk('Base color', x => { x.fillStyle = color; x.fillRect(0, 0, S, S); blobs(x, 90, () => shade(color, (r() - 0.5) * 0.2), 0.5); });
    mk('Normal', x => { x.fillStyle = '#8080ff'; x.fillRect(0, 0, S, S); for (let i = 0; i < 60; i++) { const gx = r() * S, gy = r() * S, rr = 6 + r() * 22, g = x.createRadialGradient(gx - rr / 3, gy - rr / 3, 1, gx, gy, rr); g.addColorStop(0, '#b0a0ff'); g.addColorStop(1, '#5a70f0'); x.fillStyle = g; x.beginPath(); x.arc(gx, gy, rr, 0, 7); x.fill(); } });
    mk('Roughness', x => { x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, S, S); blobs(x, 160, () => r() > 0.5 ? '#d0d0d0' : '#404040', 0.35); });
    mk('Ambient occlusion', x => { x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, S, S); blobs(x, 40, () => '#555', 0.25); });
    return out;
  }

  /* ---------- hero: render de um lado, wireframe do outro ---------- */
  function Hero(stage) {
    const r = new T.WebGLRenderer({ antialias: true, alpha: true });
    r.outputEncoding = T.sRGBEncoding; r.localClippingEnabled = true; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 100);
    let ac = '#ff6a2b', root = new T.Group(), spin = new T.Group(), src = null, key = null, vel = 0, tilt = 0, alive = true, visible = true, raf = 0;
    sc.add(root); root.add(spin);
    const lightGroup = new T.Group(); sc.add(lightGroup); lights(lightGroup, ac);
    const pA = new T.Plane(new T.Vector3(-1, 0, 0), 0), pB = new T.Plane(new T.Vector3(1, 0, 0), 0);
    const floor = mesh(new T.RingGeometry(1.15, 1.18, 96), new T.MeshBasicMaterial({ color: lin(ac), transparent: true, opacity: 0.5 }), [0, -1.22, 0], [-Math.PI / 2, 0, 0]);
    sc.add(floor);
    stage.appendChild(r.domElement);

    function layout() {
      const w = stage.clientWidth || 1, h = stage.clientHeight || 1, wide = w > 900;
      r.setSize(w, h, false);
      cam.aspect = w / h;
      cam.position.set(0, 0.35, wide ? 9.2 : 10.5); cam.lookAt(0, 0, 0);
      if (wide) cam.setViewOffset(w, h, -w * 0.2, 0, w, h); else cam.setViewOffset(w, h, 0, h * 0.13, w, h);
      cam.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(layout); ro.observe(stage);

    function set(p, url, accent) {
      ac = accent || ac; floor.material.color.copy(lin(ac));
      lightGroup.children[2] && lightGroup.children[2].color.copy(lin(ac));
      const k = (url || 'default') + '|' + ac;
      if (k === key) return; key = k;
      getObject(p, url).then(obj => {
        while (spin.children.length) { const c = spin.children.pop(); dispose(c); }
        src = obj;
        spin.add(setMode(obj, 'render', ac, [pA]));
        const w = obj.clone(true); w.traverse(o => { if (o.isMesh) o.userData = {}; });
        spin.add(setMode(w, 'wire', ac, [pB]));
      }).catch(() => { key = null; });
    }

    // arrastar para girar (touch: só horizontal, a rolagem vertical continua)
    let down = null;
    stage.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: e.pointerType }; });
    addEventListener('pointerup', () => { down = null; });
    stage.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y; down.x = e.clientX; down.y = e.clientY;
      vel = dx * 0.006; spin.rotation.y += vel;
      if (down.t === 'mouse') tilt = Math.max(-0.4, Math.min(0.4, tilt + dy * 0.004));
    });

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function loop() {
      raf = 0;
      if (!alive || !visible) return;
      if (!down) { spin.rotation.y += vel + (reduce ? 0 : 0.0035); vel *= 0.94; }
      root.rotation.x += (tilt - root.rotation.x) * 0.08;
      r.render(sc, cam);
      raf = requestAnimationFrame(loop);
    }
    function setVisible(v) { visible = v; if (v && !raf) raf = requestAnimationFrame(loop); }
    layout(); setVisible(true);
    return { set, setVisible, attach(el) { if (r.domElement.parentNode !== el) { el.appendChild(r.domElement); ro.disconnect(); stage = el; ro.observe(el); layout(); } } };
  }

  /* ---------- visualizador do projeto ---------- */
  function Viewer(box, p, url, ac) {
    const r = new T.WebGLRenderer({ antialias: true, alpha: true });
    r.outputEncoding = T.sRGBEncoding; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    box.prepend(r.domElement);
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 100);
    lights(sc, ac);
    const ctl = new T.OrbitControls(cam, r.domElement);
    ctl.enableDamping = true; ctl.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; ctl.autoRotateSpeed = 1.4; ctl.enablePan = false;
    let obj = null, alive = true, mode = 'render';
    const size = () => { const w = box.clientWidth || 1, h = box.clientHeight || 1; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(size); ro.observe(box); size();
    getObject(p, url).then(o => {
      if (!alive) return dispose(o);
      obj = setMode(o, mode, ac); sc.add(obj);
      const s = fit(cam, obj, cam.aspect, 1.15); ctl.target.copy(s.center); ctl.minDistance = s.radius * 1.2; ctl.maxDistance = s.radius * 6; ctl.update();
      let tris = 0; obj.traverse(m => { if (m.isMesh && m.geometry) { const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
      box.dispatchEvent(new CustomEvent('tris', { detail: Math.round(tris) }));
    }).catch(() => box.dispatchEvent(new CustomEvent('fail')));
    (function loop() { if (!alive) return; ctl.update(); r.render(sc, cam); requestAnimationFrame(loop); })();
    return {
      mode(m) { mode = m; if (obj) setMode(obj, m, ac); },
      destroy() { alive = false; ro.disconnect(); ctl.dispose(); if (obj) dispose(obj); r.dispose(); r.forceContextLoss && r.forceContextLoss(); r.domElement.remove(); }
    };
  }

  return { thumb, swatches, Hero, Viewer, SHAPES };
})();
