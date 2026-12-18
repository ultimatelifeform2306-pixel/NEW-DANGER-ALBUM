// RER A Night Drive — La Défense ⇄ Nanterre-Préfecture ⇄ Houilles–Carrières-sur-Seine
// World units are metres. x = east, z = south, y = up.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildTrain } from './train.js';
import { setupRealCity } from './realcity.js';
import OSM_TRACK from './rer_a_osm.json';

// ============================================================ projection + map data
const LAT0 = 48.91, LON0 = 2.22;
const MX = 111320 * Math.cos(LAT0 * Math.PI / 180), MY = 110540;
const P = (lat, lon) => ({ x: (lon - LON0) * MX, z: -(lat - LAT0) * MY });
const PL = arr => arr.map(([a, b]) => P(a, b));
const GB = { x0: P(0, 2.150).x, x1: P(0, 2.330).x, z0: P(48.946, 0).z, z1: P(48.850, 0).z }; // ground bounds

const SEINE = PL([
  [48.850, 2.2560], [48.857, 2.2400], [48.864, 2.2330], [48.870, 2.2360], [48.8745, 2.2410], [48.879, 2.2470], [48.8825, 2.2540],
  [48.8855, 2.2605], [48.892, 2.2645], [48.8975, 2.2668], [48.905, 2.2725], [48.912, 2.2800],
  [48.920, 2.2880], [48.928, 2.2935], [48.936, 2.2955], [48.9420, 2.2810], [48.9440, 2.2630],
  [48.9405, 2.2470], [48.9340, 2.2320], [48.9275, 2.2190], [48.9180, 2.2050], [48.9080, 2.1870],
  [48.8990, 2.1720], [48.8925, 2.1600], [48.8840, 2.1540], [48.8760, 2.1500]
]);
const RIVER_HW = 75;
const BRIDGES = [[48.8855, 2.2605], [48.879, 2.2470], [48.8975, 2.2668], [48.9275, 2.2190], [48.8925, 2.1600], [48.9405, 2.2470]].map(([a, b]) => P(a, b));
const ROADS = [
  { w: 30, pts: PL([[48.8852, 2.2590], [48.8855, 2.2605], [48.8840, 2.2680], [48.8822, 2.2760], [48.8800, 2.2860], [48.8760, 2.3100]]) },
  { w: 22, pts: PL([[48.8930, 2.2345], [48.8950, 2.2260], [48.8975, 2.2160], [48.9000, 2.2060]]) },
  { w: 16, pts: PL([[48.8800, 2.2150], [48.8956, 2.2155], [48.9050, 2.2170], [48.9150, 2.2185], [48.9275, 2.2190], [48.9330, 2.2185], [48.9460, 2.2180]]) },
  { w: 14, pts: PL([[48.9300, 2.2190], [48.9305, 2.2080], [48.9300, 2.1980], [48.9296, 2.1915], [48.9285, 2.1800], [48.9280, 2.1500]]) },
  { w: 16, pts: PL([[48.8925, 2.1500], [48.8925, 2.1600], [48.8930, 2.1750], [48.8950, 2.2000], [48.8956, 2.2133]]) },
  { w: 16, pts: PL([[48.8975, 2.2750], [48.8975, 2.2668], [48.8960, 2.2550], [48.8935, 2.2450]]) },
  { w: 16, pts: PL([[48.8760, 2.2560], [48.8790, 2.2470], [48.8820, 2.2410], [48.8880, 2.2380]]) },
  { w: 12, pts: PL([[48.8960, 2.2480], [48.9070, 2.2490], [48.9220, 2.2530], [48.9330, 2.2400], [48.9405, 2.2470], [48.9460, 2.2480]]) },
  { w: 12, pts: PL([[48.9293, 2.1925], [48.9150, 2.1830], [48.9050, 2.1750], [48.8950, 2.1640]]) },
  { w: 12, pts: PL([[48.9050, 2.2170], [48.9080, 2.2350], [48.9070, 2.2490], [48.9100, 2.2700], [48.9150, 2.2850]]) },
  { w: 34, moto: true, pts: PL([[48.8920, 2.2320], [48.8990, 2.2050], [48.9060, 2.1830], [48.9110, 2.1650], [48.9150, 2.1500]]) }
];
const TOWNS = [
  ['PUTEAUX', 48.8840, 2.2380], ['COURBEVOIE', 48.8985, 2.2560], ['NANTERRE', 48.8890, 2.2060], ['COLOMBES', 48.9220, 2.2600],
  ['BEZONS', 48.9360, 2.2150], ['HOUILLES', 48.9320, 2.1960], ['CARRIÈRES-SUR-SEINE', 48.9110, 2.1720], ['CHATOU', 48.8870, 2.1600],
  ['RUEIL-MALMAISON', 48.8780, 2.1850], ['NEUILLY-SUR-SEINE', 48.8880, 2.2820], ['LA GARENNE-COLOMBES', 48.9060, 2.2420],
  ['SURESNES', 48.8690, 2.2350], ['ARGENTEUIL', 48.9445, 2.2650], ['LA DÉFENSE', 48.8905, 2.2430]
].map(([n, a, b]) => ({ n, ...P(a, b) }));
const PARKS = [
  { ...P(48.8935, 2.2240), rx: 260, rz: 190 }, { ...P(48.9165, 2.1880), rx: 230, rz: 150 },
  { ...P(48.9250, 2.2460), rx: 220, rz: 160 }, { ...P(48.8710, 2.2200), rx: 330, rz: 260 }
];

// La Défense historic axis
const AX_A = P(48.8922, 2.2370), AX_B = P(48.8852, 2.2590);
const AX_L = Math.hypot(AX_B.x - AX_A.x, AX_B.z - AX_A.z);
const AX_U = { x: (AX_B.x - AX_A.x) / AX_L, z: (AX_B.z - AX_A.z) / AX_L };
const AX_N = { x: AX_U.z, z: -AX_U.x };
const AX_ROT = -Math.atan2(AX_U.z, AX_U.x); // rotation.y that maps local +x onto the axis
const axisPt = (t, off) => ({ x: AX_A.x + AX_U.x * AX_L * t + AX_N.x * off, z: AX_A.z + AX_U.z * AX_L * t + AX_N.z * off });
const CIRC = { ...axisPt(0.47, 0), a: 930, b: 470 };
function inCirc(x, z, pad = 0) {
  const dx = x - CIRC.x, dz = z - CIRC.z, u = dx * AX_U.x + dz * AX_U.z, v = dx * AX_N.x + dz * AX_N.z;
  return (u * u) / ((CIRC.a + pad) ** 2) + (v * v) / ((CIRC.b + pad) ** 2) < 1;
}

// RER A track: the real line from OpenStreetMap (route relation 2333442, RER A3), © OpenStreetMap contributors, ODbL.
// Each point: [lat, lon, kind, layer]. Rail height comes from the kind: deep tunnel under La Défense,
// shallower under Nanterre-Préfecture, viaduct over the Seine, otherwise on the ground.
const railHeight = ([, lon, kind, layer]) => kind === 'tunnel' && layer < 0 ? (lon > 2.229 ? -14 : -7.5) : kind === 'bridge' ? (layer >= 3 ? 9 : 4) : 0.4;
const TRACK_RAW = OSM_TRACK.map(p => [p[0], p[1], railHeight(p)]);
const STATION_DEFS = [
  { name: 'LA DÉFENSE', sub: 'Grande Arche', ll: [48.8915600, 2.2382349], under: true, W: 16 },
  { name: 'NANTERRE-PRÉFECTURE', sub: 'Hauts-de-Seine', ll: [48.8972388, 2.2213230], under: true, W: 12 },
  { name: 'HOUILLES', sub: 'Carrières-sur-Seine', ll: [48.9209123, 2.1838696], under: false, W: 10 }
];
const PLAT_HALF = 115, TRAIN_LEN = 112, STOP_OFF = 108;

// ============================================================ helpers
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
function segDist2(px, pz, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
  let t = l2 ? ((px - a.x) * dx + (pz - a.z) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const x = a.x + t * dx - px, z = a.z + t * dz - pz; return x * x + z * z;
}
function lineDist(px, pz, pts) { let d = Infinity; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist2(px, pz, pts[i], pts[i + 1])); return Math.sqrt(d); }
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ============================================================ renderer, scene, post
const canvas = document.createElement('canvas'); document.body.prepend(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const FOG = new THREE.Color('#1b0f38'), FOG_UNDER = new THREE.Color('#07040f');
scene.fog = new THREE.FogExp2(FOG.clone(), 0.00042);
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 20000);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.5, 0.85);
composer.addPass(bloom);
const y2k = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 c = vUv - 0.5; float r2 = dot(c, c);
      vec2 off = c * 0.006 * (0.4 + r2 * 4.0);
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + off).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - off).b;
      // Y2K grade: lift shadows to violet, push highlights cyan
      col = mix(col, col * vec3(0.92, 0.95, 1.12) + vec3(0.025, 0.0, 0.05), 0.8);
      col += (h(vUv * uRes + uTime) - 0.5) * 0.035;            // grain
      col *= 1.0 - r2 * 0.9;                                      // vignette
      gl_FragColor = vec4(col, 1.0);
    }`
});
composer.addPass(y2k);
composer.addPass(new OutputPass());

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = w / h; camera.fov = w < h ? 75 : 62; camera.updateProjectionMatrix();
  y2k.uniforms.uRes.value.set(w, h);
}
addEventListener('resize', resize); resize();

// ============================================================ shared materials (toon + anime outlines + procedural windows)
const gradientMap = (() => { const t = new THREE.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap, ...extra });

const outlineMats = [];
function outlineMat(k = 0.0016, color = 0x07020f) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = s => {
    s.uniforms.uK = { value: k };
    s.vertexShader = 'uniform float uK;\n' + s.vertexShader.replace('#include <project_vertex>', `
      mat4 OM = modelMatrix;
      #ifdef USE_INSTANCING
        OM = modelMatrix * instanceMatrix;
      #endif
      vec3 osc = vec3(length(OM[0].xyz), length(OM[1].xyz), length(OM[2].xyz));
      vec4 oc = OM * vec4(transformed, 1.0);
      float ow = min(length(cameraPosition - oc.xyz) * uK, 2.5);
      vec4 owp = OM * vec4(transformed + normal * ow / osc, 1.0);
      vec4 mvPosition = viewMatrix * owp;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  outlineMats.push(m);
  return m;
}
const OUTLINE = outlineMat();
// Hull geometry for outlines: "normals" point from the shape centre to each vertex (box corners → ±1 per axis).
function hullGeo(geo, box = false) {
  const g = geo.clone(); g.computeBoundingBox();
  const c = new THREE.Vector3(); g.boundingBox.getCenter(c);
  const p = g.attributes.position, n = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).sub(c);
    if (box) v.set(Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)); else v.normalize();
    n.set([v.x, v.y, v.z], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}

