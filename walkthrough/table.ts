import { materialSession } from "../src/activities/shared/materialSession";
import type { Touch } from "./people/workHand";
import type { AgeGroupId } from "../src/domain/material";
import * as dressingModel from "../src/activities/dressing-frame/model";
import * as pourModel from "../src/activities/pouring/model";
import { pouringTray, dressingFrame } from "./practical";
import * as T from "three";
import * as cylinders from "../src/activities/cylinder-blocks/model";
import * as colors from "../src/activities/color-tablets/model";
import {
  cylinderCheck,
  colorCheck,
  dressingCheck,
  pourCheck,
} from "../src/activities/shared/checkWork";

const V = T.Vector3;
export const tabletop = new V(-2.753, 0.641, 1.619);
const shelves = {
  "dressing-frame": new V(0.94, 0.56, -2.801),
  pouring: new V(0.941, 0.993, -2.79),
  "cylinder-blocks": new V(-1.93, 0.993, -2.84),
  "color-tablets": new V(0.145, 0.993, -2.79),
};
type Id = keyof typeof shelves;
export function isTableId(id: string | null): id is Id {
  return id !== null && Object.hasOwn(shelves, id);
}
export type TableStatus = {
  id: Id;
  complete: boolean;
  checking: boolean;
  demo: boolean;
  message: string;
  pour?: pourModel.PourState;
  fabric?: dressingModel.DressingState["fabric"];
};

