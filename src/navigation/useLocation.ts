import { useCallback, useLayoutEffect, useState } from "react";
import { defaultLocation, locationHash, parseLocation } from "./location";
import type { Location } from "./location";

const storageKey = "montessori:last-location:v1";
function readLocation() {
  if (window.location.hash) return parseLocation(window.location.hash);
  try {
    return parseLocation(localStorage.getItem(storageKey) ?? "");
  } catch {
    return defaultLocation();
  }
}

function save(next: Location, replace: boolean) {
  const hash = locationHash(next);
  if (window.location.hash !== hash)
    window.history[replace ? "replaceState" : "pushState"](null, "", hash);
  try {
    localStorage.setItem(storageKey, hash);
  } catch {
    // Explicit links work even if storage is unavailable.
  }
}

export function useLocation() {
  const [location, setLocation] = useState(readLocation);
  const navigate = useCallback((next: Location, replace = false) => {
    save(next, replace);
    setLocation(next);
  }, []);

  useLayoutEffect(() => {
    // Listen before the first paint. Re-read the URL at mount so a link
    // followed during startup takes precedence over the initial render.
    const read = () => {
      const current = readLocation();
      save(current, true);
      setLocation((previous) =>
        locationHash(previous) === locationHash(current) ? previous : current,
      );
    };
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    read();
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
    };
  }, []);
  return [location, navigate] as const;
}
