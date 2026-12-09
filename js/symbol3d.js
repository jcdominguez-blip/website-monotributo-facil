/* ==========================================================================
   Símbolo MF en 3D — extruido desde img/simbolo.svg (vector oficial)
   Gira con el mouse y con el scroll del hero.
   ========================================================================== */
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.querySelector('.hero__3d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

if (canvas && webglOK()) init();

function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.38;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const key = new THREE.DirectionalLight(0xfff1e0, 2.2); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffb066, 1.6); rim.position.set(6, -2, -4); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));

  const holder = new THREE.Group();   // posición/escala responsive
  const spinner = new THREE.Group();  // rotaciones
  holder.add(spinner); scene.add(holder);
  holder.scale.setScalar(0.0001);

  const matOrange = new THREE.MeshPhysicalMaterial({ color: '#ff7b00', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.18 });
  const matWhite  = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.45, clearcoat: 0.4 });

  let baseWidth = 1;
  new SVGLoader().load('img/simbolo.svg', (data) => {
    const group = new THREE.Group();
    data.paths.forEach((path) => {
      const fill = (path.userData?.style?.fill || '').toLowerCase();
      const isOrange = fill.includes('ff7b00') || fill.includes('255, 123') || fill === 'rgb(255,123,0)';
      const shapes = SVGLoader.createShapes(path);
      const geo = new THREE.ExtrudeGeometry(shapes, {
        depth: isOrange ? 34 : 22, curveSegments: 28,
        bevelEnabled: true, bevelThickness: isOrange ? 7 : 4, bevelSize: isOrange ? 3.2 : 2.5, bevelSegments: 8,
      });
      const mesh = new THREE.Mesh(geo, isOrange ? matOrange : matWhite);
      mesh.position.z = isOrange ? 0 : -24;
      group.add(mesh);
    });
    group.scale.set(1, -1, 1); // SVG → eje Y hacia arriba
    const box = new THREE.Box3().setFromObject(group);
    const c = box.getCenter(new THREE.Vector3());
    group.position.sub(c);
    baseWidth = box.getSize(new THREE.Vector3()).x;
    spinner.add(group);
    layout();
    if (reduced) { shown = 1; render(); }
  });

  // ---------- layout responsive ----------
  let target = { x: 0, y: 0, s: 1 };
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visW = visH * camera.aspect;
    const mobile = w < 860;
    const worldW = visW * (mobile ? 0.3 : 0.19);
    target.s = worldW / baseWidth;
    target.x = mobile ? -visW * 0.25 : -visW * 0.31;
    target.y = mobile ? -visH * 0.1 : visH * 0.06;
    holder.position.set(target.x, target.y, 0);
  }
  new ResizeObserver(layout).observe(canvas);

  // ---------- interacción ----------
  const mouse = { x: 0, y: 0 }, sm = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  let motion = !reduced;
  addEventListener('mf:motion', (e) => { motion = e.detail; if (motion) loop(); });

  let shown = reduced ? 1 : 0;
  const spin = { y: 0 };
  let baseRotY = 0.32;
  const reveal = () => {
    if (window.gsap) {
      const o = { v: 0 };
      gsap.to(o, { v: 1, duration: 1.6, ease: 'elastic.out(1, 0.55)', delay: 0.35, onUpdate: () => (shown = o.v) });
      spin.y = -Math.PI * 2.5; gsap.to(spin, { y: 0, duration: 2.2, ease: 'expo.out', delay: 0.35 });
    } else shown = 1;
  };
  addEventListener('mf:intro', reveal, { once: true });
  setTimeout(() => { if (shown === 0) reveal(); }, 7000);

  // ---------- render solo si el hero está visible ----------
  let visible = true, raf = 0;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) loop(); }, { threshold: 0 }).observe(canvas);

  const clock = new THREE.Clock();
  function render() {
    const t = clock.getElapsedTime();
    const p = Math.min(scrollY / innerHeight, 1.6);
    sm.x += (mouse.x - sm.x) * 0.06; sm.y += (mouse.y - sm.y) * 0.06;
    const float = motion ? Math.sin(t * 1.1) * 0.12 : 0;
    spinner.rotation.x = -0.18 + sm.y * 0.5 + p * 0.6 + (motion ? Math.sin(t * 0.7) * 0.05 : 0);
    spinner.rotation.z = (motion ? Math.sin(t * 0.5) * 0.04 : 0) - p * 0.25;
    baseRotY += ((0.32 + sm.x * 0.9 + p * Math.PI * 1.2) - baseRotY) * 0.08;
    spinner.rotation.y = baseRotY + spin.y;
    holder.position.y = target.y + float + p * 2.2;
    holder.scale.setScalar(Math.max(0.0001, target.s * shown * (1 - p * 0.15)));
    renderer.render(scene, camera);
  }
  function loop() {
    cancelAnimationFrame(raf);
    const tick = () => {
      render();
      if (visible && (motion || window.MF?.lenis?.isScrolling)) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  addEventListener('scroll', () => { if (!motion && visible) render(); }, { passive: true });
  if (!reduced) loop();
}
