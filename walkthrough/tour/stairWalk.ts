import type { StairStep, Footmark } from "../school/stairFeet";
import { CubicInterpolant, MathUtils, Vector3 } from "three";
import { classroomExit, classroomThreshold, hallWidth } from "../school/layout";
import {
  floor,
  midHeight,
  offset,
  rise,
  steps,
  tread,
  turn,
} from "../school/stairLayout";
import stride from "../school/walk.json";
import { walkSpeed } from "../school/walk";
import type { Leg } from "./route";

const { clamp, lerp, smoothstep } = MathUtils;
const upperX = classroomExit("12-18y").x;
const lowerX = upperX + 2 * offset;
const startZ = classroomThreshold + 0.08;
const edge = classroomThreshold + turn + tread / 2;
const lane = edge - startZ;
const bend = Math.PI * offset;
const total = 2 * lane + bend;
const flight = steps * tread;
const turnSteps = 6;
const lastStep = 2 * steps + turnSteps;
const apron = lane - flight;
const halfStride = stride.distance / 2;
const pace = 0.45;
const stepSpeed = tread / pace;
const landingSpeed = 1.045;
// A shorter last footfall on the flat lets the hips move over the first
// stair without stretching the trailing leg or taking an extra step.
const transition = (tread + halfStride) / 2;

const ramp = 0.44;
const approachTime = (apron + ((walkSpeed - stepSpeed) * ramp) / 2) / walkSpeed;
const landingTime = (bend + (landingSpeed - stepSpeed) * ramp) / landingSpeed;
const ascentTime = steps * pace;
const duration = 2 * (approachTime + ascentTime) + landingTime;
const lastLane = duration - approachTime - ascentTime;

// Upper-room coordinates extend down through the lower hall. Keep the
// camera centred on the opening when we change coordinate systems.
export const hallEye = {
  x: 0,
  yaw: Math.PI / 2,
  pitch: -Math.atan2(0.84, hallWidth + 0.08),
};
export function stairLeg(room: Leg, down: boolean): Leg {
  const lower: Leg["from"] = [lowerX, startZ];
  const eye = {
    x: lowerX,
    z: classroomThreshold - hallWidth,
    yaw: Math.PI,
    pitch: hallEye.pitch,
  };
  return {
    entry: "exit",
    destination: room.destination,
    stairs: down ? "down" : "up",
    from: down ? room.to : lower,
    to: down ? lower : room.from,
    camera: down ? room.arrive : eye,
    arrive: down ? eye : room.camera,
    returning: down,
    continuing: true,
  };
}

// Integrate a smooth change of speed on the level parts. The approach
// slows before the first board. On the landing she has time to speed
// up again and turn without changing pace abruptly at either flight.
function gain(time: number) {
  const u = clamp(time / ramp, 0, 1);
  return ramp * u ** 3 * (1 - 0.5 * u) + Math.max(0, time - ramp);
}

function approachDistance(time: number) {
  return (
    time * walkSpeed -
    (walkSpeed - stepSpeed) * gain(time - approachTime + ramp)
  );
}

function travelled(time: number) {
  if (time < approachTime) return approachDistance(time);
  if (time < approachTime + ascentTime)
    return apron + ((time - approachTime) * tread) / pace;
  if (time < lastLane) {
    const t = time - approachTime - ascentTime;
    return (
      lane +
      t * stepSpeed +
      (landingSpeed - stepSpeed) * (gain(t) - gain(t - landingTime + ramp))
    );
  }
  if (time < duration - approachTime)
    return lane + bend + ((time - lastLane) * tread) / pace;
  return total - approachDistance(duration - time);
}

// Lift above the inside rails around the turn, then back through the
// classroom door. Reversing this track keeps Clara visible going down.
const heights = [-floor + 1.54, -midHeight, 1.54];
const views = [
  [lowerX, heights[0], classroomThreshold - hallWidth],
  [lowerX - 0.09, heights[0], 3.9],
  [lowerX - 0.07, heights[0] + 0.29, 5.48],
  [lowerX + 0.08, heights[1] + 0.93, 6.53],
  [lowerX + 0.18, heights[1] + 1.43, 7.28],
  [lowerX - 0.18, 0.28, 7.79],
  [lowerX - offset, 0.92, 7.84],
  [upperX + 0.07, 1.42, 7.79],
  [upperX - 0.24, 1.75, 7.24],
  [upperX - 0.11, 1.84, 6.01],
  [upperX, 1.76, 4.79],
  [upperX + 0.52, heights[2], 3.06],
  [-0.24, heights[2], 2.28],
];
// Map actual distance along the two flights to the tracking shots.
const marks = [
  0,
  1.75,
  3.04,
  4.05,
  lane,
  lane + bend * 0.24,
  lane + bend * 0.5,
  lane + bend * 0.76,
  lane + bend,
  total - 3.32,
  total - 2.43,
  total - 1.3,
  total,
];

