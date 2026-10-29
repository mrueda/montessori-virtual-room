import { describe, expect, it } from "vitest";
import {
  defaultLocation,
  locationHash,
  materialLocation,
  parseLocation,
} from "./location";
describe("portable classroom links", () => {
  it("round trips the selected room, material and activity", () => {
    for (const kind of ["material", "activity"] as const) {
      const location = materialLocation("metal-insets", kind, "3-6y", "art");
      expect(parseLocation(locationHash(location))).toEqual(location);
    }
    expect(parseLocation("#/room/18m-3y/toddler-overview").age).toBe("18m-3y");
    expect(parseLocation("#/parents").kind).toBe("parents");
  });
  it("selects a room containing a directly shared material", () => {
    expect(parseLocation("#/activity/checkerboard").age).toBe("6-9y");
    expect(parseLocation("#/material/pink-tower?age=0-18m").age).toBe("3-6y");
  });
  it("rejects withdrawn material, malformed and unknown destinations", () => {
    for (const hash of [
      "#/activity/sandpaper-letters",
      "#/material/line-design",
      "#/room/bad",
      "#/activity/unknown",
      "#//[",
      "#/activity/pink-tower/extra",
    ])
      expect(parseLocation(hash)).toEqual(defaultLocation());
    expect(parseLocation("#/room/3-6y/unknown").scene).toBe(
      defaultLocation().scene,
    );
  });
});
