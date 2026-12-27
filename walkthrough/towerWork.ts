import * as T from "three";
import { MAT, side, shelfSpot, looseSpot, type prepareRoom } from "./room";

type Step =
  | "bring"
  | "unroll"
  | "carry"
  | "build"
  | "take-down"
  | "return"
  | "roll"
  | "store";
export type Work = { step: Step; count: number; moving: boolean };
export const begin: Work = { step: "bring", count: 0, moving: false };
export function nextStep({ step, count }: Work): Work | null {
  const next = (step: Step, count = 0) => ({ step, count, moving: false });
  switch (step) {
    case "bring":
      return next("unroll");
    case "unroll":
      return next("carry");
    case "carry":
      return count === 9 ? next("build") : next(step, count + 1);
    case "build":
      return next("take-down");
    case "take-down":
      return count === 9 ? next("return") : next(step, count + 1);
    case "return":
      return count === 9 ? next("roll") : next(step, count + 1);
    case "roll":
      return next("store");
    case "store":
      return null;
  }
}
export function instruction({ step }: Work) {
  switch (step) {
    case "bring":
      return "Bring the mat";
    case "unroll":
      return "Unroll the mat";
    case "carry":
      return "Carry a cube to the mat";
    case "take-down":
      return "Lift the top cube";
    case "return":
      return "Return a cube to the stand";
    case "roll":
      return "Roll up the mat";
    case "store":
      return "Put the mat away";
    case "build":
      return "Build the tower";
  }
}
export function workMessage({ step }: Work) {
  switch (step) {
    case "bring":
      return "Drag or tap the rolled mat.";
    case "unroll":
      return "Unroll the mat to the right.";
    case "carry":
      return "Bring the cubes one at a time.";
    case "take-down":
      return "Dismantle the tower one cube at a time.";
    case "return":
      return "Rebuild the tower on its stand.";
    case "roll":
      return "Roll the mat from right to left.";
    case "store":
      return "Return the mat to the shelf.";
    case "build":
      return "Build the tower on the mat.";
  }
}
export function cubeToMove({ step, count }: Work) {
  if (step === "carry" || step === "take-down") return count + 1;
  if (step === "return") return 10 - count;
  return null;
}

