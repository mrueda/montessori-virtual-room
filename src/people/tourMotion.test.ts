import {
  classroomThreshold,
  classroomExit,
  doors,
} from "../../walkthrough/school/layout";
import { expect, test } from "vitest";
import { tours, tourStop } from "../content/en/tours";
import { presentations, roomLessons } from "../content/en/presentations";
import envelopes from "../content/en/speech.json";
import { itinerary, routeMotion } from "../../walkthrough/tour/route";
import { walkClock } from "../../walkthrough/tour/escort";
import { walkSpeed } from "../../walkthrough/school/walk";

test("each classroom introduces its presenter before the reply in the recording", () => {
  for (const id of tours[0].route) {
    const [leg] = itinerary(id, undefined, false, true);
    const { destination, replyAt } = leg;
    if (destination.place !== "room") {
      expect(replyAt).toBeUndefined();
      continue;
    }
    const { presenter } = presentations[roomLessons[destination.age]];
    const stop = tourStop(id);
    expect(stop.caption, id).toContain(presenter);
    expect(stop.reply?.caption.trim(), id).toBeTruthy();
    const cues = (envelopes as Record<string, string>)["tour-" + id + ".mp3"];
    expect(replyAt, id).toBeGreaterThan(1);
    expect(replyAt, id).toBeLessThan(cues.length / 50 - 1);
    expect(leg.subject).toBeDefined();
    const route = routeMotion(leg);
    expect(route.sample(route.duration).together).toBe(1);
  }
});

test("the walk only advances on visible frames after the actor is ready", () => {
  const clock = walkClock();
  expect(clock(0, false)).toBe(0);
  expect(clock(2500, true)).toBe(0);
  expect(clock(2600, true)).toBeCloseTo(0.1);
  clock(2800, false);
  expect(clock(8100, true)).toBeCloseTo(0.1);
  expect(clock(9750, true)).toBeLessThan(0.35);
});

test("one continuous camera follows Clara through the open entrance to Nido", () => {
  const entrance = itinerary("welcome", undefined, true, false);
  expect(entrance).toHaveLength(1);
  const route = routeMotion(entrance[0]);
  let prior = route.sample(0);
  let crossed = false;
  for (let frame = 1; frame <= 600; frame++) {
    const now = route.sample((frame / 600) * route.duration);
    const { x, z, yaw } = now.pose;
    expect(Math.hypot(x - prior.pose.x, z - prior.pose.z)).toBeLessThan(0.06);
    expect(Math.abs(yaw - prior.pose.yaw)).toBeLessThan(0.04);
    if (Math.abs(z - 8.5) < 0.18) {
      expect(now.door!.swing).toBeCloseTo(1.48);
      expect(x).toBeGreaterThan(-1.1);
      expect(x).toBeLessThan(-0.2);
      expect(now.speed).toBe(1);
      crossed = true;
    }
    prior = now;
  }
  expect(crossed).toBe(true);
  const next = itinerary("nido", "welcome", true, false);
  const start = routeMotion(next[0]).sample(0);
  for (const key of ["x", "z", "yaw", "pitch"] as const)
    expect(start.pose[key]).toBeCloseTo(prior.pose[key], 4);
});

