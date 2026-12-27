import { statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { rooms, materialsForRoom } from "../materials";
import { canStand, zone } from "../../../walkthrough/school/layout";
import { viewpoints } from "../../../walkthrough/tour/viewpoints";
import { isProject } from "./community";
import { stops, tours, tourStop } from "./tours";

describe("guided tours", () => {
  it("takes visitors through every room and out to the schoolyard", () => {
    const places = tours[0].route.map((id) => viewpoints[id].destination);
    expect(places[0].place).toBe("hallway");
    expect(places.at(-1)?.place).toBe("yard");
    expect(
      new Set(places.filter((p) => p.place === "room").map((p) => p.age)),
    ).toEqual(new Set(Object.keys(rooms)));
  });

  it("provides an accessible view and narrated caption at every stop", () => {
    const visits = new Set(tours.flatMap((tour) => tour.route));
    expect(visits).toEqual(new Set(Object.keys(stops)));
    for (const id of visits) {
      const {
        destination: { age, place },
        pose: { x, z, pitch, yaw },
      } = viewpoints[id];
      expect(canStand(place !== "room", [], x, z), id).toBe(true);
      if (place !== "room") expect(zone(z), id).toBe(place);
      expect(Number.isFinite(yaw) && pitch >= -1.13 && pitch <= 0.77, id).toBe(
        true,
      );
      const { caption, activity } = tourStop(id);
      expect(caption.trim().length, id).toBeGreaterThan(0);
      expect(
        statSync(resolve("public/audio/tours", id + ".mp3")).size,
      ).toBeGreaterThan(1000);
      if (activity) {
        if (isProject(activity.id)) {
          expect(age).toBe("12-18y");
          if (place === "yard") expect(activity.id).toBe("rainwater");
        } else {
          expect(place, id).toBe("room");
          expect(
            materialsForRoom(rooms[age]).map((material) => material.id),
            id,
          ).toContain(activity.id);
        }
      }
    }
  });
});
