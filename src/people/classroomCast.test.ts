import { readFile } from "node:fs/promises";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { expect, test } from "vitest";
import { actors, type ClassroomActor } from "../../walkthrough/people/cast";
import { addLipShapes } from "../../walkthrough/people/lipShapes";
import { seatedGuide } from "../../walkthrough/people/seatedGuide";
import { groundFeet } from "../../walkthrough/school/walk";
import { ageGroups } from "../domain/material";
import { presentations, roomPresenter } from "../content/en/presentations";

async function load(actor: ClassroomActor) {
  const file = await readFile("public/guide/" + actor + ".glb");
  return new GLTFLoader()
    .register(() => ({
      name: "untextured",
      loadMaterial: async () => new T.MeshBasicMaterial(),
    }))
    .parseAsync(Uint8Array.from(file).buffer, "");
}

test("each room keeps its own guide from walking to the lesson", async () => {
  const files = ageGroups.map((age) => actors[roomPresenter(age)]);
  expect(new Set(files).size).toBe(ageGroups.length);
  for (const lesson of Object.values(presentations))
    expect(lesson.presenter).toBe(roomPresenter(lesson.age));
  for (const actor of files) {
    const { scene, animations } = await load(actor);
    expect(
      animations.some((clip) => clip.name === "Idle"),
      actor,
    ).toBe(true);
    expect(groundFeet(scene)?.(0), actor).toHaveLength(4);
    addLipShapes(scene, actor);
    const face = scene.getObjectByName("Body") as T.SkinnedMesh;
    for (const key of [
      "eyeBlinkLeft",
      "jawOpen",
      "mouthFunnel",
      "mouthStretch",
      "mouthPucker",
    ])
      expect(face.morphTargetDictionary?.[key], actor).toBeDefined();
  }
});

for (const [actor, hold, clothing] of [
  ["sofia", "ball", "Outfit"],
  ["teacher", "cube", "Trousers"],
] as const)
  test(actor + " stays grounded through a floor presentation", async () => {
    const gltf = await load(actor);
    const guide = gltf.scene;
    const pose = seatedGuide(gltf, new T.Vector3(), hold);
    const joint = (name: string) =>
      guide
        .getObjectByName("mixamorig" + name)!
        .getWorldPosition(new T.Vector3());
    for (const addressing of [true, false]) {
      guide.userData.addressViewer = addressing;
      pose(1, new T.Vector3(-0.15, 0.07, 0.19), 0.7);
      guide.updateMatrixWorld(true);
      for (const name of ["Shoes", clothing]) {
        const mesh = guide.getObjectByName(name) as T.SkinnedMesh;
        mesh.skeleton.update();
        mesh.computeBoundingBox();
        expect(Math.abs(mesh.boundingBox!.min.y), name).toBeLessThan(0.006);
      }
      const left = joint("LeftLeg"),
        right = joint("RightLeg");
      if (hold === "ball") {
        expect(left.distanceTo(right)).toBeLessThan(0.36);
        expect(left.z).toBeGreaterThan(joint("LeftFoot").z);
        expect(left.y).toBeLessThan(0.07);
      } else {
        expect(left.distanceTo(right)).toBeLessThan(0.8);
        expect(left.y).toBeGreaterThan(joint("LeftFoot").y);
        expect(right.y).toBeGreaterThan(joint("RightFoot").y);
      }
    }
  });
