import { CatmullRomCurve3, LineCurve3, MathUtils, Vector3 } from "three";
import { tourStop, type StopId } from "../../src/content/en/tours";
import { guideSpot } from "../school/guide";
import {
  doors,
  hallWidth,
  type Destination,
  type Pose,
  type Portal,
} from "../school/layout";
import { walkSpeed } from "../school/walk";
import { schoolWalk } from "./schoolWalk";
import { viewpoints } from "./viewpoints";
import { hallEye, stairLeg, stairMotion } from "./stairWalk";

type Path = NonNullable<(typeof schoolWalk)[StopId]>;
type Point = Path["from"];
export type Leg = Path & {
  destination: Destination;
  stairs?: "up" | "down";
  startYaw?: number;
  door?: Portal;
  leaving?: Portal;
  returning?: boolean;
  garden?: "out" | "back";
  replyAt?: number;
  // Keep the cadence through a doorway even when rooms use different axes.
  continuing?: boolean;
  strideOffset?: number;
};

const { smoothstep, lerp } = MathUtils;
export const turn = (a: number, b: number, t: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const facing = ([x, z]: Point, camera: Pose) =>
  Math.atan2(camera.x - x, camera.z - z);

function doorFor(age: Destination["age"]) {
  return doors.find((door) => door.age === age)!;
}

// The return trip uses the same gaps between planters and through the
// garden doors. Only the last few steps to the handle differ.
const gardenAisle: Point[] = [
  [0.24, -6.76],
  [0, -10.9],
  [0.2, -14.9],
  [3.25, -17.29],
  [7.68, -17.91],
];
const gardenCamera: Point[] = [
  [-1.51, -3.84],
  [-0.62, -6],
  [-0.52, -10.33],
  [-0.4, -12.92],
  [0.29, -15.04],
  [3.7, -19.05],
];

// Rooms use their own coordinates. Retrace the clear aisle before returning
// through the same door into the shared hallway.
export function itinerary(
  stop: StopId,
  previous: StopId | undefined,
  outside: boolean,
  reduced: boolean,
): Leg[] {
  const { destination } = viewpoints[stop];
  const path = schoolWalk[stop];
  if (!path) return [];
  const legs: Leg[] = [];
  const arrival: Leg = {
    ...path,
    destination,
    replyAt: tourStop(stop).reply?.at,
  };
  if (reduced) return [arrival];
  const prior = previous && schoolWalk[previous];
  const origin = previous && viewpoints[previous].destination;
  const source = origin?.place === "room" ? doorFor(origin.age) : undefined;
  const fromGarden = origin?.place === "yard" && prior ? prior : undefined;
  if (prior && origin && (source || fromGarden)) {
    legs.push({
      destination: origin,
      entry: prior.entry,
      via: prior.via?.slice().reverse(),
      cameraVia: prior.cameraVia?.slice().reverse(),
      from: prior.to,
      to: prior.from,
      camera: prior.arrive,
      arrive: prior.camera,
      startYaw: facing(prior.to, prior.arrive),
      returning: true,
    });
    if (source?.age === "12-18y") legs.push(stairLeg(legs[0], true));
  }
  if (destination.place === "hallway" && source) {
    arrival.leaving = source.age;
    arrival.from = [source.x, source.z];
    arrival.camera = { ...path.arrive, z: source.z + 2.5 };
  }
  if (outside && stop === "welcome") {
    // The entrance scene includes the entire hallway. Keep the same
    // camera and renderer until the visitor reaches the classroom.
    return [
      {
        destination,
        door: "front-door",
        from: [guideSpot.x, guideSpot.z],
        to: path.to,
        via: [[-0.65, 10.1]],
        startYaw: guideSpot.yaw,
        camera: { x: 0.4, z: 14.3, yaw: -0.58, pitch: -0.28 },
        arrive: path.arrive,
      },
    ];
  }
  if (destination.place === "room") {
    const { x, z } = doorFor(destination.age);
    const side = Math.sign(x);
    const adjacent = source && Math.abs(z - source.z) < 1;
    const atNido = previous === "welcome" && destination.age === "0-18m";
    // See her emerge from the previous door, cross the runner and turn
    // into the next doorway. The side view shows the feet trading support.
    const fromStairs = source?.age === "12-18y";
    const from: Point = fromGarden
      ? fromGarden.from
      : atNido
        ? schoolWalk.welcome!.to
        : source
          ? [fromStairs ? hallWidth + 0.08 : source.x, source.z]
          : [0, z + 2.6];
    const startZ = from[1];
    const direction = Math.sign(startZ - z) || 1;
    const camera = fromGarden
      ? fromGarden.camera
      : fromStairs
        ? { ...hallEye, z: startZ }
        : atNido
          ? schoolWalk.welcome!.arrive
          : {
              x: 0,
              z: startZ + direction * 2.85,
              yaw: 0,
              pitch: -0.29,
            };
    const upstairs = destination.age === "12-18y";
    legs.push({
      destination: { place: "hallway", age: destination.age },
      door: destination.age,
      garden: fromGarden ? "back" : undefined,
      leaving: source?.age,
      from,
      to: [side * (hallWidth + (upstairs ? 0.08 : 0.12)), z],
      via: fromGarden
        ? [...gardenAisle.slice().reverse(), [1.18, z + 0.02]]
        : atNido || adjacent
          ? undefined
          : [
              [0, startZ - direction * 0.91],
              [0, z + direction * 0.9],
            ],
      camera,
      cameraVia: fromGarden
        ? gardenCamera.slice().reverse()
        : upstairs
          ? [
              [-1.21, z + 2.48],
              [-1.03, z + 0.93],
            ]
          : fromStairs
            ? [
                [-1.28, startZ + 1.04],
                [-1.29, z + 2.52],
              ]
            : undefined,
      arrive: upstairs
        ? { ...hallEye, z }
        : {
            x: -0.12 * side,
            z: z + direction * 2.5,
            yaw: side * 0.89,
            pitch: -0.23,
          },
      startYaw: atNido ? facing(from, camera) : undefined,
    });
    if (upstairs) legs.push(stairLeg(arrival, false));
  }
  if (destination.place === "yard" && source) {
    // The patio and hall share a floor. Stay on the centre aisle until
    // clear of the planters, then turn across the lawn to the water beds.
    legs.push({
      destination: { place: "hallway", age: destination.age },
      leaving: source.age,
      garden: "out",
      returning: true,
      from: [hallWidth + 0.08, source.z],
      to: path.from,
      via: [[1.73, source.z - 0.045], ...gardenAisle],
      camera: { ...hallEye, z: source.z },
      cameraVia: gardenCamera,
      arrive: path.camera,
    });
  }
  legs.push(arrival);
  for (let i = 1; i < legs.length; i++) legs[i].continuing = true;
  return legs;
}

function curve(from: Point, via: Point[] = [], to: Point) {
  const points = [from, ...via, to].map(([x, z]) => new Vector3(x, 0, z));
  return via.length
    ? new CatmullRomCurve3(points)
    : new LineCurve3(points[0], points[1]);
}

export function strideAt(
  length: number,
  seconds: number,
  entering = false,
  leaving = false,
) {
  const ramp = Math.min(0.4, length / walkSpeed);
  const start = entering ? 0 : ramp;
  const stop = leaving ? 0 : ramp;
  const duration = length / walkSpeed + (start + stop) / 2;
  const t = MathUtils.clamp(seconds, 0, duration);
  const left = duration - t;
  // Integrate the same S-curve used for acceleration and braking so the
  // walking pose, shoes and camera never advance on different clocks.
  const u = ramp
    ? Math.min(1, start ? t / start : 1, stop ? left / stop : 1)
    : 0;
  const speed = u * u * (3 - 2 * u);
  const run = walkSpeed * ramp * u ** 3 * (1 - 0.5 * u);
  const metres =
    t < start ? run : left < stop ? length - run : walkSpeed * (t - start / 2);
  return { duration, speed, metres };
}

// Walk to the handle, settle, unlatch and walk through. The front door
// opens inwards on the left. Classroom hinges alternate along the corridor.
function doorway(leg: Leg) {
  const front = leg.door === "front-door";
  const side = Math.sign(leg.to[0]);
  const stance: Point = front ? [-0.34, 9.04] : [side * 1.9, leg.to[1] + 0.15];
  const heading = front ? Math.PI : (side * Math.PI) / 2;
  const hand = front || side > 0 ? ("Right" as const) : ("Left" as const);
  const before = curve(leg.from, leg.via, stance);
  const after = curve(
    stance,
    front
      ? [
          [-0.4, 8.44],
          [-0.65, 7.23],
        ]
      : [],
    leg.to,
  );
  const approach = before.getLength();
  const passage = after.getLength();
  const stop = strideAt(approach, 0, leg.continuing).duration;
  const push = stop + (front ? 0.88 : 1.04);
  const duration = push + strideAt(passage, 0, false, !front).duration;
  const tangent = new Vector3();
  return {
    duration,
    length: approach + passage,
    sample(t: number, actor: Vector3) {
      const start = strideAt(approach, t, leg.continuing);
      const end = strideAt(passage, t - push, false, !front);
      const metres = start.metres + end.metres;
      const s = t <= push ? start.metres / approach : end.metres / passage;
      const path = t <= push ? before : after;
      path.getPointAt(s, actor);
      path.getTangentAt(s, tangent);
      const aim =
        smoothstep(t - stop, -0.41, 0.27) *
        (1 - smoothstep(t - push, 0.25, 0.77));
      const facing = turn(Math.atan2(tangent.x, tangent.z), heading, aim);
      const press =
        smoothstep(t - stop, 0.54, 0.77) *
        (1 - smoothstep(t - push, 0.28, 0.54));
      const reach =
        smoothstep(t - stop, -0.12, 0.53) *
        (1 - smoothstep(t - push, front ? 0.32 : 0.21, front ? 0.99 : 0.8));
      // The first part of the hinge arc follows her forward step. After
      // her fingers release, the door coasts open and slows at the jamb.
      const swing = front
        ? lerp(end.metres / 1.24, 1.48, smoothstep(t - push, 0.39, 1.24))
        : 1.48 * smoothstep(t - push, -0.2, 0.69);
      return {
        metres,
        speed: start.speed + end.speed,
        facing,
        door: {
          hand,
          reach,
          press,
          swing,
          look:
            smoothstep(t - stop, -0.7, -0.08) *
            (1 - smoothstep(t - push, 0, 0.51)),
        },
      };
    },
  };
}

export function routeMotion(leg: Leg) {
  if (leg.stairs) return stairMotion(leg);
  const { from, to, camera, arrive } = leg;
  const path = curve(from, leg.via, to);
  const threshold = leg.door ? doorway(leg) : undefined;
  const length = threshold?.length ?? path.getLength();
  const cameraPath = curve([camera.x, camera.z], leg.cameraVia, [
    arrive.x,
    arrive.z,
  ]);
  const startTurn = leg.startYaw === undefined ? 0 : 0.88;
  const front = leg.door === "front-door";
  const settle = (leg.door && !front) || leg.returning ? 0 : 0.97;
  const travel = (t: number) =>
    strideAt(length, t, leg.continuing, leg.returning);
  const span = threshold?.duration ?? travel(0).duration;
  const duration = startTurn + span + settle;
  const actor = new Vector3(),
    tangent = new Vector3(),
    eye = new Vector3();
  return {
    duration,
    sample(seconds: number) {
      const crossing = threshold?.sample(seconds - startTurn, actor);
      const { metres, speed } = crossing ?? travel(seconds - startTurn);
      const s = length ? metres / length : 1;
      if (!crossing) {
        path.getPointAt(s, actor);
        path.getTangentAt(s, tangent);
      }
      const heading = crossing?.facing ?? Math.atan2(tangent.x, tangent.z);
      let yaw = startTurn
        ? turn(leg.startYaw!, heading, smoothstep(seconds, 0, startTurn))
        : heading;
      const finish = settle
        ? smoothstep(seconds, duration - settle - 0.18, duration)
        : 0;
      yaw = turn(yaw, facing(to, arrive), finish);
      // Wait at the garden doors until she has passed them. The camera
      // path is shorter than the dogleg from the adolescent classroom.
      const outward = leg.garden === "back" ? 1 - s : s;
      const lag = leg.garden
        ? (leg.garden === "back" ? -0.07 : 0.07) *
          smoothstep(outward, 0, 0.22) *
          (1 - smoothstep(outward, 0.51, 0.89))
        : 0;
      cameraPath.getPointAt(s - lag, eye);
      if (front) {
        // See her right hand on the pull, then pass through the open
        // left leaf behind her. Stay clear of both jambs and the glass.
        const follow = smoothstep(s, 0.52, 1);
        eye.z = actor.z + lerp(camera.z - from[1], arrive.z - to[1], follow);
        const beside = lerp(camera.x, 1.1, smoothstep(s, 0, 0.39));
        const through = lerp(beside, -0.55, 1 - smoothstep(eye.z, 8.94, 11.6));
        eye.x = lerp(through, arrive.x, 1 - smoothstep(eye.z, arrive.z, 8.25));
      }
      const dx = actor.x - eye.x,
        dz = actor.z - eye.z;
      // Track her centre of mass during the walk, then widen to the work.
      const distance = Math.hypot(dx, dz);
      const detail = crossing?.door.look ?? 0;
      const look =
        Math.atan2(dx, -dz) +
        (crossing?.door.hand === "Right" ? 1 : -1) * 0.063 * detail;
      const pitch = -Math.atan2(0.84, distance);
      const begin =
        leg.startYaw === undefined ? 1 : smoothstep(seconds, 0, startTurn);
      return {
        // Ease the extra width for two people in and out over the turn.
        together:
          leg.destination.place !== "room"
            ? 0
            : leg.returning
              ? 1 - begin
              : finish,
        x: actor.x,
        y: undefined,
        stairs: undefined,
        z: actor.z,
        yaw,
        metres,
        strideMetres: (leg.strideOffset ?? 0) + metres,
        speed,
        remaining: length - metres,
        door: crossing?.door,
        pose: {
          x: eye.x,
          y: 1.54,
          z: eye.z,
          yaw: turn(turn(camera.yaw, look, begin), arrive.yaw, finish),
          pitch: lerp(lerp(camera.pitch, pitch, begin), arrive.pitch, finish),
        },
      };
    },
  };
}