test("Clara reaches, depresses the handle, then steps through each door", () => {
  const stops = tours[0].route;
  const opened = new Set<string>();
  for (const [index, stop] of stops.entries()) {
    for (const leg of itinerary(stop, stops[index - 1], !index, false)) {
      if (!leg.door) continue;
      const route = routeMotion(leg);
      let held = false;
      let swing = 0;
      for (let i = 0; i <= 240; i++) {
        const frame = route.sample((i / 240) * route.duration);
        const door = frame.door!;
        expect(door.swing).toBeGreaterThanOrEqual(swing - 1e-6);
        if (door.press === 1 && door.swing === 0) {
          expect(door.reach).toBe(1);
          expect(frame.speed).toBe(0);
          const front = leg.door === "front-door";
          const side = Math.sign(leg.to[0]);
          const x = front ? -0.105 : side * 2.24;
          const z = front ? 8.635 : leg.to[1] + 0.392;
          const dx = x - frame.x,
            dz = z - frame.z;
          const forward = dx * Math.sin(frame.yaw) + dz * Math.cos(frame.yaw);
          const across = dx * Math.cos(frame.yaw) - dz * Math.sin(frame.yaw);
          expect(forward).toBeCloseTo(front ? 0.405 : 0.34, 2);
          expect(across).toBeCloseTo(door.hand === "Right" ? -0.24 : 0.24, 1);
          held = true;
        }
        if (door.swing > 0) expect(held).toBe(true);
        swing = door.swing;
      }
      const last = route.sample(route.duration).door!;
      expect(last.reach).toBe(0);
      expect(last.press).toBe(0);
      expect(swing).toBeCloseTo(1.48);
      opened.add(leg.door);
    }
  }
  expect(opened.size).toBe(7);
});

test("Clara crosses each classroom threshold and keeps her feet in view", () => {
  const stops = tours[0].route;
  for (const [index, stop] of stops.entries()) {
    const legs = itinerary(stop, stops[index - 1], !index, false);
    const target = legs.at(-1)!;
    if (target.destination.place === "room")
      expect(legs.filter((leg) => !leg.stairs).at(-2)?.door).toBe(
        target.destination.age,
      );
    if (index > 1) expect(legs[0].returning).toBe(true);
    let offset = 0;
    for (const [legIndex, leg] of legs.entries()) {
      leg.strideOffset = offset;
      const route = routeMotion(leg);
      let previous = route.sample(0);
      expect(previous.speed).toBe(legIndex === 0 ? 0 : 1);
      expect(previous.strideMetres).toBeCloseTo(offset);
      let minDist = 50,
        maxDist = 0,
        maxAngle = 0;
      for (let i = 1; i <= 200; i++) {
        const frame = route.sample((i * route.duration) / 200);
        const change = frame.metres - previous.metres;
        expect(change).toBeGreaterThanOrEqual(-1e-5);
        expect(change).toBeLessThanOrEqual(
          (walkSpeed * route.duration) / 200 + 1e-5,
        );
        const d = Math.hypot(frame.pose.x - frame.x, frame.pose.z - frame.z);
        minDist = Math.min(minDist, d);
        maxDist = Math.max(maxDist, d);
        maxAngle = Math.max(
          maxAngle,
          Math.atan2(frame.pose.y - (frame.y ?? 0), d) + frame.pose.pitch,
        );
        previous = frame;
      }
      expect(minDist).toBeGreaterThan(2);
      expect(maxDist).toBeLessThan(5.6);
      // Allow room for the bottom controls inside a 54-degree vertical FOV.
      expect(maxAngle).toBeLessThan((21 * Math.PI) / 180);
      expect(previous.x).toBeCloseTo(leg.to[0]);
      expect(previous.z).toBeCloseTo(leg.to[1]);
      expect(previous.speed).toBeCloseTo(leg === target ? 0 : 1);
      offset = previous.strideMetres;
    }
    expect(itinerary(stop, stops[index - 1], !index, true)).toHaveLength(1);
  }
});

