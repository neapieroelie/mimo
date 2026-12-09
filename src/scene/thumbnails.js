// Renders catalogue preview images from the team's own GLBs at runtime, so
// previews always match the current models. Swap for designed thumbnails by
// adding `thumb: 'path.png'` to an item in src/config/assets.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { resolveAsset } from '../config/assetUrl.js';
import { buildFixture, isProcedural, procName } from './fixtures.js';
import { withFinishes } from './textures.js';

const cache = new Map();
let renderer, scene, camera, loader;
let queue = Promise.resolve();

function setup() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(256, 256);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff6ea', '#d9c8a8', 1.4));
  const d = new THREE.DirectionalLight('#fff1dd', 1.8);
  d.position.set(3, 5, 4);
  scene.add(d);
  camera = new THREE.PerspectiveCamera(28, 1, 0.01, 100);
  loader = new GLTFLoader();
}

export function thumbnailFor(file, { angle = Math.PI / 5, itemId = null } = {}) {
  const key = itemId || file;
  if (cache.has(key)) return cache.get(key);
  const p = (queue = queue.then(async () => {
    setup();
    const obj = withFinishes(itemId, isProcedural(file) ? buildFixture(procName(file)) : (await loader.loadAsync(resolveAsset(file))).scene);
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(size.x, size.y, size.z) * 0.62 + 0.001;
    const dist = radius / Math.sin((camera.fov * Math.PI) / 360);
    camera.position.set(center.x + Math.sin(angle) * dist * 0.85, center.y + dist * 0.45, center.z + Math.cos(angle) * dist * 0.85);
    camera.lookAt(center);
    scene.add(obj);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    scene.remove(obj);
    if (!isProcedural(file) && !itemId) obj.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); } }); // fixtures and finished pieces share geometry
    return url;
  }).catch(() => null));
  cache.set(key, p);
  return p;
}
