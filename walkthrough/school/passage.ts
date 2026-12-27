import * as T from "three";
import type { PointId } from "../architecture";

// Door targets stay at the jamb while the visible leaf swings on its pivot.
// Finishing the transition hands control to the next scene exactly once.
export function passages(
  hits: T.Mesh[],
  canvas: HTMLCanvasElement,
  onEnter: (id: PointId) => void,
) {
  const handle = new T.Vector3();
  let opening: {
    hinge: T.Group;
    opposite?: T.Group;
    start: number;
    id: PointId;
    direction: number;
  } | null = null;
  function cancel() {
    if (!opening) return;
    opening.hinge.rotation.y = 0;
    opening.hinge.userData.grip?.(handle, 0);
    if (opening.opposite) opening.opposite.rotation.y = 0;
    opening = null;
    canvas.style.opacity = "";
  }
  return {
    get active() {
      return !!opening;
    },
    open(id: PointId, instant: boolean) {
      const hit = hits.find((item) => item.userData.id === id);
      if (!hit?.userData.hinge) return false;
      if (opening) return true;
      if (instant) onEnter(id);
      else
        opening = {
          hinge: hit.userData.hinge,
          opposite: hit.userData.opposite,
          start: performance.now(),
          id,
          direction: hit.userData.swing ?? 1,
        };
      return true;
    },
    draw(t: number) {
      if (!opening) return false;
      const progress = T.MathUtils.clamp((t - opening.start) / 970, 0, 1);
      const swing = T.MathUtils.smoothstep(progress, 0.21, 0.95);
      const press =
        T.MathUtils.smoothstep(progress, 0, 0.21) *
        (1 - T.MathUtils.smoothstep(progress, 0.38, 0.68));
      opening.hinge.userData.grip?.(handle, press);
      opening.hinge.rotation.y = opening.direction * 1.41 * swing;
      if (opening.opposite)
        opening.opposite.rotation.y = -opening.hinge.rotation.y;
      canvas.style.opacity = String(
        1 - 0.8 * T.MathUtils.smoothstep(progress, 0.62, 1),
      );
      if (progress >= 1) {
        const { id } = opening;
        opening = null;
        onEnter(id);
        return false;
      }
      return true;
    },
    cancel,
  };
}