test("each classroom visit starts and ends in the same visible doorway", () => {
  const stops = tours[0].route;
  for (const [index, id] of stops.entries()) {
    const visit = itinerary(id, stops[index - 1], false, false).at(-1)!;
    if (visit.destination.place !== "room") continue;
    const [exit, hall] = itinerary(stops[index + 1], id, false, false).filter(
      (leg) => !leg.stairs,
    );
    const entry = classroomExit(visit.destination.age);
    expect(visit.entry, id).toBe(entry.id);
    expect(exit.entry).toBe(entry.id);
    expect(hall.leaving).toBe(visit.destination.age);
    expect(exit.to).toEqual(visit.from);
    expect(exit.via).toEqual(visit.via?.slice().reverse());
    expect(exit.cameraVia).toEqual(visit.cameraVia?.slice().reverse());
    const route = routeMotion(exit);
    for (const frame of [
      routeMotion(visit).sample(0),
      route.sample(route.duration),
    ]) {
      expect(frame.x).toBeCloseTo(entry.x);
      expect(frame.z).toBeGreaterThanOrEqual(classroomThreshold);
      expect(frame.pose.z).toBeLessThan(classroomThreshold - 2);
      const angle = Math.atan2(
        entry.x - frame.pose.x,
        frame.pose.z - classroomThreshold,
      );
      expect(Math.cos(angle - frame.pose.yaw)).toBeGreaterThan(0.99);
    }
  }
});

test("Previous stop retraces the garden path, stairs and Nido doorway", () => {
  const stops = tours[0].route.slice().reverse();
  for (let i = 1; i < stops.length; i++) {
    const legs = itinerary(stops[i], stops[i - 1], false, false);
    const prior = itinerary(stops[i - 1], undefined, false, true)[0];
    expect(legs[0].from).toEqual(prior.to);
    expect(legs[0].camera).toEqual(prior.arrive);
    expect(legs[0].to).toEqual(prior.from);
    if (i === 1) {
      expect(legs[1].from).toEqual(prior.from);
      expect(legs[1].camera).toEqual(prior.camera);
      expect(legs[1].door).toBe("12-18y");
      expect(legs[2].stairs).toBe("up");
    } else {
      const hall = legs.find((l) => l.destination.place === "hallway")!;
      const door = doors.find((d) => d.age === prior.destination.age)!;
      expect(hall.leaving).toBe(door.age);
      expect(hall.from[1]).toBe(door.z);
      expect(Math.abs(hall.from[0] - door.x)).toBeLessThan(0.2);
      if (i === 2) expect(legs[1].stairs).toBe("down");
    }
    for (const leg of legs) {
      const motion = routeMotion(leg);
      let closest = Infinity;
      for (let frame = 0; frame <= 180; frame++) {
        const { x, z, pose } = motion.sample((frame * motion.duration) / 180);
        closest = Math.min(closest, Math.hypot(pose.x - x, pose.z - z));
      }
      expect(closest).toBeGreaterThan(2);
    }
    expect(itinerary(stops[i], stops[i - 1], false, true)).toHaveLength(1);
  }
});

test("the camera glides through both stair flights and the landing", () => {
  for (const [stop, from] of [
    ["leaf", "halves"],
    ["garden", "leaf"],
  ] as const) {
    const leg = itinerary(stop, from, false, false).find((l) => l.stairs)!;
    const route = routeMotion(leg);
    const fps = 60;
    const angle = (delta: number) =>
      Math.atan2(Math.sin(delta), Math.cos(delta));
    let before = route.sample(0).pose;
    let at = route.sample(1 / fps).pose;
    let linear = 0,
      angular = 0;
    for (let frame = 2; frame <= route.duration * fps; frame++) {
      const after = route.sample(frame / fps).pose;
      // Use successive displacements so wrapping at ±π isn't a jerk.
      const acceleration = (axis: "x" | "y" | "z" | "yaw" | "pitch") => {
        const d = after[axis] - at[axis] - (at[axis] - before[axis]);
        return (axis === "yaw" ? angle(d) : d) * fps ** 2;
      };
      linear = Math.max(
        linear,
        Math.hypot(acceleration("x"), acceleration("y"), acceleration("z")),
      );
      angular = Math.max(
        angular,
        Math.hypot(acceleration("yaw"), acceleration("pitch")),
      );
      before = at;
      at = after;
    }
    expect(linear).toBeLessThan(4); // metres/s²
    expect(angular).toBeLessThan(2.5); // radians/s²
  }
});
