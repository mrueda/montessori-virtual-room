import { materials, rooms, type AvailableAgeGroup } from "../content/materials";
import { ageGroups, isAgeGroup, type MaterialId } from "../domain/material";

export type Location =
  | { kind: "room" | "parents"; age: AvailableAgeGroup }
  | {
      kind: "material" | "activity";
      age: AvailableAgeGroup;
      material: MaterialId;
    };

export const defaultLocation = (): Location => ({ kind: "room", age: "3-6y" });

export function materialLocation(
  material: MaterialId,
  kind: "material" | "activity",
  age?: AvailableAgeGroup,
): Location {
  const contains = (candidate: AvailableAgeGroup) =>
    rooms[candidate].materials.includes(material);
  return {
    kind,
    material,
    age: age && contains(age) ? age : (ageGroups.find(contains) ?? "3-6y"),
  };
}

export function parseLocation(hash: string): Location {
  try {
    const url = new URL(hash.replace(/^#/, ""), "https://classroom.invalid");
    const parts = url.pathname.split("/").filter(Boolean);
    const requested = url.searchParams.get("age");
    const age = isAgeGroup(requested) ? requested : undefined;
    if (parts[0] === "parents" && parts.length === 1)
      return { kind: "parents", age: age ?? "3-6y" };
    if (parts[0] === "room" && isAgeGroup(parts[1]) && parts.length === 2)
      return { kind: "room", age: parts[1] };
    if (
      (parts[0] === "material" || parts[0] === "activity") &&
      parts.length === 2
    ) {
      const match = materials.find((m) => m.id === parts[1]);
      if (match) return materialLocation(match.id, parts[0], age);
    }
  } catch {
    // Malformed links fall back to the public shelf.
  }
  return defaultLocation();
}

export function locationHash(location: Location): string {
  if ("material" in location)
    return `#/${location.kind}/${location.material}?age=${location.age}`;
  return location.kind === "room"
    ? `#/room/${location.age}`
    : `#/parents?age=${location.age}`;
}