function windowMat(color, { win = [2.6, 3.2], lit = 0.35, tint = [1, 1, 1], glass = 0 } = {}) {
  const m = toon(color);
  m.onBeforeCompile = s => {
    s.uniforms.uWin = { value: new THREE.Vector2(...win) };
    s.uniforms.uLit = { value: lit };
    s.uniforms.uTint = { value: new THREE.Vector3(...tint) };
    s.uniforms.uGlass = { value: glass };
    s.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      mat4 WM = modelMatrix;
      #ifdef USE_INSTANCING
        WM = modelMatrix * instanceMatrix;
      #endif
      vWP = (WM * vec4(transformed, 1.0)).xyz;
      vWN = normalize(mat3(WM) * objectNormal);`);
    s.fragmentShader = 'varying vec3 vWP; varying vec3 vWN; uniform vec2 uWin; uniform float uLit; uniform vec3 uTint; uniform float uGlass;\nfloat wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n' +
      s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (abs(vWN.y) < 0.5 && vWP.y > 2.0) {
        vec3 tn = normalize(vec3(-vWN.z, 0.0, vWN.x));
        vec2 g = vec2(dot(vWP, tn) / uWin.x, vWP.y / uWin.y);
        vec2 cell = floor(g), f = fract(g);
        float w = step(0.16, f.x) * step(f.x, 0.84) * step(0.22, f.y) * step(f.y, 0.82);
        float side = floor(dot(vWN, vec3(3.0, 0.0, 7.0)) + 10.0);
        float r = wh(cell + side * 17.0 + floor(vWP.xz / 211.0));
        float r2 = wh(cell.yx + 3.7 + side);
        vec3 lc = mix(vec3(1.0, 0.72, 0.38), vec3(0.75, 0.88, 1.0), step(0.55, r2));
        lc = mix(lc, vec3(1.0, 0.35, 0.9), step(0.965, r2));
        lc = mix(lc, vec3(0.3, 1.0, 1.0), step(0.985, r2));
        float on = step(1.0 - uLit, r);
        float aa = clamp(max(length(fwidth(g)) * 1.6 - 0.35, 0.0), 0.0, 1.0);
        vec3 near = w * on * lc;
        vec3 far = vec3(1.0, 0.8, 0.6) * uLit * 0.3;
        totalEmissiveRadiance += mix(near, far, aa) * uTint * 1.25;
        w *= 1.0 - aa;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.14, 0.24), w * (1.0 - on) * 0.7 + uGlass * 0.15);
      }`);
  };
  return m;
}

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}

// ============================================================ sky, stars, moon, lights
{
  const sky = new THREE.Mesh(new THREE.SphereGeometry(15000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; void main(){
      float y = vP.y;
      vec3 top = vec3(0.012, 0.01, 0.06), mid = vec3(0.07, 0.03, 0.2), hor = vec3(0.42, 0.12, 0.45), glow = vec3(1.0, 0.45, 0.35);
      vec3 c = mix(mid, top, smoothstep(0.05, 0.6, y));
      c = mix(hor, c, smoothstep(-0.02, 0.16, y));
      c += glow * 0.25 * exp(-max(y, 0.0) * 18.0) * smoothstep(-0.2, 0.0, y);
      gl_FragColor = vec4(c, 1.0); }`
  }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  scene.userData.sky = sky;

  const r = rng(77), N = 2500, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const th = r() * Math.PI * 2, y = 0.08 + r() * 0.92, rr = Math.sqrt(1 - y * y);
    pos.set([Math.cos(th) * rr * 12000, y * 12000, Math.sin(th) * rr * 12000], i * 3);
    const c = r(); col.set(c < .1 ? [1, .6, .9] : c < .2 ? [.6, 1, 1] : [1, 1, 1], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true, opacity: .9, depthWrite: false }));
  stars.frustumCulled = false; scene.add(stars); scene.userData.stars = stars;

  const moonTex = canvasTex(256, 256, (c, w) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, '#fff'); g.addColorStop(.33, '#f4f0ff'); g.addColorStop(.36, 'rgba(190,170,255,.55)'); g.addColorStop(1, 'rgba(120,80,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, w);
    c.fillStyle = 'rgba(200,190,240,.5)'; [[110, 105, 14], [150, 140, 10], [120, 150, 8]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
  });
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false, color: new THREE.Color(2.2, 2.2, 2.4) }));
  moon.scale.set(1500, 1500, 1); scene.add(moon); scene.userData.moon = moon;
}
const MOON_DIR = new THREE.Vector3(-0.55, 0.42, -0.72).normalize();
scene.add(new THREE.HemisphereLight('#6d7bff', '#2a0f3a', 0.75));
scene.add(new THREE.AmbientLight('#3a2d6e', 0.35));
const moonLight = new THREE.DirectionalLight('#b8c4ff', 1.5); moonLight.position.copy(MOON_DIR).multiplyScalar(1000); scene.add(moonLight);

// ============================================================ track curve
const trackCurve = new THREE.CatmullRomCurve3(TRACK_RAW.map(([a, b, e]) => { const p = P(a, b); return new THREE.Vector3(p.x, e, p.z); }), false, 'centripetal');
const TL = trackCurve.getLength();
const NS = Math.ceil(TL / 2), DS = TL / NS;
const S = { pos: trackCurve.getSpacedPoints(NS), tan: [], right: [] };
{ // smooth the height profile (ramps into tunnels and onto bridges)
  const ys = S.pos.map(p => p.y), W = 45;
  for (let i = 0; i <= NS; i++) { let a = 0, n = 0; for (let k = Math.max(0, i - W); k <= Math.min(NS, i + W); k++) { a += ys[k]; n++; } S.pos[i].y = a / n; }
}
for (let i = 0; i <= NS; i++) {
  const a = S.pos[Math.max(0, i - 1)], b = S.pos[Math.min(NS, i + 1)];
  const t = new THREE.Vector3().subVectors(b, a).normalize(); S.tan.push(t);
  S.right.push(new THREE.Vector3(-t.z, 0, t.x).normalize());
}
let REALY = null; // in REAL 3D mode: rail heights measured on Google's 3D city
function at(s) {
  s = Math.max(0, Math.min(TL, s)); const f = s / DS, i = Math.min(NS - 1, Math.floor(f)), k = f - i;
  const p = new THREE.Vector3().lerpVectors(S.pos[i], S.pos[i + 1], k);
  if (REALY) p.y = REALY[i] + (REALY[i + 1] - REALY[i]) * k;
  return {
    p,
    t: new THREE.Vector3().lerpVectors(S.tan[i], S.tan[i + 1], k).normalize(),
    r: new THREE.Vector3().lerpVectors(S.right[i], S.right[i + 1], k).normalize()
  };
}
const STATIONS = STATION_DEFS.map(d => {
  const q = P(...d.ll); let best = 0, bd = Infinity;
  S.pos.forEach((p, i) => { const dd = (p.x - q.x) ** 2 + (p.z - q.z) ** 2; if (dd < bd) { bd = dd; best = i; } });
  const sc = best * DS;
  return { ...d, sc, i0: Math.floor((sc - PLAT_HALF - 12) / DS), i1: Math.ceil((sc + PLAT_HALF + 12) / DS), elev: S.pos[best].y };
});
// Station halls: keep the floor perfectly level through the platforms.
for (const st of STATIONS) for (let i = st.i0 - 20; i <= st.i1 + 20; i++) {
  const d = Math.abs(i * DS - st.sc), w = 1 - smooth(PLAT_HALF + 12, PLAT_HALF + 50, d);
  S.pos[i].y = S.pos[i].y * (1 - w) + st.elev * w;
}
const hallAt = i => STATIONS.find(st => st.under && i >= st.i0 && i <= st.i1);
const zoneOf = i => { const e = S.pos[i].y; return hallAt(i) ? 'hall' : e < -5.5 ? 'tunnel' : e < 0.3 ? 'trench' : e > 1.2 ? 'viaduct' : 'surface'; };
const ZONES = S.pos.map((_, i) => zoneOf(i));
function runs(pred) { const out = []; let s = -1; for (let i = 0; i <= NS; i++) { if (pred(i)) { if (s < 0) s = i; } else if (s >= 0) { out.push([s, i - 1]); s = -1; } } if (s >= 0) out.push([s, NS]); return out; }

// Sweep a 2D profile (u = metres to the right of the track, y = absolute height) along the track.
function sweep(i0, i1, prof, step = 1) {
  const pos = [], uv = [], idx = []; let rows = 0, m = 0;
  const list = []; for (let i = Math.max(0, i0); i <= Math.min(NS, i1); i += step) list.push(i);
  if (list[list.length - 1] !== Math.min(NS, i1)) list.push(Math.min(NS, i1));
  for (const i of list) {
    const p = S.pos[i], r = S.right[i], pr = prof(i, p.y); m = pr.length; let acc = 0;
    pr.forEach(([u, y], k) => {
      if (k) acc += Math.hypot(u - pr[k - 1][0], y - pr[k - 1][1]);
      pos.push(p.x + r.x * u, y, p.z + r.z * u); uv.push(acc / 4, i * DS / 4);
    });
    rows++;
  }
  for (let r = 0; r < rows - 1; r++) for (let k = 0; k < m - 1; k++) { const a = r * m + k, b = a + 1, c = a + m, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
const world = new THREE.Group(); scene.add(world);
const add = (g, m, parent = world) => { const o = new THREE.Mesh(g, m); parent.add(o); return o; };

// ============================================================ ground with cut-outs for trenches
{
  const sh = new THREE.Shape([new THREE.Vector2(GB.x0, -GB.z0), new THREE.Vector2(GB.x1, -GB.z0), new THREE.Vector2(GB.x1, -GB.z1), new THREE.Vector2(GB.x0, -GB.z1)]);
  for (const [a, b] of runs(i => ZONES[i] === 'trench')) {
    const L = [], R = [];
    for (let i = Math.max(0, a - 2); i <= Math.min(NS, b + 2); i += 2) { const p = S.pos[i], r = S.right[i]; L.push(new THREE.Vector2(p.x - r.x * 6, -(p.z - r.z * 6))); R.push(new THREE.Vector2(p.x + r.x * 6, -(p.z + r.z * 6))); }
    sh.holes.push(new THREE.Path([...L, ...R.reverse()]));
  }
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 120, p.getZ(i) / 120);
  const tex = canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#17122b'; c.fillRect(0, 0, w, w);
    const r = rng(5); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${40 + r() * 30},${30 + r() * 30},${70 + r() * 40},.5)`; c.fillRect(r() * w, r() * w, 3, 3); }
    c.strokeStyle = 'rgba(120, 90, 255, .22)'; c.lineWidth = 2; c.strokeRect(0, 0, w, w);
  }, true);
  add(g, toon('#ffffff', { map: tex }));
}

