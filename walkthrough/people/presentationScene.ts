import * as T from "three";
import type { AgeGroupId } from "../../src/domain/material";
import { loadPerson, mountGuide, release } from "../school/guide";
import { handShadows } from "./handShadows";
import { actors, costumes } from "./cast";
import { MAT } from "../room";
import { cylinders } from "./cylinders";
import { colorPairs } from "./colorPairs";
import { nidoLesson } from "./nidoLesson";
import { shapeLesson } from "./shapeLesson";
import { pinkTower } from "./pinkTower";
import { mapLesson } from "./mapLesson";
import { fractionLesson } from "./fractionLesson";
import { cellLesson } from "./cellLesson";
import { speechFace, speechCues, type Speech } from "./speech";
import {
  presentationFor,
  type PresentationId,
} from "../../src/content/en/presentations";

export const tourLessons = {
  "cylinder-blocks": cylinders,
  "color-tablets": colorPairs,
  nido: nidoLesson,
  "shape-puzzle": shapeLesson,
  "pink-tower": pinkTower,
  "world-puzzle-map": mapLesson,
  "fraction-insets": fractionLesson,
  "cell-model": cellLesson,
};

function commonLesson(id: PresentationId): id is keyof typeof tourLessons {
  return Object.hasOwn(tourLessons, id);
}

function onRug(id: PresentationId) {
  return id === "red-rods" || id === "number-rods" || id === "broad-stair";
}

// A shot specifies a focus offset, viewing direction and minimum visible
// height/width. Fit these inside the space above the transcript.
function shot(
  offset: T.Vector3Tuple,
  direction: T.Vector3Tuple,
  height: number,
  width: number,
) {
  return {
    offset: new T.Vector3(...offset),
    direction: new T.Vector3(...direction).normalize(),
    height,
    width,
  };
}
function framing(id: PresentationId, pair: boolean) {
  if (pair)
    return [
      shot([0.26, 0.47, -0.51], [0.065, 0.107, 0.992], 1.59, 1.74),
      shot([0, 0.055, -0.07], [0.2, 0.77, 0.606], 0.57, 0.82),
    ];
  if (id === "pink-tower")
    return [
      shot([0.02, 0.4, -0.06], [-0.24, 0.34, 0.91], 1.49, 1.5),
      shot([-0.04, 0.26, 0.195], [-0.4, 0.71, 0.64], 0.86, 0.92),
    ];
  if (onRug(id))
    return [
      shot([0.02, 0.39, -0.035], [-0.12, 0.31, 1], 1.43, 1.34),
      id === "broad-stair"
        ? shot([0, 0.011, 0.205], [0.93, 0.36, 0.33], 0.36, 0.51)
        : shot([0, 0.02, 0.195], [0.04, 1, 0.34], 0.46, 0.84),
    ];
  if (id === "nido")
    return [
      shot([0.1, 0.47, 0.45], [0, 0.28, 1], 1.8, 1.54),
      shot([-0.125, 0.115, 0.95], [0.1, 0.87, 0.6], 0.46, 0.7),
    ];
  return [
    shot([0.04, 0.31, -0.34], [0.1, 0.18, 1], 1.38, 1.36),
    id === "pouring"
      ? shot([0, 0.215, -0.063], [0.24, 0.67, 0.91], 0.656, 0.74)
      : id === "metal-insets"
        ? shot([0, 0.04, -0.086], [0.44, 0.84, 0.5], 0.46, 0.72)
        : commonLesson(id)
          ? shot([0, 0.035, -0.045], [0.08, 0.98, 0.46], 0.45, 0.68)
          : shot([0, 0.038, -0.063], [0.02, 1, 0.28], 0.51, 0.73),
  ];
}

function stool(root: T.Group, wood: T.Texture) {
  const seat = new T.BoxGeometry(1, 1, 1);
  const material = new T.MeshStandardMaterial({ map: wood, color: "#cea273" });
  const height = root.position.y - 0.28;
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const part = new T.Mesh(seat, material);
    part.position.set(x + 0.076, y - root.position.y, z - 0.672);
    part.scale.set(w, h, d);
    root.add(part);
  }
  box(0, height - 0.018, 0, 0.43, 0.036, 0.4);
  for (const x of [-0.168, 0.168])
    for (const z of [-0.16, 0.16])
      box(x, (height - 0.036) / 2, z, 0.042, height - 0.036, 0.042);
}

