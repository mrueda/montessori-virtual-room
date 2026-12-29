import { readFile } from "node:fs/promises";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Actor } from "../../walkthrough/people/cast";

// Keep the actual skeleton, skin weights and clothing. Only browser
// texture loading needs to be replaced in the headless movement tests.
export async function guideFixture(actor: Actor) {
  const file = await readFile("public/guide/" + actor + ".glb");
  return new GLTFLoader()
    .register(() => ({
      name: "untextured",
      loadMaterial: async () => new T.MeshBasicMaterial(),
    }))
    .parseAsync(Uint8Array.from(file).buffer, "");
}
