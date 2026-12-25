import * as THREE from "three";

// Hyperspace: 1,500 streaks rushing past the cockpit.
const COUNT = 1500, DEPTH = 220;
const VERTEX = /* glsl */ `
  attribute vec3 seed; attribute vec3 tint; attribute float gain;
  uniform float travel, stretch, strength; varying vec3 vTint; varying float vAlpha;
  void main() {
    float z = -${DEPTH}.0 + mod(seed.z + travel, ${DEPTH}.0);
    vec2 dir = normalize(seed.xy); vec2 side = vec2(-dir.y, dir.x);
    float tail = 1.0 - uv.y;
    vec3 p = vec3(seed.xy + side * (uv.x - 0.5) * 0.13, z - tail * (0.35 + stretch));
    float near = 1.0 - smoothstep(-10.0, 0.0, z), far = smoothstep(-${DEPTH}.0, -${DEPTH}.0 * 0.6, z);
    vAlpha = near * far * gain * strength * mix(1.0, 0.0, tail * 0.92); vTint = mix(tint, vec3(1.0), (1.0 - tail) * 0.45);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const FRAGMENT = /* glsl */ `varying vec3 vTint; varying float vAlpha; void main() { gl_FragColor = vec4(vTint * vAlpha, vAlpha); }`;

export function createWarp() {
  const canvas = document.createElement("canvas"); canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 1, 0.1, DEPTH + 50);
  const plane = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
  g.index = plane.index; g.attributes.position = plane.attributes.position; g.attributes.uv = plane.attributes.uv; g.instanceCount = COUNT;
  const seed = new Float32Array(COUNT * 3), gain = new Float32Array(COUNT), tint = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 3), 3), c = new THREE.Color();
  for (let i = 0; i < COUNT; i++) { const a = Math.random() * Math.PI * 2, r = 2.2 + Math.random() ** 0.7 * 44; seed.set([Math.cos(a) * r, Math.sin(a) * r, Math.random() * DEPTH], i * 3); gain[i] = 0.45 + Math.random(); }
  g.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 3)); g.setAttribute("tint", tint); g.setAttribute("gain", new THREE.InstancedBufferAttribute(gain, 1));
  const u = { travel: { value: 0 }, stretch: { value: 0 }, strength: { value: 0 } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  mesh.frustumCulled = false; scene.add(mesh);
  const draw = (d, dt) => {
    u.travel.value += Math.min(dt, 0.05) * d.speed; u.stretch.value = d.stretch; u.strength.value = d.strength;
    camera.rotation.set(d.pitch, 0, d.roll); camera.fov = 68 + d.stretch * 0.75; camera.updateProjectionMatrix(); renderer.render(scene, camera);
  };
  return {
    canvas, draw,
    setSize: (w, h) => { renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); renderer.setSize(w, h, false); camera.aspect = w / h; },
    setColors: (colors) => { for (let i = 0; i < COUNT; i++) { c.set(colors[i % colors.length]); tint.setXYZ(i, c.r, c.g, c.b); } tint.needsUpdate = true; },
    warm: async () => { await renderer.compileAsync(scene, camera); draw({ speed: 0, stretch: 0, strength: 0, roll: 0, pitch: 0 }, 0); },
  };
}