// The classroom owns the renderer and the table. The lesson owns just its
// props and people. Seeking a lesson never changes a child's activity state.
export async function presentationScene(
  id: PresentationId,
  age: AgeGroupId,
  scene: T.Scene,
  desk: T.Vector3,
  wood: T.Texture,
  redraw: () => void,
  signal: AbortSignal,
) {
  const script = presentationFor(id, age);
  if (!script) return;
  const actor = actors[script.presenter];
  // Touring only needs the original classroom presentations. Load the
  // other props on the first request while the guide is being prepared.
  const [create, gltf] = await Promise.all([
    commonLesson(id)
      ? tourLessons[id]
      : import("./lessons").then((m) => m.additionalLessons[id]),
    loadPerson(actor, signal),
  ]);
  if (!gltf) throw new Error("Guide unavailable");
  if (signal.aborted) {
    release(gltf.scene);
    return;
  }
  const guide = gltf.scene;
  guide.userData.blinkPhase = costumes[actor].phase;
  const pair = id === "color-tablets" || id === "cylinder-blocks";
  const assistant = pair ? mountGuide(scene, redraw, true) : undefined;
  const origin =
    id === "pink-tower" || onRug(id)
      ? MAT
      : id === "nido"
        ? new T.Vector3(-1.2, 0.03, -0.3)
        : desk;
  const lesson = create(gltf, origin, wood);
  // The elementary desks and laboratory need an extra seat.
  if (age === "6-9y" || age === "9-12y" || age === "12-18y")
    stool(lesson.root, wood);
  scene.add(guide, lesson.root);
  const shadows = handShadows(guide, lesson.root, id);
  function pose(seconds: number) {
    lesson.pose(seconds);
    shadows();
  }
  shadows();
  const speak = speechFace(guide);
  const shots = framing(id, pair);
  const target = new T.Vector3();
  const gaze = new T.Vector3();
  let closeUp = false;
  let phraseTime = 0;
  let at = 0;
  let started = 0;
  let area = { width: 1, height: 1 };
  let idleTimer = 0;
  let disposed = false;
  let track: HTMLAudioElement | null = null;
  function resetAddress() {
    clearTimeout(idleTimer);
    track = null;
    started = 0;
    phraseTime = 0;
    guide.userData.greeting = 0;
    guide.userData.shoulders = 0;
    guide.userData.phraseTime = 0;
    guide.userData.emphasis = 0;
    speak(speechCues());
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    track = null;
    clearTimeout(idleTimer);
    signal.removeEventListener("abort", dispose);
    assistant?.dispose();
    release(lesson.root, wood);
    release(guide);
    redraw();
  }
  signal.addEventListener("abort", dispose);
  return {
    onMat: origin === MAT,
    duration: lesson.duration,
    split: lesson.split,
    // The tour borrows this exact setup for the wide shot. Only the
    // standalone lesson controls the camera or moves the materials.
    setVisible(show: boolean) {
      if (disposed) return;
      guide.visible = lesson.root.visible = show;
      resetAddress();
    },
    welcome(
      t: number,
      viewer: T.Vector3,
      host: T.Vector3,
      responseTime: number | undefined,
      voice: Speech,
      reduced: boolean,
    ) {
      if (disposed) return;
      const { smoothstep } = T.MathUtils;
      const at = reduced ? undefined : responseTime;
      // Meet Clara's eyes, acknowledge her question, then address the family.
      const listen =
        at === undefined
          ? 0
          : smoothstep(at, -2.35, -1.42) * (1 - smoothstep(at, 0.06, 1.07));
      const nod =
        at === undefined
          ? 0
          : smoothstep(at, -0.5, -0.16) - smoothstep(at, -0.16, 0.31);
      if (!started) started = t;
      gaze.copy(viewer).lerp(host, 0.88 * listen);
      guide.userData.addressViewer = true;
      guide.userData.viewer = gaze;
      guide.userData.idleSeconds = reduced ? 0 : (t - started) / 1000;
      guide.userData.faceSeconds = t / 1000;
      guide.userData.greeting = nod;
      guide.userData.shoulders = Math.sign(host.x - origin.x) * listen * 0.25;
      guide.userData.emphasis = reduced ? 0 : voice.emphasis;
      guide.userData.phraseTime = Math.max(0, at ?? 0);
      pose(0);
      speak(voice);
    },
    narration(audio: HTMLAudioElement | null) {
      if (disposed) return;
      track = audio;
      redraw();
    },
    dispose,
    seek(time: number, detail: boolean, viewport: typeof area) {
      if (disposed) return;
      area = viewport;
      if (closeUp !== detail) started = 0;
      closeUp = detail;
      if (at !== time) phraseTime = 0;
      at = time;
      guide.userData.addressViewer = !detail && !pair;
      if (detail) {
        delete guide.userData.idleSeconds;
        delete guide.userData.faceSeconds;
      }
      pose(time);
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
      const width = Math.max(100, Math.min(w, area.width));
      const height = Math.max(100, Math.min(h, area.height));
      const frame = shots[closeUp ? 1 : 0];
      // Move the eye back with the longer lens to soften foreshortening.
      // Let a narrow phone widen its field of view before hitting a wall.
      const span = 2 * Math.tan((camera.fov * Math.PI) / 360);
      const coverage = Math.max(frame.height, (frame.width * height) / width);
      const focalLength = closeUp ? 43 : 32;
      const distance = Math.min(2.85, (coverage * focalLength) / 24);
      camera.zoom = (distance * span) / coverage;
      target.copy(origin).add(frame.offset);
      camera.position.copy(target).addScaledVector(frame.direction, distance);
      camera.lookAt(target);
      camera.setViewOffset(width, height, 0, 0, w, h);
      camera.updateMatrixWorld();
      clearTimeout(idleTimer);
      const visible = !document.hidden && !closeUp;
      const animate = visible && !reduced;
      const level = speechCues(track);
      if (visible) {
        if (!started) started = t;
        guide.userData.idleSeconds = animate ? (t - started) / 1000 : 0;
        guide.userData.faceSeconds = t / 1000;
        if (!pair) {
          guide.userData.viewer = camera.position;
          guide.userData.emphasis = animate ? level.emphasis : 0;
          if (animate && track && level.active) phraseTime = track.currentTime;
          else if (phraseTime > 0 && phraseTime < 3.54) phraseTime += 0.1;
          guide.userData.phraseTime = animate ? phraseTime : 0;
        }
        pose(at);
      }
      assistant?.draw(
        t / 1000,
        pair && visible ? camera.position : target,
        animate,
      );
      if (assistant) assistant.speak(level);
      else speak(level);
      if (visible && track && !track.paused)
        idleTimer = window.setTimeout(redraw, 34);
      else if (visible)
        idleTimer = window.setTimeout(redraw, animate ? 45 : 95);
    },
  };
}

export type PresentationScene = NonNullable<
  Awaited<ReturnType<typeof presentationScene>>
>;
