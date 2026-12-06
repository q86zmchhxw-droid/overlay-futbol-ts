// Jugador 3D (Mixamo) junto al holograma. Se carga solo cuando se usa.
// API: P3D.set({ team, kit, crest, side, lite, verde })  ·  team 0 = ocultar
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';

const KITS = {
  qui:  { shirt: 0x2f62d0, trim: 0xf2da45, shorts: 0x1b3f93, socks: 0xf2da45, cross: 1 },
  aflp: { shirt: 0xffd21f, trim: 0x1e8e3e, shorts: 0x1e8e3e, socks: 0x1e8e3e, cross: 0 }
};
const W = 560, H = 800;              // tamaño del recuadro en el lienzo 1920×1080
const SIDE_X = { left: 1110, center: 1460, right: 250 };   // según la posición del holograma (el jugador va en el espacio libre)

const cv = document.createElement('canvas');
cv.id = 'p3d';
Object.assign(cv.style, { position: 'absolute', top: '200px', width: W + 'px', height: H + 'px', pointerEvents: 'none', display: 'none', zIndex: 2 });
document.body.appendChild(cv);

window.P3D_STATUS = 'cargando';
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { cv.remove(); throw new Error('sin WebGL: activa la aceleración por hardware del navegador (en OBS: Ajustes → Avanzado → Aceleración por hardware de la fuente de navegador)'); }
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.localClippingEnabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, W / H, .1, 60);
camera.position.set(6.1 * Math.sin(.32), 1.25, 6.1 * Math.cos(.32)); camera.lookAt(0, 1.02, 0);

scene.add(new THREE.HemisphereLight(0xeef3ff, 0x34503a, 1.4));
const key = new THREE.DirectionalLight(0xffffff, 2.8); key.position.set(2.5, 5.5, 4);
key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 4; key.shadow.bias = -0.0003;
Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 2.6, bottom: -.4, near: 1, far: 14 }); scene.add(key);
const rim = new THREE.DirectionalLight(0x9eeaff, 2.6); rim.position.set(-3, 3.2, -4); scene.add(rim);   // contraluz cian, como el holograma
const rim2 = new THREE.DirectionalLight(0xfff1c8, 1.0); rim2.position.set(4, 1.5, -3); scene.add(rim2);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: .38 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 99);
const U = { uTrim: { value: new THREE.Color(0xf2da45) }, uCross: { value: 1 } };

const root = new THREE.Group(); scene.add(root);
const mats = {};
let gltf;
try { gltf = await new GLTFLoader().loadAsync(new URL('./jugador.glb', import.meta.url).href); }
catch (e) { cv.remove(); throw new Error('no se pudo descargar el modelo 3D (lib3d/jugador.glb): ' + (e.message || e)); }
const model = gltf.scene; model.scale.setScalar(.01); root.add(model);
model.traverse(o => {
  if (!o.isMesh) return;
  o.castShadow = true; o.frustumCulled = false;
  const m = o.material.clone(); m.clippingPlanes = [clip];
  if (/Hair|Eyelash/.test(o.name)) { m.transparent = false; m.alphaTest = .5; m.side = THREE.DoubleSide; }
  o.material = m;
  if (/Shirt/.test(o.name)) {
    mats.shirt = m;
    m.onBeforeCompile = sh => {   // cruz de Quillota pintada sobre la camiseta
      sh.uniforms.uTrim = U.uTrim; sh.uniforms.uCross = U.uCross;
      sh.vertexShader = 'varying vec3 vBind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;');
      sh.fragmentShader = 'varying vec3 vBind;\nuniform vec3 uTrim;\nuniform float uCross;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );',
        `float tor = 1.0 - smoothstep(18.0, 20.0, abs(vBind.x));
         float v = (1.0 - smoothstep(4.2, 5.2, abs(vBind.x))) * step(96.0, vBind.y);
         float h = 1.0 - smoothstep(3.6, 4.6, abs(vBind.y - 128.0));
         float k = uCross * max(v, h * tor);
         vec4 diffuseColor = vec4( mix(diffuse, uTrim, k), opacity );`);
    };
  }
  if (/Shorts/.test(o.name)) mats.shorts = m;
  if (/Socks/.test(o.name)) mats.socks = m;
});
// escudo sobre el pecho, pegado al hueso del torso
model.updateMatrixWorld(true);
let spine; model.traverse(o => { if (!spine && o.isBone && /Spine2$/.test(o.name)) spine = o; });
const crestMat = new THREE.MeshStandardMaterial({ transparent: true, alphaTest: .3, roughness: .6, clippingPlanes: [clip], polygonOffset: true, polygonOffsetFactor: -2 });
const crest = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), crestMat);
if (spine) {
  spine.add(crest); crest.position.copy(spine.worldToLocal(new THREE.Vector3(.118, 1.405, .146)));
  crest.quaternion.copy(spine.getWorldQuaternion(new THREE.Quaternion()).invert());
  crest.scale.setScalar(1 / spine.getWorldScale(new THREE.Vector3()).x * .01);
}
const texL = new THREE.TextureLoader();
let crestSrc = '';
function applyKit(kit, src) {
  const K = KITS[kit] || KITS.qui;
  mats.shirt.color.setHex(K.shirt); mats.shorts.color.setHex(K.shorts); mats.socks.color.setHex(K.socks);
  U.uTrim.value.setHex(K.trim); U.uCross.value = K.cross;
  if (src && src !== crestSrc) { crestSrc = src; texL.load(src, t => { t.colorSpace = THREE.SRGBColorSpace; crestMat.map = t; crestMat.needsUpdate = true; crest.visible = true; }, undefined, () => { crest.visible = false; }); }
  crest.visible = !!src && !!crestMat.map;
}

