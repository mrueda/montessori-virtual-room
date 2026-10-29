import { materials, materialsForRoom, rooms } from "../content/materials";
import type { AvailableAgeGroup } from "../content/materials";
import type { MaterialId } from "../domain/material";

export type Location = {
  kind: "room" | "material" | "activity" | "parents";
  age: AvailableAgeGroup;
  scene: string;
  material?: MaterialId;
};
export const defaultLocation = (): Location => ({
  kind: "room",
  age: "3-6y",
  scene: rooms["3-6y"].defaultSceneId,
});
export function materialLocation(
  id: MaterialId,
  kind: "material" | "activity",
  age?: AvailableAgeGroup,
  scene?: string,
): Location {
  const ages = Object.keys(rooms) as AvailableAgeGroup[];
  const contains = (candidate: AvailableAgeGroup) =>
    materialsForRoom(rooms[candidate]).some((m) => m.id === id);
  const targetAge =
    age && contains(age) ? age : (ages.find(contains) ?? "3-6y");
  const room = rooms[targetAge];
  return {
    kind,
    material: id,
    age: targetAge,
    scene: room.scenes.some((s) => s.id === scene)
      ? scene!
      : room.defaultSceneId,
  };
}
export function parseLocation(hash: string): Location {
  try {
    const url = new URL(
      hash.replace(/^#/, "") || "/",
      "https://classroom.invalid",
    );
    const parts = url.pathname.split("/").filter(Boolean);
    const requested = url.searchParams.get("age");
    const age =
      requested && Object.hasOwn(rooms, requested)
        ? (requested as AvailableAgeGroup)
        : undefined;
    if (parts[0] === "parents" && parts.length === 1)
      return {
        ...defaultLocation(),
        kind: "parents",
        ...(age ? { age, scene: rooms[age].defaultSceneId } : {}),
      };
    if (
      parts[0] === "room" &&
      Object.hasOwn(rooms, parts[1]) &&
      parts.length <= 3
    ) {
      const roomAge = parts[1] as AvailableAgeGroup,
        room = rooms[roomAge];
      return {
        kind: "room",
        age: roomAge,
        scene: room.scenes.some((s) => s.id === parts[2])
          ? parts[2]
          : room.defaultSceneId,
      };
    }
    if (
      (parts[0] === "material" || parts[0] === "activity") &&
      parts.length === 2 &&
      materials.some((m) => m.id === parts[1])
    ) {
      return materialLocation(
        parts[1] as MaterialId,
        parts[0],
        age,
        url.searchParams.get("scene") ?? undefined,
      );
    }
  } catch {
    /* Unknown or malformed links return to the public classroom. */
  }
  return defaultLocation();
}
export function locationHash(location: Location): string {
  if (location.kind === "room")
    return `#/room/${location.age}/${location.scene}`;
  if (location.kind === "parents") return `#/parents?age=${location.age}`;
  return `#/${location.kind}/${location.material}?age=${location.age}&scene=${location.scene}`;
}
