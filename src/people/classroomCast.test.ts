import { guideFixture } from "./guideFixture";
import * as T from "three";
import { expect, test } from "vitest";
import {
  actors,
  escortActor,
  staffActors,
} from "../../walkthrough/people/cast";
import { addLipShapes } from "../../walkthrough/people/lipShapes";
import { seatedGuide } from "../../walkthrough/people/seatedGuide";
import { standingRest } from "../../walkthrough/people/idle";
import { groundFeet } from "../../walkthrough/school/walk";
import { ageGroups } from "../domain/material";
import { presentations, roomPresenter } from "../content/en/presentations";

test("each room keeps its own guide from walking to the lesson", async () => {
  const files = ageGroups.map((age) => actors[roomPresenter(age)]);
  expect(new Set(files).size).toBe(ageGroups.length);
  for (const lesson of Object.values(presentations))
    expect(lesson.presenter).toBe(roomPresenter(lesson.age));
  expect(roomPresenter("12-18y", "market")).toBe("Luca");
  expect(roomPresenter("12-18y", "cell-model")).toBe("Olivia");
  expect(Object.values(staffActors)).not.toContain(actors.Olivia);
  expect(staffActors.guide).toBe(escortActor);
  expect(Object.values(actors)).not.toContain(escortActor);
  for (const actor of [escortActor, ...Object.values(actors)]) {
    const { scene, animations } = await guideFixture(actor);
    expect(
      animations.some((clip) => clip.name === "Idle"),
      actor,
    ).toBe(true);
    if (actor === escortActor)
      expect(animations.map((clip) => clip.name)).toContain("Wave");
    expect(groundFeet(scene)?.(), actor).toHaveLength(4);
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
    const gltf = await guideFixture(actor);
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
      expect(left.distanceTo(right)).toBeLessThan(0.36);
      expect(joint("LeftFoot").x - joint("RightFoot").x).toBeGreaterThan(0.18);
      for (const side of ["Left", "Right"]) {
        const knee = joint(side + "Leg"),
          ankle = joint(side + "Foot");
        expect(knee.y).toBeGreaterThan(0.035);
        expect(knee.y).toBeLessThan(0.07);
        expect(knee.z - ankle.z).toBeGreaterThan(0.36);
        expect(ankle.z - joint(side + "ToeBase").z).toBeGreaterThan(0.14);
      }
    }
  });

test.each(["teacher", "luca"] as const)(
  "%s can bring both hands together without moving the feet or changing the next pose",
  async (actor) => {
    const { scene, animations } = await guideFixture(actor);
    const mixer = new T.AnimationMixer(scene);
    mixer.clipAction(T.AnimationClip.findByName(animations, "Idle")!).play();
    mixer.update(0);
    const rest = standingRest(scene, 0);
    const joint = (name: string) =>
      scene
        .getObjectByName("mixamorig" + name)!
        .getWorldPosition(new T.Vector3());
    const hands = () => joint("LeftHand").distanceTo(joint("RightHand"));
    const wide = hands();
    const shoe = joint("RightFoot");
    const head = joint("Head");
    for (let i = 0; i < 30; i++) {
      rest.apply(7, 1);
      expect(hands()).toBeLessThan(0.2);
      expect(joint("RightFoot").distanceTo(shoe)).toBeLessThan(0.0001);
      rest.restore();
      expect(hands()).toBeCloseTo(wide, 6);
      expect(joint("Head").distanceTo(head)).toBeLessThan(0.0001);
    }
    rest.apply(7, 0);
    expect(hands()).toBeCloseTo(wide, 6);
  },
);