// These marks have unequal spacing. Interpolate the camera directly in
// metres so its velocity is continuous through every framing change.
const camera = new CubicInterpolant(marks, views.flat(), 3);
export function stairMotion(leg: Leg) {
  const descending = leg.stairs === "down";
  const sign = descending ? -1 : 1;
  const eye = new Vector3();
  const base = leg.strideOffset ?? 0;
  // Count steps once for the walk clip, sound and foot placement. The
  // distance between successive footfalls changes on the flat and the turn.
  const beat = (pace + stride.duration / 2) / 2;
  const firstStep = Math.round(base / halfStride + approachTime / beat);
  const approachBeats = firstStep - base / halfStride;
  const leftEven = firstStep % 2 === 0;
  function location(metres: number) {
    const distance = descending ? total - metres : metres;
    const arc = clamp((distance - lane) / offset, 0, Math.PI);
    const x = lowerX - offset * (1 - Math.cos(arc));
    const z =
      startZ +
      Math.min(distance, total - distance, lane) +
      offset * Math.sin(arc);
    const yaw = (descending ? Math.PI : 0) - arc;
    const climbed =
      clamp((metres - apron) / tread, 0, steps) +
      clamp((metres - lane - bend) / tread, 0, steps);
    return {
      x,
      z,
      yaw,
      y: sign * (climbed * rise - (descending ? 0 : floor)),
      distance,
    };
  }
  // Keep the planted ankle fixed in school coordinates as the body turns
  // past it. Extra marks on the two approaches blend into the flat walk.
  function footprint(n: number) {
    if (n === -1) return apron - transition;
    if (n < 0) return approachDistance(approachTime * (1 + n / approachBeats));
    if (n <= steps) return apron + n * tread;
    if (n < steps + turnSteps)
      return travelled(
        approachTime + ascentTime + ((n - steps) * landingTime) / turnSteps,
      );
    if (n <= lastStep) return lane + bend + (n - steps - turnSteps) * tread;
    if (n === lastStep + 1) return total - apron + transition;
    return (
      total -
      approachDistance(
        approachTime * (1 - ((n - lastStep) * halfStride) / apron),
      )
    );
  }
  const marksByStep = new Map<number, Footmark>();
  for (let n = -3; n <= lastStep + 3; n++) {
    const metres = footprint(n);
    const { x, y, z, yaw } = location(metres);
    const side = (n % 2 === 0) === leftEven ? 1 : -1;
    const onFlight =
      (n >= 0 && n <= steps) || (n >= steps + turnSteps && n <= lastStep);
    // Clara’s 27 cm shoe extends 19 cm forward of her ankle. Bias it
    // away from the nosing of the next stair on both flights.
    const heel = onFlight ? 0.057 + sign * 0.018 : 0.074;
    const lateral = side * (onFlight ? 0.073 : 0.084);
    marksByStep.set(n, {
      x: x + lateral * Math.cos(yaw) - heel * Math.sin(yaw),
      z: z - lateral * Math.sin(yaw) - heel * Math.cos(yaw),
      y,
      yaw,
    });
  }
  // Let the pelvis ease into and out of each incline. Shoe contacts
  // above still sit on the exact board heights.
  function roundEdge(time: number) {
    const half = 0.18;
    const u = Math.max(0, half - Math.abs(time));
    return (u * u * rise) / (4 * half * pace);
  }
  return {
    duration,
    sample(seconds: number) {
      const time = clamp(seconds, 0, duration);
      const metres = travelled(time);
      const { x, y, z, yaw, distance } = location(metres);
      const phase =
        metres < apron
          ? (time / approachTime - 1) * approachBeats
          : metres <= lane
            ? (metres - apron) / tread
            : metres < lane + bend
              ? steps +
                (turnSteps * (time - approachTime - ascentTime)) / landingTime
              : metres <= total - apron
                ? steps + turnSteps + (metres - lane - bend) / tread
                : lastStep +
                  ((1 - (duration - time) / approachTime) * apron) / halfStride;
      const easeY =
        sign *
        (roundEdge(time - approachTime) -
          roundEdge(time - approachTime - ascentTime) +
          roundEdge(time - lastLane) -
          roundEdge(time - duration + approachTime));
      const weight =
        smoothstep(phase, -1.94, -0.6) *
        (1 - smoothstep(phase, lastStep + 0.6, lastStep + 1.94));
      const grade =
        sign *
        (1 -
          smoothstep(phase, steps - 0.65, steps + 0.7) +
          smoothstep(phase, steps + turnSteps - 0.7, steps + turnSteps + 0.65));
      const stairs: StairStep | undefined =
        weight > 0
          ? { phase, weight, grade, leftEven, marks: marksByStep }
          : undefined;
      eye.fromArray(camera.evaluate(distance));
      if (descending) {
        // Move closer to the top edge to see the leading shoe as it
        // drops onto the first treads. Meet the hallway shot exactly.
        const lean =
          smoothstep(time, 0.12, 1.92) * (1 - smoothstep(time, 1.98, 4.6));
        eye.y += 0.29 * lean;
        eye.z += 0.48 * lean;
      }
      const dx = x - eye.x,
        dz = z - eye.z;
      const range = Math.hypot(dx, dz);
      const pitch = Math.atan2(y + easeY + 0.69 - eye.y, range);
      const atDoor = smoothstep(distance, total - 1.25, total);
      const upper = descending ? leg.camera : leg.arrive;
      return {
        x,
        y: y + 0.006 + easeY,
        z,
        yaw,
        stairs,
        metres,
        strideMetres: (firstStep + phase) * halfStride,
        speed: 1,
        remaining: total - metres,
        together: 0,
        door: undefined,
        pose: {
          x: eye.x,
          y: eye.y,
          z: eye.z,
          yaw: Math.atan2(dx, -dz),
          pitch: lerp(
            lerp(hallEye.pitch, pitch, smoothstep(distance, 0, 1)),
            upper.pitch,
            atDoor,
          ),
        },
      };
    },
  };
}
