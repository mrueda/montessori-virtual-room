import { preferredView, rememberView, roomLink } from "./navigation/roomView";
import { isAgeGroup } from "./domain/material";

// Both entrances share the same quiet opening screen, including direct room links.
const immersive =
  document.body.hasAttribute("data-walkthrough") ||
  (!location.hash &&
    (preferredView() === "immersive" ||
      new URLSearchParams(location.search).has("place")));
const opening = document.getElementById("opening")!;
const status = opening.querySelector('[role="status"]')!;
if (immersive) {
  window.addEventListener("hashchange", () => {
    if (location.hash) location.reload();
  });
  const requested = new URLSearchParams(location.search).get("age");
  const age = isAgeGroup(requested) ? requested : "3-6y";
  function offerAlternative(message: string) {
    status.textContent = message;
    if (opening.querySelector("a")) return;
    const link = document.createElement("a");
    link.href = roomLink(age, "flat");
    link.textContent = "Browse the classroom";
    link.onclick = () => rememberView("flat");
    opening.append(link);
  }
  const timer = window.setTimeout(
    () => offerAlternative("The 3D classroom is taking longer to open."),
    12000,
  );
  const ready = () => {
    clearTimeout(timer);
    opening.remove();
  };
  import("../walkthrough/main")
    .then(({ openSchool }) => openSchool(ready))
    .catch(() => {
      clearTimeout(timer);
      offerAlternative("The 3D classroom couldn’t open.");
    });
} else {
  window.addEventListener("hashchange", () => {
    if (
      !location.hash &&
      (preferredView() === "immersive" ||
        new URLSearchParams(location.search).has("place"))
    )
      location.reload();
  });
  import("./overview")
    .then(() => opening.remove())
    .catch(() => {
      status.textContent =
        "The classroom couldn’t open. Please reload this page.";
    });
}
