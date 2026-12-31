import { upperHall } from "./school/layout";
import { onArtsWing, stairHeight, stairZ, studios } from "./school/artsWing";
import { served, settings, finished } from "./school/kitchen";
import { isProject } from "../src/content/en/community";
import { actors } from "./people/cast";
import { workHand, type Touch } from "./people/workHand";
import {
  guideSpot,
  mountGuide,
  staffSpots,
  type StaffId,
} from "./school/guide";
import { entranceLeg, escort, welcomeWalk } from "./tour/escort";
import type { Leg } from "./tour/route";
import { speechCues } from "./people/speech";
import {
  presentationFor,
  roomLessons,
  roomPresenter,
  type PresentationId,
} from "../src/content/en/presentations";
import type { PresentationScene } from "./people/presentationScene";
import { createBench, type BenchStatus } from "./bench";
import {
  towerWork,
  begin,
  nextStep,
  cubeToMove,
  type Work,
  type WorkDrag,
} from "./towerWork";
import type { PlayDoor } from "./school/doorSound";
import { passages } from "./school/passage";
import { rabbitView, type RabbitCare } from "./school/rabbits";
import { plantingView } from "./school/planting";
import type { Plot } from "../src/activities/garden/model";
import { irrigationView } from "./school/irrigation";
import type { Weather } from "./school/atmosphere";
import { prepareCampus } from "./school/campus";
import type { SchoolRenderer } from "./school/renderer";
import {
  arrival,
  canStand,
  doorAhead,
  zone,
  type Destination,
  type Pose,
} from "./school/layout";
import { createTable, tabletop, isTableId, type TableStatus } from "./table";
import * as T from "three";
import {
  initialState,
  isComplete,
  reduce,
} from "../src/activities/pink-tower/model";
import { materialSession } from "../src/activities/shared/materialSession";
import type { TowerState } from "../src/activities/pink-tower/model";
import type { PointId } from "./architecture";
import type { AgeGroupId, MaterialId } from "../src/domain/material";
import { prepareRoom, looseSpot, shelfSpot, side, MAT, LANDING } from "./room";

export type View =
  | "room"
  | "shelf"
  | "mat"
  | "table"
  | "bench"
  | "irrigation"
  | "rabbits"
  | "planting"
  | "prepare";
type Marker =
  | "arts-stair"
  | "green-bench"
  | "kitchen-door"
  | "salad"
  | PointId
  | number
  | "place"
  | "carry";
