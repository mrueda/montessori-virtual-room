import * as T from "three";
import { expect, test, vi } from "vitest";
import { guideFixture } from "./guideFixture";
import { actors } from "../../walkthrough/people/cast";
import { tourLessons } from "../../walkthrough/people/presentationScene";
import { additionalLessons } from "../../walkthrough/people/lessons";
import { handShadows } from "../../walkthrough/people/handShadows";
import { pouringTray } from "../../walkthrough/practical";
import {
  presentationIds,
  presentations,
  otherRooms,
} from "../content/en/presentations";
import envelopes from "../content/en/speech.json";
import { initialState } from "../activities/pouring/model";

// Headless tests still use the real arm solver, finger poses and moving objects.
vi.mock("../../walkthrough/textures", async (importOriginal) => {
  const textures =
    await importOriginal<typeof import("../../walkthrough/textures")>();
  const blank = () => new T.Texture();
  return { ...textures, paint: blank, grain: blank, shade: blank };
});
let miss = 0;
vi.mock("../../walkthrough/people/arm", async (importOriginal) => {
  const { arm } =
    await importOriginal<typeof import("../../walkthrough/people/arm")>();
  const measure: typeof arm = (bone, side) => {
    const solve = arm(bone, side);
    const hand = bone(side + "Hand"),
      point = new T.Vector3();
    return (...args) => {
      solve(...args);
      miss = Math.max(miss, hand.getWorldPosition(point).distanceTo(args[0]));
    };
  };
  return { arm: measure };
});

const build = { ...tourLessons, ...additionalLessons };
const voiceTracks: Record<string, string> = envelopes;
const fps = 16;
for (const id of presentationIds) {
  test(
    id + " stays within the presenter's reach through both spoken movements",
    async () => {
      for (const lesson of [presentations[id], otherRooms[id]]) {
        if (!lesson) continue;
        const gltf = await guideFixture(actors[lesson.presenter]);
        miss = 0;
        const { root, pose, duration, split } = build[id](
          gltf,
          new T.Vector3(1, 0.64, -0.5),
          new T.Texture(),
        );
        const shade = handShadows(gltf.scene, root, id);
        // Each pair of digits represents 40 ms of the spoken explanation.
        const speech = (i: number) =>
          voiceTracks[lesson.steps[i].audio.split("/").pop()!].length / 50;
        expect(split).toBeGreaterThanOrEqual(speech(1));
        expect(duration - split).toBeGreaterThanOrEqual(speech(2));
        const joints = [
          "LeftHand",
          "RightHand",
          "LeftForeArm",
          "RightForeArm",
        ].map((name) => gltf.scene.getObjectByName("mixamorig" + name)!);
        const positions = () =>
          joints.map((joint) => joint.getWorldPosition(new T.Vector3()));
        const start = positions();
        let previous = start;
        let speed = 0;
        for (let i = 0; i <= Math.ceil(duration * fps); i++) {
          pose(Math.min(i / fps, duration));
          shade();
          const current = positions();
          current.forEach((point, index) => {
            speed = Math.max(speed, point.distanceTo(previous[index]) * fps);
          });
          previous = current;
        }
        expect(miss, lesson.presenter).toBeLessThan(0.002);
        expect(speed, lesson.presenter).toBeLessThan(2.2);
        pose(0);
        positions().forEach((point, i) =>
          expect(point.distanceTo(start[i])).toBeLessThan(0.0001),
        );
      }
    },
  );
}

test("a quick lift, pour and return clears the cup even if the lift is unfinished", () => {
  const tray = pouringTray(new T.Group(), new T.Texture());
  const home = initialState();
  const over = { ...home, held: true, overCup: true };
  const tilt = { ...over, tilt: 65 };
  const box = new T.Box3();
  const bottom = new T.Box3();
  const cup = box.setFromObject(tray.cup, true);
  for (const state of [over, tilt, over, home]) {
    for (let i = 0; i < (state === over ? 2 : 34); i++) {
      tray.update(state, 0.21);
      tray.pivot.updateMatrixWorld(true);
      bottom.setFromObject(tray.jug, true);
      expect(bottom.intersectsBox(cup)).toBe(false);
      if (tray.stream.visible) {
        expect(state).toBe(tilt);
        expect(tray.stream.position.x).toBeCloseTo(tray.cup.position.x, 1);
      }
    }
    expect(tray.stream.visible).toBe(state === tilt);
  }
});