// ============================================================ ribbons: river, roads, parks
function ribbon(pts, hw, y, step = 0) {
  const pos = [], idx = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    pos.push(p.x + dz * hw, y, p.z - dx * hw, p.x - dz * hw, y, p.z + dx * hw);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function densify(pts, step) { const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / step)); for (let k = 0; k < n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n }); } out.push(pts[pts.length - 1]); return out; }
{ // make the drawn Seine pass under the real RER A viaduct (the river line above is hand-placed)
  const br = OSM_TRACK.filter(p => p[2] === 'bridge' && p[3] >= 3).map(p => P(p[0], p[1]));
  const m = { x: br.reduce((a, p) => a + p.x, 0) / br.length, z: br.reduce((a, p) => a + p.z, 0) / br.length };
  let bi = 0, bd = Infinity; SEINE.forEach((p, i) => { const d = (p.x - m.x) ** 2 + (p.z - m.z) ** 2; if (d < bd) { bd = d; bi = i; } });
  const a = SEINE[Math.max(0, bi - 1)], b = SEINE[Math.min(SEINE.length - 1, bi + 1)];
  let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
  const off = (m.x - SEINE[bi].x) * dz - (m.z - SEINE[bi].z) * dx; // sideways distance to move
  SEINE.forEach(p => { const w = Math.exp(-(((p.x - m.x) ** 2 + (p.z - m.z) ** 2) / (2 * 2200 ** 2))); p.x += dz * off * w; p.z -= dx * off * w; });
}
const SEINE_D = new THREE.CatmullRomCurve3(SEINE.map(p => new THREE.Vector3(p.x, 0, p.z))).getSpacedPoints(400).map(v => ({ x: v.x, z: v.z }));
const waterMat = new THREE.MeshStandardMaterial({ color: '#0a1640', roughness: .12, metalness: .85, emissive: '#100a35', polygonOffset: true, polygonOffsetFactor: -2 });
add(ribbon(SEINE_D, RIVER_HW + 8, 0.15), toon('#2b2244', { polygonOffset: true, polygonOffsetFactor: -1 }));
const water = add(ribbon(SEINE_D, RIVER_HW, 0.3), waterMat);
// moon reflection streak on the water
const roadMat = toon('#2c2a3a', { polygonOffset: true, polygonOffsetFactor: -3 });
const motoMat = toon('#3a3346', { polygonOffset: true, polygonOffsetFactor: -3 });
const lineMat = new THREE.MeshBasicMaterial({ color: '#ffcf6a', polygonOffset: true, polygonOffsetFactor: -4 });
for (const r of ROADS) {
  const d = densify(r.pts, 25);
  add(ribbon(d, r.w / 2, 0.35), r.moto ? motoMat : roadMat);
  add(ribbon(d, 0.25, 0.4), lineMat);
}
for (const k of PARKS) { const g = new THREE.CircleGeometry(1, 40); g.rotateX(-Math.PI / 2); const m = add(g, toon('#14301f', { polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(k.x, 0.2, k.z); m.scale.set(k.rx, 1, k.rz); }
// La Défense dalle + esplanade
{
  const g = new THREE.CircleGeometry(1, 64); g.rotateX(-Math.PI / 2);
  const m = add(g, toon('#3a3550')); m.position.set(CIRC.x, 1.2, CIRC.z); m.scale.set(CIRC.a, 1, CIRC.b); m.rotation.y = AX_ROT;
  const ring = new THREE.RingGeometry(0.97, 1.0, 96); ring.rotateX(-Math.PI / 2);
  const rm = add(ring, roadMat); rm.position.set(CIRC.x, 1.25, CIRC.z); rm.scale.set(CIRC.a, 1, CIRC.b); rm.rotation.y = AX_ROT;
  const e = new THREE.PlaneGeometry(AX_L, 90); e.rotateX(-Math.PI / 2);
  const tex = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#5a5470'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7a7394'; c.lineWidth = 3; for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } c.fillStyle = '#8f88aa'; for (let x = 16; x < w; x += 64) c.fillRect(x - 6, h / 2 - 6, 12, 12); }, true);
  tex.repeat.set(AX_L / 60, 1);
  const em = add(e, toon('#ffffff', { map: tex, polygonOffset: true, polygonOffsetFactor: -2 }));
  const mid = axisPt(0.5, 0); em.position.set(mid.x, 1.35, mid.z); em.rotation.y = AX_ROT;
}

// ============================================================ street lights + light pools
const lampPts = [];
for (const r of ROADS) { const d = densify(r.pts, 45); d.forEach((p, i) => { if (i % 1 === 0) { const a = d[Math.max(0, i - 1)], b = d[Math.min(d.length - 1, i + 1)]; let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1; const s = (i % 2 ? 1 : -1) * (r.w / 2 + 2); lampPts.push({ x: p.x + dz / l * s, z: p.z - dx / l * s, warm: !r.moto }); } }); }
for (let t = 0; t <= 1; t += 0.04) for (const off of [-52, 52]) { const p = axisPt(t, off); lampPts.push({ x: p.x, z: p.z, warm: false, y0: 1.3 }); }
{
  const n = lampPts.length, m4 = new THREE.Matrix4();
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.2, 9, 5).translate(0, 4.5, 0), toon('#1a1626'), n);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), n);
  const pool = new THREE.CircleGeometry(1, 24); pool.rotateX(-Math.PI / 2);
  const poolTex = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const pools = new THREE.InstancedMesh(pool, new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), n);
  const cW = new THREE.Color(3.2, 1.7, 0.6), cC = new THREE.Color(1.5, 2.6, 3.4), pW = new THREE.Color('#ff9b3d'), pC = new THREE.Color('#61d2ff');
  lampPts.forEach((l, i) => {
    const y0 = l.y0 || 0;
    m4.makeTranslation(l.x, y0, l.z); poles.setMatrixAt(i, m4);
    m4.makeTranslation(l.x, y0 + 9.2, l.z); bulbs.setMatrixAt(i, m4); bulbs.setColorAt(i, l.warm ? cW : cC);
    m4.makeScale(16, 1, 16).setPosition(l.x, y0 + 0.5, l.z); pools.setMatrixAt(i, m4); pools.setColorAt(i, l.warm ? pW : pC);
  });
  world.add(poles, bulbs, pools);
}

// ============================================================ buildings (instanced) + landmarks
const trackSegs = []; // horizontal segments of the track that are not deep underground, for spacing
for (let i = 0; i < NS; i += 10) { const a = S.pos[i], b = S.pos[Math.min(NS, i + 10)]; trackSegs.push({ a, b, open: ZONES[i] !== 'tunnel' && ZONES[i] !== 'hall' }); }
function trackDist(x, z, openOnly) { let d = Infinity; for (const s of trackSegs) if (!openOnly || s.open) d = Math.min(d, segDist2(x, z, s.a, s.b)); return Math.sqrt(d); }
function riverSide(x, z) { // +1 inside the Seine loop (La Défense side), -1 outside
  let bi = 0, bd = Infinity; for (let i = 0; i < SEINE_D.length - 1; i++) { const d = segDist2(x, z, SEINE_D[i], SEINE_D[i + 1]); if (d < bd) { bd = d; bi = i; } }
  const a = SEINE_D[bi], b = SEINE_D[bi + 1]; return Math.sign((b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x));
}
const INSIDE = riverSide(AX_A.x, AX_A.z);
const LD = axisPt(0.4, 0);

const boxGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const boxHull = hullGeo(boxGeo, true);
const roofGeo = (() => { const g = new THREE.BufferGeometry(); const v = [-.5, 0, -.5, .5, 0, -.5, .5, 0, .5, -.5, 0, .5, -.5, 1, 0, .5, 1, 0]; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 4, 1, 1, 4, 5, 2, 5, 3, 3, 5, 4, 0, 3, 4, 1, 5, 2, 0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return g.toNonIndexed(); })();

const blocks = [], roofs = [];
(function genBuildings() {
  const r = rng(2306);
  const coarse = new Map(); const C = 100;
  const nearTrack = (x, z) => { const k = Math.floor(x / C) + ',' + Math.floor(z / C); if (!coarse.has(k)) coarse.set(k, trackDist((Math.floor(x / C) + .5) * C, (Math.floor(z / C) + .5) * C, false)); return coarse.get(k); };
  const step = 38;
  for (let z = GB.z0 + 40; z < GB.z1 - 40; z += step) for (let x = GB.x0 + 40; x < GB.x1 - 40; x += step) {
    const px = x + (r() - .5) * 10, pz = z + (r() - .5) * 10;
    const ct = nearTrack(px, pz);
    const toEiffel = Math.hypot(px - 5451, pz - 5704);
    const farCity = px > 2600 && ct > 900;
    if (ct > 1100 && !farCity) continue;
    if (farCity && r() < 0.55) continue;
    if (r() < 0.32) continue;
    if (inCirc(px, pz, 40) || toEiffel < 260) continue;
    if (lineDist(px, pz, SEINE_D) < RIVER_HW + 30) continue;
    if (PARKS.some(k => ((px - k.x) / (k.rx + 20)) ** 2 + ((pz - k.z) / (k.rz + 20)) ** 2 < 1)) continue;
    if (ct < 160 && trackDist(px, pz, true) < 34) continue;
    if (STATIONS.some(s => { const q = at(s.sc).p; return Math.hypot(px - q.x, pz - q.z) < (s.under ? 60 : 120); })) continue;
    let bad = false; for (const rd of ROADS) if (lineDist(px, pz, rd.pts) < rd.w / 2 + 12) { bad = true; break; } if (bad) continue;
    const side = riverSide(px, pz) === INSIDE, dLD = Math.hypot(px - LD.x, pz - LD.z);
    let w = 16 + r() * 18, d = 14 + r() * 16, h, house = false;
    if (side) { h = dLD < 1400 ? 18 + r() * 22 + r() * 25 * (1 - dLD / 1400) : 10 + r() * 22; if (r() < .03) h += 35; }
    else if (px < 0) { house = r() < .8; if (house) { w = 9 + r() * 7; d = 8 + r() * 6; h = 6 + r() * 5; } else h = 12 + r() * 14; }
    else { h = 16 + r() * 18; w += 10; d += 10; }
    const rot = (r() < .5 ? 0 : AX_ROT) + (r() - .5) * .3;
    blocks.push({ x: px, z: pz, w, d, h, rot, house, shade: r() });
    if (house) roofs.push({ x: px, z: pz, w: w + 1, d: d + 1, h: 3 + r() * 2, y: h, rot });
  }
})();
const bMat = windowMat('#ffffff', { lit: 0.22, win: [3.0, 3.1] });
{
  const n = blocks.length, inst = new THREE.InstancedMesh(boxGeo, bMat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const palette = ['#4b4a6a', '#5a4f72', '#44506c', '#655a6c', '#4f5c7a', '#6a637a'];
  blocks.forEach((b, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.rot);
    m4.compose(new THREE.Vector3(b.x, 0, b.z), q, new THREE.Vector3(b.w, b.h, b.d)); inst.setMatrixAt(i, m4);
    inst.setColorAt(i, c.set(b.house ? (b.shade > .5 ? '#c9b8a0' : '#a8a3b8') : palette[Math.floor(b.shade * palette.length)]));
  });
  const ol = new THREE.InstancedMesh(boxHull, OUTLINE, n); ol.instanceMatrix = inst.instanceMatrix;
  world.add(inst, ol);
  const rn = roofs.length, ri = new THREE.InstancedMesh(roofGeo, toon('#ffffff'), rn);
  roofs.forEach((b, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.rot);
    m4.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.w, b.h, b.d)); ri.setMatrixAt(i, m4);
    ri.setColorAt(i, c.set(i % 3 ? '#6b2a3a' : '#3d3a52'));
  });
  const rol = new THREE.InstancedMesh(hullGeo(roofGeo), OUTLINE, rn); rol.instanceMatrix = ri.instanceMatrix;
  world.add(ri, rol);
}

