import { preferredView, rememberView, roomLink } from "./navigation/roomView";
import { isAgeGroup } from "./domain/material";

// Both entrances share the same quiet opening screen, including direct room links.
const params = new URLSearchParams(location.search);
const deepLink =
  params.has("place") ||
  params.has("demo") ||
  params.has("activity") ||
  params.has("section");
const immersive =
  document.body.hasAttribute("data-walkthrough") ||
  (!location.hash && (preferredView() === "immersive" || deepLink));
const opening = document.getElementById("opening")!;
const status = opening.querySelector('[role="status"]')!;
// Keep optional web fonts off the path to the first interactive frame.
function finishOpening() {
  if (!opening.isConnected) return;
  opening.remove();
  if (location.protocol === "file:") return;
  const fonts = document.createElement("link");
  fonts.rel = "stylesheet";
  fonts.href =
    "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;450;500;550;600;650;700&family=Libre+Caslon+Display&display=swap";
  fonts.media = "print";
  fonts.onload = () => {
    fonts.media = "all";
  };
  document.head.append(fonts);
}

if (immersive) {
  window.addEventListener("hashchange", () => {
    if (location.hash) location.reload();
  });
  const requested = params.get("age");
  const age = isAgeGroup(requested) ? requested : "3-6y";
  function offerAlternative(message: string) {
    status.textContent = message;
    if (opening.querySelector("a")) return;
    const link = document.createElement("a");
    link.href = roomLink(age);
    const requestedActivity = params.get("activity");
    if (requestedActivity) {
      // A slow 3D load should still take the visitor to the same material.
      void import("./content/materials")
        .then(({ rooms, materialsForRoom }) => {
          const material = materialsForRoom(rooms[age]).find(
            (m) => m.id === requestedActivity,
          );
          if (material) link.href = roomLink(age, material.id);
        })
        .catch(() => {
          /* The room link remains usable offline. */
        });
    }
    link.textContent = "Open the 2D classroom";
    link.onclick = () => rememberView("flat");
    opening.append(link);
  }
  const timer = window.setTimeout(
    () => offerAlternative("The 3D classroom is taking longer to open."),
    12000,
  );
  const ready = () => {
    clearTimeout(timer);
    finishOpening();
  };
  import("../walkthrough/main")
    .then(({ openSchool }) => openSchool(ready))
    .catch(() => {
      clearTimeout(timer);
      offerAlternative("The 3D classroom couldn’t open.");
    });
} else {
  window.addEventListener("hashchange", () => {
    if (!location.hash && (preferredView() === "immersive" || deepLink))
      location.reload();
  });
  import("./collection").then(finishOpening).catch(() => {
    status.textContent =
      "The classroom couldn’t open. Please reload this page.";
  });
}
