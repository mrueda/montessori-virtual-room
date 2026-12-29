import type { AgeGroupId, MaterialId } from "../domain/material";

export type RoomView = "immersive" | "flat";
export function preferredView(): RoomView {
  try {
    if (localStorage.getItem("room-view") === "flat") return "flat";
  } catch {
    // Browsing also works without storage.
  }
  return "immersive";
}

export function rememberView(view: RoomView) {
  try {
    localStorage.setItem("room-view", view);
  } catch {
    // Explicit links work even in private browsing.
  }
}

export function roomLink(age: AgeGroupId, activity?: MaterialId) {
  const page = activity ? `activity/${activity}?age=${age}` : `room/${age}`;
  return `${import.meta.env.BASE_URL}#/${page}`;
}

export function walkthroughLink(age: AgeGroupId, activity?: MaterialId) {
  const target = activity ? `activity=${activity}` : "resume=1";
  return `${import.meta.env.BASE_URL}walkthrough/?age=${age}&${target}`;
}