function landmark(geo, mat, x, z, rotY = 0, y = 0, hull = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = rotY; world.add(m);
  if (hull) { const o = new THREE.Mesh(hullGeo(geo, geo.type === 'BoxGeometry'), OUTLINE); o.position.copy(m.position); o.rotation.copy(m.rotation); world.add(o); }
  return m;
}
const beacons = [];
const neonC = new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2.6, 3.2) }), neonM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .4, 2.4) }), neonY = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, .5) });
function beacon(x, y, z) { const b = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.2, 0.3) })); b.position.set(x, y, z); world.add(b); beacons.push(b); }
const glassMat = windowMat('#3d5585', { win: [3.2, 3.9], lit: 0.55, tint: [0.85, 1, 1.25], glass: 1 });
const glassMat2 = windowMat('#4a4378', { win: [3.6, 3.9], lit: 0.48, tint: [1.15, 0.95, 1.1], glass: 1 });
{
  // Towers along the esplanade (real names, real heights; footprints simplified)
  const T = [
    ['Total Coupole', .17, 165, 70, 45, 187, 'box'], ['Majunga', .22, -165, 55, 40, 194, 'stack'], ['Areva', .33, 140, 50, 50, 184, 'box'],
    ['EDF', .39, -150, 55, 40, 165, 'ell'], ['First', .46, 175, 60, 45, 231, 'stack'], ['Carpe Diem', .52, 140, 45, 45, 166, 'cut'],
    ['Trinity', .56, -125, 50, 40, 167, 'box'], ['D2', .63, 150, 45, 45, 171, 'ell'], ['CB21', .66, -150, 60, 40, 179, 'box'],
    ['Égée', .72, -130, 50, 40, 155, 'tri'], ['Ariane', .76, 160, 55, 45, 152, 'box'], ['Descartes', .83, -140, 50, 40, 130, 'stack'],
    ['Initiale', .88, 140, 50, 40, 109, 'box'], ['Saint-Gobain', .05, 260, 45, 45, 178, 'cut'], ['Alto', .30, -250, 40, 40, 160, 'ell']
  ];
  T.forEach(([, t, off, w, d, h, kind], i) => {
    const p = axisPt(t, off), mat = i % 2 ? glassMat : glassMat2, y = 1.2;
    if (kind === 'ell') { const g = new THREE.CylinderGeometry(w / 2, w / 2, h, 24).translate(0, h / 2, 0); g.scale(1, 1, d / w); landmark(g, mat, p.x, p.z, AX_ROT, y); }
    else if (kind === 'tri') { const g = new THREE.CylinderGeometry(w * .62, w * .62, h, 3).translate(0, h / 2, 0); landmark(g, mat, p.x, p.z, AX_ROT, y); }
    else if (kind === 'stack') { [[1, .55], [.85, .8], [.7, 1]].forEach(([s, f], k) => { const hh = h * (k === 0 ? .55 : .25); const g = new THREE.BoxGeometry(w * s, hh, d * (k ? .9 : 1)).translate(0, hh / 2, 0); landmark(g, mat, p.x + k * 2, p.z, AX_ROT, y + (k === 0 ? 0 : h * (k === 1 ? .55 : .8))); }); }
    else if (kind === 'cut') { const s = new THREE.Shape([new THREE.Vector2(-w / 2, -d / 2), new THREE.Vector2(w / 2, -d / 2), new THREE.Vector2(w / 2, d / 4), new THREE.Vector2(0, d / 2), new THREE.Vector2(-w / 2, d / 2)]); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); landmark(g, mat, p.x, p.z, AX_ROT, y); }
    else { const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0); landmark(g, mat, p.x, p.z, AX_ROT, y); }
    beacon(p.x, y + h + 3, p.z);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(Math.max(w, d) * .78, .7, 4, kind === 'ell' ? 24 : 4), i % 3 === 0 ? neonC : i % 3 === 1 ? neonM : neonY);
    crown.rotation.x = Math.PI / 2; crown.rotation.z = Math.PI / 4 - AX_ROT; crown.position.set(p.x, y + h - 2, p.z); world.add(crown);
  });
  // Tour Hekla (220 m, sharp sail) and the Préfecture des Hauts-de-Seine
  { const p = P(48.8907, 2.2335), s = new THREE.Shape([new THREE.Vector2(-25, -22), new THREE.Vector2(25, -22), new THREE.Vector2(32, 22), new THREE.Vector2(-25, 18)]); const g = new THREE.ExtrudeGeometry(s, { depth: 220, bevelEnabled: false }); g.rotateX(-Math.PI / 2); landmark(g, glassMat, p.x, p.z, AX_ROT, 0); beacon(p.x, 224, p.z); }
  { const p = P(48.8962, 2.2100); landmark(new THREE.BoxGeometry(40, 95, 30).translate(0, 47.5, 0), windowMat('#7d7f9c', { lit: .3 }), p.x, p.z, 0.3); }
  // Les Quatre Temps (mall)
  { const p = axisPt(0.06, -175); const g = new THREE.BoxGeometry(260, 32, 120).translate(0, 16, 0); landmark(g, windowMat('#6b5a86', { win: [6, 6], lit: .6, tint: [1.2, .8, 1.2] }), p.x, p.z, AX_ROT, 1.2); }

  // Grande Arche: hollow cube 110 m, white marble + glass
  const A = P(48.8926, 2.2358), arche = new THREE.Group(); arche.position.set(A.x, 1.2, A.z); arche.rotation.y = AX_ROT + 0.11; world.add(arche);
  const marble = toon('#f2f0fa', { emissive: '#30284a' });
  const parts = [[0, 104, 0, 108, 10, 108], [0, 3, 0, 108, 6, 108], [-49, 55, 0, 10, 98, 108], [49, 55, 0, 10, 98, 108]];
  for (const [x, y, z, w, h, d] of parts) {
    const g = new THREE.BoxGeometry(w, h, d); const m = new THREE.Mesh(g, marble); m.position.set(x, y, z); arche.add(m);
    const o = new THREE.Mesh(hullGeo(g, true), OUTLINE); o.position.copy(m.position); arche.add(o);
  }
  const archeGrid = canvasTex(256, 256, (c, w) => { c.fillStyle = '#e6e3f2'; c.fillRect(0, 0, w, w); c.strokeStyle = '#9a96b8'; c.lineWidth = 3; for (let i = 0; i <= w; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, w); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } }, true);
  archeGrid.repeat.set(4, 4);
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(108, 108); const m = new THREE.Mesh(g, toon('#ffffff', { map: archeGrid, side: THREE.DoubleSide })); m.position.set(0, 55, s * 54.2); arche.add(m); }
  // the "nuage" canopy inside the arch
  const cloud = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), new THREE.MeshBasicMaterial({ color: '#d9d4ff', transparent: true, opacity: .35 }));
  cloud.scale.set(40, 6, 30); cloud.position.set(0, 26, 0); arche.add(cloud);

  // CNIT: three-point shell vault
  {
    const C = axisPt(0.05, 255), R = 120, n = 24, pos = [], idx = [];
    const corners = [0, 1, 2].map(k => { const a = k * Math.PI * 2 / 3 + Math.PI / 2; return [Math.cos(a) * R, Math.sin(a) * R]; });
    const id = (i, j) => (i * (i + 1)) / 2 + j;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= i; j++) {
      const b0 = 1 - i / n, b1 = (i - j) / n, b2 = j / n;
      const x = b0 * corners[0][0] + b1 * corners[1][0] + b2 * corners[2][0], z = b0 * corners[0][1] + b1 * corners[1][1] + b2 * corners[2][1];
      const y = 46 * Math.pow(27 * b0 * b1 * b2, 0.35) ;
      pos.push(x, y, z);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { idx.push(id(i, j), id(i + 1, j), id(i + 1, j + 1)); if (j < i) idx.push(id(i, j), id(i + 1, j + 1), id(i, j + 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, toon('#c9cfe6', { side: THREE.DoubleSide, emissive: '#2a2050' })); m.position.set(C.x, 1.2, C.z); m.rotation.y = AX_ROT; world.add(m);
    // glass facades (lit)
    for (let k = 0; k < 3; k++) {
      const a = corners[k], b = corners[(k + 1) % 3], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const fg = new THREE.PlaneGeometry(L * .9, 30); const f = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.0, .65), side: THREE.DoubleSide, transparent: true, opacity: .55 }));
      const mx = (a[0] + b[0]) / 2 * .9, mz = (a[1] + b[1]) / 2 * .9; f.position.set(mx, 15, mz); f.lookAt(mx * 2, 15, mz * 2); m.add(f);
    }
  }
  // Tours Aillaud ("tours nuages"), Nanterre
  const camo = windowMat('#7fa6c9', { win: [2.2, 2.8], lit: .38 });
  [[48.8915, 2.2195, 105], [48.8925, 2.2172, 80], [48.8905, 2.2170, 60], [48.8932, 2.2205, 70], [48.8897, 2.2200, 50], [48.8912, 2.2150, 90]].forEach(([a, b, h]) => {
    const p = P(a, b), g = new THREE.CylinderGeometry(11, 11, h, 20).translate(0, h / 2, 0); landmark(g, camo, p.x, p.z);
  });
  // Eiffel Tower on the horizon (sparkles on the hour, here: always)
  {
    const E = P(48.8584, 2.2945), grp = new THREE.Group(); grp.position.set(E.x, 0, E.z); world.add(grp);
    const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.3, 0.45), fog: false, wireframe: true });
    const legs = new THREE.CylinderGeometry(9, 62, 116, 4, 4, true).translate(0, 58, 0); grp.add(new THREE.Mesh(legs, gold));
    const mid = new THREE.CylinderGeometry(4, 10, 160, 4, 6, true).translate(0, 196, 0); grp.add(new THREE.Mesh(mid, gold));
    const top = new THREE.CylinderGeometry(.5, 4, 54, 4, 2, true).translate(0, 303, 0); grp.add(new THREE.Mesh(top, gold));
    const solid = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .8, .25), fog: false });
    [[60, 62, 3], [116, 36, 3], [276, 10, 2]].forEach(([y, s, h]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(s, h, s), solid); p.position.y = y; p.rotation.y = Math.PI / 4; grp.add(p); });
    const n = 220, sp = new Float32Array(n * 3), r = rng(9);
    for (let i = 0; i < n; i++) { const y = r() * 320, rad = y < 116 ? 62 - y * .45 : y < 276 ? 10 - (y - 116) * .04 : 3; const a = r() * Math.PI * 2; sp.set([Math.cos(a) * rad * .7, y, Math.sin(a) * rad * .7], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const sparkle = new THREE.Points(sg, new THREE.PointsMaterial({ color: new THREE.Color(4, 4, 4), size: 3, sizeAttenuation: false, fog: false, transparent: true }));
    grp.add(sparkle); scene.userData.sparkle = sparkle;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 30, 2500, 8, 1, true).translate(0, 1250, 0).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: .08, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    beam.position.y = 320; grp.add(beam); scene.userData.beam = beam;
  }
}

