import type { AgeGroupId } from "../domain/material";

export type RoomView = "immersive" | "overview" | "flat";
export function preferredView(): RoomView {
  try {
    const view = localStorage.getItem("room-view");
    if (view === "flat" || view === "overview") return view;
  } catch {
    /* Storage is optional. */
  }
  return "immersive";
}
export function rememberView(view: RoomView) {
  try {
    localStorage.setItem("room-view", view);
  } catch {
    /* Private browsing. */
  }
}

// Explicit links must still work when browser storage is blocked.
export function roomLink(age: AgeGroupId, view: "flat" | "overview") {
  return `${import.meta.env.BASE_URL}#/room/${age}?view=${view}`;
}

export function startFlat() {
  const hint = new URLSearchParams(location.hash.split("?")[1]).get("view");
  if (hint === "flat" || hint === "overview") return hint === "flat";
  return preferredView() === "flat";
}

export function walkthroughLink(age: AgeGroupId) {
  return `${import.meta.env.BASE_URL}walkthrough/?age=${age}`;
}
