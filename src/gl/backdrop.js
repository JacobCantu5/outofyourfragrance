import * as THREE from "three";

// The living backdrop: nebula, drifting stars, faint constellations and the plasma around each sun.
// Everything is drawn in one pass per frame, except the nebula, which is painted small and only every few frames.
const PALETTE = {
  men: { deep: "#050818", mist: "#14265e", glow: "#1d6a8c", spark: "#4a3f9e" },
  women: { deep: "#0b0717", mist: "#3a1f58", glow: "#8a3d58", spark: "#a0603a" },
  shared: { deep: "#070616", mist: "#2a2070", glow: "#5a35a8", spark: "#2c5fa8" },
  similar: { deep: "#04100f", mist: "#0d3b40", glow: "#13785f", spark: "#2f5f9e" },
};
const NOISE = /* glsl */ `
  // smooth noise read from a small tiling texture: same look on every graphics card, and cheap
  uniform sampler2D grain;
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return texture2D(grain, (i + f + 0.5) / 256.0).r; }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return v; }`;
const FULL = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const NEBULA = /* glsl */ `
  varying vec2 vUv; uniform float time, aspect; uniform vec2 shift; uniform vec3 deep, mist, glow, spark; ${NOISE}
  void main() {
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * 2.1 + shift;
    vec2 q = vec2(fbm(p + time * 0.012), fbm(p + vec2(5.2, 1.3) - time * 0.009));
    float n = fbm(p * 1.1 + q * 1.7), m = fbm(p * 2.3 - q * 1.2 + 9.0);
    // a broad band from lower left to upper right keeps the middle of the map calm
    float band = smoothstep(0.95, 0.0, abs(p.y - p.x * 0.42 + 0.10 + (q.x - 0.5) * 1.1));
    float cloud = smoothstep(0.34, 0.78, n) * (0.30 + band * 1.0);
    // calmer behind the middle of the map, where the bottles are
    cloud *= 0.55 + 0.45 * smoothstep(0.05, 0.62, length((vUv - vec2(0.54, 0.46)) * vec2(1.25, 1.0)));
    vec3 c = deep + mist * cloud * 1.15 + glow * pow(cloud, 2.0) * m * 1.7 + spark * pow(band * m, 2.0) * 0.9;
    c *= 1.0 - 0.42 * dot(vUv - 0.5, vUv - 0.5) * 2.0;
    gl_FragColor = vec4(c, 1.0);
  }`;
const COPY = /* glsl */ `varying vec2 vUv; uniform sampler2D map; float r(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb + (r(gl_FragCoord.xy) - 0.5) / 255.0 * 1.5, 1.0); }`;
const STAR_V = /* glsl */ `
  attribute vec4 star; attribute vec3 tint; uniform vec2 shift, size; uniform float time, zoom, dpr; varying vec3 vTint; varying float vA;
  void main() {
    vec2 p = star.xy + shift * star.z; p = mod(p, 1.0);
    p = (p - 0.5) * (1.0 + (zoom - 1.0) * star.z * 0.35);
    vA = 0.35 + 0.65 * star.w; vA *= 0.72 + 0.28 * sin(time * (0.6 + star.w * 1.7) + star.x * 80.0); vTint = tint;
    gl_Position = vec4(p * 2.0, 0.0, 1.0); gl_PointSize = (1.1 + pow(star.w, 7.0) * 13.0) * dpr;
  }`;
const STAR_F = /* glsl */ `varying vec3 vTint; varying float vA;
  void main() { vec2 p = gl_PointCoord - 0.5; float d = length(p), core = smoothstep(0.24, 0.0, d), halo = pow(max(0.0, 1.0 - d * 2.0), 3.0) * 0.35; float ray = max(0.0, 1.0 - abs(p.x * p.y) * 260.0) * smoothstep(0.5, 0.0, d) * 0.25; gl_FragColor = vec4(vTint * (core + halo + ray) * vA, 1.0); }`;
