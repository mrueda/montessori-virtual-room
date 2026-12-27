import { MathUtils, type Group, type Vector3 } from "three";

export type Stand = {
  x: number;
  z: number;
  yaw: number;
  destination: readonly [x: number, z: number, yaw: number];
};

// A short, clear aisle in each classroom. Spend most of the time observing.
// The path clock only advances when the visitor is exploring this room.
export function roomWalk(model: Group, stand: Stand, speed: number) {
  const end = stand.destination;
  const length = Math.hypot(end[0] - stand.x, end[1] - stand.z);
  const outbound = Math.atan2(end[0] - stand.x, end[1] - stand.z);
  let progress = 0,
    forward = true,
    wait = 4.5,
    blend = 0;
  const ease = (a: number, b: number, step: number) =>
    a + MathUtils.clamp(b - a, -step, step);
  return (dt: number, eye: Vector3) => {
    const dx = eye.x - model.position.x,
      dz = eye.z - model.position.z;
    const distance = Math.hypot(dx, dz);
    const nearby = distance < 1.46;
    const remaining = forward ? length - progress : progress;
    const facing = forward ? stand.yaw : end[2];
    let yaw = wait > 0 ? facing : outbound + (forward ? 0 : Math.PI);
    if (nearby && blend < 0.25) yaw = Math.atan2(dx, dz);
    const diff = yaw - model.rotation.y;
    const angle = Math.atan2(Math.sin(diff), Math.cos(diff));
    const stride = !nearby && wait <= 0 && Math.abs(angle) < 0.26;
    if (!nearby) wait = Math.max(0, wait - dt);
    // Brake over the final step and turn only after coming to rest.
    const desired = stride ? Math.min(1, Math.sqrt(4.5 * remaining)) : 0;
    blend = ease(blend, desired, dt * 3.25);
    model.rotation.y +=
      MathUtils.clamp(angle * 4, -2.4, 2.4) * dt * (1 - blend);
    const step = Math.min(remaining, blend * speed * dt);
    progress += forward ? step : -step;
    const s = progress / length;
    model.position.x = MathUtils.lerp(stand.x, end[0], s);
    model.position.z = MathUtils.lerp(stand.z, end[1], s);
    if (remaining - step < 0.001 && blend < 0.1) {
      forward = !forward;
      wait = forward ? 19 : 12;
    }
    return blend;
  };
}
