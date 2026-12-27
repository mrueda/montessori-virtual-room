import { expect, test, vi } from "vitest";
import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { pinkTower } from "../../../walkthrough/people/pinkTower";

// Verify the material's choreography without a GPU, a canvas or the avatar.
vi.mock("../../../walkthrough/people/seatedGuide", () => ({
  seatedGuide: () => () => {},
}));
vi.mock("../../../walkthrough/textures", () => ({
  shade: () => new T.Texture(),
}));

test("the guide lifts one pink cube at a time and builds a centred 55 cm tower", () => {
  const { root, pose, duration, split } = pinkTower(
    {} as GLTF,
    new T.Vector3(),
    new T.Texture(),
  );
  const cubes = root.children.filter((node) =>
    node.name.startsWith("Pink cube"),
  ) as T.Mesh[];
  expect(cubes).toHaveLength(10);
  const sizes = cubes.map((mesh, i) => {
    mesh.geometry.computeBoundingBox();
    const extent = mesh.geometry.boundingBox!.getSize(new T.Vector3());
    for (const length of extent.toArray())
      expect(length).toBeCloseTo((10 - i) / 100, 6);
    return (10 - i) / 100;
  });
  const loose = cubes.map((cube) => cube.position.clone());
  pose(duration);
  const tower = cubes[0].position.clone();
  let base = 0;
  for (const [i, cube] of cubes.entries()) {
    expect(cube.position.x).toBeCloseTo(tower.x, 7);
    expect(cube.position.z).toBeCloseTo(tower.z, 7);
    expect(cube.position.y).toBeCloseTo(base + sizes[i] / 2, 7);
    base += sizes[i];
  }
  expect(base).toBeCloseTo(0.55, 7);
  const stacked = cubes.map((cube) => cube.position.clone());
  const settled = () =>
    cubes.filter((cube, i) => cube.position.distanceTo(stacked[i]) < 1e-8);
  pose(split);
  expect(settled().map((c) => c.name)).toEqual([
    "Pink cube 10",
    "Pink cube 9",
    "Pink cube 8",
  ]);
  pose(0);
  expect(cubes.map((cube) => cube.position)).toEqual(loose);
  const gap = new T.Vector3();
  let smallestGap = Infinity;
  for (let t = 0; t <= duration; t += 0.1) {
    pose(t);
    const count = settled().length;
    // Once a block leaves the floor all smaller ones still await their turn.
    for (let i = count + 1; i < cubes.length; i++)
      expect(cubes[i].position.equals(loose[i])).toBe(true);
    for (let i = 0; i < cubes.length; i++) {
      const here = cubes[i].position;
      smallestGap = Math.min(smallestGap, here.y - sizes[i] / 2);
      for (let j = 0; j < i; j++) {
        gap.subVectors(here, cubes[j].position);
        const separation =
          Math.max(Math.abs(gap.x), Math.abs(gap.y), Math.abs(gap.z)) -
          (sizes[i] + sizes[j]) / 2;
        smallestGap = Math.min(smallestGap, separation);
      }
    }
  }
  expect(smallestGap).toBeGreaterThan(-1e-8);
});
