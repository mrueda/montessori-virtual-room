import * as T from "three";
import { loadPerson, mountGuide, release } from "../school/guide";
import { tabletop } from "../table";
import { cylinders } from "./cylinders";
import { colorPairs } from "./colorPairs";
import type { PresentationId } from "../../src/content/en/presentations";

const lessons = { "cylinder-blocks": cylinders, "color-tablets": colorPairs };

// The classroom owns the renderer and the table. The lesson owns just its
// props and people. Seeking a lesson never changes a child's activity state.
export async function presentationScene(
  id: PresentationId,
  scene: T.Scene,
  wood: T.Texture,
  redraw: () => void,
  signal: AbortSignal,
) {
  const gltf = await loadPerson("teacher", signal);
  if (!gltf) throw new Error("Guide unavailable");
  if (signal.aborted) {
    release(gltf.scene);
    return;
  }
  const guide = gltf.scene;
  const assistant = mountGuide(scene, redraw, true);
  const lesson = lessons[id](gltf, tabletop, wood);
  scene.add(gltf.scene, lesson.root);
  const focus = tabletop.clone().add(new T.Vector3(0, 0.055, -0.07));
  const eye = new T.Vector3(),
    target = new T.Vector3();
  let closeUp = false;
  let area = { width: 1, height: 1 };
  let idleTimer = 0;
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    clearTimeout(idleTimer);
    signal.removeEventListener("abort", dispose);
    assistant.dispose();
    release(lesson.root, wood);
    release(guide);
    redraw();
  }
  signal.addEventListener("abort", dispose);
  return {
    duration: lesson.duration,
    dispose,
    seek(time: number, detail: boolean, viewport: typeof area) {
      if (disposed) return;
      area = viewport;
      closeUp = detail;
      lesson.pose(time);
      redraw();
    },
    draw(
      camera: T.PerspectiveCamera,
      t: number,
      w: number,
      h: number,
      reduced: boolean,
    ) {
      if (disposed) return;
      // Frame the people or their hands in the area above the transcript.
      const width = Math.max(100, Math.min(w, area.width));
      const height = Math.max(100, Math.min(h, area.height));
      const aspect = width / height;
      const span = 2 * Math.tan((camera.fov * Math.PI) / 360);
      if (closeUp) {
        target.copy(focus);
        const d = Math.max(0.57, 0.82 / aspect) / span;
        eye.set(0.2, 0.77, 0.606).normalize().multiplyScalar(d).add(target);
      } else {
        target.copy(tabletop).add(new T.Vector3(0.26, 0.47, -0.51));
        const d = Math.max(1.59, 1.74 / aspect) / span;
        eye.set(0.065, 0.107, 0.992).normalize().multiplyScalar(d).add(target);
      }
      camera.position.copy(eye);
      camera.lookAt(target);
      camera.setViewOffset(width, height, 0, 0, w, h);
      camera.updateMatrixWorld();
      clearTimeout(idleTimer);
      const animate = !document.hidden && !reduced && !closeUp;
      assistant.draw(t / 1000, focus, animate);
      if (animate && assistant.ready) idleTimer = window.setTimeout(redraw, 70);
    },
  };
}

export type PresentationScene = NonNullable<
  Awaited<ReturnType<typeof presentationScene>>
>;
