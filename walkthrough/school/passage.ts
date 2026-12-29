import * as T from "three";
import type { PointId } from "../architecture";
import { doorMotionSound, type PlayDoor } from "./doorSound";

const { smoothstep, clamp } = T.MathUtils;

// Door targets stay at the jamb while the visible leaf swings on its pivot.
// Finishing the transition hands control to the next scene exactly once.
export function passages(
  hits: T.Mesh[],
  canvas: HTMLCanvasElement,
  onEnter: (id: PointId, animated: boolean) => void,
  play?: PlayDoor,
) {
  const handle = new T.Vector3();
  function motion(id: PointId, closing: boolean) {
    const hit = hits.find((item) => item.userData.id === id);
    if (!hit?.userData.hinge) return;
    const { hinge, opposite, swing = 1 } = hit.userData;
    const sound = doorMotionSound(id, hit.position.x, closing, play);
    function pose(angle: number, press: number) {
      hinge.userData.grip?.(handle, press);
      hinge.rotation.y = angle ? (closing ? -1 : 1) * swing * angle : 0;
      if (opposite) opposite.rotation.y = -hinge.rotation.y;
    }
    if (closing) pose(1.41, 0);
    return {
      id,
      closing,
      pose,
      sound,
      start: closing ? undefined : performance.now(),
    };
  }
  let moving: ReturnType<typeof motion>;
  function cancel() {
    if (!moving) return;
    moving.pose(0, 0);
    moving = undefined;
    canvas.style.opacity = "";
  }
  return {
    // The visitor is free to keep walking as the door closes behind them.
    get active() {
      return !!moving && !moving.closing;
    },
    closeBehind(id: PointId) {
      if (!moving) moving = motion(id, true);
    },
    open(id: PointId, instant: boolean) {
      if (moving?.closing) cancel();
      if (moving) return true;
      const next = motion(id, false);
      if (!next) return false;
      if (instant) onEnter(id, false);
      else moving = next;
      return true;
    },
    draw(t: number) {
      if (!moving) return false;
      moving.start ??= t;
      const { id, closing, pose, sound, start } = moving;
      const progress = clamp((t - start) / (closing ? 1150 : 970), 0, 1);
      const swing = closing
        ? 1 - smoothstep(progress, 0.12, 1)
        : smoothstep(progress, 0.21, 0.95);
      const press = closing
        ? 0
        : smoothstep(progress, 0, 0.21) *
          (1 - smoothstep(progress, 0.38, 0.68));
      pose(1.41 * swing, press);
      sound(1.41 * swing, press);
      if (!closing)
        canvas.style.opacity = String(1 - 0.8 * smoothstep(progress, 0.62, 1));
      if (progress >= 1) {
        moving = undefined;
        if (!closing) onEnter(id, true);
        return false;
      }
      return true;
    },
    cancel,
  };
}
