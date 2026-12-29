import { tours } from "../../src/content/en/tours";
import type { Destination } from "../school/layout";
import { viewpoints } from "./viewpoints";

// The room being explored is the bookmark. The route and the 3D tour
// share these destinations, including the hallway and the schoolyard.
export function stopHere({ place, age }: Destination) {
  return tours[0].route.find((id) => {
    const target = viewpoints[id].destination;
    return target.place === place && (place !== "room" || target.age === age);
  });
}

// Keep only tour options in this tab. The URL carries the actual place.
const key = "montessori:school-tour:v1";
export type TourBookmark = {
  walk: boolean;
  narrate: boolean;
  finished: boolean;
};
export function readTour(): TourBookmark | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (
      typeof saved?.walk === "boolean" &&
      typeof saved.narrate === "boolean" &&
      typeof saved.finished === "boolean"
    )
      return saved;
  } catch {
    // Access to tab storage is optional.
  }
  return null;
}
export function saveTour(bookmark: TourBookmark) {
  try {
    sessionStorage.setItem(key, JSON.stringify(bookmark));
  } catch {
    // The in-memory choice is still usable during this visit.
  }
}