export function createTable(
  scene: T.Scene,
  age: AgeGroupId | null,
  overlay: HTMLElement,
  wood: T.Texture,
  cloth: T.Texture,
  reduced: MediaQueryList,
  notify: (s: TableStatus | null) => void,
  sound: (size: number) => void,
) {
  const motions = new Map<
    T.Object3D,
    {
      start: number;
      from: T.Vector3;
      to: T.Vector3;
      height: number;
      duration: number;
    }
  >();
  function move(obj: T.Object3D, to: T.Vector3, height = 0.12, duration = 420) {
    const previous = motions.get(obj);
    if (previous?.to.equals(to)) return;
    motions.delete(obj);
    if (obj.position.equals(to) || reduced.matches) {
      obj.position.copy(to);
      return;
    }
    motions.set(obj, {
      from: obj.position.clone(),
      to,
      start: performance.now(),
      height,
      duration,
    });
  }
  function mesh(
    parent: T.Object3D,
    geometry: T.BufferGeometry,
    color: string,
    map: T.Texture | null = wood,
  ) {
    const m = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ color, map, roughness: 0.7 }),
    );
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const controls: {
    id: Id;
    button: HTMLButtonElement;
    object: T.Object3D;
    height: number;
    active: () => boolean;
    width: number;
  }[] = [];
  function target(
    id: Id,
    object: T.Object3D,
    height: number,
    act: () => void,
    active = () => true,
    width = 0.096,
  ) {
    const button = document.createElement("button");
    button.hidden = true;
    button.className = "table-piece";
    button.onclick = act;
    overlay.append(button);
    controls.push({ id, button, object, height, active, width });
    return button;
  }
  function lesson<S, A>(
    id: Id,
    model: {
      initialState: () => S;
      restoreState?: (state: S) => S;
      reduce: (state: S, action: A) => S;
      isComplete: (state: S) => boolean;
    },
    check: (s: S) => string,
    hint: (s: S) => string,
    steps: A[],
  ) {
    const root = new T.Group();
    scene.add(root);
    const shelf =
      age === "18m-3y" && id === "pouring"
        ? new V(0.941, 0.62, -2.79)
        : shelves[id];
    root.position.copy(shelf);
    const work = materialSession(id, model);
    let state = model.initialState(),
      saved: S | null = null,
      checking = false,
      index = 0,
      next = 0;
    function publish() {
      api.layout(state);
      notify({
        id,
        ...api.details(state),
        checking,
        demo: saved !== null,
        complete: model.isComplete(state),
        message: checking ? check(state) : hint(state),
      });
    }
    function act(action: A) {
      if (saved || active?.root !== root) return;
      state = model.reduce(state, action);
      work.write(state);
      checking = false;
      if (id !== "pouring" || !api.details(state).pour?.held) sound(6);
      publish();
    }
    const api = {
      root,
      // Sample actual animated controls so the grip follows a tilted
      // pitcher or turning button even at low frame rates.
      contact: (_index: number): Touch | undefined => undefined,
      touch(t: number): Touch | undefined {
        if (!saved) return;
        const i = Math.max(0, index - 1);
        const here = api.contact(i);
        if (!here) return;
        const p =
          !index || reduced.matches || id === "pouring"
            ? 0
            : T.MathUtils.smoothstep(t, next - 640, next - 90);
        const there = index < steps.length ? api.contact(index) : undefined;
        if (there && p > 0 && here.at.distanceTo(there.at) > 0.025) {
          here.at.lerp(there.at, p);
          here.at.y += Math.sin(Math.PI * p) * 0.092;
          here.grip -= Math.sin(Math.PI * p);
        }
        if (index === steps.length && t > next) return;
        return here;
      },
      act,
      get state() {
        return state;
      },
      details: (_s: S): Pick<TableStatus, "pour" | "fabric"> => ({}),
      advance: (s: S, _dt: number) => s,
      flowing: (_s: S) => false,
      animate: (_s: S, _amount: number) => false,
      layout: (_s: S) => {},
      enter() {
        state = work.read();
        move(root, tabletop, 0.48, 900);
        publish();
      },
      flush: work.flush,
      leave() {
        work.flush();
        saved = null;
        checking = false;
        state = model.initialState();
        api.layout(state);
        move(root, shelf, 0.48, 900);
      },
      reset() {
        state = model.initialState();
        work.write(state);
        saved = null;
        checking = false;
        publish();
      },
      check() {
        checking = !checking;
        publish();
      },
      demo() {
        checking = false;
        if (saved) {
          state = saved;
          saved = null;
        } else {
          saved = state;
          state = model.initialState();
          index = 0;
          next = performance.now() + 1520;
        }
        publish();
      },
      tick(t: number, dt: number, paused: boolean) {
        if (paused) return false;
        // A repeated animation timestamp can produce no change even while water
        // is flowing. Keep scheduling frames until the pitcher stops pouring.
        const flowing = api.flowing(state);
        if (flowing) {
          const updated = api.advance(state, dt);
          if (updated !== state) {
            state = updated;
            if (!saved) work.write(state);
            publish();
            next = t + 620;
          }
        }
        const moving = api.animate(
          state,
          reduced.matches ? 1 : 1 - Math.exp(-dt * 13),
        );
        // Reduced motion can put the spout in position in a single frame.
        // Schedule the first water tick even if the pose has already settled.
        if (flowing || api.flowing(state)) return true;
        if (!saved || index >= steps.length) return moving;
        if (t >= next) {
          state = model.reduce(state, steps[index++]);
          next = t + 1260;
          if (id !== "pouring") sound(5);
          publish();
        }
        return true;
      },
    };
    return api;
  }
  function block() {
    const { sizes } = cylinders;
    const steps: cylinders.CylinderAction[] = [
      ...sizes.map((size) => ({ type: "lift" as const, size })),
      ...sizes
        .map((size) => ({ type: "select" as const, size }))
        .flatMap((a) => [a, { type: "fit" as const, socket: a.size }]),
    ];
    const api = lesson(
      "cylinder-blocks",
      cylinders,
      cylinderCheck,
      (s) =>
        s.attemptedSocket
          ? "Look at the fit. Try another opening."
          : s.selected
            ? "Touch the opening that fits."
            : s.seated.length === 10
              ? "Tap each knob to lift the cylinders out."
              : s.seated.length
                ? "Lift another cylinder or pick one up from the table."
                : "Choose a cylinder, then find its opening.",
      steps,
    );
    const shape = new T.Shape();
    shape.moveTo(-0.52, -0.082);
    shape.lineTo(-0.52, 0.082);
    shape.lineTo(0.52, 0.082);
    shape.lineTo(0.52, -0.082);
    shape.closePath();
    const order = [5, 1, 7, 3, 9, 0, 6, 2, 8, 4];
    const knobs: T.Group[] = [];
    const pieces = sizes.map((size) => {
      const x = (size - 5.5) * 0.1,
        r = 0.009 + size * 0.00335;
      const hole = new T.Path();
      hole.absarc(x, 0, r + 0.0015, 0, 2 * Math.PI, false);
      shape.holes.push(hole);
      const base = mesh(
        api.root,
        new T.CylinderGeometry(r + 0.002, r + 0.002, 0.005, 32),
        "#654022",
      );
      base.position.set(x, 0.003, 0);
      const piece = new T.Group();
      api.root.add(piece);
      knobs.push(piece);
      mesh(
        piece,
        new T.CylinderGeometry(r, r, 0.091, 40),
        "#f5ce8d",
      ).position.y = 0.0455;
      mesh(
        piece,
        new T.CylinderGeometry(0.008, 0.007, 0.024, 16),
        "#ae6f38",
      ).position.y = 0.101;
      mesh(piece, new T.SphereGeometry(0.015, 20, 12), "#cd9051").position.y =
        0.12;
      const seat = new V(x, 0.005, 0);
      const loose = new V((order[size - 1] - 4.5) * 0.1, 0, 0.222);
      piece.position.copy(seat);
      let seated = true;
      const socket = target(
        "cylinder-blocks",
        base,
        0.091,
        () => api.act({ type: "fit", socket: size }),
        () => !seated,
      );
      socket.ariaLabel = "Opening " + size;
      const knob = target("cylinder-blocks", piece, 0.117, () =>
        api.act({ type: seated ? "lift" : "select", size }),
      );
      return (s: cylinders.CylinderState) => {
        seated = s.seated.includes(size);
        const selected = s.selected === size;
        knob.ariaLabel = (seated ? "Lift" : "Pick up") + " cylinder " + size;
        knob.classList.toggle("chosen", selected);
        move(
          piece,
          seated
            ? seat
            : selected
              ? loose.clone().add(new V(0, 0.068, 0))
              : loose,
          selected ? 0.025 : 0.145,
        );
      };
    });
    const body = mesh(
      api.root,
      new T.ExtrudeGeometry(shape, {
        depth: 0.094,
        bevelEnabled: false,
        curveSegments: 20,
      }),
      "#c78e4b",
    );
    body.rotation.x = -Math.PI / 2;
    api.contact = (i) => {
      const step = steps[i];
      if (!("size" in step || "socket" in step)) return;
      const index = "size" in step ? step.size : step.socket;
      return {
        at: knobs[index - 1].localToWorld(new V(0, 0.12, 0)),
        grip: 1,
        kind: "pinch",
      };
    };
    api.layout = (s) => pieces.forEach((update) => update(s));
    return api;
  }
  function tablets() {
    const api = lesson<colors.ColorState, colors.ColorAction>(
      "color-tablets",
      colors,
      colorCheck,
      (s) =>
        s.selected !== null
          ? "Choose the same color."
          : s.pairs.length === 3
            ? "Compare each pair. Tap to separate."
            : "Find two tablets of the same color.",
      [0, 3, 2, 5, 1, 4].map((id) => ({ type: "choose" as const, id })),
    );
    const tiles: T.Group[] = [];
    const pieces = colors.tablets.map(({ id, color, hex }) => {
      const obj = new T.Group();
      api.root.add(obj);
      tiles[id] = obj;
      mesh(obj, new T.BoxGeometry(0.14, 0.02, 0.1), hex, null);
      for (const sign of [-1, 1])
        mesh(
          obj,
          new T.BoxGeometry(0.016, 0.026, 0.108),
          "#fff5da",
        ).position.x = sign * 0.07;
      const home = new V(((id % 3) - 1) * 0.19, 0.014, id < 3 ? -0.069 : 0.069);
      obj.position.copy(home);
      let pair = -1;
      const button = target(
        "color-tablets",
        obj,
        0.012,
        () =>
          api.act(
            pair < 0
              ? { type: "choose", id }
              : { type: "separate", index: pair },
          ),
        () => true,
        0.153,
      );
      return (s: colors.ColorState) => {
        pair = s.pairs.findIndex((p) => p.includes(id));
        const selected = s.selected === id;
        button.ariaLabel =
          (pair < 0 ? "Choose " : "Separate ") +
          color +
          " tablet " +
          (id < 3 ? 1 : 2);
        button.classList.toggle("chosen", selected);
        const slot = [0, 5, 1, 2, 3, 4][id];
        const pos =
          pair < 0
            ? new V(
                ((slot % 3) - 1) * 0.21,
                selected ? 0.075 : 0.014,
                slot < 3 ? 0.06 : 0.21,
              )
            : new V(
                (pair - 1) * 0.21,
                0.014,
                s.pairs[pair][0] === id ? -0.222 : -0.111,
              );
        move(obj, active === api ? pos : home, 0.052);
      };
    });
    api.contact = (i) => ({
      at: tiles[[0, 3, 2, 5, 1, 4][i]].localToWorld(new V(0, 0.012, 0)),
      kind: "hold",
      grip: 1,
      yaw: 0.11,
    });
    api.layout = (s) => pieces.forEach((update) => update(s));
    return api;
  }
  function dressing() {
    const toggle = (index: number): dressingModel.DressingAction => ({
      type: "toggle-button",
      index,
    });
    const api = lesson<
      dressingModel.DressingState,
      dressingModel.DressingAction
    >(
      "dressing-frame",
      dressingModel,
      dressingCheck,
      (s) =>
        s.fabric === "separated"
          ? "Bring the two panels back together."
          : s.openedFabric
            ? "Fasten each button through its hole."
            : s.closed.some(Boolean)
              ? "Touch each button to unfasten it."
              : "Open the two sides of the fabric.",
      [
        ...[0, 1, 2, 3].map(toggle),
        { type: "separate" },
        { type: "join" },
        ...[0, 1, 2, 3].map(toggle),
      ],
    );
    const frame = dressingFrame(api.root, wood, cloth);
    api.contact = (i) => {
      const button = frame.buttons[i < 4 ? i : i > 5 ? i - 6 : 1];
      return {
        at: button.localToWorld(new V(0, 0.009, 0)),
        grip: 1,
        kind: "pinch",
        yaw: 0.36,
      };
    };
    const controls = frame.buttons.map((b, i) =>
      target(
        "dressing-frame",
        b,
        0.006,
        () => api.act(toggle(i)),
        () => api.state.fabric === "joined",
        0.095,
      ),
    );
    api.details = (s) => ({
      fabric: !s.closed.some(Boolean) ? s.fabric : undefined,
    });
    api.layout = (s) => {
      controls.forEach(
        (b, i) =>
          (b.ariaLabel =
            (s.closed[i] ? "Unfasten" : "Fasten") + " button " + (i + 1)),
      );
      if (active !== api) frame.update(s, true, 1);
    };
    api.animate = (s, amount) => frame.update(s, false, amount);
    frame.update(api.state, true, 1);
    return api;
  }
  function pouring() {
    const api = lesson<pourModel.PourState, pourModel.PourAction>(
      "pouring",
      pourModel,
      pourCheck,
      (s) =>
        !s.held
          ? s.spilled
            ? "Wipe the water from the tray."
            : !s.source
              ? "Start again with a full pitcher."
              : "Touch the pitcher to lift it."
          : s.tilt && !s.source
            ? "Bring the pitcher upright."
            : !s.source
              ? "Return the pitcher to the tray."
              : s.tilt > 25
                ? s.overCup
                  ? "Watch the water rise in the cup."
                  : s.spilled
                    ? "Water is on the tray. Bring the pitcher upright and move over the cup."
                    : "Bring the pitcher upright and move over the cup."
                : s.overCup
                  ? "Tilt slowly to pour."
                  : "Touch the cup to move the spout over it.",
      [
        { type: "pick-up" },
        { type: "position", overCup: true },
        { type: "tilt", angle: 62 },
        { type: "tilt", angle: 0 },
        { type: "return" },
      ],
    );
    const tray = pouringTray(api.root, wood);
    api.contact = () => ({
      at: tray.jug.localToWorld(new V(-0.125, 0.102, 0)),
      kind: "pinch",
      grip: 1,
      yaw: -1.22,
      roll: -0.08,
    });
    const jug = target(
      "pouring",
      tray.jug,
      0.157,
      () => api.act({ type: "pick-up" }),
      () => !api.state.held && api.state.source > 0,
      0.18,
    );
    jug.ariaLabel = "Lift pitcher";
    const cup = target(
      "pouring",
      tray.cup,
      0.15,
      () => api.act({ type: "position", overCup: true }),
      () => api.state.held && !api.state.overCup && !api.state.tilt,
      0.17,
    );
    cup.ariaLabel = "Move over cup";
    const spill = target(
      "pouring",
      tray.puddle,
      0,
      () => api.act({ type: "wipe" }),
      () => !api.state.held && api.state.spilled > 0,
      0.12,
    );
    spill.ariaLabel = "Wipe water";
    api.details = (s) => ({ pour: s });
    api.animate = (s, amount) => tray.update(s, amount);
    api.layout = (s) => {
      if (active !== api) tray.update(s, 1);
    };
    api.flowing = tray.canPour;
    api.advance = (s, dt) => pourModel.reduce(s, { type: "tick", seconds: dt });
    tray.update(api.state, 1);
    return api;
  }
  const primary = age === "3-6y";
  const lessons = {
    pouring: primary || age === "18m-3y" ? pouring() : null,
    "dressing-frame": primary ? dressing() : null,
    "cylinder-blocks": primary ? block() : null,
    "color-tablets": primary ? tablets() : null,
  };
  let active: (typeof lessons)[Id] | null = null;
  return {
    enter(id: Id) {
      active = lessons[id];
      active?.enter();
    },
    leave() {
      const last = active;
      active = null;
      last?.leave();
      for (const { button } of controls) button.hidden = true;
      notify(null);
    },
    reset: () => active?.reset(),
    pour: (a: pourModel.PourAction) => lessons.pouring?.act(a),
    fabric: (a: dressingModel.DressingAction) =>
      lessons["dressing-frame"]?.act(a),
    check: () => active?.check(),
    demonstration: (t: number) => active?.touch(t),
    demo: () => active?.demo(),
    draw(
      t: number,
      dt: number,
      camera: T.PerspectiveCamera,
      w: number,
      h: number,
      paused: boolean,
      demo: boolean,
    ) {
      const playing = active?.tick(t, dt, paused);
      const moving = motions.size > 0;
      for (const [obj, m] of motions) {
        const p = T.MathUtils.clamp((t - m.start) / m.duration, 0, 1);
        obj.position.lerpVectors(m.from, m.to, p * p * (3 - 2 * p));
        obj.position.y += 4 * m.height * p * (1 - p);
        if (p === 1) motions.delete(obj);
      }
      if (!active) return moving;
      active.root.updateMatrixWorld();
      for (const {
        id,
        button,
        object,
        height,
        active: enabled,
        width,
      } of controls) {
        button.hidden =
          active !== lessons[id] ||
          demo ||
          motions.has(lessons[id]!.root) ||
          !enabled();
        if (button.hidden) continue;
        const pos = new V(0, height, 0).applyMatrix4(object.matrixWorld);

        const pixels =
          (width * h) /
          (2 *
            pos.distanceTo(camera.position) *
            Math.tan((camera.fov * Math.PI) / 360));
        pos.project(camera);
        button.style.width = button.style.height =
          Math.max(28, Math.min(pixels, 112)) + "px";
        button.style.transform =
          "translate(" +
          ((1 + pos.x) * w) / 2 +
          "px," +
          ((1 - pos.y) * h) / 2 +
          "px) translate(-50%,-50%)";
      }
      return moving || playing;
    },
    dispose() {
      active?.flush();
      controls.forEach((c) => c.button.remove());
    },
  };
}
