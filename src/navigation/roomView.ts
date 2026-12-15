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
