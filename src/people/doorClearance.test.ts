import { Line3, Ray, Vector3 } from "three";
import { expect, test } from "vitest";
import {
  classroomExit,
  classroomThreshold,
} from "../../walkthrough/school/layout";
import { itinerary, routeMotion } from "../../walkthrough/tour/route";

// Project the full open leaf and the two brass handles onto the floor.
// The closest point on a camera ray can be beyond Clara, so stop at her.
function viewGap(eye: Vector3, actor: Vector3, edge: Line3) {
  const ray = new Ray(eye, actor.clone().sub(eye).normalize());
  const closest = new Vector3();
  const d2 = ray.distanceSqToSegment(edge.start, edge.end, closest);
  return eye.distanceToSquared(closest) <= eye.distanceToSquared(actor)
    ? Math.sqrt(d2)
    : edge.closestPointToPoint(actor, true, closest).distanceTo(actor);
}

for (const [stop, previous, next] of [
  ["shapes", "nido", "cubes"],
  ["coasts", "cubes", "halves"],
] as const) {
  test(
    stop + " · Clara and the camera clear the open door in both directions",
    () => {
      const visit = itinerary(stop, previous, false, false).at(-1)!;
      const [exit] = itinerary(next, stop, false, false);
      const { x } = classroomExit(visit.destination.age);
      const hinge = new Vector3(x - 0.74, 0, classroomThreshold - 0.1);
      const along = new Vector3(Math.cos(1.48), 0, -Math.sin(1.48));
      const across = new Vector3(-along.z, 0, along.x);
      const point = (d: number, w = 0) =>
        hinge.clone().addScaledVector(along, d).addScaledVector(across, w);
      const panel = new Line3(hinge, point(1.48));
      const handles = new Line3(point(1.23, -0.21), point(1.23, 0.21));
      for (const leg of [visit, exit]) {
        const walk = routeMotion(leg);
        let clearance = Infinity,
          sightline = Infinity;
        for (let frame = 0; frame <= 240; frame++) {
          const { x, z, pose } = walk.sample((walk.duration * frame) / 240);
          const actor = new Vector3(x, 0, z);
          const eye = new Vector3(pose.x, 0, pose.z);
          for (const edge of [panel, handles]) {
            const gap = edge === panel ? 0.09 : 0.04;
            const nearest = edge.closestPointToPoint(
              actor,
              true,
              new Vector3(),
            );
            clearance = Math.min(clearance, nearest.distanceTo(actor) - gap);
            sightline = Math.min(sightline, viewGap(eye, actor, edge) - gap);
          }
        }
        expect(clearance).toBeGreaterThan(0.35);
        expect(sightline).toBeGreaterThan(0.22);
      }
    },
  );
}