// animaciones: espera y celebración cada pocos segundos
const mixer = new THREE.AnimationMixer(model), acts = {};
for (const c of gltf.animations) acts[c.name] = mixer.clipAction(c);
let cur = 'idle', T = 0, nextCele = 2.5;
acts.idle.play();
function go(name, fade = .5) {
  const a = acts[name], b = acts[cur];
  a.reset(); a.setLoop(name === 'idle' ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true; a.play();
  if (b && b !== a) a.crossFadeFrom(b, fade, true);
  cur = name;
}
mixer.addEventListener('finished', e => { if (e.action === acts.victory) { go('idle', .5); nextCele = T + 5.5; } });

// entrada: portal de luz cian (se materializa de abajo hacia arriba); la salida es la misma en reversa
const ring = new THREE.Mesh(new THREE.RingGeometry(.32, .46, 64), new THREE.MeshBasicMaterial({ color: 0x5fe3ff, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
ring.rotation.x = -Math.PI / 2; ring.position.y = .005; scene.add(ring);
const scan = new THREE.Mesh(new THREE.CircleGeometry(.42, 64), new THREE.MeshBasicMaterial({ color: 0xbff6ff, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
scan.rotation.x = -Math.PI / 2; scene.add(scan);
const easeOut = k => 1 - Math.pow(1 - k, 3), easeInOut = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
let prog = 0, dir = 0, delay = 0, shadowOn = true;
const DUR = 1.3;
function applyFx(p) {
  root.visible = p > .001;
  const k = easeInOut(p); clip.constant = p >= 1 ? 99 : -.02 + k * 2.45;
  const g = Math.sin(Math.PI * Math.min(1, p * 1.05));
  ring.material.opacity = .95 * g; ring.scale.setScalar(.6 + .9 * easeOut(Math.min(1, p * 1.6)));
  scan.position.y = clip.constant; scan.material.opacity = p < .995 ? .45 * g : 0;
  ground.material.opacity = shadowOn ? .38 * k : 0;
}

// estado deseado (lo fija el overlay) y estado mostrado
let want = { team: 0 }, shown = { team: 0 }, running = false, last = 0;
function startLoop() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
function loop(now) {
  const real = Math.min(.25, (now - last) / 1000), dt = Math.min(.05, real); last = now; T += dt;
  if (delay > 0) delay -= real;
  else if (dir) {
    prog += dir * real / DUR;   // la entrada/salida dura siempre lo mismo, aunque el PC vaya lento
    if (prog >= 1) { prog = 1; dir = 0; }
    if (prog <= 0) { prog = 0; dir = 0; shown = { team: 0 }; reconcile(); }
  }
  if (cur === 'idle' && T > nextCele && prog === 1) go('victory', .5);
  mixer.update(dt); applyFx(prog);
  renderer.render(scene, camera);
  if (prog === 0 && !dir && !shown.team) { running = false; cv.style.display = 'none'; return; }   // oculto: sin gastar GPU
  requestAnimationFrame(loop);
}
function reconcile() {
  const w = want;
  if (shown.team && (!w.team || w.team !== shown.team || w.kit !== shown.kit)) { dir = -1; startLoop(); return; }   // primero sale
  if (!shown.team && w.team) {
    applyKit(w.kit, w.crest); place(w);
    shown = { team: w.team, kit: w.kit }; prog = 0; dir = 1; delay = w.delay || 0; T = 0; nextCele = 2.8; go('idle', 0);
    cv.style.display = 'block'; startLoop(); return;
  }
  if (shown.team && w.team === shown.team) { applyKit(w.kit, w.crest); place(w); if (prog < 1 && dir <= 0) { dir = 1; startLoop(); } }
}
function place(w) {
  cv.style.left = (SIDE_X[w.side] ?? SIDE_X.left) + 'px';
  const lite = !!w.lite;
  shadowOn = !w.verde;
  renderer.shadowMap.enabled = !lite;
  key.castShadow = !lite;
  const dpr = lite ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  if (renderer.getPixelRatio() !== dpr || cv.width !== Math.round(W * dpr)) { renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); }
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false);

export const P3D = {
  set(w) { want = { ...w }; reconcile(); },
  state: () => ({ shown: shown.team, kit: shown.kit, prog, dir, anim: cur, left: cv.style.left, display: cv.style.display, crest: crest.visible, shirt: '#' + mats.shirt.color.getHexString() })
};
window.P3D = P3D;
window.P3D_STATUS = 'listo';