// Trees in parks
{
  const r = rng(31), pts = [];
  for (const k of PARKS) for (let i = 0; i < k.rx * k.rz / 900; i++) { const a = r() * 7, d = Math.sqrt(r()) * .92; pts.push([k.x + Math.cos(a) * k.rx * d, k.z + Math.sin(a) * k.rz * d, 6 + r() * 6]); }
  for (let t = 0.02; t < 1; t += 0.025) for (const o of [-35, 35]) { const p = axisPt(t, o); pts.push([p.x, p.z, 7]); }
  const g = new THREE.ConeGeometry(1, 1, 6).translate(0, .5, 0), inst = new THREE.InstancedMesh(g, toon('#1f5a45'), pts.length), m4 = new THREE.Matrix4(), c = new THREE.Color();
  pts.forEach(([x, z, h], i) => { m4.makeScale(h * .45, h, h * .45).setPosition(x, 1.5, z); inst.setMatrixAt(i, m4); inst.setColorAt(i, c.setHSL(.42 + r() * .08, .45, .22 + r() * .1)); });
  const ol = new THREE.InstancedMesh(hullGeo(g), OUTLINE, pts.length); ol.instanceMatrix = inst.instanceMatrix; world.add(inst, ol);
}

// Seine bridges (road decks)
for (let i = 0; i < BRIDGES.length; i++) {
  const b = BRIDGES[i]; let bi = 0, bd = Infinity; SEINE_D.forEach((p, k) => { const d = (p.x - b.x) ** 2 + (p.z - b.z) ** 2; if (d < bd) { bd = d; bi = k; } });
  const a = SEINE_D[Math.max(0, bi - 1)], c = SEINE_D[Math.min(SEINE_D.length - 1, bi + 1)], ang = Math.atan2(c.z - a.z, c.x - a.x);
  const g = new THREE.BoxGeometry(22, 2, RIVER_HW * 2 + 40);
  const m = landmark(g, toon('#4b4466'), b.x, b.z, -ang, 5);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, RIVER_HW * 2 + 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.2, 3) })); l.position.set(s * 11, 1.4, 0); m.add(l); }
}