type Room = Pick<ReturnType<typeof prepareRoom>, "rug" | "cubes" | "cloth">;
export function towerWork(scene: T.Scene, { rug, cubes, cloth }: Room) {
  const rolled = new T.Group();
  scene.add(rolled);
  const clothMat = new T.MeshLambertMaterial({ color: "#f0dfc0", map: cloth });
  const edging = new T.MeshLambertMaterial({ color: "#839682" });
  function wound(r: number, h: number, z: number, material: T.Material) {
    const part = new T.Mesh(new T.CylinderGeometry(r, r, h, 32), material);
    part.position.z = z;
    part.rotation.x = Math.PI / 2;
    part.receiveShadow = true;
    part.castShadow = true;
    rolled.add(part);
  }
  wound(0.111, 1.35, 0, clothMat);
  for (const s of [-1, 1]) {
    wound(0.113, 0.025, 0.594 * s, edging);
    wound(0.061, 0.007, 0.677 * s, edging);
    wound(0.042, 0.009, 0.68 * s, clothMat);
  }
  // Show the destination only while the material is in hand.
  const goal = new T.Mesh(
    new T.RingGeometry(0.78, 1, 48),
    new T.MeshBasicMaterial({
      color: "#3b694f",
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      depthTest: false,
    }),
  );
  goal.renderOrder = 5;
  scene.add(goal);

  const stand = new T.Vector3(-1.83, 0.112, -2.16);
  const floor = new T.Vector3(MAT.x - 1.06, 0.112, MAT.z);
  const edge = new T.Vector3(MAT.x + 1.06, MAT.y, MAT.z);
  const lift = new T.Vector3();
  const to = new T.Vector3();
  let active = begin;
  let start = 0,
    ms = 0,
    from = 0,
    end = 1;
  function reset() {
    goal.visible = false;
    rolled.visible = false;
    rug.scale.x = 1;
    rug.visible = true;
    ms = 0;
  }
  reset();
  function startWork() {
    reset();
    rug.visible = false;
    rolled.visible = true;
    rolled.scale.set(1, 1, 1);
    rolled.position.copy(stand);
    rolled.rotation.set(0, Math.PI / 2, 0);
    for (let i = 0; i < 10; i++) cubes[i].m.position.copy(shelfSpot(i + 1));
  }
  function target(status: Work) {
    const id = cubeToMove(status);
    if (id) return cubes[id - 1].m.position;
    if (status.step === "roll" && !rolled.visible) return edge;
    return rolled.position;
  }
  function hitMat(state: Work, ray: T.Raycaster) {
    if (cubeToMove(state)) return false;
    return (
      ray.intersectObject(state.step === "roll" ? rug : rolled, true).length > 0
    );
  }
  function beginPath(state: Work) {
    active = state;
    lift.copy(target(state));
    const id = cubeToMove(state);
    if (id) to.copy(state.step === "return" ? shelfSpot(id) : looseSpot(id));
    else if (state.step === "store") to.copy(stand);
    else if (state.step === "unroll") to.copy(edge);
    else to.copy(floor);
  }
  // Taps, keyboard activation and dragging all sample the same reversible
  // path. The height of the arc gives each cube room to clear its neighbour.
  function sample(p: number) {
    const { step } = active;
    const id = cubeToMove(active);
    if (step === "bring" || step === "store") {
      const f = step === "bring" ? p : 1 - p;
      rolled.visible = step !== "store" || p < 1;
      rolled.position.lerpVectors(stand, floor, f);
      rolled.position.y += Math.sin(Math.PI * f) * 0.28;
      rolled.rotation.y = ((1 - f) * Math.PI) / 2;
    } else if (step === "unroll" || step === "roll") {
      const f = step === "unroll" ? p : 1 - p;
      rug.scale.x = Math.max(0.001, f);
      rug.visible = f > 0;
      const radius = 0.03 + 0.081 * Math.sqrt(1 - f);
      rolled.visible = f < 1;
      rolled.position.set(floor.x + 2.12 * f, radius + 0.001, floor.z);
      rolled.scale.set(radius / 0.111, radius / 0.111, 1);
      rolled.rotation.z = -f * 25;
    } else if (id) {
      const item = cubes[id - 1].m;
      item.position.lerpVectors(
        lift,
        to,
        T.MathUtils.clamp((p - 0.08) / 0.84, 0, 1),
      );
      const clearance = Math.max(lift.y, to.y) + 0.095 + side(id) * 0.35;
      const highPoint = lift.y > to.y ? 0.2 : 0.8;
      const rise = T.MathUtils.smoothstep(p, 0, highPoint);
      const lower = T.MathUtils.smoothstep(p, highPoint, 1);
      item.position.y = T.MathUtils.lerp(
        T.MathUtils.lerp(lift.y, clearance, rise),
        to.y,
        lower,
      );
    }
  }
  function settle(progress: number, destination: 0 | 1, reduced: boolean) {
    goal.visible = false;
    from = progress;
    end = destination;
    start = performance.now();
    ms = reduced ? 0 : Math.abs(end - from) * (cubeToMove(active) ? 690 : 1040);
  }
  function play(state: Work, reduced: boolean) {
    beginPath(state);
    settle(0, 1, reduced);
  }
  function track(
    state: Work,
    camera: T.PerspectiveCamera,
    w: number,
    h: number,
  ) {
    beginPath(state);
    const a = lift.clone().project(camera),
      b = to.clone().project(camera);
    const x = ((b.x - a.x) * w) / 2,
      y = ((a.y - b.y) * h) / 2;
    const distance = Math.max(1, x * x + y * y);
    goal.position.copy(to);
    goal.quaternion.copy(camera.quaternion);
    const depth = -to.clone().applyMatrix4(camera.matrixWorldInverse).z;
    goal.scale.setScalar(
      (30 * depth * Math.tan((camera.fov * Math.PI) / 360)) / h,
    );
    goal.visible = true;
    let progress = 0;
    return {
      move(dx: number, dy: number) {
        // Ignore sideways drift, particularly on a small touch screen.
        progress = T.MathUtils.clamp((dx * x + dy * y) / distance, 0, 1);
        sample(progress);
      },
      release(reduced: boolean) {
        settle(progress, progress >= 0.5 ? 1 : 0, reduced);
      },
      cancel() {
        goal.visible = false;
        sample(0);
      },
    };
  }
  function draw(t: number) {
    const fraction = ms ? T.MathUtils.smoothstep(t - start, 0, ms) : 1;
    sample(T.MathUtils.lerp(from, end, fraction));
    if (fraction < 1) return "moving";
    return end === 1 ? "done" : "cancelled";
  }
  return { startWork, play, track, draw, target, hitMat, reset };
}
export type WorkDrag = ReturnType<ReturnType<typeof towerWork>["track"]>;
