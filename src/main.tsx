import { preferredView } from "./navigation/roomView";

// The overview and full-screen room have separate style sheets and renderers.
// Load only the requested one, including when opening a bookmarked lesson.
const immersive = !location.hash && preferredView() === "immersive";
const opening = document.getElementById("opening");
if (immersive) {
  window.addEventListener("hashchange", () => {
    if (location.hash) location.reload();
  });
  import("../walkthrough/main").catch(() => {
    const status = opening?.querySelector('[role="status"]');
    if (status) status.textContent = "The 3D room couldn’t load.";
  });
} else {
  window.addEventListener("hashchange", () => {
    if (!location.hash && preferredView() === "immersive") location.reload();
  });
  opening?.remove();
  void import("./overview");
}
