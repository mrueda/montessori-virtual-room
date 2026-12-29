import { escortActor } from "../../walkthrough/people/cast";
import { guideFixture } from "./guideFixture";
import * as T from "three";
import { expect, test } from "vitest";
import { createWalk } from "../../walkthrough/school/walk";
import { stairFeet } from "../../walkthrough/school/stairFeet";
import {
  first,
  floor,
  offset,
  rise,
  steps,
  tread,
} from "../../walkthrough/school/stairLayout";
import {
  classroomExit,
  classroomThreshold,
} from "../../walkthrough/school/layout";
import { itinerary, routeMotion } from "../../walkthrough/tour/route";
import stride from "../../walkthrough/school/walk.json";

async function walkingGuide() {
  const { scene, animations } = await guideFixture(escortActor);
  const shoes = scene.getObjectByName("Shoes") as T.SkinnedMesh;
  const mixer = new T.AnimationMixer(scene);
  scene.position.y = 0.006;
  const idle = mixer
    .clipAction(T.AnimationClip.findByName(animations, "Idle")!)
    .play();
  mixer.update(0);
  const walk = createWalk(scene, mixer);
  idle.setEffectiveWeight(0);
  return { scene, shoes, mixer, walk };
}
async function walkAt(fps: number) {
  const { scene, shoes, mixer, walk } = await walkingGuide();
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

// Measure the real skinned shoe surfaces, including the 18 mm overhang.
// The upper flight faces the other way across the central handrail.
const divider = classroomExit("12-18y").x + offset;
function board(p: T.Vector3) {
  const lower = p.x > divider;
  const depth = p.z - classroomThreshold - first + (lower ? 0.018 : 0);
  const n = T.MathUtils.clamp(1 + Math.floor(depth / tread), 0, steps);
  return lower ? n : 2 * steps - n;
}

for (const [stop, from, direction] of [
  ["leaf", "halves", "up"],
  ["garden", "leaf", "down"],
  ["leaf", "garden", "up"],
] as const) {
  test(
    "Clara plants each shoe on the stairs going " + direction + " from " + from,
    async () => {
      const { scene, shoes, mixer, walk } = await walkingGuide();
      const climb = stairFeet(scene);
      const legs = itinerary(stop, from, false, false);
      let distance = 0;
      for (const leg of legs) {
        leg.strideOffset = distance;
        const path = routeMotion(leg);
        distance = path.sample(path.duration).strideMetres;
      }
      const leg = legs.find((l) => l.stairs === direction)!;
      const path = routeMotion(leg);
      const contacts = new Set<number>();
      const point = new T.Vector3();
      let lowest = Infinity;
      let highest = -Infinity;
      // Check footfalls against the sound clock, including the flat turn.
      // A skidding or double-tapping shoe can still be at the right height.
      const left = scene.getObjectByName("mixamorigLeftToeBase")!;
      const right = scene.getObjectByName("mixamorigRightToeBase")!;
      const plant = new Map<number, T.Vector3>();
      const plantedAt: number[] = [];
      const hips = scene.getObjectByName("mixamorigHips")!;
      const footfalls = new Map<number, number[]>();
      let priorHeight: number | undefined,
        priorChange: number | undefined,
        peakAcceleration = 0;
      let slip = 0,
        separation = Infinity;
      const count = Math.ceil(path.duration * 30);
      for (let i = 0; i <= count; i++) {
        const frame = path.sample((i * path.duration) / count);
        climb.restore();
        scene.position.set(frame.x, frame.y!, frame.z);
        scene.rotation.y = frame.yaw;
        walk.blend(1, frame.strideMetres);
        mixer.update(0);
        walk.ground();
        if (frame.stairs) {
          climb.apply(frame.stairs);
          if (frame.stairs.weight < 1) walk.level();
        }
        scene.updateMatrixWorld(true);
        if (frame.stairs?.weight === 1) {
          const a = left.getWorldPosition(new T.Vector3());
          const b = right.getWorldPosition(new T.Vector3());
          const index = Math.round((frame.strideMetres * 2) / stride.distance);
          const supporting = index % 2 === 0 ? a : b;
          const history = footfalls.get(index) ?? [];
          const swing = index % 2 === 0 ? right : left;
          history.push(swing.parent!.getWorldPosition(new T.Vector3()).y);
          footfalls.set(index, history);
          const height = hips.getWorldPosition(new T.Vector3()).y;
          if (priorHeight !== undefined) {
            const change = height - priorHeight;
            if (priorChange !== undefined)
              peakAcceleration = Math.max(
                peakAcceleration,
                Math.abs(change - priorChange) * (count / path.duration) ** 2,
              );
            priorChange = change;
          }
          priorHeight = height;
          const prior = plant.get(index);
          if (!prior) {
            plant.set(index, supporting);
            plantedAt.push((i * path.duration) / count);
          } else slip = Math.max(slip, supporting.distanceTo(prior));
          separation = Math.min(separation, a.distanceTo(b));
        }
        let gap = Infinity;
        for (let j = 0; j < shoes.geometry.attributes.position.count; j++) {
          shoes.getVertexPosition(j, point).applyMatrix4(shoes.matrixWorld);
          const height = board(point);
          const clearance = point.y + floor - height * rise;
          if (Math.abs(clearance) < 0.003) contacts.add(height);
          gap = Math.min(gap, clearance);
        }
        lowest = Math.min(gap, lowest);
        highest = Math.max(gap, highest);
      }
      // The ankle rises and settles just once per swing. The earlier
      // motion eased to a stop twice as the shoe cleared two risers.
      for (const swing of footfalls.values()) {
        const high = swing.indexOf(Math.max(...swing));
        for (let i = 1; i < swing.length; i++) {
          const gain = (swing[i] - swing[i - 1]) * (i <= high ? 1 : -1);
          expect(gain).toBeGreaterThan(-0.002);
        }
      }
      expect(peakAcceleration).toBeLessThan(14);
      expect(slip).toBeLessThan(0.002);
      expect(separation).toBeGreaterThan(0.14);
      // The end holds may be partial. Every complete step, including the
      // change of pace at either end of the landing, needs time for a swing.
      for (let i = 2; i < plantedAt.length - 1; i++) {
        const time = plantedAt[i] - plantedAt[i - 1];
        expect(time).toBeGreaterThan(0.38);
        expect(time).toBeLessThan(0.62);
      }
      expect(lowest).toBeGreaterThan(-0.002);
      expect(highest).toBeLessThan(0.004);
      expect(contacts.size).toBe(steps * 2 + 1);
    },
  );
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
