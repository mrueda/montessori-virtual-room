import { expect, test, vi } from "vitest";
import * as T from "three";
import { buildSpace, createFinishes } from "../../walkthrough/architecture";
import { rabbitRun, rabbitView } from "../../walkthrough/school/rabbits";
import { canStand } from "../../walkthrough/school/layout";

// Keep the real meshes, rig, collisions and animation. Only texture painting
// needs a DOM and can be skipped for these geometry checks.
vi.mock("../../walkthrough/textures", async (original) => {
  const blank = () => new T.Texture();
  return {
    ...(await original<typeof import("../../walkthrough/textures")>()),
    grain: blank,
    shade: blank,
    paint: blank,
  };
});

function habitat() {
  const scene = new T.Scene();
  const finishes = createFinishes();
  const space = buildSpace(scene, finishes);
  const run = rabbitRun(space, finishes);
  space.finish(7);
  const get = (name: string) => scene.getObjectByName(name)!;
  const animals = [get("Chestnut rabbit"), get("Dutch rabbit")];
  return { run, space, get, animals };
}

function cameraAt(w: number, h: number) {
  const camera = new T.PerspectiveCamera(w < h ? 64 : 54, w / h, 0.04, 90);
  const view = rabbitView(w, h);
  camera.position.set(view.x, view.eyeHeight, view.z);
  camera.rotation.set(view.pitch, -view.yaw, 0, "YXZ");
  camera.updateMatrixWorld(true);
  return camera;
}

test("care changes the bedding, hay and water independently, and can be reset", () => {
  const { run, get } = habitat();
  const hay = get("Hay"),
    water = get("Water level"),
    bedding = get("Bedding");
  const empty = { hay: false, clean: false, water: false };
  run.care(empty);
  const low = hay.scale.y,
    soiled = bedding.scale.y;
  expect(water.visible).toBe(false);
  run.care({ ...empty, hay: true });
  expect(hay.scale.y).toBeGreaterThan(low);
  expect(bedding.scale.y).toBe(soiled);
  expect(water.visible).toBe(false);
  run.care({ hay: true, water: true, clean: true });
  expect(bedding.scale.y).toBeGreaterThan(soiled);
  expect(water.visible).toBe(true);
  run.care(empty);
  expect([hay.scale.y, bedding.scale.y, water.visible]).toEqual([
    low,
    soiled,
    false,
  ]);
});

test("each rabbit pushes off, lands on its front paws first and rests on the grass", () => {
  const { run, animals } = habitat();
  const camera = cameraAt(1280, 840);
  for (const [index, animal] of animals.entries()) {
    const start = index === 0 ? 320 : 1710;
    run.animate(start, camera);
    const from = animal.position.clone();
    const paws = ["Front paws", "Hind paws"].map((name) =>
      animal.getObjectByName(name)!,
    );
    const lift = (offset: number) => {
      run.animate(start + offset, camera);
      animal.updateMatrixWorld(true);
      return paws.map(
        (pair) =>
          new T.Box3().setFromObject(pair, true).min.y - animal.position.y,
      );
    };
    const [front, rear] = lift(205);
    expect(front).toBeGreaterThan(0.03);
    expect(rear).toBeCloseTo(0, 3);
    expect(Math.min(...lift(335))).toBeGreaterThan(0.01);
    const [landed, following] = lift(486);
    expect(landed).toBeCloseTo(0, 3);
    expect(following).toBeGreaterThan(0.001);
    expect(Math.max(...lift(690))).toBeCloseTo(0, 3);
    expect(animal.position.distanceTo(from)).toBeGreaterThan(0.22);
  }
  camera.position.z = 5;
  expect(run.animate(1000, camera)).toBe(0);
});

test("the observer stays outside the run, with both animals visible on their routes", () => {
  const { run, space, animals } = habitat();
  const hit = space.hits.find((item) => item.userData.id === "rabbits")!;
  expect(
    canStand("yard", space.obstacles, hit.position.x, hit.position.z),
  ).toBe(false);
  // Sample the area remaining beside or above the activity dialog.
  const views = [
    [390, 844, 390, 380],
    [640, 360, 301, 360],
    [1024, 768, 650, 768],
    [1280, 840, 906, 840],
  ].map(([w, h, right, bottom]) => {
    const camera = cameraAt(w, h);
    expect(
      canStand("yard", space.obstacles, camera.position.x, camera.position.z),
    ).toBe(true);
    return { camera, right: (2 * right) / w - 1, bottom: 1 - (2 * bottom) / h };
  });
  const point = new T.Vector3();
  for (let t = 0; t < 14500; t += 100) {
    run.animate(t, views[0].camera);
    for (const animal of animals) {
      const floor = animal.position.y;
      animal.updateMatrixWorld(true);
      const nearest = new T.Box3().setFromObject(animal, true).min.y;
      if (nearest < floor - 0.001)
        throw new Error(animal.name + " below grass at " + t);
      for (const { camera, right, bottom } of views) {
        const face = animal
          .getObjectByName("Nose")!
          .getWorldPosition(point)
          .project(camera);
        if (
          face.z > 1 ||
          face.x < -1 ||
          face.x > right ||
          face.y > 1 ||
          face.y < bottom
        )
          throw new Error(animal.name + " out of view at " + t);
      }
    }
  }
});
