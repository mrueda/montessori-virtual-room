import { expect, it } from "vitest";
import * as T from "three";
import { campusLighting } from "../../walkthrough/school/atmosphere";
import { passages } from "../../walkthrough/school/passage";

it("moves the sun and stops outdoor animation for reduced motion or a paused visit", () => {
  const scene = new T.Scene();
  const sky = new T.MeshBasicMaterial({ name: "Sky" });
  scene.add(new T.Mesh(new T.SphereGeometry(), sky));
  const weather = campusLighting(scene);
  const sun = scene.children.find(
    (x) => x instanceof T.DirectionalLight && x.castShadow,
  )!;
  const morning = sun.position.clone();
  const initial = sky.color.clone();
  weather.set("evening");
  expect(sun.position.x * morning.x).toBeLessThan(0);
  expect(sun.position.y).toBeLessThan(morning.y);
  expect(sky.color.equals(initial)).toBe(false);
  weather.set("rain");
  const rain = scene.children.find(
    (x) =>
      x instanceof T.Mesh && x.geometry instanceof T.InstancedBufferGeometry,
  )!;
  expect(weather.animate(500, true)).toBeGreaterThan(0);
  expect(rain.visible).toBe(true);
  expect(weather.animate(500, false)).toBe(0);
  expect(rain.visible).toBe(false);
  weather.set("morning");
  expect(sun.position.equals(morning)).toBe(true);
  expect(sky.color.equals(initial)).toBe(true);
  expect(weather.animate(5000, true)).toBeGreaterThan(1000);
  expect(weather.animate(11000, false)).toBe(0);
});

it("opens a door only once and can cancel the swing before changing rooms", () => {
  const hit = new T.Mesh();
  const hinge = new T.Group();
  hit.userData = { id: "3-6y", hinge, swing: -1 };
  const canvas = { style: { opacity: "" } } as HTMLCanvasElement;
  const visits: string[] = [];
  const door = passages([hit], canvas, (id) => visits.push(id));
  door.open("3-6y", false);
  expect(door.draw(performance.now() + 370)).toBe(true);
  expect(hinge.rotation.y).toBeLessThan(0);
  door.cancel();
  expect(hinge.rotation.y).toBe(0);
  expect(door.draw(performance.now() + 1000)).toBe(false);
  expect(visits).toEqual([]);
  door.open("3-6y", false);
  door.open("3-6y", false);
  door.draw(performance.now() + 900);
  door.draw(performance.now() + 1000);
  expect(visits).toEqual(["3-6y"]);
  door.open("3-6y", true);
  expect(visits).toEqual(["3-6y", "3-6y"]);
});

it("a pair of leaves has one latch and closes behind the visitor without trapping them", () => {
  const hit = new T.Mesh();
  const hinge = new T.Group(),
    opposite = new T.Group();
  hit.userData = { id: "front-door", hinge, opposite, swing: 1 };
  const cues: string[] = [],
    visits: string[] = [];
  const door = passages(
    [hit],
    { style: {} } as HTMLCanvasElement,
    (id) => visits.push(id),
    (cue, front, side) => {
      expect(front).toBe(true);
      expect(side).toBe(0);
      cues.push(cue);
    },
  );
  door.open("front-door", false);
  const start = performance.now();
  for (const ms of [125, 125, 330, 330, 600, 725, 976, 1100])
    door.draw(start + ms);
  expect(cues).toEqual(["handle", "hinge", "return"]);
  expect(visits).toEqual(["front-door"]);
  door.closeBehind("front-door");
  expect(door.active).toBe(false);
  expect(hinge.rotation.y).toBeLessThan(-1);
  expect(opposite.rotation.y).toBe(-hinge.rotation.y);
  const arrival = performance.now();
  for (const ms of [0, 400, 400, 800, 1150, 1300]) door.draw(arrival + ms);
  expect(Math.abs(hinge.rotation.y)).toBe(0);
  expect(Math.abs(opposite.rotation.y)).toBe(0);
  expect(cues).toEqual(["handle", "hinge", "return", "hinge", "close"]);
  expect(visits).toEqual(["front-door"]);
  door.open("front-door", true);
  expect(cues).toHaveLength(5);
});
