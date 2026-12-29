import * as T from "three";
import { doorRecordings } from "./doorSound";
import { createFinishes, type PointId } from "../architecture";
import { roomSound } from "../sound";
import { mountGuide } from "./guide";

// One renderer, set of common textures and optional audio context per visit.
// Individual rooms own only the resources added to their scene.
export function createSchool(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const finishes = createFinishes();
  // Keep the same rig, textures and animation mixer through the school doors.
  // The host is detached before releasing each room's scene.
  const host = new T.Group();
  let wake: (() => void) | undefined;
  const hostGuide = mountGuide(
    host,
    () => wake?.(),
    false,
    "guide",
    undefined,
    true,
  );
  let audio: ReturnType<typeof roomSound> | undefined;
  const recordings = doorRecordings();
  let sound = true;
  // Browsers require a gesture for Web Audio. Keep the entrance quiet
  // until the visitor first interacts, including by touch or keyboard.
  function unlockSound() {
    if (!sound || typeof AudioContext === "undefined") return;
    audio ??= roomSound(recordings);
    audio.enable(true);
  }
  return {
    renderer,
    finishes,
    arrivalDoor: undefined as PointId | undefined,
    hostGuide,
    attachHost(scene: T.Scene, redraw: () => void) {
      wake = redraw;
      scene.add(host);
      hostGuide.visible(true);
    },
    get audio() {
      return audio;
    },
    get sound() {
      return sound;
    },
    unlockSound,
    toggleSound() {
      sound = !sound;
      if (sound) unlockSound();
      else audio?.enable(false);
      return sound;
    },
    release(scene: T.Scene) {
      if (host.parent === scene) {
        host.removeFromParent();
        wake = undefined;
      }
      audio?.flow(0);
      const materials = new Set<T.Material>();
      const textures = new Set<T.Texture>();
      scene.traverse((node) => {
        if (node instanceof T.Mesh) {
          node.geometry.dispose();
          for (const material of Array.isArray(node.material)
            ? node.material
            : [node.material]) {
            materials.add(material);
            if (material.map && !finishes.owns(material.map))
              textures.add(material.map);
          }
        }
        if (node instanceof T.DirectionalLight) node.shadow.dispose();
      });
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.renderLists.dispose();
    },
    dispose() {
      hostGuide.dispose();
      finishes.dispose();
      renderer.dispose();
      audio?.dispose();
    },
  };
}

export type SchoolRenderer = ReturnType<typeof createSchool>;
