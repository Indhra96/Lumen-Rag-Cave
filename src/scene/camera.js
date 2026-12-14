import { gsap } from 'gsap';
export function focusCamera(camera, controls, point, reducedMotion) {
  const target = { x: point.x, y: point.y, z: point.z };
  if (reducedMotion) controls.target.set(target.x, target.y, target.z);
  else gsap.to(controls.target, { ...target, duration: 1.1, ease: 'power2.inOut' });
}
