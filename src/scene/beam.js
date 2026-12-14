import * as THREE from 'three';
import { gsap } from 'gsap';
/** Draw light rays to the retrieved crystal positions. */
export function createBeam(scene) {
  const group = new THREE.Group();
  scene.add(group);
  return {
    show(meshes, results, scatter, reducedMotion) {
      for (const child of [...group.children]) { child.geometry.dispose(); child.material.dispose(); group.remove(child); }
      results.forEach((result, rank) => {
        const target = meshes[result.index]?.position;
        if (!target) return;
        const origin = new THREE.Vector3(0, -3.2, 8);
        const direction = target.clone().sub(origin);
        const volume = new THREE.Mesh(
          new THREE.CylinderGeometry(0.20, 0.025, direction.length(), 12, 1, true),
          new THREE.MeshBasicMaterial({ color: scatter ? 0xff9fae : 0x85eaff, transparent: true, opacity: 0,
            depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
        );
        volume.position.copy(origin).add(target).multiplyScalar(0.5);
        volume.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
        group.add(volume);
        if (reducedMotion) volume.material.opacity = 0.07;
        else gsap.to(volume.material, { opacity: 0.07, duration: 0.6, delay: rank * 0.09 });
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([origin, target]), new THREE.LineBasicMaterial({
          color: scatter ? 0xffa995 : 0x78edff, transparent: true, opacity: 0
        }));
        group.add(line);
        if (reducedMotion) line.material.opacity = 0.65;
        else gsap.to(line.material, { opacity: 0.68 - rank * 0.07, duration: 0.5, delay: rank * 0.09 });
      });
    }
  };
}