const LINE_V = /* glsl */ `attribute vec3 node; uniform vec2 shift; uniform float zoom; void main() { vec2 p = (node.xy + shift * node.z - 0.5) * (1.0 + (zoom - 1.0) * node.z * 0.35); gl_Position = vec4(p * 2.0, 0.0, 1.0); gl_PointSize = 3.0; }`;
const LINE_F = /* glsl */ `uniform vec3 color; uniform float alpha; void main() { gl_FragColor = vec4(color * alpha, 1.0); }`;
const SUN_V = /* glsl */ `uniform vec2 center, size; uniform float radius; varying vec2 vP; void main() { vP = position.xy * 6.4; vec2 s = center + vP * radius; gl_Position = vec4(s.x / size.x * 2.0 - 1.0, 1.0 - s.y / size.y * 2.0, 0.0, 1.0); }`;
const SUN_F = /* glsl */ `
  varying vec2 vP; uniform vec3 color; uniform float time, power; ${NOISE}
  void main() {
    float d = length(vP); if (d > 3.2) discard;
    vec2 u = vP / max(d, 0.001);
    float flame = fbm(u * 2.4 + vec2(time * 0.16, -time * 0.11) + d * 0.7), lick = fbm(u * 5.0 - time * 0.22 + d * 1.8);
    float reach = 1.0 + flame * 0.62;
    float rim = smoothstep(reach + 0.22, 1.0, d) * smoothstep(0.86, 1.0, d) * (0.55 + lick * 0.9);
    float glow = pow(max(0.0, 1.0 - d / 3.2), 2.4) * 1.0;
    // two soft arms of dust, like a tiny galaxy
    float a = atan(vP.y, vP.x), arm = pow(0.5 + 0.5 * cos(2.0 * a - d * 2.6 + time * 0.12), 5.0) * smoothstep(3.1, 1.5, d) * smoothstep(1.0, 1.7, d) * fbm(vP * 2.2 + time * 0.03) * 0.95;
    vec3 c = color * (glow + arm) + mix(color, vec3(1.0), 0.45 * lick) * rim * 1.7;
    gl_FragColor = vec4(c * power, 1.0);
  }`;

// small fixed star patterns near the edges, in fractions of the window (y up)
const PATTERNS = [
  [[0.78, 0.86], [0.84, 0.80], [0.90, 0.88], [0.93, 0.76], [0.86, 0.68], [0.80, 0.72]], [[0.17, 0.80], [0.22, 0.86], [0.27, 0.78], [0.24, 0.70], [0.30, 0.65]],
  [[0.16, 0.26], [0.21, 0.33], [0.26, 0.28], [0.29, 0.17]], [[0.70, 0.14], [0.75, 0.21], [0.81, 0.17], [0.79, 0.30]],
];
const LINKS = [[[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1], [1, 4]], [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4]], [[0, 1], [1, 2], [2, 3]], [[0, 1], [1, 2], [1, 3]]];