const markCity = (from = 0) => { for (let k = from; k < world.children.length; k++) if (!world.children[k].userData.keep) world.children[k].userData.city = true; };
markCity();
// ============================================================ track structures
const concrete = canvasTex(128, 128, (c, w) => { c.fillStyle = '#4a4560'; c.fillRect(0, 0, w, w); const r = rng(3); for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${r() * 40 + 40},${r() * 40 + 40},${r() * 60 + 60},.4)`; c.fillRect(r() * w, r() * w, 2, 2); } c.fillStyle = '#3a3550'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, w); }, true);
const tunnelMat = toon('#ffffff', { map: concrete, side: THREE.DoubleSide });
const ballastTex = canvasTex(64, 64, (c, w) => { const r = rng(8); c.fillStyle = '#3b3640'; c.fillRect(0, 0, w, w); for (let i = 0; i < 300; i++) { const v = 50 + r() * 60; c.fillStyle = `rgb(${v},${v - 5},${v + 10})`; c.fillRect(r() * w, r() * w, 2 + r() * 2, 2 + r() * 2); } }, true);
const railMat = new THREE.MeshStandardMaterial({ color: '#cfd6ff', metalness: 1, roughness: .25, emissive: '#2a2a44' });
// ballast + rails everywhere
const isOpen = i => ZONES[i] === 'surface' || ZONES[i] === 'viaduct';
const ballastMat = toon('#ffffff', { map: ballastTex });
for (const open of [false, true]) for (const [a, b] of runs(i => isOpen(i) === open)) {
  const objs = [add(sweep(a - 1, b + 1, (i, y) => [[-2.6, y - .45], [-1.7, y - .05], [1.7, y - .05], [2.6, y - .45]], 2), ballastMat)];
  for (const u of [-.72, .72]) objs.push(add(sweep(a - 1, b + 1, (i, y) => [[u - .04, y], [u - .04, y + .16], [u + .04, y + .16], [u + .04, y]], 2), railMat));
  if (open) objs.forEach(o => { o.userData.open = true; });
}
{ // sleepers
  const n = Math.floor(TL / .7), g = new THREE.BoxGeometry(2.5, .16, .26), sm = toon('#5b5468'), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const list = [[], []]; for (let k = 0; k < n; k++) list[isOpen(Math.round(k * .7 / DS)) ? 1 : 0].push(k * .7);
  list.forEach((ss, open) => {
    const inst = new THREE.InstancedMesh(g, sm, ss.length);
    ss.forEach((sv, k) => { const a = at(sv); q.setFromAxisAngle(up, -Math.atan2(a.t.z, a.t.x) + Math.PI / 2); m4.compose(a.p, q, new THREE.Vector3(1, 1, 1)); inst.setMatrixAt(k, m4); });
    inst.userData.open = !!open; world.add(inst);
  });
}
// tunnels: box section, roof flush with the ground, neon strips (cyan left, magenta right)
for (const [a, b] of runs(i => ZONES[i] === 'tunnel')) {
  add(sweep(a - 1, b + 1, (i, y) => [[-5, y - .7], [-5, -0.08], [5, -0.08], [5, y - .7]]), tunnelMat);
  add(sweep(a - 1, b + 1, (i, y) => [[-4.93, y + 2.1], [-4.93, y + 2.35]]), neonC);
  add(sweep(a - 1, b + 1, (i, y) => [[4.93, y + 2.35], [4.93, y + 2.1]]), neonM);
  add(sweep(a - 1, b + 1, (i, y) => [[-.03, y + 5.4], [.03, y + 5.4]], 4), new THREE.MeshBasicMaterial({ color: '#b9b0d8', side: THREE.DoubleSide }));
}
// tunnel lamps
{
  const pts = []; for (let i = 0; i <= NS; i += 12) if (ZONES[i] === 'tunnel') pts.push(i);
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, .5, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.4, 2) }), pts.length * 2), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  pts.forEach((i, k) => { for (const s of [-1, 1]) { const p = S.pos[i], r = S.right[i]; q.setFromAxisAngle(up, -Math.atan2(S.tan[i].z, S.tan[i].x) + Math.PI / 2); m4.compose(new THREE.Vector3(p.x + r.x * 4.85 * s, p.y + 4.2, p.z + r.z * 4.85 * s), q, new THREE.Vector3(1, 1, 1)); inst.setMatrixAt(k * 2 + (s > 0 ? 1 : 0), m4); } });
  world.add(inst);
}
const openFrom = world.children.length;
// trenches: retaining walls up to street level
for (const [a, b] of runs(i => ZONES[i] === 'trench')) {
  add(sweep(a - 1, b + 1, (i, y) => [[-6, y - .7], [-6, 1.0], [-6.8, 1.0], [-6.8, 0]]), tunnelMat);
  add(sweep(a - 1, b + 1, (i, y) => [[6.8, 0], [6.8, 1.0], [6, 1.0], [6, y - .7]]), tunnelMat);
  add(sweep(a - 1, b + 1, (i, y) => [[-6.4, 1.05], [-6.4, 1.25]]), neonC);
  add(sweep(a - 1, b + 1, (i, y) => [[6.4, 1.25], [6.4, 1.05]]), neonM);
  add(sweep(a - 1, b + 1, (i, y) => [[-6, Math.min(y + 6, -.08)], [-5, Math.min(y + 6, -.08)]]), tunnelMat); // portal lintel
}
// viaduct over the Seine
for (const [a, b] of runs(i => ZONES[i] === 'viaduct')) {
  add(sweep(a - 1, b + 1, (i, y) => [[-4.2, y - .5], [-4.2, y - 2], [4.2, y - 2], [4.2, y - .5], [-4.2, y - .5]]), toon('#6a6488'));
  for (const s of [-1, 1]) add(sweep(a - 1, b + 1, (i, y) => [[4.2 * s, y - .5], [4.2 * s, y + .9]]), toon('#8a84a8', { side: THREE.DoubleSide }));
  add(sweep(a - 1, b + 1, (i, y) => [[-4.25, y + .95], [-4.25, y + 1.1]]), neonC);
  add(sweep(a - 1, b + 1, (i, y) => [[4.25, y + 1.1], [4.25, y + .95]]), neonM);
  for (let i = a; i <= b; i += 15) { const p = S.pos[i], h = p.y - 2 + 3; if (h < 2) continue; const g = new THREE.BoxGeometry(5, h, 2.5); const m = landmark(g, toon('#5a5478'), p.x, p.z, -Math.atan2(S.tan[i].z, S.tan[i].x) + Math.PI / 2, p.y - 2 - h / 2); }
}
// overhead line masts on open track
{
  const ids = []; for (let i = 0; i <= NS; i += 25) if (ZONES[i] === 'surface' || ZONES[i] === 'viaduct' || ZONES[i] === 'trench') ids.push(i);
  const mast = new THREE.InstancedMesh(new THREE.BoxGeometry(.35, 7.5, .35).translate(0, 3.75, 0), toon('#8b86a6'), ids.length * 2);
  const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(9, .25, .25), toon('#8b86a6'), ids.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  ids.forEach((i, k) => { const p = S.pos[i], r = S.right[i]; q.setFromAxisAngle(up, -Math.atan2(r.z, r.x)); for (const s of [0, 1]) { const u = s ? 4.2 : -4.2; m4.compose(new THREE.Vector3(p.x + r.x * u, p.y - .3, p.z + r.z * u), q, new THREE.Vector3(1, 1, 1)); mast.setMatrixAt(k * 2 + s, m4); } m4.compose(new THREE.Vector3(p.x, p.y + 6.8, p.z), q, new THREE.Vector3(1, 1, 1)); arm.setMatrixAt(k, m4); });
  world.add(mast, arm);
  const wire = []; for (let i = 0; i <= NS; i += 3) { const p = S.pos[i]; wire.push(p.x, p.y + 5.6, p.z); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  world.add(new THREE.Line(wg, new THREE.LineBasicMaterial({ color: '#9c94c8' })));
}
for (let k = openFrom; k < world.children.length; k++) world.children[k].userData.open = true;

// ============================================================ stations
function signTex(name, sub, w = 1024, h = 160) {
  return canvasTex(w, h, (c) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1f3fa8'); g.addColorStop(.5, '#0c1f6e'); g.addColorStop(1, '#2a0f6e');
    c.fillStyle = g; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.fill();
    c.strokeStyle = '#8ff3ff'; c.lineWidth = 6; c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(24, h / 2 - 50, 100, 100, 18); c.fill();
    c.fillStyle = '#1b3f8f'; c.font = 'bold 30px Arial'; c.textAlign = 'center'; c.fillText('RER', 74, h / 2 - 12);
    c.fillStyle = '#e3051b'; c.beginPath(); c.arc(74, h / 2 + 22, 24, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 34px Arial'; c.fillText('A', 74, h / 2 + 34);
    c.textAlign = 'left'; c.fillStyle = '#fff'; let fs = 74; c.font = `bold italic ${fs}px "Arial Black", Arial`;
    while (c.measureText(name).width > w - 190 && fs > 30) { fs -= 2; c.font = `bold italic ${fs}px "Arial Black", Arial`; }
    c.shadowColor = '#8ff3ff'; c.shadowBlur = 16; c.fillText(name, 150, h / 2 + (sub ? 8 : 26));
    if (sub) { c.shadowBlur = 0; c.font = 'bold 30px Verdana'; c.fillStyle = '#ffc8f4'; c.fillText(sub.toUpperCase(), 152, h / 2 + 50); }
  });
}
const people = [];
const tileTex = canvasTex(128, 128, (c, w) => { c.fillStyle = '#e9e4f5'; c.fillRect(0, 0, w, w); c.strokeStyle = '#b4acd0'; c.lineWidth = 3; for (let i = 0; i <= w; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, w); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } }, true);
const floorTex = canvasTex(128, 128, (c, w) => { c.fillStyle = '#8e88a6'; c.fillRect(0, 0, w, w); c.fillStyle = '#7a7494'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) c.fillRect(i * 32, j * 32, 32, 32); }, true);
for (const st of STATIONS) {
  const stFrom = world.children.length;
  const top = st.elev + 1.1, W = st.W, i0 = st.i0, i1 = st.i1;
  const sign = new THREE.MeshBasicMaterial({ map: signTex(st.name, st.sub), color: new THREE.Color(1.25, 1.25, 1.25), side: THREE.DoubleSide });
  // platforms on both sides
  const platMat = toon('#ffffff', { map: floorTex });
  add(sweep(i0, i1, (i, y) => [[1.68, y - .6], [1.68, top], [W, top]]), platMat);
  add(sweep(i0, i1, (i, y) => [[-W, top], [-1.68, top], [-1.68, y - .6]]), platMat);
  const edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.1, 1.3), side: THREE.DoubleSide });
  add(sweep(i0, i1, (i, y) => [[1.72, top + .02], [1.86, top + .02]]), edge);
  add(sweep(i0, i1, (i, y) => [[-1.86, top + .02], [-1.72, top + .02]]), edge);
  const tact = toon('#e8c93a');
  add(sweep(i0, i1, (i, y) => [[2.3, top + .015], [2.8, top + .015]]), tact);
  add(sweep(i0, i1, (i, y) => [[-2.8, top + .015], [-2.3, top + .015]]), tact);
  const signs = [], poleIds = [];
  for (let s = st.sc - PLAT_HALF + 20; s <= st.sc + PLAT_HALF - 10; s += 30) {
    for (const u of [-3.6, 3.6]) signs.push({ s, u, y: top + 3.4, face: -Math.sign(u) });
    if (st.under) for (const u of [-(W - .05), W - .05]) signs.push({ s: s + 15, u, y: top + 4.2, face: -Math.sign(u), big: true });
  }
  for (const sg of signs) {
    const a = at(sg.s), m = new THREE.Mesh(new THREE.PlaneGeometry(sg.big ? 9 : 6.4, sg.big ? 1.4 : 1), sign);
    m.position.copy(a.p).addScaledVector(a.r, sg.u).setY(sg.y); m.lookAt(m.position.clone().addScaledVector(a.r, sg.face)); world.add(m);
    if (!sg.big) poleIds.push(m.position.clone());
  }
  { const inst = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .06, 3, 4).translate(0, 1.5, 0), toon('#c8c2e6'), poleIds.length), m4 = new THREE.Matrix4(); poleIds.forEach((p, k) => { m4.makeTranslation(p.x, p.y + .4, p.z); inst.setMatrixAt(k, m4); }); world.add(inst); }
  // stop markers (where the head of the train should stop, both directions)
  for (const d of [1, -1]) {
    const a = at(st.sc + d * STOP_OFF), m = new THREE.Mesh(new THREE.BoxGeometry(.5, 2.6, .5), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.5, 3, .3) }));
    m.position.copy(a.p).addScaledVector(a.r, 2.4).setY(top + 1.3); world.add(m); m.userData.keep = true; st.markers = (st.markers || []).concat(m);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .8), new THREE.MeshBasicMaterial({ map: canvasTex(128, 64, (c) => { c.fillStyle = '#111'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#ffe14a'; c.font = 'bold 44px Arial'; c.textAlign = 'center'; c.fillText('STOP', 64, 48); }), side: THREE.DoubleSide }));
    lbl.position.copy(m.position).setY(top + 2.9); lbl.lookAt(lbl.position.clone().addScaledVector(a.t, -d)); world.add(lbl); lbl.userData.keep = true; st.markers.push(lbl);
  }
  if (st.under) {
    // hall: tiled walls, flat ceiling under the street, pillars, light strips
    add(sweep(i0, i1, (i, y) => [[-W, y - .7], [-W, -0.08], [W, -0.08], [W, y - .7]]), toon('#b9b2d4', { map: tileTex, side: THREE.DoubleSide, emissive: '#120e24' }));
    const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.7), side: THREE.DoubleSide });
    for (const u of [-W * .7, -W * .3, W * .3, W * .7]) add(sweep(i0 + 3, i1 - 3, () => [[u - .35, -0.2], [u + .35, -0.2]]), strip);
    add(sweep(i0, i1, (i, y) => [[-W + .05, top + 2.4], [-W + .05, top + 2.7]]), neonM);
    add(sweep(i0, i1, (i, y) => [[W - .05, top + 2.7], [W - .05, top + 2.4]]), neonC);
    const pil = [], m4 = new THREE.Matrix4();
    for (let s = st.sc - PLAT_HALF + 8; s < st.sc + PLAT_HALF; s += 14) for (const u of [-W * .55, W * .55]) { const a = at(s); pil.push(a.p.clone().addScaledVector(a.r, u)); }
    const ph = -0.08 - top, inst = new THREE.InstancedMesh(new THREE.CylinderGeometry(.7, .7, ph, 12).translate(0, ph / 2, 0), toon('#d9d2f0', { emissive: '#3a2f60' }), pil.length);
    pil.forEach((p, k) => { m4.makeTranslation(p.x, top, p.z); inst.setMatrixAt(k, m4); }); world.add(inst);
    // end walls with the tunnel mouth
    for (const d of [-1, 1]) {
      const a = at(st.sc + d * (PLAT_HALF + 12)), h = -0.08 - (st.elev - .7);
      for (const s of [-1, 1]) {
        const g = new THREE.BoxGeometry(W - 5, h, 1), m = new THREE.Mesh(g, tunnelMat);
        m.position.copy(a.p).addScaledVector(a.r, s * (5 + (W - 5) / 2)).setY(st.elev - .7 + h / 2);
        m.lookAt(m.position.clone().add(a.t)); world.add(m);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(5.2, .18, 6, 24, Math.PI), d > 0 ? neonC : neonM);
      ring.position.copy(a.p).setY(st.elev + .2); ring.lookAt(ring.position.clone().add(a.t)); ring.scale.set(1, 1.05, 1); world.add(ring);
    }
  } else {
    // surface station: canopies, lamps, station building
    const cityFrom = world.children.length;
    for (const s of [-1, 1]) {
      add(sweep(Math.round((st.sc - 70) / DS), Math.round((st.sc + 70) / DS), (i, y) => s > 0 ? [[2.4, top + 4.4], [W - .5, top + 4.9], [W - .5, top + 4.6], [2.4, top + 4.1], [2.4, top + 4.4]] : [[-(W - .5), top + 4.9], [-2.4, top + 4.4], [-2.4, top + 4.1], [-(W - .5), top + 4.6], [-(W - .5), top + 4.9]]), toon('#d7d1ee', { side: THREE.DoubleSide }));
      add(sweep(Math.round((st.sc - 70) / DS), Math.round((st.sc + 70) / DS), (i, y) => [[s * 3, top + 4.0], [s * 4, top + 4.0]]), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.5, 2.2), side: THREE.DoubleSide }));
      const ids = []; for (let k = -70; k <= 70; k += 14) ids.push(at(st.sc + k));
      const inst = new THREE.InstancedMesh(new THREE.CylinderGeometry(.15, .15, 4.4, 6).translate(0, 2.2, 0), toon('#bdb6dc'), ids.length), m4 = new THREE.Matrix4();
      ids.forEach((a, k) => { const p = a.p.clone().addScaledVector(a.r, s * 6.5); m4.makeTranslation(p.x, top, p.z); inst.setMatrixAt(k, m4); }); world.add(inst);
    }
    const a = at(st.sc), bp = a.p.clone().addScaledVector(a.r, W + 14);
    const bld = landmark(new THREE.BoxGeometry(46, 11, 16).translate(0, 5.5, 0), windowMat('#c7b9a6', { win: [3, 3.4], lit: .7 }), bp.x, bp.z, -Math.atan2(a.t.z, a.t.x) + Math.PI / 2 + Math.PI / 2, 0);
    const big = new THREE.Mesh(new THREE.PlaneGeometry(30, 4.6), new THREE.MeshBasicMaterial({ map: signTex(st.name + ' – CARRIÈRES-SUR-SEINE', null, 1600, 240), color: new THREE.Color(1.3, 1.3, 1.3), side: THREE.DoubleSide }));
    big.position.copy(bp).setY(14); big.lookAt(big.position.clone().addScaledVector(a.r, 1)); world.add(big);
    markCity(cityFrom);
  }
  // people waiting on the platforms (anime silhouettes)
  const r = rng(Math.floor(st.sc));
  const grp = new THREE.Group(); world.add(grp); st.people = grp;
  const pg = new THREE.CapsuleGeometry(.28, 1.1, 3, 8).translate(0, .83, 0), hg = new THREE.SphereGeometry(.2, 8, 6).translate(0, 1.75, 0);
  const cols = ['#ff5fa2', '#59e0ff', '#ffd35c', '#9d7bff', '#ffffff', '#3dffb0', '#2d2a40', '#2d2a40', '#e9e4f5'];
  for (let k = 0; k < 34; k++) {
    const a = at(st.sc + (r() - .5) * 200), u = (r() < .5 ? -1 : 1) * (3 + r() * (W - 4.5));
    const m = new THREE.Mesh(pg, toon(cols[Math.floor(r() * cols.length)])); const h = new THREE.Mesh(hg, toon('#f1c9a8'));
    const o = new THREE.Group(); o.add(m, h, new THREE.Mesh(hullGeo(pg), OUTLINE)); o.position.copy(a.p).addScaledVector(a.r, u).setY(top); o.rotation.y = r() * 7;
    o.scale.setScalar(.9 + r() * .25); grp.add(o);
  }
  if (!st.under) markCity(stFrom);
}

// ============================================================ moving cars on roads
const cars = [];
{
  const r = rng(44), n = 160;
  const body = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 1.4, 1.9).translate(0, 1.05, 0), toon('#ffffff'), n);
  const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, .3, 1.6), new THREE.MeshBasicMaterial({ color: '#fff' }), n * 2);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const rd = ROADS[Math.floor(r() * ROADS.length)], d = densify(rd.pts, 10), L = []; let acc = 0; d.forEach((p, k) => { if (k) acc += Math.hypot(p.x - d[k - 1].x, p.z - d[k - 1].z); L.push(acc); });
    cars.push({ d, L, s: r() * acc, v: (rd.moto ? 25 : 13) + r() * 6, dir: r() < .5 ? 1 : -1, lane: rd.w / 4 });
    body.setColorAt(i, c.set(['#e3051b', '#2fa6ff', '#ffffff', '#ffd35c', '#1d1a2c', '#9d7bff'][i % 6]));
    lights.setColorAt(i * 2, new THREE.Color(4, 4, 3.5)); lights.setColorAt(i * 2 + 1, new THREE.Color(4, .2, .3));
  }
  world.add(body, lights); body.userData.city = lights.userData.city = true; scene.userData.cars = { body, lights };
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
function updateCars(dt) {
  const { body, lights } = scene.userData.cars;
  cars.forEach((c, i) => {
    const total = c.L[c.L.length - 1]; c.s = (c.s + c.v * dt * c.dir + total) % total;
    let k = 1; while (k < c.L.length - 1 && c.L[k] < c.s) k++;
    const a = c.d[k - 1], b = c.d[k], t = (c.s - c.L[k - 1]) / ((c.L[k] - c.L[k - 1]) || 1);
    let dx = (b.x - a.x) * c.dir, dz = (b.z - a.z) * c.dir; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const x = a.x + (b.x - a.x) * t - dz * c.lane, z = a.z + (b.z - a.z) * t + dx * c.lane, ang = -Math.atan2(dz, dx);
    _q.setFromAxisAngle(UP, ang);
    _m4.compose(_v.set(x, .4, z), _q, _one); body.setMatrixAt(i, _m4);
    _m4.compose(_v.set(x + dx * 2.15, 1.1, z + dz * 2.15), _q, _one); lights.setMatrixAt(i * 2, _m4);
    _m4.compose(_v.set(x - dx * 2.15, 1.2, z - dz * 2.15), _q, _one); lights.setMatrixAt(i * 2 + 1, _m4);
  });
  body.instanceMatrix.needsUpdate = true; lights.instanceMatrix.needsUpdate = true;
}

// ============================================================ the train (MI2N, RER A)
const TRAIN = buildTrain(THREE, { toon, hullGeo, outline: OUTLINE, canvasTex });
scene.add(TRAIN.group);
const headSpot = new THREE.SpotLight('#eaf4ff', 30, 140, .42, .6, 1.2); scene.add(headSpot, headSpot.target);
const fillLight = new THREE.PointLight('#a9b6ff', 14, 50, 1.4); scene.add(fillLight);

const train = { sA: 0, dir: 1, v: 0, power: 0, brake: 0, emergency: false, doors: 0, doorT: 0 };
{ const st = STATIONS[0]; train.sA = st.sc + STOP_OFF; }
const sFront = () => train.dir > 0 ? train.sA : train.sA - TRAIN_LEN;
function placeTrain() {
  const cl = TRAIN.carLen, gap = TRAIN.gap;
  TRAIN.cars.forEach((car, k) => {
    const sEnd = train.sA - k * (cl + gap), b1 = at(sEnd - 3.5), b2 = at(sEnd - cl + 3.5);
    car.position.lerpVectors(b1.p, b2.p, .5); car.position.y += .16;
    _v.copy(b1.p); _v.y += .16; car.lookAt(_v);
  });
  const front = train.dir > 0 ? TRAIN.cars[0] : TRAIN.cars[TRAIN.cars.length - 1];
  const fz = train.dir > 0 ? cl / 2 : -cl / 2;
  front.localToWorld(headSpot.position.set(0, 1.2, fz));
  const ahead = at(sFront() + train.dir * 60); headSpot.target.position.copy(ahead.p).setY(ahead.p.y + .5);
  TRAIN.setDirection(train.dir);
  const mid = at(train.sA - TRAIN_LEN / 2); fillLight.position.copy(mid.p).addScaledVector(mid.r, 6).setY(mid.p.y + 7);
}

// ============================================================ HUD + input
const $ = id => document.getElementById(id);
const bars = $('bars'); for (let i = 0; i < 10; i++) bars.appendChild(document.createElement('i'));
const lineEl = $('line'); const sMin = STATIONS[0].sc - 300, sMax = STATIONS[STATIONS.length - 1].sc + 300;
const yOf = s => 18 + (s - sMin) / (sMax - sMin) * (lineEl.clientHeight - 36);
STATIONS.forEach(st => { const d = document.createElement('div'); d.className = 'st'; d.innerHTML = `<span>${st.name.split(' ')[0].replace('NANTERRE-PRÉFECTURE', 'NANTERRE-P.')}</span>`; lineEl.appendChild(d); st.dot = d; });
const trEl = document.createElement('div'); trEl.className = 'tr'; lineEl.appendChild(trEl);
const score = { stops: 0, perfect: 0, pax: 0 };
let toastT = 0;
function toast(big, small = '') { const t = $('toast'); t.innerHTML = `${big}<small>${small}</small>`; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

const keys = {};
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (!keys[k]) onPress(k); keys[k] = true; if ([' ', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
function hold(id, key) { const b = $(id); const on = e => { e.preventDefault(); keys[key] = true; b.classList.add('on'); }; const off = () => { keys[key] = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off); }
hold('bPow', 'arrowup'); hold('bBrk', 'arrowdown');
$('bDoor').onclick = () => onPress('o'); $('bCam').onclick = () => onPress('c'); $('bRev').onclick = () => onPress('r'); $('bHorn').onclick = () => onPress('h');

const CAMS = ['CAB', 'CHASE', 'DRONE'];
let camMode = 0;
function onPress(k) {
  if (k === 'c') { camMode = (camMode + 1) % CAMS.length; toast(CAMS[camMode] + ' CAM'); }
  if (k === 'h') horn();
  if (k === 'n' && real) { real.setNight(!real.night); toast(real.night ? 'NIGHT' : 'DAY'); }
  if (k === 'r') { if (train.doors) toast('DOORS OPEN', 'wait for the doors to close'); else if (train.v < .1) { train.dir *= -1; toast('CAB SWITCHED', train.dir > 0 ? '→ HOUILLES' : '→ LA DÉFENSE'); } else toast('STOP FIRST', 'reverse only when stopped'); }
  if (k === 'o') doors();
}
function nextStation() {
  const f = sFront(); let best = null, bd = Infinity;
  for (const st of STATIONS) { if (st === lastServed) continue; const d = (st.sc + train.dir * STOP_OFF - f) * train.dir; if (d > -16 && d < bd) { bd = d; best = st; } }
  return best ? { st: best, d: bd } : null;
}
let lastServed = STATIONS[0];
function doors() {
  if (train.doors) return;
  if (train.v > .1) { toast('TOO FAST', 'stop the train first'); return; }
  const f = sFront(), here = STATIONS.map(st => ({ st, d: (st.sc + train.dir * STOP_OFF - f) * train.dir })).find(o => o.d > -16 && o.d <= 6);
  if (!here) { const n = nextStation(); toast('NOT AT A PLATFORM', n ? `${Math.round(n.d)} m to the stop marker` : ''); return; }
  if (here.st === lastServed) { toast('ALREADY SERVED', 'drive to the next station'); return; }
  const n = here;
  const err = Math.abs(n.d);
  train.doors = 1; train.doorT = 6; lastServed = n.st; score.stops++;
  const perfect = err < 3; if (perfect) score.perfect++;
  const pax = 20 + Math.floor(Math.random() * 60) + (perfect ? 40 : 0); score.pax += pax;
  toast(perfect ? 'PERFECT STOP!' : 'STATION SERVED', `${n.st.name} · ${pax} VOYAGEURS · ${err.toFixed(1)} m`);
  chime(); TRAIN.setDoors(true); n.st.people.visible = true; n.st.boarding = 1;
}

// ============================================================ audio (motor whine, rumble, horn, door chime)
let AC = null, motor = null;
function audioInit() {
  if (AC) return; AC = new (window.AudioContext || window.webkitAudioContext)();
  const g = AC.createGain(); g.gain.value = 0; g.connect(AC.destination);
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; f.connect(g);
  const o1 = AC.createOscillator(); o1.type = 'sawtooth'; o1.connect(f); o1.start();
  const o2 = AC.createOscillator(); o2.type = 'square'; const g2 = AC.createGain(); g2.gain.value = .25; o2.connect(g2); g2.connect(f); o2.start();
  const buf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const nz = AC.createBufferSource(); nz.buffer = buf; nz.loop = true; const nf = AC.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 280; const ng = AC.createGain(); ng.gain.value = 0; nz.connect(nf); nf.connect(ng); ng.connect(AC.destination); nz.start();
  motor = { g, o1, o2, ng };
}
function tone(freq, t0, dur, type = 'square', vol = .12) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, AC.currentTime + t0); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + t0 + dur); o.connect(g); g.connect(AC.destination); o.start(AC.currentTime + t0); o.stop(AC.currentTime + t0 + dur + .05); }
function horn() { tone(370, 0, .7, 'sawtooth', .08); tone(466, 0, .7, 'sawtooth', .08); }
function chime() { tone(784, 0, .5, 'sine', .15); tone(659, .25, .5, 'sine', .15); tone(523, .5, .9, 'sine', .15); }

// ============================================================ simulation + cameras
const VMAX = 120 / 3.6;
let freeCam = null, snapNext = false;
let curCamPos = new THREE.Vector3(), curLook = new THREE.Vector3(), camInit = false, droneA = 0;
function update(dt, t) {
  // driver input
  const pow = keys['arrowup'] || keys['w'] || keys['z'], brk = keys['arrowdown'] || keys['s'], emg = keys[' '];
  train.power = pow && !train.doors ? Math.min(1, train.power + dt * 1.5) : Math.max(0, train.power - dt * 3);
  train.brake = brk ? Math.min(1, train.brake + dt * 2) : Math.max(0, train.brake - dt * 3);
  if (emg) train.emergency = true; if (train.emergency && train.v < .05 && !emg) train.emergency = false;
  let a = train.power * 1.15 * (1 - (train.v / VMAX) ** 2) - train.brake * 1.35 - (train.emergency ? 2.8 : 0) - .025 - train.v * .0015;
  train.v = Math.max(0, Math.min(VMAX, train.v + a * dt));
  let ns = train.sA + train.dir * train.v * dt;
  if (ns > TL - 15 || ns - TRAIN_LEN < 15) { ns = Math.max(TRAIN_LEN + 15, Math.min(TL - 15, ns)); if (train.v > 1) toast('END OF LINE', 'press R to reverse'); train.v = 0; }
  train.sA = ns;
  if (train.doors) { train.doorT -= dt; if (train.doorT <= 0) { train.doors = 0; TRAIN.setDoors(false); toast('DOORS CLOSED', 'ready to depart'); tone(523, 0, .3, 'sine', .1); } }
  for (const st of STATIONS) if (st.boarding) { st.boarding -= dt * .35; st.people.children.forEach((p, i) => { p.visible = (i / st.people.children.length) < st.boarding; }); if (st.boarding <= 0) { st.boarding = 0; } }
  placeTrain();
  TRAIN.update(dt, train.v);

  // audio
  if (motor) {
    const k = train.v / VMAX; motor.o1.frequency.value = 40 + k * 520 + train.power * 40; motor.o2.frequency.value = 80 + k * 1040;
    motor.g.gain.value = (train.power * .05 + k * .03) * (k > .001 || train.power > 0 ? 1 : 0); motor.ng.gain.value = k * .22;
  }

  // camera
  const f = sFront(), d = train.dir, frontCar = d > 0 ? TRAIN.cars[0] : TRAIN.cars[TRAIN.cars.length - 1];
  const zone = ZONES[Math.max(0, Math.min(NS, Math.round(f / DS)))], under = zone === 'tunnel' || zone === 'hall';
  let pos = new THREE.Vector3(), look = new THREE.Vector3(), snap = false;
  TRAIN.showLeadOutline(camMode !== 0);
  if (camMode === 0) {
    frontCar.localToWorld(pos.set(0, 3.05, d * (TRAIN.carLen / 2 - 1.1)));
    const ah = at(f + d * 45); look.copy(ah.p).setY(ah.p.y + 2.6); snap = true;
  } else if (camMode === 1 || under) {
    const sr = f - d * (TRAIN_LEN + (under ? 18 : 34)), b = at(sr);
    const hgt = under ? 3.8 : 13, lat = under ? 0 : 7;
    pos.copy(b.p).addScaledVector(b.r, lat).setY(b.p.y + hgt);
    const tp = at(f - d * 20); look.copy(tp.p).setY(tp.p.y + 2.5);
  } else {
    droneA += dt * .12; const m = at(f - d * 50);
    pos.copy(m.p).addScaledVector(m.r, Math.cos(droneA) * 70).addScaledVector(m.t, Math.sin(droneA) * 70).setY(Math.max(m.p.y, 0) + 30);
    look.copy(m.p).setY(m.p.y + 2);
  }
  if (freeCam) { pos.copy(freeCam[0]); look.copy(freeCam[1]); snap = true; }
  if (!camInit || snap || snapNext) { snapNext = false; curCamPos.copy(pos); curLook.copy(look); camInit = true; }
  else { const k = 1 - Math.exp(-dt * 5); curCamPos.lerp(pos, k); curLook.lerp(look, k); }
  camera.position.copy(curCamPos); camera.lookAt(curLook);
  scene.userData.sky.position.copy(camera.position); scene.userData.stars.position.copy(camera.position);
  scene.userData.moon.position.copy(camera.position).addScaledVector(MOON_DIR, 9000);
  const camUnder = camera.position.y < -0.3;
  scene.fog.density = camUnder ? 0.012 : real ? 0.00018 : 0.00042; scene.fog.color.copy(camUnder ? FOG_UNDER : FOG);

  // world animation
  if (!real) updateCars(dt); else realTick(t);
  beacons.forEach((b, i) => { b.visible = ((t * 0.9 + i * .13) % 1.6) < .5; });
  if (scene.userData.sparkle) scene.userData.sparkle.material.opacity = .4 + .6 * Math.abs(Math.sin(t * 9));
  if (scene.userData.beam) scene.userData.beam.rotation.y = t * .5;
  y2k.uniforms.uTime.value = t;

  // HUD
  const kmh = Math.round(train.v * 3.6);
  $('spd').innerHTML = String(kmh).padStart(3, '0') + '<small> km/h</small>';
  const bs = bars.children; for (let i = 0; i < 10; i++) bs[i].className = i < 5 ? (train.brake * 5 + (train.emergency ? 5 : 0) > 4 - i ? 'b' : '') : (train.power * 5 > i - 5 ? 'p' : '');
  $('mode').textContent = `${CAMS[camMode]} · ${train.doors ? 'DOORS OPEN' : train.emergency ? 'EMERGENCY' : train.dir > 0 ? '→ HOUILLES' : '→ LA DÉFENSE'}`;
  const n = nextStation();
  if (n) { $('nextName').textContent = n.st.name; $('nextDist').textContent = n.d > 1000 ? (n.d / 1000).toFixed(2) + ' km' : Math.max(0, Math.round(n.d)) + ' m' + (n.d < 400 && kmh > 40 ? ' · BRAKE!' : ''); }
  else { $('nextName').textContent = 'TERMINUS'; $('nextDist').textContent = 'press R to reverse'; }
  STATIONS.forEach(st => st.dot.style.top = yOf(st.sc) + 'px');
  trEl.style.top = yOf(train.sA - TRAIN_LEN / 2) + 'px';
  $('sc1').textContent = score.stops; $('sc2').textContent = score.perfect; $('sc3').textContent = score.pax;
  const cp = at(f).p; let best = TOWNS[0], bd = Infinity; for (const tw of TOWNS) { const dd = Math.hypot(cp.x - tw.x, cp.z - tw.z); if (dd < bd) { bd = dd; best = tw; } }
  $('where').textContent = (under ? '▼ SOUTERRAIN · ' : zone === 'viaduct' ? '≈ VIADUC · LA SEINE · ' : '') + best.n;
}

// ============================================================ main loop
let last = performance.now(), T0 = last, started = false;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  update(started ? dt : 0, (now - T0) / 1000);
  composer.render();
  requestAnimationFrame(frame);
}
placeTrain();
requestAnimationFrame(frame);
$('loading').style.display = 'none'; $('go').style.display = '';
function begin() { $('start').style.display = 'none'; started = true; audioInit(); toast('LA DÉFENSE', 'départ → Nanterre-Préfecture · hold ↑'); }
$('go').onclick = begin;
try { $('gkey').value = localStorage.getItem('rerA.gkey') || ''; } catch (e) {}
$('goReal').onclick = () => {
  const key = $('gkey').value.trim();
  if (!key) { $('gkey').focus(); $('keyHelp').open = true; return; }
  try { localStorage.setItem('rerA.gkey', key); } catch (e) {}
  startReal(key); begin();
};

// ============================================================ REAL 3D mode (Google Photorealistic 3D Tiles)
let real = null, calib = 0, lastAttr = 0;
const ROOT_HEIGHT = 80; // ellipsoid height (m) placed at y = 0 before calibration: ground near Houilles ≈ 35 m + geoid ≈ 45 m
function startReal(key) {
  real = setupRealCity(THREE, { scene, camera, renderer, lat: LAT0, lon: LON0, key, height: ROOT_HEIGHT, onStatus: (st, msg) => {
    if (st === 'error') toast('GOOGLE 3D ERROR', /40[03]|denied|key/i.test(msg) ? 'key refused: check it and that the Map Tiles API is enabled' : msg.slice(0, 60));
  } });
  world.children.forEach(o => { if (o.userData.city || o.userData.open) o.visible = false; });
  STATIONS.forEach(st => { if (!st.under) st.people.visible = false; });
  REALY = new Float32Array(S.pos.map(p => p.y));
  $('attr').style.display = 'block';
  toast('REAL 3D', 'Google Photorealistic 3D Tiles · N = day / night');
}
// Rail heights on open track, measured by casting rays down onto the real 3D city.
// Road bridges and trees over the line are filtered out with a median.
const RAW = new Float32Array(NS + 1).fill(NaN); let scanI = 0;
function measureRails() {
  const f = Math.round(sFront() / DS), lo = Math.max(0, f - 450), hi = Math.min(NS, f + 450);
  if (scanI < lo || scanI > hi) scanI = lo;
  for (let n = 0; n < 24; n++) {
    const i = scanI; scanI += 5; if (scanI > hi) scanI = lo;
    if (!(ZONES[i] === 'surface' || ZONES[i] === 'viaduct' || ZONES[i] === 'trench')) continue;
    const p = S.pos[i], h = real.surfaceAt(p.x, p.z, Math.max(p.y, 0) + 120);
    if (h !== null) RAW[i] = h;
  }
  for (let i = lo; i <= hi; i++) {
    if (!(ZONES[i] === 'surface' || ZONES[i] === 'viaduct' || ZONES[i] === 'trench')) { REALY[i] += (S.pos[i].y - REALY[i]) * .2; continue; }
    const v = []; for (let k = i - 30; k <= i + 30; k += 5) { const j = Math.min(NS, Math.max(0, k)); if (!isNaN(RAW[j])) v.push(RAW[j]); }
    if (v.length < 4) continue;
    v.sort((a, b) => a - b); const med = v[Math.floor(v.length / 2)];
    const portal = ZONES[i] === 'trench' ? .5 : 1; // blend toward the tunnel profile near portals
    const target = med * portal + S.pos[i].y * (1 - portal);
    REALY[i] += (target - REALY[i]) * .15;
  }
}
function realTick(t) {
  real.update();
  if (t - lastAttr > 1) { lastAttr = t; $('attr').textContent = 'Google' + (real.attributions() ? ' · ' + real.attributions() : '') + (real.loading() ? ' · loading…' : ''); }
  measureRails();
  // Height calibration: put the real ground around Nanterre-Préfecture (covered station) at y = 0,
  // so the underground halls and tunnels sit just under the real streets.
  if (calib < 2 && t > 2 + calib * 6) {
    const st = STATIONS[1], hs = [];
    for (let k = 0; k < 16; k++) { const a = at(st.sc + (k - 8) * 25), side = k % 2 ? 1 : -1, p = a.p.clone().addScaledVector(a.r, side * (14 + (k % 3) * 6)); const h = real.surfaceAt(p.x, p.z); if (h !== null) hs.push(h); }
    if (hs.length >= 6) { hs.sort((a, b) => a - b); const g = hs[Math.floor(hs.length * 0.25)]; real.tiles.group.position.y -= g; real.tiles.group.updateMatrixWorld(true); for (let i = 0; i <= NS; i++) if (!isNaN(RAW[i])) RAW[i] -= g; calib++; }
  }
}
window.__game = { get real() { return real; }, startReal, train, STATIONS, at, TL, onPress, keys, setCam: m => { camMode = m; snapNext = true; }, freeCam: (p, l) => { freeCam = p ? [new THREE.Vector3(...p), new THREE.Vector3(...l)] : null; }, P, ZONES, DS };
