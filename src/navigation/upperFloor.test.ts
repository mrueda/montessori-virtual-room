import { describe, expect, it, vi } from "vitest";
import * as T from "three";
import { buildSpace, createFinishes } from "../../walkthrough/architecture";
import { upperFloor } from "../../walkthrough/interior/upperFloor";
import {
  canStand,
  doorAhead,
  exitDoors,
  readReturn,
  saveReturn,
  upperRooms,
  type Pose,
} from "../../walkthrough/school/layout";
import { viewpoints } from "../../walkthrough/tour/viewpoints";

// Keep the room builder, colliders and click targets real. Only skip texture
// painting and panorama decoding, which require a browser.
vi.mock("../../walkthrough/textures", async (importOriginal) => {
  const { randomSequence } =
    await importOriginal<typeof import("../../walkthrough/textures")>();
  const blank = () => new T.Texture();
  return {
    randomSequence,
    paint: blank,
    art: blank,
    grain: blank,
    shade: blank,
    plaster: blank,
    viewOutside: blank,
  };
});
vi.mock("../../walkthrough/interior/finishes", () => ({
  loadPanorama: async () => {},
}));

const finishes = createFinishes();
const floor = buildSpace(new T.Scene(), finishes);
upperFloor(floor, finishes, () => {});
floor.scene.updateMatrixWorld(true);
const clear = (x: number, z: number) =>
  canStand("room", floor.obstacles, x, z, "12-18y");

// Walk the floor on a 10 cm grid. A valid viewpoint in an isolated pocket
// would pass a simple collision test but be unreachable using the arrow keys.
function pathsFromEntrance() {
  const queue = [[0, 35]];
  const visited = new Set<string>();
  for (const [x, z] of queue) {
    const key = x + "," + z;
    if (visited.has(key) || !clear(x / 10, z / 10)) continue;
    visited.add(key);
    queue.push([x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]);
  }
  return (x: number, z: number) =>
    visited.has(Math.round(x * 10) + "," + Math.round(z * 10));
}

function cameraAt({ x, z, yaw, pitch }: Pose, aspect: number) {
  const camera = new T.PerspectiveCamera(
    aspect < 1 ? 64 : 54,
    aspect,
    0.012,
    36,
  );
  camera.position.set(x, 1.67, z);
  camera.rotation.set(pitch, -yaw, 0, "YXZ");
  camera.updateMatrixWorld();
  return camera;
}

describe("adolescent upper floor", () => {
  it("keeps all section arrivals, the water tour and both exits connected to the entry", () => {
    const reachable = pathsFromEntrance();
    expect(clear(0, 3.54)).toBe(true);
    for (const {
      id,
      pose: { x, z },
    } of [...upperRooms, { id: "rain", pose: viewpoints.rain.pose }]) {
      expect(clear(x, z), id).toBe(true);
      expect(reachable(x, z), id).toBe(true);
    }
    for (const { id, x } of exitDoors) {
      expect(reachable(x, 4.3), id).toBe(true);
      expect(doorAhead("room", x, 4.3, 0, 0.1)).toBe(id);
    }
  });

  it("allows entry from the lab without walking through the music room walls", () => {
    expect(clear(3.25, -3.45)).toBe(true);
    expect(clear(3.25, -6)).toBe(false);
    expect(clear(6, -2.05)).toBe(false);
    expect(canStand("room", [], 6, -4, "9-12y")).toBe(false);
  });

  it("restores even the far corners of the upper floor after a trip to the overview", () => {
    const stored = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    });
    try {
      const destination = { age: "12-18y", place: "room" } as const;
      for (const { pose } of upperRooms) {
        saveReturn(destination, pose);
        expect(readReturn("12-18y")).toEqual({ ...destination, ...pose });
        expect(readReturn("9-12y")).toBeUndefined();
      }
      saveReturn(destination, { x: 10, z: 0, pitch: 0, yaw: 0 });
      expect(readReturn("12-18y")).toBeUndefined();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it.each([1440 / 1000, 390 / 844])(
    "centres each section on a selectable project at aspect ratio %f",
    (aspect) => {
      const projects = {
        study: "field-notes",
        lab: "science-lab",
        computers: "spreadsheet",
        music: "piano",
      };
      expect(upperRooms.map((section) => section.id).sort()).toEqual(
        Object.keys(projects).sort(),
      );
      for (const { id, pose } of upperRooms) {
        const target = floor.hits.find(
          (hit) => hit.userData.id === projects[id],
        );
        expect(target, id).toBeDefined();
        const camera = cameraAt(pose, aspect);
        const point = target!.position.clone().project(camera);
        expect(Math.abs(point.x), id).toBeLessThan(0.35);
        expect(Math.abs(point.y), id).toBeLessThan(0.35);
        expect(Math.abs(point.z), id).toBeLessThan(1);
        expect(camera.position.distanceTo(target!.position), id).toBeLessThan(
          8,
        );
        const ray = new T.Raycaster(
          camera.position,
          target!.position.clone().sub(camera.position).normalize(),
        );
        const first = ray.intersectObjects(floor.hits, false)[0];
        expect(first?.object.userData.id, id).toBe(projects[id]);
        // A projected label alone would remain clickable through a new wall.
        ray.far = first.distance - 0.01;
        expect(ray.intersectObject(floor.scene, true), id).toHaveLength(0);
      }
    },
  );

  it("frames both rain tanks above the guided tour captions on narrow screens", () => {
    const tank = floor.hits.find((hit) => hit.userData.id === "rainwater")!;
    const camera = cameraAt(viewpoints.rain.pose, 390 / 844);
    const box = new T.Box3().setFromObject(tank);
    for (const x of [box.min.x, box.max.x])
      for (const y of [box.min.y, box.max.y])
        for (const z of [box.min.z, box.max.z]) {
          const point = new T.Vector3(x, y, z).project(camera);
          expect(Math.abs(point.x)).toBeLessThan(0.95);
          expect(point.y).toBeGreaterThan(-0.4);
          expect(point.y).toBeLessThan(0.6);
          expect(Math.abs(point.z)).toBeLessThan(1);
        }
  });
});
