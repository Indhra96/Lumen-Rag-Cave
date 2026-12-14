import * as THREE from 'three';
export function setEvidenceFog(scene, weak) {
  scene.fog = new THREE.FogExp2(weak ? 0x765286 : 0x080c1a, weak ? 0.065 : 0.025);
}
