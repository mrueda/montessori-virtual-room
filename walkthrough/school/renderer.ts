import * as T from "three";
import { createFinishes } from "../architecture";
import { roomSound } from "../sound";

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
  let audio: ReturnType<typeof roomSound> | undefined;
  let sound = false;
  return {
    renderer,
    finishes,
    get audio() {
      return audio;
    },
    get sound() {
      return sound;
    },
    toggleSound() {
      audio ??= roomSound();
      sound = !sound;
      audio.enable(sound);
      return sound;
    },
    release(scene: T.Scene) {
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
      finishes.dispose();
      renderer.dispose();
      audio?.dispose();
    },
  };
}

export type SchoolRenderer = ReturnType<typeof createSchool>;
