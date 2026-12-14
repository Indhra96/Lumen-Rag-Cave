import * as THREE from 'three';
import { gsap } from 'gsap';

/** Rebuild the crystal field at the projected embedding positions. */
export function createCrystals(scene, chunks, points, reducedMotion, previousPositions = []) {
  const group = new THREE.Group();
  const meshes = chunks.map((chunk, index) => {
    const point = points[index] || [0, 0, 0];
    const geometry = new THREE.OctahedronGeometry(0.35 + Math.min(chunk.text.length / 1300, 0.25), 0);
    geometry.scale(0.8, 1.6, 0.8);
    const material = new THREE.MeshStandardMaterial({
      color: chunk.cracked ? 0x9f87f5 : 0x63b9e9, emissive: chunk.cracked ? 0x402368 : 0x073a5c,
      emissiveIntensity: 0.8, roughness: 0.18, metalness: 0.45, transparent: true, opacity: 0.9, flatShading: true
    });
    const mesh = new THREE.Mesh(geometry, material);
    const target = new THREE.Vector3(point[0] * 5, point[1] * 3, point[2] * 4);
    mesh.position.copy(!reducedMotion && previousPositions[index] ? previousPositions[index] : target);
    mesh.rotation.set(index * 0.4, index * 1.7, index * 0.13);
    mesh.userData = { index, chunk };
    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({
      color: chunk.cracked ? 0xffaaad : 0x93eaff, transparent: true, opacity: 0.55
    }));
    mesh.add(wire);
    if (chunk.cracked) {
      const crack = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.2, 0.3, 0.26), new THREE.Vector3(0, 0.12, 0.4),
        new THREE.Vector3(-0.08, -0.02, 0.4), new THREE.Vector3(0.15, -0.22, 0.25)
      ]), new THREE.LineBasicMaterial({ color: 0xffb3bf }));
      mesh.add(crack);
    }
    group.add(mesh);
    if (!reducedMotion) {
      mesh.scale.setScalar(0.01);
      gsap.to(mesh.scale, { x: 1, y: 1, z: 1, duration: 0.7, delay: index * 0.035, ease: 'back.out(1.3)' });
      gsap.to(mesh.position, { x: target.x, y: target.y, z: target.z, duration: 0.8, ease: 'power2.inOut' });
    }
    return mesh;
  });
  scene.add(group);
  return { group, meshes };
}
export function disposeCrystals(field) {
  if (!field) return;
  field.group.traverse(object => { object.geometry?.dispose(); object.material?.dispose(); });
  field.group.removeFromParent();
}
