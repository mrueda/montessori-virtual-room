import { rooms, type AvailableAgeGroup } from "../../src/content/materials";

import { isAgeGroup } from "../../src/domain/material";

export type Place = "entrance" | "room" | "hallway" | "yard";
export type Destination = { age: AvailableAgeGroup; place: Place };
export type Portal =
  | "entrance"
  | "front-door"
  | "front-exit"
  | "guide"
  | "exit"
  | "yard"
  | "hallway"
  | AvailableAgeGroup;
export type Pose = {
  upper?: boolean;
  x: number;
  z: number;
  yaw: number;
  pitch: number;
};
export type Region = { minX: number; maxX: number; minZ: number; maxZ: number };

// Looking down the hallway toward the garden, the younger rooms are nearer.
export const pairs = [
  ["0-18m", "18m-3y"],
  ["3-6y", "6-9y"],
  ["9-12y", "12-18y"],
] as const satisfies readonly (readonly [
  AvailableAgeGroup,
  AvailableAgeGroup,
])[];
export const hallWidth = 2.55; // Centre line to wall
export const threshold = -8.5;
export const classroomThreshold = 4.8;
export const doors = pairs.flatMap((pair, row) =>
  pair.map((age, column) => ({
    age,
    x: (column ? 1 : -1) * (hallWidth - 0.1),
    z: 4.65 - row * 5.1,
    name: rooms[age].name.replace(/^The /, ""),
    ages: rooms[age].ageLabel,
  })),
);
// Local +X faces the latch on the east side of the hallway and the
// hinge on its west side. Keep a single threshold for the room and tour.
export function classroomExit(age: AvailableAgeGroup) {
  const door = doors.find((item) => item.age === age)!;
  return {
    id: "exit" as const,
    x: age === "12-18y" ? -2.34 : 2.42,
    hinge: -Math.sign(door.x),
  };
}
export function zone(z: number, x = 0): "hallway" | "yard" {
  return z < threshold || x > 9.76 ? "yard" : "hallway";
}
export function schoolPlace(search: string): Destination {
  const params = new URLSearchParams(search);
  const age = params.get("age");
  const place = params.get("place");
  return {
    age: isAgeGroup(age) ? age : "3-6y",
    place:
      place === "hallway" || place === "yard" || place === "entrance"
        ? place
        : !place && !age
          ? "entrance"
          : "room",
  };
}
export function schoolUrl({ age, place }: Destination) {
  return "?age=" + age + (place === "room" ? "" : "&place=" + place);
}

export function upperHall(x: number, z: number) {
  return (
    x < 2.32 &&
    z > -7.52 &&
    z < 7.52 &&
    (x > -2.22 || (x >= -3.41 && z > -6.68 && z < -4.72))
  );
}

export function canStand(
  place: Place,
  obstacles: Region[],
  x: number,
  z: number,
  age?: AvailableAgeGroup,
  upper = false,
) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (place === "entrance") {
    if (z <= 8.9 || z >= 23.45 || Math.abs(x) >= 15) return false;
    if (z < 12.35 && Math.abs(x) >= 2.35) return false;
  } else if (place !== "room") {
    if (upper && x >= -3.41) return upperHall(x, z);
    // The kitchen and the hallway have separate entrances from the yard.
    if (z <= -33.2 || z >= 8.1 || Math.abs(x) >= 16.3) return false;
    if (z > threshold - 0.4 && Math.abs(x) >= hallWidth - 0.36) {
      const doorway = Math.abs(x - 15) < 0.92 && z <= -7.86;
      const kitchen = x > 10.1 && x < 16.3 && z > -7.86 && z < -2.94;
      // Only the stair channel reaches the hallway. The two solid rails
      // separate the flight from the studios on either side.
      const stairs = x < -2.18 && x >= -9.35 && Math.abs(z + 3.1) < 0.64;
      const upstairs =
        x > -15.75 &&
        x < -3.4 &&
        z > -6.86 &&
        z < 6.86 &&
        (x < -9.35 || Math.abs(z + 3.1) > 1.21);
      if (!doorway && !kitchen && !stairs && !upstairs) return false;
    }
  } else if (age === "12-18y") {
    if (Math.abs(x) >= 8.67 || z <= -7.65 || z >= 4.4) return false;
  } else if (Math.abs(x) >= 3.86 || z <= -2.302 || z >= 4.4) return false;
  return !obstacles.some(
    (b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ,
  );
}

