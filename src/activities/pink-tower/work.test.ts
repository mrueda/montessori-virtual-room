import { expect, it } from "vitest";
import * as T from "three";
import {
  begin,
  cubeToMove,
  nextStep,
  towerWork,
  type Work,
} from "../../../walkthrough/towerWork";
import { looseSpot, shelfSpot } from "../../../walkthrough/room";

it("carries cubes one at a time and rebuilds the tower on its stand", () => {
  const steps: Record<string, number[]> = {};
  let work: Work | null = begin;
  while (work) {
    const moved = cubeToMove(work);
    const items = (steps[work.step] ??= []);
    if (moved) items.push(moved);
    work = nextStep(work);
  }
  expect(Object.keys(steps)).toEqual([
    "bring",
    "unroll",
    "carry",
    "build",
    "take-down",
    "return",
    "roll",
    "store",
  ]);
  expect(steps.carry).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(steps["take-down"]).toEqual(steps.carry);
  expect(steps.return).toEqual([...steps.carry].reverse());
});

it("allows a drag to reverse, cancel or complete without moving the other cubes", () => {
  const rug = new T.Group();
  const cubes = Array.from({ length: 10 }, () => ({
    m: new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial()),
    drop: new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial()),
  }));
  const setup = towerWork(new T.Scene(), {
    rug,
    cubes,
    cloth: new T.CanvasTexture({} as HTMLCanvasElement),
  });
  const camera = new T.PerspectiveCamera(54, 1, 0.03, 32);
  camera.position.set(-0.6, 2.4, 1.3);
  camera.lookAt(-0.6, 0.24, -1.23);
  camera.updateMatrixWorld();
  setup.startWork();
  expect(rug.visible).toBe(false);
  setup.play(begin, true);
  expect(setup.draw(0)).toEqual("done");
  const unroll = nextStep(begin)!;
  const first = setup.track(unroll, camera, 800, 800);
  first.move(165, 0);
  expect(rug.scale.x).toBeGreaterThan(0);
  expect(rug.scale.x).toBeLessThan(1);
  first.cancel();
  expect(rug.visible).toBe(false);
  setup.play(unroll, true);
  expect(setup.draw(0)).toBe("done");
  expect(rug.scale.x).toBe(1);

  const carry = nextStep(unroll)!;
  const drag = setup.track(carry, camera, 800, 800);
  drag.move(0, 250);
  expect(cubes[0].m.position.z).toBeGreaterThan(shelfSpot(1).z);
  expect(cubes[0].m.position.z).toBeLessThan(looseSpot(1).z);
  drag.move(0, 50);
  drag.release(true);
  expect(setup.draw(0)).toBe("cancelled");
  expect(cubes[0].m.position.distanceTo(shelfSpot(1))).toBeCloseTo(0);
  const moved = setup.track(carry, camera, 800, 800);
  moved.move(0, 530);
  moved.release(true);
  expect(setup.draw(0)).toBe("done");
  expect(cubes[0].m.position.distanceTo(looseSpot(1))).toBeCloseTo(0);
  for (let i = 1; i < 10; i++)
    expect(cubes[i].m.position.distanceTo(shelfSpot(i + 1))).toBeCloseTo(0);
});