export type Snapshot = {
  inKitchen?: boolean;
  arts?: boolean;
  greenhouse?: boolean;
  meal?: number;
  bench: BenchStatus | null;
  table: TableStatus | null;
  view: View;
  state: TowerState;
  inspecting: MaterialId | null;
  checking: boolean;
  demo: boolean;
  sound: boolean;
  cycle: Work | null;
};
type Player = { eye: T.Vector3; yaw: number; pitch: number };
type Flight = {
  from: Player;
  to: Player;
  start: number;
  ms: number;
  door?: "front-door" | "front-exit";
};
type Drag = {
  transfer?: WorkDrag;
  pointer: number;
  x: number;
  y: number;
  moved: boolean;
  cube: number | null;
  top: boolean;
};
const clamp = T.MathUtils.clamp;
const smooth = (t: number) => t * t * (3 - 2 * t);
const V = T.Vector3;
const initialCamera = (age: AgeGroupId): Player => ({
  eye:
    age === "3-6y"
      ? new V(-0.02, 1.22, 2.79)
      : new V(0, age === "0-18m" ? 1.13 : age === "18m-3y" ? 1.24 : 1.67, 3.54),
  yaw: age === "3-6y" ? -0.094 : age === "0-18m" ? -0.18 : 0,
  pitch: age === "3-6y" ? -0.144 : -0.2,
});
function facing(eye: T.Vector3, point: T.Vector3): Player {
  const d = point.clone().sub(eye);
  return {
    eye,
    yaw: Math.atan2(d.x, -d.z),
    pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)),
  };
}
function copy(p: Player) {
  return { ...p, eye: p.eye.clone() };
}
function arc(start: number, end: number) {
  return Math.atan2(Math.sin(end - start), Math.cos(end - start));
}
function destination(state: TowerState) {
  const spot = LANDING.clone();
  for (const { size } of state.stack) spot.y += side(size);
  return spot;
}
export function enterRoom(
  school: SchoolRenderer,
  overlay: HTMLElement,
  notify: (s: Snapshot) => void,
  onFirstFrame: () => void,
  destinationAtEntry: Destination,
  pose: Pose | undefined,
  onPlace: (id: PointId) => void,
  onCrossing: (place: "hallway" | "yard") => void,
) {
  const { renderer, finishes } = school;
  const canvas = renderer.domElement;
  const { age, place: entry } = destinationAtEntry;
  const campus = entry !== "room";
  const approach = entry === "entrance";
  let location = entry;
  const starting = () =>
    location === "room" ? initialCamera(age) : at(arrival(location));
  function at(p: Pose): Player {
    return {
      eye: new V(
        p.x,
        campus
          ? 1.54 + (approach ? 0 : p.upper ? 4 : stairHeight(p.x, p.z))
          : initialCamera(age).eye.y,
        p.z,
      ),
      yaw: p.yaw,
      pitch: p.pitch,
    };
  }
  // Reattaching an already loaded Clara can request a draw immediately.
  // Initialise the frame handle before any scene or host is mounted.
  let disposed = false;
  let raf = 0;
  renderer.shadowMap.needsUpdate = true;
  const camera = new T.PerspectiveCamera(
    54,
    1,
    campus ? 0.04 : 0.012,
    campus ? 90 : 36,
  );
  const scene = new T.Scene();
  const classroom = campus ? null : prepareRoom(scene, age, redraw, finishes);
  const environment =
    classroom ??
    prepareCampus(scene, finishes, redraw, approach, school.hostGuide);
  function footfall() {
    if (school.sound) school.audio?.step();
  }
  const doorSound: PlayDoor = (...args) => {
    if (school.sound && !document.hidden) school.audio?.door(...args);
  };
  let welcome = welcomeWalk(footfall);
  if (approach) {
    school.attachHost(scene, redraw);
    if (school.hostGuide.ready)
      school.hostGuide.lead(
        guideSpot.x,
        guideSpot.y,
        guideSpot.z,
        guideSpot.yaw,
        0,
        0,
      );
  }
  const actor = actors[roomPresenter(age)];
  const staff =
    "staff" in environment
      ? environment.staff
      : [
          mountGuide(scene, redraw, true, "guide", {
            ...environment.host,
            actor,
          }),
          ...(age === "12-18y"
            ? [mountGuide(scene, redraw, false, "luca")]
            : []),
        ];
  const hand = workHand(scene, redraw);
  let meeting: StaffId | null = null;
  let greeting: HTMLAudioElement | null = null;
  let guideTimer = 0;
  const face = new V();
  let tourGuide: ReturnType<typeof escort> | undefined;
  let awayFromWalk = false;
  let presenter: PresentationScene | undefined;
  let preparing: Promise<PresentationScene | undefined> | undefined;
  let hostRequest: AbortController | undefined;

  async function loadLesson(id: PresentationId, signal: AbortSignal) {
    const { presentationScene } = await import("./people/presentationScene");
    if (disposed || signal.aborted) return;
    return presentationScene(id, age, scene, desk, wood, redraw, signal);
  }
  // The host and the materials stay mounted through arrival, close-up
  // and departure. Hiding them for practice keeps the visitor's work separate.
  function preparePresenter() {
    if (preparing) return preparing;
    const request = new AbortController();
    hostRequest = request;
    preparing = loadLesson(roomLessons[age], request.signal)
      .then((lesson) => {
        if (request.signal.aborted || !lesson) return;
        presenter = lesson;
        lesson.setVisible(!awayFromWalk);
        cubes.forEach(({ m }) => (m.visible = awayFromWalk));
        redraw();
        return lesson;
      })
      .catch(() => {
        // The captioned tour still works if the guide model is unavailable.
        // Opening the lesson offers a fresh attempt.
        if (!request.signal.aborted) preparing = undefined;
        return undefined;
      });
    return preparing;
  }
  function releasePresenter() {
    hostRequest?.abort();
    hostRequest = undefined;
    presenter = undefined;
    preparing = undefined;
    awayFromWalk = false;
    cubes.forEach(({ m }) => (m.visible = true));
  }
  function pauseWalk(away: boolean) {
    if (!tourGuide || away === awayFromWalk) return;
    awayFromWalk = away;
    school.hostGuide.visible(!away);
    presenter?.setVisible(!away);
    cubes.forEach(({ m }) => (m.visible = away));
    if (!away) flight = null;
    redraw();
  }
  function endWalk() {
    if (!tourGuide) return;
    releasePresenter();
    tourGuide.dispose();
    tourGuide = undefined;
    if (approach) {
      if (player.eye.z < 8.5) return "hallway";
      welcome = welcomeWalk(footfall);
      school.hostGuide.lead(
        guideSpot.x,
        guideSpot.y,
        guideSpot.z,
        guideSpot.yaw,
        0,
        0,
      );
      environment.locateHost(guideSpot);
    } else {
      school.hostGuide.visible(false);
    }
    // The tour can be stopped on a staircase or in a host's spot. The
    // lower landing has the same X/Z coordinates as the room above it.
    if (
      player.eye.y < 0 ||
      !canStand(entry, obstacles, player.eye.x, player.eye.z, age)
    )
      player = starting();
    player.eye.y = starting().eye.y;
    if (campus && !approach) location = zone(player.eye.z, player.eye.x);
    savedRoom = copy(player);
    redraw();
    return location;
  }
  let presentation: PresentationScene | undefined;
  function stopLesson() {
    if (presentation) {
      if (presentation === presenter) presentation.setVisible(!awayFromWalk);
      else presentation.dispose();
      cubes.forEach(({ m }) => (m.visible = !presenter || awayFromWalk));
      if (presentation.onMat && classroom) {
        classroom.baseRing.visible =
          snapshot.view === "mat" && !work.stack.length;
        cubes.forEach((_, i) => groundShadow(i));
        renderer.shadowMap.needsUpdate = true;
      }
    }
    presentation = undefined;
    camera.clearViewOffset();
    camera.zoom = 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    redraw();
  }
  const atmosphere =
    "atmosphere" in environment ? environment.atmosphere : null;
  let breezeTimer = 0;
  const { hits, obstacles } = environment;
  const irrigation =
    "irrigation" in environment ? environment.irrigation : null;
  const unsubscribe = irrigation?.subscribe(redraw);
  const through = school.arrivalDoor;
  school.arrivalDoor = undefined;
  const passage = passages(
    hits,
    canvas,
    (id, animated) => {
      if (animated)
        school.arrivalDoor =
          id === "upper-link"
            ? id
            : id === "front-door"
              ? "front-exit"
              : id === "front-exit"
                ? "front-door"
                : id === "exit"
                  ? age
                  : "exit";
      onPlace(id);
    },
    doorSound,
  );
  if (through) passage.closeBehind(through);
  const house = "house" in environment ? environment.house : null;
  const food = "food" in environment ? environment.food : null;
  const rabbits = "rabbits" in environment ? environment.rabbits : null;
  // Keep the animals' own time. Resuming the tab, looking back at the run
  // or pressing play should continue a hop from the same point in its arc.
  let gateView = false;
  let rabbitTime = 0;
  let rabbitFrame: number | undefined;
  let rabbitMotion: boolean | undefined;
  const bed = "gardenBed" in environment ? environment.gardenBed : null;
  function outdoorView(view: View) {
    if (view === "rabbits") {
      const pose = rabbitView(w, h, gateView);
      const visitor = at(pose);
      visitor.eye.y = pose.eyeHeight;
      return visitor;
    }
    const { eye, target } =
      view === "planting" ? plantingView(w, h) : irrigationView(w, h);
    return facing(eye, target);
  }
  const cubes = classroom?.cubes ?? [];
  const preparation =
    classroom && cubes.length ? towerWork(scene, classroom) : null;
  const { wood, cloth } = finishes;
  const ray = new T.Raycaster();
  const floor = new T.Plane(new V(0, 1, 0), 0);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const keys = new Set<string>();
  const tapDuration = 0.105;
  let tapRemaining = 0;
  // Only the on-screen step buttons queue timed movement.
  const taps = new Map<string, number>();
  const hitMap = new Map<Marker, T.Vector3>();
  const els = new Map<Marker, HTMLElement>();
  overlay.querySelectorAll<HTMLElement>("[data-anchor]").forEach((el) => {
    const id = el.dataset.anchor!;
    els.set(Number(id) || (id as Marker), el);
  });
  let snapshot: Snapshot = {
    bench: null,
    table: null,
    view: "room",
    inspecting: null,
    state: initialState(),
    demo: false,
    checking: false,
    sound: school.sound,
    cycle: null,
  };
  const tower = materialSession("pink-tower", { initialState, isComplete });
  let work = snapshot.state;
  let player =
    pose && canStand(entry, obstacles, pose.x, pose.z, age, pose.upper)
      ? at(pose)
      : starting();
  let savedRoom = copy(player);
  let w = 1,
    h = 1,
    previous = 0;
  let flight: Flight | null = null,
    drag: Drag | null = null;
  let parked = false;
  let firstFrame = true,
    pendingShadows = false;
  let readyFrame = 0;
  let fence: WebGLSync | null = null;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  function waitForFrame() {
    if (
      fence &&
      gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED &&
      !gl.isContextLost()
    ) {
      readyFrame = requestAnimationFrame(waitForFrame);
      return;
    }
    if (fence) gl.deleteSync(fence);
    fence = null;
    if (through) redraw();
    onFirstFrame();
  }
  let stepDistance = 0;
  let demoStep = 0,
    demoAt = 0,
    azimuth = 0;
  let appearance: {
    start: number;
    duration: number;
    from: T.Vector3[];
    to: T.Vector3[];
    spread: boolean;
  } | null = null;
  const walking = new V();
  let walkTarget: T.Vector3 | null = null;

  function set(update: Partial<Snapshot>) {
    snapshot = { ...snapshot, ...update };
    notify(snapshot);
    redraw();
  }
  function sound(size: number) {
    const audio = school.audio;
    if (!snapshot.sound || !audio) return;
    if (snapshot.table?.id === "dressing-frame") audio.fabric();
    else audio.wood(size);
  }
  function toggleSound() {
    set({ sound: school.toggleSound() });
    sound(6);
  }
  function redraw() {
    if (!disposed && !raf) raf = requestAnimationFrame(draw);
  }
  const table = createTable(
    scene,
    campus ? null : age,
    overlay,
    wood,
    cloth,
    reduced,
    (status) => {
      renderer.shadowMap.needsUpdate = true;
      set({ table: status });
    },
    sound,
  );
  const desk =
    age === "12-18y"
      ? new V(2, 0.92, 1.65)
      : age === "6-9y" || age === "9-12y"
        ? new V(-2.44, 0.8, 2.1)
        : tabletop;
  const bench = createBench(scene, overlay, desk, reduced, redraw, (status) => {
    set({ bench: status });
  });
  function benchPose() {
    const aspect = w / h,
      span = 2 * Math.tan((camera.fov * Math.PI) / 360);
    const height = Math.max(
      0.96,
      1.11 / aspect,
      (0.64 * h) / Math.max(170, h - 258),
    );
    const d = height / span,
      center = desk
        .clone()
        .add(new V(0, 0.045, Math.min(0.18, (55 * height) / h)));
    return facing(center.clone().add(new V(0, d * 0.973, d * 0.23)), center);
  }
  function tablePose() {
    const id = snapshot.table?.id ?? snapshot.inspecting;
    if (id === "pouring") {
      const d = Math.max(1.02, (0.87 * h) / w / (w < h ? 1.25 : 1.02));
      const center = tabletop.clone().add(new V(0, 0.154, 0.03));
      return facing(center.clone().add(new V(0, d * 0.63, d * 0.777)), center);
    }
    if (id === "dressing-frame") {
      const d = Math.max(1.04, (1.16 * h) / w / (w < h ? 1.25 : 1.02));
      const center = tabletop.clone().add(new V(0, 0.05, 0.058));
      return facing(center.clone().add(new V(0, d * 0.974, d * 0.23)), center);
    }
    const d = Math.max(1.02, (1.22 * h) / w / (w < h ? 1.25 : 1.02));
    const center = tabletop.clone().add(new V(0, 0.045, 0.035));
    return facing(center.clone().add(new V(0, d * 0.91, d * 0.415)), center);
  }
  function preparationPose() {
    // Keep both mat edges within reach on phones. Back away from the work
    // instead of raising the camera above the ceiling on narrow screens.
    const center = new V(-0.65, 0.24, -1.02);
    const distance = Math.max(4.08, (2.52 * h) / w);
    const retreat = Math.min(5.28, Math.sqrt(distance ** 2 - 2.85 ** 2));
    return facing(center.clone().add(new V(0, 2.85, retreat)), center);
  }
  function matPose() {
    const aspect = w / h;
    const center = MAT.clone().add(new V(-0.036, 0.245, -0.045));
    const dist = Math.max(1.43, (w < h ? 0.98 : 1.21) / aspect);
    return facing(
      center
        .clone()
        .add(
          new V(
            Math.sin(azimuth) * dist * 0.793,
            dist * 0.609,
            Math.cos(azimuth) * dist * 0.793,
          ),
        ),
      center,
    );
  }
  function shelfPose() {
    const narrow = w < 960 && h > 560;
    const eye = new V(-0.342, 1.05, -0.98);
    const target = new V(-0.72, narrow ? 0.518 : 0.744, -2.58);
    return facing(eye, target);
  }
  function clearPath(to: Player) {
    const from = player.eye;
    const steps = Math.ceil(from.distanceTo(to.eye) / 0.15);
    for (let i = 1; i < steps; i++) {
      const p = from.clone().lerp(to.eye, i / steps);
      if (!canStand(entry, obstacles, p.x, p.z, age)) return false;
    }
    return true;
  }
  function fly(to: Player, ms = 900) {
    clearMovement();
    if (!ms || reduced.matches) {
      player = to;
      flight = null;
    } else flight = { from: copy(player), to, start: performance.now(), ms };
    redraw();
  }
  function spots(state: TowerState, onMat: boolean) {
    const positions = cubes.map((_, index) =>
      onMat ? looseSpot(index + 1) : shelfSpot(index + 1),
    );
    let y = LANDING.y;
    if (onMat) {
      for (const { size, offset } of state.stack) {
        positions[size - 1] = new V(
          LANDING.x + offset * 0.00072,
          y + side(size) / 2,
          LANDING.z,
        );
        y += side(size);
      }
      if (state.selected) positions[state.selected - 1].y += 0.071;
    }
    return positions;
  }
  function animate(spread = false) {
    const onMat = snapshot.view === "mat";
    const to = spots(work, onMat);
    appearance = {
      from: cubes.map(({ m }) => m.position.clone()),
      to,
      start: performance.now(),
      duration: reduced.matches ? 0 : spread ? 940 : snapshot.demo ? 540 : 390,
      spread,
    };
    if (classroom) classroom.baseRing.visible = onMat && !work.stack.length;
    renderer.shadowMap.needsUpdate = true;
    redraw();
  }
  function groundShadow(index: number) {
    const { m, drop } = cubes[index];
    const clearance = Math.max(0, m.position.y - side(index + 1) / 2 - MAT.y);
    drop.visible =
      m.visible &&
      (snapshot.view === "mat" ||
        (snapshot.view === "prepare" && m.position.z > -1.2)) &&
      clearance < 0.32;
    if (!drop.visible) return;
    drop.position.set(m.position.x, MAT.y + 0.0005, m.position.z);
    drop.scale.setScalar(1 + clearance * 2);
    drop.material.opacity = 0.64 * Math.exp(-clearance * 10);
  }
  function updateCubes(t: number) {
    if (!appearance) return false;
    const { from, to, start, duration, spread } = appearance;
    const progress = duration ? clamp((t - start) / duration, 0, 1) : 1;
    cubes.forEach(({ m }, i) => {
      const delay = spread ? (snapshot.view === "mat" ? i : 9 - i) * 0.043 : 0;
      const p = spread
        ? smooth(clamp((progress - delay) / 0.61, 0, 1))
        : smooth(progress);
      m.position.lerpVectors(from[i], to[i], p);
      const length = from[i].distanceTo(to[i]);
      if (spread) m.position.y += Math.sin(Math.PI * p) * 0.27;
      else if (
        length > 0.086 &&
        Math.hypot(to[i].x - from[i].x, to[i].z - from[i].z) > 0.04
      ) {
        // Keep the cube above the top edge until it is centered.
        const lift = Math.max(from[i].y, to[i].y) + 0.075;
        const carry = smooth(clamp((p - 0.18) / 0.62, 0, 1));
        m.position.lerpVectors(from[i], to[i], carry);
        m.position.y =
          p < 0.28
            ? T.MathUtils.lerp(from[i].y, lift, smooth(p / 0.28))
            : T.MathUtils.lerp(
                lift,
                to[i].y,
                smooth(clamp((p - 0.76) / 0.24, 0, 1)),
              );
      }
      groundShadow(i);
    });
    renderer.shadowMap.needsUpdate = true;
    if (progress === 1) appearance = null;
    return !!appearance;
  }
  function prepare(putAway = false) {
    if (!preparation) return;
    drag = null;
    appearance = null;
    work = initialState();
    tower.write(work);
    if (!putAway) preparation.startWork();
    else {
      const current = spots(snapshot.state, true);
      cubes.forEach(({ m }, i) => m.position.copy(current[i]));
    }
    const cycle = putAway && snapshot.cycle ? nextStep(snapshot.cycle) : begin;
    set({ view: "prepare", state: work, cycle, checking: false, demo: false });
    fly(preparationPose());
    renderer.shadowMap.needsUpdate = true;
  }
  function carry() {
    const cycle = snapshot.cycle;
    if (
      parked ||
      !cycle ||
      !preparation ||
      cycle.moving ||
      drag ||
      snapshot.view !== "prepare"
    )
      return;
    if (flight) {
      player = flight.to;
      flight = null;
    }
    preparation.play(cycle, reduced.matches);
    set({ cycle: { ...cycle, moving: true } });
  }
  function updateWork(t: number) {
    const cycle = snapshot.cycle;
    if (!preparation || !cycle?.moving || snapshot.view !== "prepare")
      return false;
    const result = preparation.draw(t);
    cubes.forEach((_, i) => groundShadow(i));
    if (result === "moving") return true;
    renderer.shadowMap.needsUpdate = true;
    if (result === "cancelled") {
      set({ cycle: { ...cycle, moving: false } });
      return false;
    }
    const size = cubeToMove(cycle);
    if (size) sound(size);
    else if (snapshot.sound) school.audio?.fabric();
    const next = nextStep(cycle);
    if (!next) go("room");
    else if (next.step === "build") {
      set({ view: "mat", cycle: next });
      if (classroom) classroom.baseRing.visible = true;
      fly(matPose());
    } else set({ cycle: next });
    return false;
  }

  function benchCamera() {
    const stacked = w <= h || w <= 680;
    const distance = stacked
      ? Math.max(1.55, (1.22 * h) / w)
      : Math.max(1.54, (2.52 * h) / (w - Math.min(380, w * 0.44)));
    const shift = stacked ? 0 : (distance * 0.52 * Math.min(410, w * 0.46)) / h;
    return facing(
      new V(shift, 1.68, -32.02 + Math.min(3.15, distance)),
      new V(shift, stacked ? -0.07 : 1.32, -32.02),
    );
  }
  function greenhouseCare(open: boolean) {
    if (!house) return;
    const to = at({ x: 0, z: -29.27, yaw: 0, pitch: -0.12 });
    fly(open ? benchCamera() : to, 0);
    set({ greenhouse: open });
  }
  function kitchenDoor() {
    if (!food) return;
    const inside = snapshot.inKitchen;
    player = at({
      x: 15,
      z: inside ? -7.24 : -11.35,
      yaw: inside ? 0 : Math.PI,
      pitch: -0.12,
    });
    fly(
      at({
        x: 15,
        z: inside ? -11.35 : -6.94,
        yaw: inside ? 0 : Math.PI + 0.85,
        pitch: -0.21,
      }),
      1200,
    );
  }
  let mealReturn: Player;
  let mealStep = 0;
  function mealPose(step: number) {
    const ratio = Math.max(1, h / w);
    if (step < 2)
      return facing(
        new V(15, 1.56 + ratio * 0.39, -15.86 + 1.6 * ratio),
        new V(15, 0.49, -15.86),
      );
    if (step < served) {
      const x = step < 4 ? 12.23 : 13.63;
      return facing(
        new V(x, 1.51 + 0.24 * ratio, -5.78 + 0.98 * ratio),
        new V(x, 1.035, -5.78),
      );
    }
    const x =
      step === finished
        ? -8.7
        : step < served + settings.length
          ? -7.58
          : -9.82;
    if (step === finished)
      return facing(new V(-8.7, 1.78, -10.03), new V(-8.7, 0.83, -12));
    return facing(
      new V(x, 1.24 + 0.14 * (ratio - 1), -11.35 + 0.19 * (ratio - 1)),
      new V(x, 0.845, -11.99),
    );
  }
  function meal(command: "start" | "next" | "close" | "again") {
    if (!food) return;
    if (command === "close") {
      fly(
        mealStep >= served
          ? at({ x: -5.91, z: -12, yaw: -Math.PI / 2, pitch: -0.25 })
          : mealReturn,
        0,
      );
      set({ meal: undefined });
      return;
    }
    if (snapshot.meal === undefined) mealReturn = copy(player);
    if (command === "next") mealStep = Math.min(finished, mealStep + 1);
    else if (command === "again" || mealStep === finished) mealStep = 0;
    food.show(mealStep);
    renderer.shadowMap.needsUpdate = true;
    fly(
      mealPose(mealStep),
      command === "next" && [4, 13, 18].includes(mealStep) ? 650 : 0,
    );
    set({ meal: mealStep });
  }
  function go(view: View) {
    if (snapshot.cycle) {
      preparation?.reset();
      if (snapshot.view === "prepare") {
        cubes.forEach(({ m, drop }, i) => {
          m.position.copy(shelfSpot(i + 1));
          drop.visible = false;
        });
        renderer.shadowMap.needsUpdate = true;
      }
    }
    if (snapshot.view === "mat") tower.flush();
    if (snapshot.view === "table") table.leave();
    if (snapshot.view === "bench") bench.leave();
    // A guide can invite the visitor straight to the bench while the
    // camera is returning from a conversation. Keep the original viewpoint.
    if (snapshot.view === "room" && view !== "room")
      savedRoom = copy(flight?.to ?? player);
    const moveCubes = (snapshot.view === "mat") !== (view === "mat");
    drag = null;
    work =
      view === "mat" ? tower.read() : { ...snapshot.state, selected: null };
    azimuth = 0;
    if (view === "irrigation" || view === "rabbits" || view === "planting") {
      const to = outdoorView(view);
      fly(to, player.eye.distanceTo(to.eye) > 11 || !clearPath(to) ? 0 : 900);
    }
    if (view === "table") fly(tablePose());
    if (view === "bench") {
      const target = benchPose();
      fly(target, age === "12-18y" && !clearPath(target) ? 0 : 900);
    }
    set({
      view,
      cycle: null,
      inspecting: null,
      checking: false,
      demo: false,
      state: work,
    });
    if (view === "room")
      fly(
        copy(savedRoom),
        (campus || age === "12-18y") &&
          (!clearPath(savedRoom) || player.eye.distanceTo(savedRoom.eye) > 11)
          ? 0
          : 900,
      );
    if (view === "shelf") fly(shelfPose());
    if (view === "mat") fly(matPose(), 1080);
    if (moveCubes || appearance) animate(moveCubes);
  }
  function inspect(id: MaterialId) {
    if (id === "pink-tower") {
      go("shelf");
      return;
    }
    clearMovement();
    set({ inspecting: id });
  }
  function act(state: TowerState) {
    work = state;
    tower.write(state);
    set({ state: work, checking: false });
    animate();
  }
  function select(size: number) {
    if (snapshot.demo || snapshot.view !== "mat") return;
    if (work.selected === size) act({ ...work, selected: null });
    else act(reduce(work, { type: "select", size }));
  }
  function place(offset = 0) {
    if (snapshot.demo || work.selected === null) return;
    sound(work.selected);
    act(reduce(work, { type: "place", offset }));
  }
  function undo() {
    if (!snapshot.demo) act(reduce(work, { type: "remove" }));
  }
  function demo() {
    if (snapshot.demo) {
      work = snapshot.state;
      set({ demo: false });
    } else {
      work = initialState();
      set({ demo: true, checking: false });
      demoStep = 0;
      demoAt = performance.now() + (flight ? 1850 : 1000);
    }
    animate();
  }
  function demonstration(t: number) {
    if (parked || !snapshot.demo || t < demoAt) return;
    // Pause to observe, then dismantle from the top, one cube at a time.
    if (demoStep >= 20 && demoStep < 30) {
      work = reduce(work, { type: "remove" });
      animate();
      demoStep++;
      demoAt = t + 1400;
      return;
    }
    if (demoStep === 30) {
      demo();
      return;
    }
    const size = 10 - Math.floor(demoStep / 2);
    if (demoStep % 2 === 0) work = reduce(work, { type: "select", size });
    else {
      work = reduce(work, { type: "place", offset: 0 });
      sound(size);
    }
    demoStep++;
    demoAt = t + (demoStep === 20 ? 2300 : demoStep % 2 ? 735 : 1440);
    animate();
  }
  function towerTouch(t: number): Touch | undefined {
    if (!cubes.length) return;
    const lifting = demoStep > 0 && demoStep <= 20 && demoStep % 2 === 1;
    const size =
      demoStep === 0
        ? 10
        : demoStep <= 20
          ? 10 - Math.floor((demoStep - 1) / 2)
          : demoStep - 20;
    const next = demoStep < 20 ? size - 1 : demoStep === 20 ? 1 : size + 1;
    const top = (n: number) =>
      cubes[n - 1].m.position.clone().add(new V(0, side(n) / 2 - 0.005, 0));
    const at = top(size);
    const reach =
      demoStep === 0 || lifting
        ? 0
        : reduced.matches
          ? 1
          : T.MathUtils.smoothstep(t, demoAt - 800, demoAt - 75);
    if (next <= 10 && reach > 0) {
      const end = top(next);
      const high = Math.max(at.y, end.y) + 0.085;
      const before = at.y;
      at.lerp(end, reach);
      at.y =
        reach < 0.44
          ? T.MathUtils.lerp(before, high, reach / 0.44)
          : T.MathUtils.lerp(high, end.y, (reach - 0.44) / 0.56);
    } else if (next > 10 && reach > 0) {
      if (reach >= 1) return;
      at.add(new V(reach * 0.57, reach * 0.21, reach * 0.48));
    }
    return {
      at,
      kind: (reach < 0.5 ? size : next) > 3 ? "hold" : "pinch",
      grip: 1 - Math.sin(Math.PI * reach),
      yaw: azimuth + 0.6,
    };
  }
  function positionMarker(id: Marker, point: T.Vector3, show: boolean) {
    const el = els.get(id);
    if (!el) return;
    if (!show) {
      if (!el.hidden) el.hidden = true;
      return;
    }
    const p = point.clone().project(camera);
    const x = ((p.x + 1) * w) / 2,
      y = ((1 - p.y) * h) / 2;
    const visible =
      p.z > -1 && p.z < 1 && x > 5 && x < w - 5 && y > 5 && y < h - 5;
    if (el.hidden === visible) el.hidden = !visible;
    if (!visible) return;
    if (el.classList.contains("featured")) {
      const inset = id === "front-door" ? 97 : 78;
      el.style.setProperty(
        "--label-shift",
        clamp(x, inset, w - inset) - x + "px",
      );
    }
    el.style.transform =
      "translate3d(" +
      x.toFixed(2) +
      "px," +
      y.toFixed(2) +
      "px,0) translate(-50%,-50%)";
  }
  let lastView: View | undefined;
  function reachable(id: PointId) {
    if (!campus) {
      if (
        (id === "class-guide" || id === "luca") &&
        !staff.some((person) => person.id === id && person.ready)
      )
        return false;
      // The sound-treated room is separated from the other work areas.
      if (age !== "12-18y") return true;
      const music = player.eye.x > 3.25 && player.eye.z < -2.05;
      return music === (id === "guide-4" || id === "piano");
    }
    if (id === "guide")
      return staff.some(
        (member) =>
          member.id === id && member.place === location && member.ready,
      );
    if (id === "upper-link")
      return !!snapshot.arts && player.eye.x > -10.8 && player.eye.y > 5.53;
    if (snapshot.arts || snapshot.greenhouse) return false;
    if (snapshot.inKitchen || snapshot.meal !== undefined) return false;
    if (approach) return id === "front-door";
    if (id === "rainwater" || id === "rabbits" || id === "planting")
      return location === "yard";
    return location === "yard" ? id === "hallway" : id !== "hallway";
  }
  function markers() {
    const room =
      snapshot.view === "room" &&
      !snapshot.inspecting &&
      !flight?.door &&
      !passage.active;
    const mat =
      snapshot.view === "mat" && !snapshot.demo && !snapshot.inspecting;
    hitMap.clear();
    positionMarker(
      "arts-stair",
      new V(-2.39, 1.52, stairZ),
      room && location === "hallway" && !snapshot.arts && !flight,
    );
    const available =
      room &&
      !snapshot.greenhouse &&
      snapshot.meal === undefined &&
      location === "yard" &&
      !flight;
    positionMarker(
      "green-bench",
      new V(0, 1.22, -31.85),
      available && player.eye.z < -24 && Math.abs(player.eye.x) < 2.78,
    );
    positionMarker(
      "kitchen-door",
      new V(15, 1.32, -8.49),
      available && (snapshot.inKitchen || player.eye.x > 5),
    );
    positionMarker(
      "salad",
      new V(13, 1.15, -5.78),
      !!(available && snapshot.inKitchen),
    );
    for (const hit of hits) {
      const id = hit.userData.id as PointId;
      const p = hit.position.clone();
      if (id === "class-guide" || id === "luca") continue;
      if (campus) {
        if (id === "rainwater" && !hit.userData.marker) continue;
        if (id === "guide") {
          p.y = 1.96;
          positionMarker(id, p, room && !meeting && reachable(id));
          continue;
        }
        const distance = p.distanceTo(player.eye);
        const passage =
          approach ||
          id === "front-exit" ||
          id === "yard" ||
          id === "hallway" ||
          id === "rainwater" ||
          id === "rabbits" ||
          id === "planting";
        const el = els.get(id);
        const near = distance < (w < h ? 5.4 : 6.9);
        if (el && !passage) el.classList.toggle("featured", near);
        positionMarker(
          id,
          p,
          room && reachable(id) && (passage || distance < 13),
        );
        continue;
      }
      if (age === "12-18y") {
        const d = p.distanceTo(player.eye);
        const lab = id === "science-lab";
        const door = id === "exit";
        const bookcase = id === "bookshelf";
        const show = reachable(id) && (lab || door || d < (bookcase ? 9.5 : 8));
        if (bookcase)
          els.get(id)?.classList.toggle("featured", player.eye.x < -3);
        if (id === "guide-2") p.x -= 0.13;
        if (isProject(id)) {
          const close = d < (w < h ? 4.9 : 5.7);
          const feature =
            id === "piano" ||
            (close && (w > 720 || Math.abs(p.x - player.eye.x) < 1.25));
          els.get(id)?.classList.toggle("featured", feature);
        }
        positionMarker(id, p, room && show);
        continue;
      }
      if (id === "pink-tower") p.y = 1.285;
      if (
        id === "pouring" &&
        hit.position.z > 0 &&
        hit.position.distanceTo(player.eye) > 2.35
      )
        continue;
      const other = hitMap.get(id);
      if (!other || other.distanceTo(player.eye) > p.distanceTo(player.eye))
        hitMap.set(id, p);
    }
    for (const [id, p] of hitMap) positionMarker(id, p, room);
    cubes.forEach(({ m }, i) => {
      const size = i + 1;
      const available = mat && !work.stack.some((c) => c.size === size);
      positionMarker(size, m.position, available);
    });
    const cycle = snapshot.cycle;
    const ready =
      !!cycle && snapshot.view === "prepare" && !cycle.moving && !flight;
    positionMarker(
      "carry",
      cycle && preparation ? preparation.target(cycle) : MAT,
      ready,
    );
    const pos = destination(work);
    positionMarker("place", pos, mat && work.selected !== null);
  }
  function clearMovement() {
    taps.clear();
    keys.clear();
    tapRemaining = 0;
    walkTarget = null;
    walking.set(0, 0, 0);
  }
  function interact(id: PointId) {
    if (passage.active) return;
    if (!hits.some((hit) => hit.userData.id === id && hit.userData.hinge)) {
      onPlace(id);
      return;
    }
    clearMovement();
    flight = null;
    drag = null;
    if ((id === "front-door" || id === "front-exit") && !reduced.matches) {
      // A tap on the front doors follows the path before opening the leaves.
      // From a side garden the shortcut must never pass through a tree.
      const to = at(
        id === "front-door"
          ? { x: 0, z: 10.1, yaw: 0, pitch: -0.07 }
          : { x: 0, z: 6.9, yaw: Math.PI, pitch: -0.07 },
      );
      const distance = player.eye.distanceTo(to.eye);
      const ahead =
        id === "front-door" ? player.eye.z > to.eye.z : player.eye.z < to.eye.z;
      if (ahead && distance > 0.65 && clearPath(to)) {
        flight = {
          from: copy(player),
          to,
          start: performance.now(),
          ms: clamp(distance * 200, 520, 2400),
          door: id,
        };
        redraw();
        return;
      }
    }
    passage.open(id, reduced.matches);
    redraw();
  }
  function roomMove(dx: number, dz: number) {
    const pos = player.eye;
    const upper = campus && !approach && pos.y > 5.53;
    const clear = (x: number, z: number) =>
      canStand(entry, obstacles, x, z, age, upper);
    if (
      upper &&
      pos.x + dx >= 2.31 &&
      dx > 0 &&
      Math.abs(pos.z + 5.7) < 0.73 &&
      Math.sin(player.yaw) > 0.45
    ) {
      clearMovement();
      interact("upper-link");
      return 0;
    }
    if (
      !campus &&
      age === "12-18y" &&
      Math.abs(pos.x - 2.45) < 0.72 &&
      dz > 0 &&
      pos.z + dz >= 4.36 &&
      Math.cos(player.yaw) < -0.45
    ) {
      clearMovement();
      interact("upper-link");
      return 0;
    }
    const portal = upper
      ? undefined
      : doorAhead(entry, pos.x, pos.z, dx, dz, age);
    // Only enter when facing the doorway. Backing up against it is harmless.
    if (
      portal &&
      (approach
        ? Math.cos(player.yaw) > 0.45
        : campus && portal !== "front-exit"
          ? Math.sign(pos.x) * Math.sin(player.yaw) > 0.45
          : Math.cos(player.yaw) < -0.45)
    ) {
      clearMovement();
      interact(portal);
      return 0;
    }
    const before = pos.clone();
    if (clear(pos.x + dx, pos.z)) pos.x += dx;
    if (clear(pos.x, pos.z + dz)) pos.z += dz;
    if (campus && !approach)
      pos.y =
        upper && upperHall(pos.x, pos.z)
          ? 5.54
          : 1.54 + stairHeight(pos.x, pos.z);
    const distance = before.distanceTo(pos);
    stepDistance += distance;
    if (stepDistance > 0.56) {
      footfall();
      stepDistance = 0;
    }
    return distance;
  }
  function advance(t: number, dt: number) {
    if (passage.active) return;
    if (flight) {
      const p = smooth(clamp((t - flight.start) / flight.ms, 0, 1)),
        a = flight.from,
        b = flight.to;
      player.eye.lerpVectors(a.eye, b.eye, p);
      player.pitch = T.MathUtils.lerp(a.pitch, b.pitch, p);
      player.yaw = a.yaw + arc(a.yaw, b.yaw) * p;
      if (p === 1) {
        const { door } = flight;
        flight = null;
        if (door) passage.open(door, reduced.matches);
      }
      return;
    }
    if (snapshot.view !== "room") return;
    tapRemaining = Math.max(0, tapRemaining - dt);
    for (const remaining of taps.values()) dt = Math.min(dt, remaining);
    moveCamera(dt, (code) => keys.has(code) || taps.has(code));
    for (const [code, remaining] of taps) {
      if (remaining <= dt + 0.00001) taps.delete(code);
      else taps.set(code, remaining - dt);
    }
  }
  function moveCamera(dt: number, active: (code: string) => boolean) {
    const axis = (a: string, b: string) =>
      Number(active(a)) - Number(active(b));
    player.yaw += axis("ArrowRight", "ArrowLeft") * dt * 1.52;
    const f = Math.sign(axis("KeyW", "KeyS") + axis("ArrowUp", "ArrowDown"));
    const r = axis("KeyD", "KeyA");
    if (walkTarget) {
      const v = walkTarget.clone().sub(player.eye);
      v.y = 0;
      const distance = v.length();
      v.setLength(Math.min(dt * (campus ? 2.75 : 1.71), distance));
      if (distance < 0.024 || roomMove(v.x, v.z) < 0.0001) walkTarget = null;
    } else if (f || r) {
      walking.set(
        Math.sin(player.yaw) * f + Math.cos(player.yaw) * r,
        0,
        -Math.cos(player.yaw) * f + Math.sin(player.yaw) * r,
      );
      walking.setLength(dt * (campus ? 2.75 : 1.68));
      roomMove(walking.x, walking.z);
    }
  }
  // Sample only consecutive frames. Keep idle views at full resolution.
  let fullScale = 1,
    lowDetail = false,
    slowFrames = 0,
    settle = 0;
  function motionResolution(ms: number) {
    const following = tourGuide?.moving || welcome.moving;
    const moving = !!(
      following ||
      flight ||
      walkTarget ||
      keys.size ||
      taps.size ||
      drag?.moved ||
      appearance
    );
    if (!moving || !previous) slowFrames = 0;
    else if (ms > 23) slowFrames += ms > 40 ? 2 : 1;
    else slowFrames = Math.max(0, slowFrames - 1);
    if (!lowDetail && slowFrames >= 5) {
      lowDetail = true;
      const movingScale = Math.max(
        Math.min(fullScale * 0.8, 0.78),
        fullScale * (ms > 45 ? 0.62 : 0.8),
      );
      renderer.setDrawingBufferSize(w, h, movingScale);
    }
    // Keep a single buffer throughout a walk. A late frame must not
    // allocate a new full-size buffer just as her next step is rendered.
    if (following) {
      clearTimeout(settle);
      settle = 0;
    } else if (lowDetail && (moving || !settle)) {
      clearTimeout(settle);
      settle = window.setTimeout(() => {
        settle = 0;
        if (keys.size || taps.size || flight || walkTarget || appearance)
          return;
        lowDetail = false;
        slowFrames = 0;
        renderer.setDrawingBufferSize(w, h, fullScale);
        redraw();
      }, 210);
    }
  }
  function syncCamera() {
    camera.position.copy(player.eye);
    camera.rotation.set(player.pitch, -player.yaw, 0, "YXZ");
    camera.updateMatrixWorld();
  }
  function draw(t: number) {
    raf = 0;
    const elapsed = previous ? clamp((t - previous) / 1000, 0, 0.25) : 0.017;
    // An idle first frame should not jump, but sustained slow frames must
    // still advance the camera while a key is held.
    const delta = Math.min(elapsed, campus ? 0.24 : 0.09);
    motionResolution(t - previous);
    previous = t;
    // Slow renderers still cover the same distance. Small movement steps
    // preserve the collision checks at doors, planters and furniture.
    const steps = Math.max(1, Math.ceil(delta / 0.06));
    for (let i = 0; i < steps; i++) advance(t, delta / steps);
    if (!firstFrame && !fence && passage.draw(t)) redraw();
    if (
      campus &&
      !approach &&
      !tourGuide &&
      zone(player.eye.z, player.eye.x) !== location
    ) {
      location = zone(player.eye.z, player.eye.x);
      onCrossing(location);
    }
    if (house?.draw(player.eye, t, reduced.matches)) redraw();
    if (food) {
      food.slide(player.eye);
      const arts =
        location === "hallway" &&
        !tourGuide &&
        (onArtsWing(player.eye.x, player.eye.z) || player.eye.y > 5.53);
      if (arts !== !!snapshot.arts) set({ arts });
      const inside = player.eye.x > 9.76 && player.eye.z > -8.5;
      if (inside !== !!snapshot.inKitchen) set({ inKitchen: inside });
    }
    demonstration(t);
    const moving = updateWork(t) || updateCubes(t);
    if (tourGuide && !awayFromWalk) {
      const pose = tourGuide.draw(t, reduced.matches, presenter);
      player.eye.set(pose.x, pose.y, pose.z);
      player.pitch = pose.pitch;
      player.yaw = pose.yaw;
    }
    // At a classroom stop both people and the material need to fit even
    // on a portrait phone. Leave the walk, work and lesson lenses alone.
    const zoom =
      snapshot.greenhouse && (w <= h || w <= 680)
        ? Math.min(0.7, (w / h) * 1.52)
        : tourGuide && !awayFromWalk
          ? T.MathUtils.lerp(
              1,
              clamp(w / h / 0.62, 0.62, 1),
              tourGuide.together,
            )
          : 1;
    if (!presentation && camera.zoom !== zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    syncCamera();
    if (approach && !tourGuide && welcome.moving) {
      welcome.draw(school.hostGuide, t, reduced.matches);
      if (school.hostGuide.position)
        environment.locateHost(school.hostGuide.position);
    }
    if (
      (!tourGuide || awayFromWalk) &&
      (snapshot.view === "room" ||
        snapshot.view === "mat" ||
        snapshot.view === "prepare" ||
        lastView !== snapshot.view)
    )
      markers();
    lastView = snapshot.view;
    if (staff.length) {
      clearTimeout(guideTimer);
      let animateStaff = false;
      for (const member of staff) {
        if (tourGuide) {
          if (member !== school.hostGuide) member.visible(false);
          continue;
        }
        if (member.place !== location) continue;
        const inRoom = member.place === "room";
        const visible =
          !inRoom ||
          (snapshot.view === "room" && !presentation && !snapshot.inspecting);
        member.visible(visible);
        if (!visible) {
          if (inRoom) positionMarker(member.id, player.eye, false);
          continue;
        }
        const speaking = meeting === member.id;
        // The label above a guide's head can be offscreen in a close-up.
        // Keep the face alive while it is in view, including the other
        // teacher when a visitor is talking to one of them.
        if (!inRoom && member.position)
          face.copy(member.position).setY(1.58).project(camera);
        const faceVisible =
          !!member.position &&
          Math.abs(face.x) < 1.12 &&
          Math.abs(face.y) < 1.14 &&
          Math.abs(face.z) < 1;
        const watching =
          (!parked || meeting !== null || welcome.moving) &&
          !document.hidden &&
          !passage.active &&
          (speaking ||
            welcome.moving ||
            (inRoom
              ? reachable(member.id)
              : faceVisible || !els.get(member.id)?.hidden));
        member.draw(t / 1000, player.eye, watching && !reduced.matches);
        if (classroom && member.position) {
          if (member.id === "class-guide")
            classroom.locateHost(member.position);
          const point = member.position.clone().setY(1.94);
          // Keep the play button out of the header in the low infant view.
          if (point.clone().project(camera).y > 1 - 194 / h) point.y = 1.06;
          positionMarker(
            member.id,
            point,
            reachable(member.id) &&
              !passage.active &&
              !flight?.door &&
              point.distanceTo(player.eye) < 8,
          );
        }
        member.speak(speechCues(speaking ? greeting : null));
        if (
          member.ready &&
          (watching ||
            (speaking && greeting && !greeting.paused && !document.hidden))
        )
          animateStaff = true;
      }
      if (animateStaff)
        guideTimer = window.setTimeout(
          redraw,
          reduced.matches && !meeting ? 95 : 34,
        );
    }
    const tableMoving = table.draw(
      t,
      elapsed,
      camera,
      w,
      h,
      parked,
      !!snapshot.table?.demo,
    );
    if (tableMoving) {
      renderer.shadowMap.needsUpdate = true;
      redraw();
    }
    if (bench.draw(t, camera, w, h, parked, !!flight)) redraw();
    if (irrigation?.draw(t, reduced.matches)) redraw();
    const pour = snapshot.table?.pour;
    school.audio?.rabbits(
      !parked && rabbits ? rabbits.proximity(camera.position) : 0,
    );
    school.audio?.flow(
      !parked && pour && pour.source > 0
        ? Math.max(0, (pour.tilt - 25) / 55)
        : 0,
    );
    // Keep the room shadow map cached while a piece moves. Refresh once it settles.
    if (!firstFrame && (moving || (drag?.cube && drag.moved) || tableMoving)) {
      renderer.shadowMap.needsUpdate = false;
      pendingShadows = true;
    } else if (pendingShadows) {
      renderer.shadowMap.needsUpdate = true;
      pendingShadows = false;
    }
    const contact = flight
      ? undefined
      : snapshot.bench?.demo
        ? bench.demonstration(t)
        : snapshot.table?.demo
          ? table.demonstration(t)
          : snapshot.demo
            ? towerTouch(t)
            : undefined;
    hand.show(
      t,
      contact,
      reduced.matches,
      actors[roomPresenter(age, snapshot.bench?.id)],
    );
    if (atmosphere) {
      clearTimeout(breezeTimer);
      const outdoors =
        (approach || location === "yard") &&
        (snapshot.view === "room" ||
          snapshot.view === "rabbits" ||
          snapshot.view === "planting");
      const active = outdoors && !parked && !document.hidden;
      const breeze = atmosphere.animate(t, active && !reduced.matches);
      let animal = 0;
      const animateRabbits = rabbitMotion ?? !reduced.matches;
      if (rabbits?.visitingGate) {
        if (
          rabbits.visitGate(t, rabbitTime * 0.001, !active || !animateRabbits)
        )
          redraw();
      } else if (active && rabbits && animateRabbits) {
        if (rabbitFrame !== undefined)
          rabbitTime += Math.min(120, t - rabbitFrame);
        animal = rabbits.animate(rabbitTime, camera);
      }
      rabbitFrame = animal ? t : undefined;
      const wait =
        breeze && animal ? Math.min(breeze, animal) : breeze || animal;
      if (wait) breezeTimer = window.setTimeout(redraw, wait);
    }
    if (rabbits?.swing(t, reduced.matches)) redraw();
    presentation?.draw(camera, t, w, h, reduced.matches);
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      // Submitting the scene can finish well before it is actually drawn.
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      readyFrame = requestAnimationFrame(waitForFrame);
    }
    if (
      moving ||
      (!tourGuide &&
        welcome.moving &&
        school.hostGuide.ready &&
        !document.hidden) ||
      flight ||
      keys.size ||
      taps.size ||
      walkTarget ||
      (snapshot.demo && !parked)
    )
      redraw();
  }
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    // Keep a high-DPI laptop or external monitor from rendering millions of
    // extra pixels. Screen-space controls remain at native resolution.
    const scale = Math.min(
      window.devicePixelRatio,
      2,
      Math.sqrt(3600000 / Math.max(1, w * h)),
    );
    fullScale = scale;
    lowDetail = false;
    clearTimeout(settle);
    renderer.setDrawingBufferSize(w, h, scale);
    camera.aspect = w / h;
    camera.fov = w < h ? 64 : 54;
    camera.updateProjectionMatrix();
    if (snapshot.view === "prepare") {
      cancelDrag();
      flight = null;
      player = preparationPose();
    }
    if (
      snapshot.view === "irrigation" ||
      snapshot.view === "rabbits" ||
      snapshot.view === "planting"
    ) {
      flight = null;
      player = outdoorView(snapshot.view);
    }
    if (snapshot.greenhouse) {
      flight = null;
      player = benchCamera();
    }
    if (snapshot.meal !== undefined) {
      flight = null;
      player = mealPose(snapshot.meal);
    }
    if (snapshot.view === "bench") {
      flight = null;
      player = benchPose();
      bench.resize();
    }
    if (snapshot.view === "table") {
      flight = null;
      player = tablePose();
    }
    if (snapshot.view === "mat") {
      flight = null;
      player = matPose();
    }
    if (snapshot.view === "shelf") {
      flight = null;
      player = shelfPose();
    }
    redraw();
  }
  function cast(x: number, y: number) {
    ray.setFromCamera(new T.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), camera);
  }
  function tapRoom(x: number, y: number) {
    cast(x, y);
    const hit = ray
      .intersectObjects(hits, false)
      .find(({ object }) => reachable(object.userData.id));
    if (hit) {
      interact(hit.object.userData.id);
      return;
    }
    floor.constant = snapshot.arts ? 1.54 - player.eye.y : 0;
    const point = ray.ray.intersectPlane(floor, new V());
    if (!point || flight) return;
    if (
      !campus &&
      age === "3-6y" &&
      Math.abs(point.x - MAT.x) < 1.07 &&
      Math.abs(point.z - MAT.z) < 0.69
    ) {
      go("mat");
      return;
    }
    if (!canStand(entry, [], point.x, point.z, age, snapshot.arts)) return;
    if (reduced.matches) {
      const steps = Math.ceil(point.distanceTo(player.eye) / 0.036);
      for (let i = 0; i < steps; i++) {
        const d = point.clone().sub(player.eye);
        d.y = 0;
        if (d.length() < 0.04) break;
        d.setLength(0.036);
        if (roomMove(d.x, d.z) < 0.0001) break;
      }
    } else walkTarget = point;
    redraw();
  }
  function look(dx: number, dy: number) {
    walkTarget = null;
    flight = null;
    player.yaw -= dx * 0.004;
    player.pitch = clamp(player.pitch + dy * 0.004, -1.13, 0.77);
    redraw();
  }
  function scrollLook(e: WheelEvent) {
    if (snapshot.greenhouse || snapshot.meal !== undefined) return;
    if (
      snapshot.view !== "room" ||
      parked ||
      snapshot.inspecting ||
      e.ctrlKey ||
      e.metaKey ||
      drag
    )
      return;
    e.preventDefault();
    const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? h : 1;
    look(-e.deltaX * scale, -e.deltaY * scale);
  }
  function turn(direction: number) {
    if (passage.active) return;
    const target = copy(player);
    // Accumulate quick taps even when the previous turn is still easing.
    const facing =
      flight && flight.to.eye.equals(player.eye) ? flight.to.yaw : player.yaw;
    target.yaw = facing + (direction * Math.PI) / 4;
    fly(target, Math.max(300, Math.abs(arc(player.yaw, target.yaw)) * 320));
  }
  let draggedMarker: EventTarget | null = null;
  function markerClick(e: MouseEvent) {
    if (e.detail && e.currentTarget === draggedMarker) {
      e.preventDefault();
      e.stopPropagation();
    }
    draggedMarker = null;
  }
  function pointerDown(e: PointerEvent) {
    if (snapshot.greenhouse || snapshot.meal !== undefined) return;
    draggedMarker = null;
    if (
      snapshot.view === "table" ||
      snapshot.view === "bench" ||
      snapshot.view === "rabbits" ||
      snapshot.view === "planting"
    )
      return;
    if (
      parked ||
      passage.active ||
      !e.isPrimary ||
      e.button !== 0 ||
      snapshot.demo ||
      snapshot.inspecting
    )
      return;
    const x = e.clientX,
      y = e.clientY;
    walkTarget = null;
    let cube: null | number = null,
      top = false;
    if (snapshot.view === "prepare") {
      const cycle = snapshot.cycle;
      if (!cycle || cycle.moving || !preparation || flight) return;
      const point = preparation.target(cycle).clone().project(camera);
      if (
        Math.hypot(x - ((point.x + 1) * w) / 2, y - ((1 - point.y) * h) / 2) >
        44
      ) {
        cast(x, y);
        if (!preparation.hitMat(cycle, ray)) return;
      }
    }
    if (snapshot.view === "mat") {
      const btn = (e.target as HTMLElement).closest<HTMLElement>(
        "[data-anchor]",
      );
      const size = Number(btn?.dataset.anchor);
      if (size) cube = size;
      else {
        cast(x, y);
        const hit = ray.intersectObjects(
          cubes.map((c) => c.m),
          false,
        )[0];
        if (hit) {
          const n = hit.object.userData.size as number;
          if (!work.stack.some((c) => c.size === n)) cube = n;
          else if (!work.selected && work.stack.at(-1)?.size === n) {
            cube = n;
            top = true;
          }
        }
      }
    }
    drag = { pointer: e.pointerId, x, y, cube, top, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!drag || drag.pointer !== e.pointerId) return;
    const x = e.clientX,
      y = e.clientY,
      dx = x - drag.x,
      dy = y - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    if (snapshot.view === "prepare" && snapshot.cycle && preparation) {
      drag.transfer ??= preparation.track(snapshot.cycle, camera, w, h);
      drag.transfer.move(dx, dy);
      const id = cubeToMove(snapshot.cycle);
      if (id) groundShadow(id - 1);
      redraw();
      return;
    }
    if (drag.cube !== null) {
      cast(x, y);
      const planePoint = destination(work);
      planePoint.y +=
        side(drag.cube) / 2 + 0.05 - (drag.top ? side(drag.cube) : 0);
      const viewDir = camera.getWorldDirection(new V());
      // The near plane keeps a carried cube above the mat even along its front edge.
      const distance = planePoint.clone().sub(camera.position).dot(viewDir);
      const vertical = ray.ray.direction.y;
      const toFloor =
        vertical < 0
          ? (camera.position.y - MAT.y - side(drag.cube) / 2 - 0.016) /
            -vertical
          : Infinity;
      const carryDistance = Math.min(
        distance / ray.ray.direction.dot(viewDir),
        toFloor,
      );
      appearance = null;
      const item = cubes[drag.cube - 1];
      ray.ray.at(carryDistance, item.m.position);
      groundShadow(drag.cube - 1);
      renderer.shadowMap.needsUpdate = true;
    } else if (snapshot.view === "room") {
      look(dx, dy);
    } else if (snapshot.view === "mat") {
      azimuth = clamp(
        azimuth - dx * 0.004,
        w < h ? -0.24 : -0.54,
        w < h ? 0.24 : 0.54,
      );
      flight = null;
      player = matPose();
    }
    drag.x = x;
    drag.y = y;
    redraw();
  }
  function release(e: PointerEvent) {
    if (!drag || drag.pointer !== e.pointerId) return;
    // A quick swipe can end before the browser delivers its first move.
    if (snapshot.view === "room" || snapshot.view === "prepare") move(e);
    const d = drag;
    drag = null;
    const x = e.clientX,
      y = e.clientY;
    if (snapshot.view === "room") {
      if (e.currentTarget !== canvas) {
        if (d.moved) draggedMarker = e.currentTarget;
      } else if (!d.moved) tapRoom(x, y);
      return;
    }
    if (snapshot.view === "prepare") {
      if (d.transfer && snapshot.cycle) {
        d.transfer.release(reduced.matches);
        set({ cycle: { ...snapshot.cycle, moving: true } });
      } else if (!d.moved) carry();
      return;
    }
    if (snapshot.view === "irrigation") {
      if (!d.moved && !flight) {
        cast(x, y);
        const hit = ray
          .intersectObjects(hits, false)
          .find(({ object }) => object.userData.id === "rainwater");
        if (hit) irrigation?.tap(hit.object.userData);
      }
      return;
    }
    if (snapshot.view === "shelf") {
      if (!d.moved) {
        cast(x, y);
        if (
          ray.intersectObjects(hits, false)[0]?.object.userData.id ===
          "pink-tower"
        )
          go("mat");
      }
      return;
    }
    if (snapshot.demo) return;
    if (d.cube !== null && !d.moved) {
      if (d.top) undo();
      else select(d.cube);
      return;
    }
    if (!d.cube && d.moved) return;
    const point = destination(work);
    if (d.top) point.y -= side(d.cube!) / 2;
    const center = point.project(camera);
    const dx = x - ((center.x + 1) * w) / 2;
    const dy = y - ((1 - center.y) * h) / 2;
    const radius = clamp(w * 0.093, 55, 142);
    const inZone = Math.abs(dx) < radius && Math.abs(dy) < Math.max(92, radius);
    if (d.top && !inZone) {
      undo();
      return;
    }
    if (!d.cube && work.selected !== null) {
      cast(x, y);
      const onTower = ray
        .intersectObjects(
          cubes.map((c) => c.m),
          false,
        )
        .some((hit) =>
          work.stack.some((c) => c.size === hit.object.userData.size),
        );
      if (inZone || onTower) place();
      else act({ ...work, selected: null });
      return;
    }
    if (!inZone || !d.cube) {
      animate();
      return;
    }
    // Center near misses while letting deliberate off-center placements stand.
    const normalized = dx / radius;
    const support = d.top ? work.stack.at(-2) : work.stack.at(-1);
    const desired = Math.abs(normalized) < 0.48 ? 0 : normalized * 33;
    const range = support ? Math.min(support.size * 8, 33) : 33;
    const offset = support
      ? clamp(desired, support.offset - range, support.offset + range)
      : desired;
    if (d.top) act(reduce(work, { type: "adjust", offset }));
    else {
      work = reduce(work, { type: "select", size: d.cube });
      place(offset);
    }
  }
  function cancelDrag() {
    if (drag?.transfer) {
      drag.transfer.cancel();
      cubes.forEach((_, i) => groundShadow(i));
      redraw();
    }
    if (drag?.cube) animate();
    drag = null;
  }
  function movementCode(e: KeyboardEvent) {
    if (e.key.startsWith("Arrow")) return e.key;
    if (e.code && e.code !== "Unidentified") return e.code;
    return "Key" + e.key.toUpperCase();
  }
  function handleKey(e: KeyboardEvent) {
    if (snapshot.greenhouse) {
      if (e.key === "Escape") greenhouseCare(false);
      return;
    }
    if (snapshot.meal !== undefined) {
      if (e.key === "Escape") meal("close");
      return;
    }
    if (
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      parked ||
      e.target instanceof HTMLSelectElement
    )
      return;
    if (e.key === "Escape") {
      if (snapshot.inspecting) set({ inspecting: null });
      else if (snapshot.bench?.demo) bench.demo();
      else if (snapshot.table?.demo) table.demo();
      else if (snapshot.demo) demo();
      else if (snapshot.view !== "room") go("room");
      else home();
      return;
    }
    if (snapshot.inspecting) return;
    const code = movementCode(e);
    if (
      snapshot.view === "room" &&
      /^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(code)
    ) {
      e.preventDefault();
      if (e.repeat || keys.has(code)) return;
      walkTarget = null;
      flight = null;
      taps.clear();
      if (!keys.size) previous = 0;
      tapRemaining = keys.size ? 0 : tapDuration;
      keys.add(code);
      redraw();
    }
    if (snapshot.view === "mat" && !snapshot.demo && e.code === "Backspace") {
      e.preventDefault();
      undo();
    }
  }
  function home() {
    if (snapshot.view === "mat") tower.flush();
    if (snapshot.view === "table") table.leave();
    if (snapshot.view === "bench") bench.leave();
    const move = snapshot.view === "mat";
    work = { ...snapshot.state, selected: null };
    drag = null;
    set({
      view: "room",
      state: work,
      inspecting: null,
      checking: false,
      demo: false,
    });
    const to = starting();
    fly(to, clearPath(to) ? 900 : 0);
    if (move) animate(true);
  }
  function up(e: KeyboardEvent) {
    const code = movementCode(e);
    if (!keys.delete(code)) return;
    // A short press may span zero, one or several frames. Only finish
    // the part of a single tap that the render loop hasn't covered yet.
    const remaining = tapRemaining;
    tapRemaining = 0;
    if (
      remaining > 0 &&
      !keys.size &&
      !passage.active &&
      !flight &&
      !walkTarget &&
      snapshot.view === "room"
    ) {
      for (let i = 0; i < 2; i++)
        moveCamera(remaining / 2, (key) => key === code);
      // Keep hit targets at the final pose even before the next GPU frame.
      syncCamera();
      markers();
      redraw();
    }
  }
  function blur() {
    clearMovement();
    cancelDrag();
  }
  function visibility() {
    if (document.hidden) {
      rabbitFrame = undefined;
      blur();
      clearTimeout(breezeTimer);
      clearTimeout(guideTimer);
    } else redraw();
    school.audio?.enable(snapshot.sound && !document.hidden);
  }
  function bindPointer(el: HTMLElement) {
    el.addEventListener("pointerdown", pointerDown);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", cancelDrag);
    el.addEventListener("lostpointercapture", cancelDrag);
    return () => {
      el.removeEventListener("pointerdown", pointerDown);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", release);
      el.removeEventListener("pointercancel", cancelDrag);
      el.removeEventListener("lostpointercapture", cancelDrag);
    };
  }
  const unbind = bindPointer(canvas);
  const markerBindings = Array.from(
    overlay.querySelectorAll<HTMLElement>(".marker, .work-point"),
    (button) => {
      const remove = bindPointer(button);
      button.addEventListener("click", markerClick, true);
      return () => {
        remove();
        button.removeEventListener("click", markerClick, true);
      };
    },
  );
  const viewport = canvas.parentElement!;
  viewport.addEventListener("wheel", scrollLook, { passive: false });
  const markerHost = overlay.querySelector<HTMLElement>(".pieces")!;
  const unbindPieces = bindPointer(markerHost);
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", handleKey);
  window.addEventListener("keyup", up, true);
  window.addEventListener("blur", blur);
  document.addEventListener("visibilitychange", visibility);
  reduced.addEventListener("change", redraw);
  resize();
  return {
    table,
    bench,
    prepare,
    carry,
    turn,
    interact,
    visitArts(index: number) {
      if (!food || location !== "hallway") return;
      const stair = (x: number, up: boolean) =>
        at({
          x,
          z: stairZ,
          yaw: up ? -Math.PI / 2 : Math.PI / 2,
          pitch: up ? 0.21 : -0.49,
        });
      if (index === -3) {
        fly(at({ x: -6, z: -5.7, yaw: Math.PI / 2, pitch: -0.08 }), 0);
        return;
      }
      if (index < 0) {
        const up = index === -1;
        player = stair(up ? -2.68 : -9.45, up);
        const to = stair(up ? -10.52 : -1.22, up);
        if (up) to.yaw = -Math.PI;
        to.pitch = -0.08;
        fly(to, 1950);
      } else {
        const r = studios[index];
        fly(
          at({
            x: index < 2 ? -12.14 : -8.86,
            z: r.z + [0.7, -0.7, 0.46, -0.65][index],
            yaw: [-1.02, -2.1, 1.33, 2][index],
            pitch: -0.19,
          }),
          0,
        );
      }
    },
    greenhouseCare,
    updateHouse(state: import("./school/greenhouseState").House) {
      house?.show(state);
      renderer.shadowMap.needsUpdate = true;
      redraw();
    },
    kitchenDoor,
    meal,
    lead(
      leg: Leg,
      track: HTMLAudioElement,
      arrive: (metres: number) => void,
      animate: boolean,
    ) {
      clearMovement();
      flight = null;
      meeting = null;
      greeting = null;
      passage.cancel();
      tourGuide?.dispose();
      school.attachHost(scene, redraw);
      if (classroom && leg.replyAt !== undefined) void preparePresenter();
      const path = leg.door === "front-door" ? entranceLeg(leg, welcome) : leg;
      tourGuide = escort(
        school.hostGuide,
        hits,
        redraw,
        path,
        track,
        arrive,
        animate && reduced.matches,
        footfall,
        doorSound,
      );
      if (!animate) tourGuide.skip();
      redraw();
    },
    endWalk,
    pauseWalk,
    skipWalk() {
      tourGuide?.skip();
    },
    async present(id: PresentationId, signal: AbortSignal) {
      if (campus || !presentationFor(id, age) || disposed || signal.aborted)
        return;
      const shared = !!tourGuide && id === roomLessons[age];
      const lesson = await (shared
        ? preparePresenter()
        : loadLesson(id, signal));
      if (!lesson || disposed || signal.aborted) return;
      if (shared) lesson.setVisible(true);
      presentation = lesson;
      if (age === "3-6y" && lesson.onMat) {
        cubes.forEach(({ m, drop }) => {
          m.visible = drop.visible = false;
        });
        if (classroom) classroom.baseRing.visible = false;
        renderer.shadowMap.needsUpdate = true;
      }
      signal.addEventListener("abort", stopLesson, { once: true });
      redraw();
      return lesson;
    },
    setRabbitMotion(enabled: boolean | undefined) {
      rabbitMotion = enabled;
      rabbitFrame = undefined;
      redraw();
    },
    care(state: RabbitCare) {
      rabbits?.care(state);
      const access = state.gateOpen !== undefined;
      if (gateView !== access) {
        gateView = access;
        if (snapshot.view === "rabbits") fly(outdoorView("rabbits"), 650);
      }
      redraw();
    },
    plant(plot: Plot) {
      bed?.(plot);
      renderer.shadowMap.needsUpdate = true;
      redraw();
    },
    setWeather(weather: Weather) {
      if (!atmosphere) return;
      atmosphere.set(weather);
      renderer.shadowMap.needsUpdate = true;
      redraw();
    },
    viewpoint(): Pose {
      const current = snapshot.view === "room" ? player : savedRoom;
      return {
        upper: campus && current.eye.y > 5.53,
        x: current.eye.x,
        z: current.eye.z,
        yaw: current.yaw,
        pitch: current.pitch,
      };
    },
    focus(pose: Pose) {
      if (canStand(entry, obstacles, pose.x, pose.z, age)) {
        const to = at(pose);
        fly(to, clearPath(to) ? 680 : 0);
      }
    },
    travelTo(place: "hallway" | "yard", pose?: Pose) {
      if (!campus) return;
      if (snapshot.view !== "room") go("room");
      const to = at(
        pose && canStand(entry, obstacles, pose.x, pose.z, age)
          ? pose
          : place === "hallway"
            ? { x: 0, z: -5.2, yaw: Math.PI, pitch: -0.095 }
            : arrival(place),
      );
      clearMovement();
      flight = null;
      // Only glide where the path is clear. A shortcut across the grounds
      // should never carry the camera through a building or a garden bed.
      const distance = player.eye.distanceTo(to.eye);
      if (
        !pose &&
        Math.abs(player.eye.x) < 1.9 &&
        distance < 9 &&
        !reduced.matches
      ) {
        fly(to, Math.max(740, distance * 190));
      } else {
        player = to;
        redraw();
      }
    },
    hold(direction: 1 | -1 | 0) {
      clearMovement();
      if (!direction) return;
      flight = null;
      keys.add(direction === 1 ? "ArrowUp" : "ArrowDown");
      previous = 0;
      redraw();
    },
    step(direction: 1 | -1) {
      if (passage.active) return;
      const code = direction === 1 ? "ArrowUp" : "ArrowDown";
      const remaining = taps.get(code) ?? 0;
      clearMovement();
      flight = null;
      if (!remaining) previous = 0;
      taps.set(code, Math.min(0.96, remaining + 0.32));
      redraw();
    },
    watch(id: string, variant?: number) {
      if (id === "pink-tower") {
        go("mat");
        demo();
      } else if (isTableId(id)) {
        inspect(id);
        go("table");
        table.enter(id);
        table.demo();
      } else {
        go("bench");
        bench.enter(id, variant);
        bench.demo();
      }
    },
    beginBench(id: string) {
      go("bench");
      bench.enter(id);
    },
    lookAtPoint(index: number) {
      const target = hits.find(
        (item) => item.userData.id === "guide-" + index,
      )?.position;
      if (!target) return;
      savedRoom = copy(player);
      const to = facing(target.clone().add(new V(0, 0.56, 1.44)), target);
      fly(to, age === "12-18y" && !clearPath(to) ? 0 : 900);
    },
    meet(id: StaffId, track: HTMLAudioElement) {
      savedRoom = copy(player);
      meeting = id;
      greeting = track;
      const narrow = w < 590 || (w < 830 && w < h);
      if (id === "guide") welcome.invite(true);
      const to = at(
        id === "guide"
          ? {
              x: -0.42,
              z: 16.38,
              yaw: narrow ? -0.26 : 0.15,
              pitch: narrow ? -0.36 : -0.23,
            }
          : {
              x: staffSpots.luca.x - 0.62,
              z: staffSpots.luca.z + 1.43,
              yaw: 0.41,
              pitch: -0.25,
            },
      );
      fly(to, clearPath(to) ? 900 : 0);
    },
    endLook() {
      if (meeting === "guide") welcome.invite(false);
      meeting = null;
      greeting = null;
      fly(copy(savedRoom), !clearPath(savedRoom) ? 0 : 900);
    },
    beginTable() {
      const id = snapshot.inspecting;
      if (isTableId(id)) {
        go("table");
        table.enter(id);
      }
    },
    go,
    home,
    select,
    place,
    undo,
    inspect,
    demo,
    toggleSound,
    redraw,
    check: () => set({ checking: !snapshot.checking }),
    dismiss: () => set({ inspecting: null }),
    reset: () => {
      if (!snapshot.demo) act(initialState());
    },
    pause: (flag: boolean) => {
      parked = flag;
      if (flag && flight?.door) flight = null;
      clearMovement();
      redraw();
    },
    dispose() {
      if (rabbits) school.audio?.rabbits(0);
      disposed = true;
      passage.cancel();
      canvas.style.opacity = "";
      unsubscribe?.();
      tower.flush();
      bench.dispose();
      table.dispose();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(readyFrame);
      if (fence) gl.deleteSync(fence);
      unbind();
      markerBindings.forEach((remove) => remove());
      viewport.removeEventListener("wheel", scrollLook);
      unbindPieces();
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("keyup", up, true);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", redraw);
      clearTimeout(breezeTimer);
      clearTimeout(settle);
      clearTimeout(guideTimer);
      stopLesson();
      releasePresenter();
      tourGuide?.dispose();
      for (const member of staff)
        if (member !== school.hostGuide) member.dispose();
      hand.dispose();
      school.release(scene);
    },
  };
}