export function doorAhead(
  place: Place,
  x: number,
  z: number,
  dx: number,
  dz: number,
  age: AvailableAgeGroup,
): Portal | undefined {
  if (place === "entrance") {
    if (dz < 0 && z + dz <= 8.95 && Math.abs(x) < 1.24) return "front-door";
  } else if (place === "room") {
    const door = classroomExit(age);
    if (dz > 0 && z + dz >= 4.37 && Math.abs(x - door.x) < 0.51) return door.id;
  } else if (dz > 0 && z + dz >= 8.05 && Math.abs(x) < 1.24) {
    return "front-exit";
  } else if (
    Math.abs(x) < hallWidth &&
    z > threshold &&
    Math.abs(x + dx) >= hallWidth - 0.39 &&
    x * dx > 0
  ) {
    return doors.find((door) => door.x * x > 0 && Math.abs(z - door.z) < 0.53)
      ?.age;
  }
}

// A return from the catalogue remembers only this tab's most recent viewpoint.
const returnKey = "montessori:camera:v1";
export function saveReturn(destination: Destination, pose: Pose) {
  try {
    sessionStorage.setItem(
      returnKey,
      JSON.stringify({ ...destination, ...pose }),
    );
  } catch {
    /* The age in the link still works without storage. */
  }
}
export function readReturn(
  age: AvailableAgeGroup,
): (Destination & Pose) | undefined {
  try {
    const data = JSON.parse(sessionStorage.getItem(returnKey) ?? "null");
    if (
      data?.age === age &&
      ["room", "hallway", "yard", "entrance"].includes(data.place) &&
      [data.x, data.z, data.pitch, data.yaw].every(Number.isFinite) &&
      (data.place === "room" ||
        data.place === "entrance" ||
        zone(data.z, data.x) === data.place) &&
      canStand(data.place, [], data.x, data.z, age) &&
      data.pitch >= -1.13 &&
      data.pitch <= 0.77
    )
      return data;
  } catch {
    /* A missing or invalid position starts at the entrance. */
  }
}

// Looking north through the doors, the first few metres of paving stay
// clear. The arrival points are also the recenter positions.
export function arrival(place: Exclude<Place, "room">): Pose {
  if (place === "entrance") return { x: 0, z: 21.9, yaw: 0, pitch: 0.089 };
  return { x: 0, z: place === "yard" ? -10.45 : 7.65, yaw: 0, pitch: -0.095 };
}
export function leavingRoom(age: AvailableAgeGroup): Pose {
  const door = doors.find((item) => item.age === age)!;
  return {
    x: Math.sign(door.x) * 0.57,
    z: door.z + 2.63,
    yaw: -Math.sign(door.x) * 0.125,
    pitch: -0.1,
  };
}

export const upperRooms = [
  {
    id: "study",
    name: "Study",
    pose: { x: -4.75, z: 0.38, yaw: -0.32, pitch: -0.145 },
  },
  {
    id: "lab",
    name: "Science lab",
    pose: { x: 0, z: -1.07, yaw: 0, pitch: -0.135 },
  },
  {
    id: "computers",
    name: "Computers",
    pose: { x: 5.8, z: 3.45, yaw: 0.055, pitch: -0.16 },
  },
  {
    id: "music",
    name: "Music",
    pose: { x: 5.82, z: -2.65, yaw: 0.08, pitch: -0.14 },
  },
] as const;