export function createBackdrop() {
  const canvas = document.createElement("canvas"); canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false, depth: false });
  renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // colors below are already display colors
  const cam = new THREE.Camera(), quad = new THREE.PlaneGeometry(2, 2), hex = (h) => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
  const shift = new THREE.Vector2(), size = new THREE.Vector2(1, 1), time = { value: 0 }, zoom = { value: 1 }, dpr = { value: 1 };
  const shader = (vertexShader, fragmentShader, uniforms, add) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, transparent: !!add, blending: add ? THREE.CustomBlending : THREE.NoBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const speck = new Uint8Array(256 * 256 * 4); for (let i = 0, r = 11; i < speck.length; i++) { r = (r * 16807) % 2147483647; speck[i] = r >> 8; }
  const grain = { value: new THREE.DataTexture(speck, 256, 256) }; Object.assign(grain.value, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
  const target = new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false });
  const nebula = shader(FULL, NEBULA, { time, grain, aspect: { value: 1 }, shift: { value: new THREE.Vector2() }, deep: { value: hex(PALETTE.men.deep) }, mist: { value: hex(PALETTE.men.mist) }, glow: { value: hex(PALETTE.men.glow) }, spark: { value: hex(PALETTE.men.spark) } });
  const sky = new THREE.Scene(), scene = new THREE.Scene();
  const plane = (m, s) => { const o = new THREE.Mesh(quad, m); o.frustumCulled = false; s.add(o); return o; };
  plane(nebula, sky); plane(shader(FULL, COPY, { map: { value: target.texture } }), scene);

  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const N = 1300, star = new Float32Array(N * 4), tint = new Float32Array(N * 3), tints = [[1, 1, 1], [0.78, 0.88, 1], [1, 0.9, 0.78], [0.86, 0.8, 1]];
  for (let i = 0; i < N; i++) { star.set([rnd(), rnd(), 0.15 + rnd() * 0.85, rnd() ** 1.6], i * 4); tint.set(tints[Math.floor(rnd() * 4)], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); sg.setAttribute("star", new THREE.BufferAttribute(star, 4)); sg.setAttribute("tint", new THREE.BufferAttribute(tint, 3));
  const stars = new THREE.Points(sg, shader(STAR_V, STAR_F, { shift: { value: shift }, size: { value: size }, time, zoom, dpr }, true)); stars.frustumCulled = false; scene.add(stars);
  const seg = [], dots = []; PATTERNS.forEach((p, i) => { p.forEach((q) => dots.push(...q, 0.5)); LINKS[i].forEach(([a, b]) => seg.push(...p[a], 0.5, ...p[b], 0.5)); });
  const lines = (arr, Kind, alpha) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(arr.length), 3)); g.setAttribute("node", new THREE.BufferAttribute(new Float32Array(arr), 3)); const o = new Kind(g, shader(LINE_V, LINE_F, { shift: { value: shift }, zoom, color: { value: hex("#9db4ff") }, alpha: { value: alpha } }, true)); o.frustumCulled = false; scene.add(o); };
  lines(seg, THREE.LineSegments, 0.16); lines(dots, THREE.Points, 0.7);

  const suns = [0, 1, 2].map(() => { const m = shader(SUN_V, SUN_F, { center: { value: new THREE.Vector2() }, size: { value: size }, radius: { value: 0 }, color: { value: new THREE.Vector3() }, time, grain, power: { value: 0 } }, true); const o = plane(m, scene); o.visible = false; return { o, u: m.uniforms, name: null, x: 0, y: 0, r: 0, p: 0 }; });

  let quality = 1, count = 0, slow = 0, last = 0, W = 1, H = 1, alive = false, still = false, frame;
  const mouse = { x: 0, y: 0 }, eased = { x: 0, y: 0 }, input = { suns: [], cam: { x: 0, y: 0, k: 1 } }, goal = {};
  const setSize = (w, h, force) => { if (w === W && h === H && !force) return; W = w; H = h; dpr.value = Math.min(1.5, window.devicePixelRatio || 1) * quality; renderer.setPixelRatio(dpr.value); renderer.setSize(w, h, false); size.set(w, h); target.setSize(Math.round(w * 0.36 * quality), Math.round(h * 0.36 * quality)); nebula.uniforms.aspect.value = w / h; count = 0; };
  const setRealm = (realm, now) => { for (const k in PALETTE.men) { goal[k] = hex(PALETTE[realm][k]); if (now) nebula.uniforms[k].value.copy(goal[k]); } };

  const draw = (t) => {
    if (!alive) return;
    frame = requestAnimationFrame(draw);
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    // if frames keep arriving late, draw with fewer pixels rather than stutter
    slow = dt > 0.021 ? slow + 1 : Math.max(0, slow - 0.6); if (slow > 45 && quality > 0.5) { quality *= 0.75; slow = 0; setSize(W, H, true); }
    if (!still) time.value += dt;
    const ease = 1 - Math.exp(-dt * 5), c = input.cam; eased.x += (mouse.x - eased.x) * ease; eased.y += (mouse.y - eased.y) * ease;
    zoom.value = c.k; const mx = c.x + (c.k - 1) * W / 2, my = c.y + (c.k - 1) * H / 2;
    shift.set(mx / W * 0.22 - eased.x * 0.022, -my / H * 0.22 + eased.y * 0.022);
    for (const k in goal) nebula.uniforms[k].value.lerp(goal[k], ease * 0.5);
    nebula.uniforms.shift.value.set(-shift.x * 0.55, -shift.y * 0.55);
    if (count++ % (quality < 0.8 ? 4 : 2) === 0) { renderer.setRenderTarget(target); renderer.render(sky, cam); renderer.setRenderTarget(null); }
    const follow = 1 - Math.exp(-dt * 7);
    suns.forEach((s, i) => {
      const n = input.suns[i];
      if (n && s.name !== n.name && s.p < 0.02) Object.assign(s, { name: n.name, x: n.x, y: n.y, r: n.r * 0.3 });
      const live = n && s.name === n.name; if (n && !live) { s.name = n.name; }
      if (n) { s.x += (n.x - s.x) * follow; s.y += (n.y - s.y) * follow; s.r += (n.r - s.r) * follow; s.u.color.value.lerp(hex(n.color), follow); }
      s.p += ((n ? n.power ?? 1 : 0) - s.p) * follow; s.o.visible = s.p > 0.01;
      s.u.center.value.set(s.x * c.k + c.x, s.y * c.k + c.y); s.u.radius.value = s.r * c.k; s.u.power.value = s.p;
    });
    renderer.render(scene, cam);
  };
  return {
    canvas, setSize, setRealm, input,
    start: (view, calm) => { still = calm; input.cam = view; input.suns = []; suns.forEach((s) => Object.assign(s, { name: null, p: 0 })); count = slow = 0; last = performance.now(); if (!alive) { alive = true; frame = requestAnimationFrame(draw); } },
    stop: () => { alive = false; cancelAnimationFrame(frame); },
    // compile, then draw once with every sun showing, so nothing is left for the first real frame
    warm: async () => {
      await Promise.all([renderer.compileAsync(sky, cam), renderer.compileAsync(scene, cam)]); if (alive) return;
      suns.forEach((s) => { s.o.visible = true; s.u.radius.value = 20; });
      renderer.setRenderTarget(target); renderer.render(sky, cam); renderer.setRenderTarget(null); renderer.render(scene, cam);
      suns.forEach((s) => { s.o.visible = false; });
    }, quality: () => quality,
    point: (x, y) => { mouse.x = x; mouse.y = y; },
  };
}
