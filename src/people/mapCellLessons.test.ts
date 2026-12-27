import { expect, test, vi } from "vitest";
import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { mapLesson } from "../../walkthrough/people/mapLesson";
import { cellLesson } from "../../walkthrough/people/cellLesson";

// Keep the Three.js meshes and the real timelines. Replace only browser
// texture painting and the GLTF arm rig, recording its target in metres.
vi.mock("../../walkthrough/textures", () => ({
  paint: () => null,
  shade: () => null,
}));
const hand = new T.Vector3();
vi.mock("../../walkthrough/people/seatedGuide", () => ({
  seatedGuide: () => (_time: number, target: T.Vector3) => hand.copy(target),
}));
const create = (build: typeof mapLesson) =>
  build({} as GLTF, new T.Vector3(), new T.Texture());
test("the guide lifts one real continent at a time and returns it to its own opening", () => {
  const { root, pose, duration, split } = create(mapLesson);
  const south = root.getObjectByName("South America")!;
  const africa = root.getObjectByName("Africa")!;
  const first = south.position.clone(),
    second = africa.position.clone();
  for (const [t, piece, home] of [
    [split + 6, africa, second],
    [6, south, first],
  ] as const) {
    pose(t);
    expect(piece.position.y).toBeGreaterThan(home.y + 0.05);
    expect(Math.abs(piece.position.x - home.x)).toBeGreaterThan(0.075);
    expect(hand.distanceTo(piece.position)).toBeLessThan(0.0001);
    expect((piece === south ? africa : south).position).toEqual(
      piece === south ? second : first,
    );
  }
  for (const t of [split, duration, 0]) {
    pose(t);
    expect(south.position).toEqual(first);
    expect(africa.position).toEqual(second);
  }
});

test("seeking the pointer puts its tip just above each relief and restores it to its rest", () => {
  const { root, pose, duration, split } = create(cellLesson);
  const pointer = root.getObjectByName("Wooden pointer")!;
  const rest = pointer.position.clone();
  for (const [time, part] of [
    [split + 8, "Chloroplast 4"],
    [4.6, "Nucleus"],
    [split + 1, "Chloroplast 2"],
    [split + 4, "Chloroplast 1"],
  ] as const) {
    pose(time);
    const tip = pointer.localToWorld(new T.Vector3(0, 0.102, 0));
    const inset = root.getObjectByName(part)!;
    const top = new T.Box3().setFromObject(inset).max.y;
    expect(tip.y - top).toBeCloseTo(0.001, 5);
    expect(tip.x).toBeCloseTo(inset.position.x, 5);
    expect(tip.z).toBeCloseTo(inset.position.z, 5);
    expect(hand.distanceTo(pointer.position)).toBeLessThan(0.0001);
  }
  pose(duration);
  expect(pointer.position.distanceTo(rest)).toBeLessThan(0.0001);
});
