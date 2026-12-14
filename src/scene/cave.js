import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createCrystals, disposeCrystals } from './crystals.js';
import { createBeam } from './beam.js';
import { setEvidenceFog } from './fog.js';
import { focusCamera } from './camera.js';
import { createPostFX } from './postfx.js';

/** Own the WebGL scene, interactions, and its animation loop. */
export function createCave(container, { onHover, reducedMotion = false, lowPower = false }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x080c1a);
  setEvidenceFog(scene, false);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 1.5, 14);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1 : 1.5));
  container.append(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 5; controls.maxDistance = 24;
  scene.add(new THREE.AmbientLight(0x8db6ed, 1.5));
  const light = new THREE.PointLight(0x95d8ff, 80, 30); light.position.set(1, 5, 8); scene.add(light);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 48), new THREE.MeshStandardMaterial({ color: 0x101a2d, roughness: 0.8, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -4; scene.add(floor);
  const stars = new Float32Array(360 * 3);
  for (let i = 0; i < stars.length; i += 3) { stars[i] = (Math.random() - 0.5) * 22; stars[i + 1] = Math.random() * 12 - 4; stars[i + 2] = (Math.random() - 0.5) * 18; }
  const dustGeometry = new THREE.BufferGeometry(); dustGeometry.setAttribute('position', new THREE.BufferAttribute(stars, 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color: 0x98c9e6, size: 0.025, transparent: true, opacity: 0.5 }));
  scene.add(dust);
  const composer = createPostFX(renderer, scene, camera);
  const beam = createBeam(scene), raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  let field = null, currentResults = [], motion = reducedMotion, power = lowPower, frame = 0;
  const resize = () => {
    const width = Math.max(container.clientWidth, 1), height = Math.max(container.clientHeight, 1);
    camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height); composer.setSize(width, height);
  };
  const observer = new ResizeObserver(resize); observer.observe(container); resize();
  renderer.domElement.addEventListener('pointermove', event => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = field && raycaster.intersectObjects(field.meshes, false)[0];
    onHover(hit ? hit.object.userData.chunk : null, event.clientX, event.clientY);
  });
  renderer.domElement.addEventListener('pointerleave', () => onHover(null));
  renderer.setAnimationLoop(() => {
    frame++;
    if (power && frame % 2) return;
    controls.update();
    if (!motion) { dust.rotation.y += 0.00015; if (field) field.meshes.forEach((mesh, i) => { mesh.rotation.y += 0.001 * (i % 2 ? 1 : -1); }); }
    if (power) renderer.render(scene, camera); else composer.render();
  });
  return {
    setChunks(chunks, points) {
      const previous = field ? field.meshes.map(mesh => mesh.position.clone()) : [];
      disposeCrystals(field); field = createCrystals(scene, chunks, points, motion, previous);
      currentResults = []; beam.show(field.meshes, [], false, motion);
    },
    showResults(results, weak) {
      if (!field) return;
      currentResults = results;
      field.meshes.forEach((mesh, index) => {
        const rank = results.findIndex(item => item.index === index);
        mesh.material.emissive.setHex(rank >= 0 ? 0x47caff : 0x073a5c);
        mesh.material.emissiveIntensity = rank >= 0 ? 1.8 : 0.65;
      });
      const scatter = field.meshes.filter(mesh => mesh.userData.chunk.cracked).length / Math.max(field.meshes.length, 1) > 0.4;
      beam.show(field.meshes, results, scatter, motion); setEvidenceFog(scene, weak);
      if (results.length) focusCamera(camera, controls, field.meshes[results[0].index].position, motion);
    },
    screenPosition(index) {
      const mesh = field?.meshes[index]; if (!mesh) return null;
      const v = mesh.position.clone().project(camera), rect = container.getBoundingClientRect();
      return { x: rect.left + (v.x + 1) * rect.width / 2, y: rect.top + (-v.y + 1) * rect.height / 2, visible: v.z < 1 };
    },
    setPreferences(next) { motion = next.reducedMotion; power = next.lowPower; renderer.setPixelRatio(Math.min(window.devicePixelRatio, power ? 1 : 1.5)); resize(); },
    resetCamera() { controls.reset(); },
    getResults() { return currentResults; }
  };
}
