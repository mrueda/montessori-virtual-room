import { useCallback, useEffect, useState } from "react";
import { defaultLocation, locationHash, parseLocation } from "./location";
import type { Location } from "./location";

const storageKey = "montessori:last-location:v1";
function initialLocation() {
  if (window.location.hash) return parseLocation(window.location.hash);
  try {
    return parseLocation(localStorage.getItem(storageKey) ?? "");
  } catch {
    return defaultLocation();
  }
}
export function useLocation() {
  const [location, setLocation] = useState(initialLocation);
  useEffect(() => {
    const hash = locationHash(location);
    if (window.location.hash !== hash)
      window.history.replaceState(null, "", hash);
    try {
      localStorage.setItem(storageKey, hash);
    } catch {
      /* Browsing also works without storage. */
    }
  }, [location]);
  useEffect(() => {
    const read = () => setLocation(parseLocation(window.location.hash));
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
    };
  }, []);
  const navigate = useCallback((next: Location, replace = false) => {
    const hash = locationHash(next);
    if (window.location.hash !== hash)
      window.history[replace ? "replaceState" : "pushState"](null, "", hash);
    setLocation(next);
  }, []);
  return [location, navigate] as const;
}
