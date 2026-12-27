import { readFile } from "node:fs/promises";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { expect, test } from "vitest";
import { createWalk } from "../../walkthrough/school/walk";
import stride from "../../walkthrough/school/walk.json";

async function walkAt(fps: number) {
  // Keep Olivia's actual skeleton, skin weights and shoes. Only textures
  // need a browser, so substitute plain materials for this headless test.
  const file = await readFile("public/guide/guide.glb");
  const { scene, animations } = await new GLTFLoader()
    .register(() => ({
      name: "untextured",
      loadMaterial: async () => new T.MeshBasicMaterial(),
    }))
    .parseAsync(Uint8Array.from(file).buffer, "");
  const shoes = scene.getObjectByName("Shoes")!;
  const mixer = new T.AnimationMixer(scene);
  scene.position.y = 0.006;
  const idle = mixer
    .clipAction(T.AnimationClip.findByName(animations, "Idle")!)
    .play();
  mixer.update(0);
  const walk = createWalk(scene, mixer);
  idle.setEffectiveWeight(0);
  const joint = (name: string) =>
    scene
      .getObjectByName("mixamorig" + name)!
      .getWorldPosition(new T.Vector3());
  const leg = (side: string) => {
    const mid = joint(side + "UpLeg").lerp(joint(side + "Foot"), 0.5);
    return {
      toe: joint(side + "ToeBase"),
      bend: joint(side + "Leg").z - mid.z,
    };
  };
  // Cover two strides in 2.4 s, deliberately off the clip clock. The guide
  // should match the distance travelled even when frames are dropped.
  const frames = [];
  for (let i = 0; i <= 2.4 * fps; i++) {
    scene.position.z = (stride.distance * i) / (1.2 * fps);
    walk.blend(1, scene.position.z);
    mixer.update(1 / fps);
    walk.ground();
    scene.updateMatrixWorld(true);
    const floor = new T.Box3().setFromObject(shoes, true).min.y;
    expect(Math.abs(floor)).toBeLessThan(0.002);
    if (i % (fps / 10) === 0)
      frames.push({
        left: leg("Left"),
        right: leg("Right"),
        head: joint("Head"),
      });
  }
  return frames;
}

test("the planted foot holds while the opposite knee bends and steps past it", async () => {
  const frames = await walkAt(60);
  const heights = frames.map(({ head }) => head.y);
  expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(0.04);
  for (const { left, right } of frames) {
    // Keep the shoes apart without swinging either leg far out to the side.
    const width = left.toe.x - right.toe.x;
    expect(width).toBeGreaterThan(0.1);
    expect(width).toBeLessThan(0.18);
  }
  for (const [start, planted, swing] of [
    [4, "right", "left"],
    [10, "left", "right"],
    [16, "right", "left"],
  ] as const) {
    const anchor = frames[start][planted].toe;
    const step = frames[start + 6][swing].toe.z - anchor.z;
    expect(step).toBeGreaterThan(0.64);
    expect(step).toBeLessThan(0.68);
    for (const frame of frames.slice(start, start + 5))
      expect(frame[planted].toe.distanceTo(anchor)).toBeLessThan(0.01);
    expect(frames[start][swing].toe.z).toBeLessThan(anchor.z - 0.5);
    expect(frames[start + 2][swing].bend).toBeGreaterThan(0.15);
    expect(frames[start + 2][swing].toe.y).toBeGreaterThan(anchor.y + 0.02);
    expect(frames[start + 4][swing].bend).toBeLessThan(0.1);
    expect(frames[start + 4][swing].toe.z).toBeGreaterThan(anchor.z + 0.5);
  }
});

test("the same distance gives the same step across frame rates and stride boundaries", async () => {
  const reference = await walkAt(60);
  for (const fps of [10, 30]) {
    const frames = await walkAt(fps);
    frames.forEach((frame, i) => {
      for (const side of ["left", "right"] as const) {
        const pose = reference[i % 12][side];
        const toe = pose.toe.clone();
        toe.z += Math.floor(i / 12) * stride.distance;
        expect(frame[side].toe.distanceTo(toe)).toBeLessThan(0.001);
        expect(frame[side].bend).toBeCloseTo(pose.bend, 4);
      }
    });
  }
});
