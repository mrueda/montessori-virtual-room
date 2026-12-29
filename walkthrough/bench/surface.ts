import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export { red, blue } from "../../src/content/materialColors";
export type Point = [number, number];
export type Tool =
  | { label: string; run: () => void }
  | {
      label: string;
      options: string[];
      selected: number;
      choose: (index: number) => void;
    };
type Drag = (phase: "start" | "move" | "end", x: number, z: number) => void;
export const wood = "#e9bd86",
  ivory = "#fff8e4",
  ink = "#253e38";
export class Surface {
  root = new T.Group();
  private cache = new Map<string, T.BufferGeometry | T.Material | T.Texture>();
  private hits = new Map<
    string,
    {
      button: HTMLButtonElement;
      x: number;
      z: number;
      w: number;
      d: number;
      y: number;
    }
  >();
  private keys = new Set<string>();
  private objects = new Map<string, T.Object3D>();
  private motions = new Map<
    T.Object3D,
    { from: T.Vector3; to: T.Vector3; start: number }
  >();
  private parent = this.root;
  private camera = new T.PerspectiveCamera();
  lab?: {
    step: number;
    mark: number;
    records: number[];
    set: (value: number) => void;
  };
  tools: Tool[] = [];
  answer?: { value: string; set: (value: string) => void };
  message = "";
  order?: number;
  demonstrating = false;
  private carry?: { object: T.Object3D; key: string };
  constructor(
    private host: HTMLElement,
    private reduced: MediaQueryList,
    private redraw: () => void,
  ) {
    this.root.scale.setScalar(0.001);
  }
  get<G extends T.BufferGeometry | T.Material | T.Texture>(
    key: string,
    create: () => G,
  ) {
    if (!this.cache.has(key)) this.cache.set(key, create());
    return this.cache.get(key) as G;
  }
  start() {
    this.root.clear();
    this.carry = undefined;
    this.keys.clear();
    this.motions.clear();
    this.tools = [];
    this.lab = undefined;
    this.answer = undefined;
    this.message = "";
    this.box(500, 280, 1040, 590, 10, "#738f80", -10);
    this.box(500, 280, 1024, 574, 4, "#e8e1c9", -3);
  }
  finish() {
    for (const [key, h] of this.hits)
      if (!this.keys.has(key)) {
        h.button.remove();
        this.hits.delete(key);
      }
    for (const key of this.objects.keys())
      if (!this.keys.has(key)) this.objects.delete(key);
  }
  dispose() {
    this.root.clear();
    this.carry = undefined;
    this.keys.clear();
    this.finish();
    this.motions.clear();
    this.cache.forEach((o) => o.dispose());
    this.cache.clear();
  }
  piece(key: string, x: number, z: number, y: number, draw: () => void) {
    const group = new T.Group();
    this.parent.add(group);
    group.position.set(x, y, z);
    const last = this.objects.get(key);
    if (
      last &&
      !this.reduced.matches &&
      last.position.distanceTo(group.position) > 1
    ) {
      if (this.demonstrating && !this.carry)
        this.carry = { object: group, key };
      this.motions.set(group, {
        from: last.position.clone(),
        to: group.position.clone(),
        start: performance.now(),
      });
    }
    this.keys.add(key);
    this.objects.set(key, group);
    const previous = this.parent;
    this.parent = group;
    draw();
    this.parent = previous;
    return group;
  }
  mesh(
    geometry: T.BufferGeometry,
    x: number,
    z: number,
    y: number,
    color: string,
  ) {
    const material = this.get(
      color,
      () => new T.MeshStandardMaterial({ color, roughness: 0.72 }),
    );
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    this.parent.add(m);
    m.receiveShadow = true;
    m.castShadow = true;
    return m;
  }
  box(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: string,
    y = 0,
  ) {
    const g = this.get(
      "box" + [w, d, h],
      () =>
        new RoundedBoxGeometry(
          w,
          h,
          d,
          1,
          Math.min(5, h * 0.25, w * 0.2, d * 0.2),
        ),
    );
    return this.mesh(g, x, z, y + h / 2, color);
  }
  disk(
    x: number,
    z: number,
    r: number,
    h: number,
    color: string,
    y = 0,
    fraction = 1,
  ) {
    const g = this.get(
      "disk" + [r, h, fraction],
      () =>
        new T.CylinderGeometry(
          r,
          r,
          h,
          r > 40 ? 64 : 24,
          1,
          false,
          Math.PI,
          2 * Math.PI * fraction,
        ),
    );
    return this.mesh(g, x, z, y + h / 2, color);
  }
  ball(x: number, z: number, r: number, color: string, y = 0) {
    return this.mesh(
      this.get("ball" + r, () => new T.SphereGeometry(r, 16, 12)),
      x,
      z,
      y + r,
      color,
    );
  }
  shape(
    x: number,
    z: number,
    points: Point[],
    h: number,
    color: string,
    y = 0,
    holes: Point[][] = [],
  ) {
    const vectors = (list: Point[]) =>
      list.map(([a, b]) => new T.Vector2(a, -b));
    const g = this.get("poly" + JSON.stringify([points, h, holes]), () => {
      const s = new T.Shape(vectors(points));
      s.holes = holes.map((l) => new T.Path(vectors(l)));
      return new T.ExtrudeGeometry(s, {
        depth: h,
        bevelEnabled: false,
      }).rotateX(-Math.PI / 2);
    });
    return this.mesh(g, x, z, y, color);
  }
  print(
    key: string,
    x: number,
    z: number,
    w: number,
    d: number,
    y: number,
    paint: (c: CanvasRenderingContext2D) => void,
    dynamic = false,
  ) {
    const id = "paint" + key;
    const texture = this.get(id, () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(w * 2);
      canvas.height = Math.ceil(d * 2);
      const ctx = canvas.getContext("2d")!;
      ctx.scale(2, 2);
      if (!dynamic) paint(ctx);
      const t = new T.CanvasTexture(canvas);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    });
    if (dynamic) {
      const c = (texture.image as HTMLCanvasElement).getContext("2d")!;
      c.clearRect(0, 0, w, d);
      c.save();
      paint(c);
      c.restore();
      texture.needsUpdate = true;
    }
    const material = this.get(
      "face" + id,
      () =>
        new T.MeshBasicMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
        }),
    );
    const m = new T.Mesh(
      this.get("plane" + [w, d], () => new T.PlaneGeometry(w, d)),
      material,
    );
    m.position.set(x, y, z);
    m.rotation.x = -Math.PI / 2;
    this.parent.add(m);
    return m;
  }
  label(
    value: string | number,
    x: number,
    z: number,
    size: number,
    y = 3,
    color = ink,
  ) {
    const text = String(value),
      w = Math.ceil(size * (text.length * 0.7 + 0.6)),
      d = size * 1.5;
    return this.print(
      JSON.stringify([text, size, color]),
      x,
      z,
      w,
      d,
      y,
      (c) => {
        c.font = "600 " + size + "px Georgia";
        c.fillStyle = color;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(text, w / 2, d / 2);
      },
    );
  }
  tool(label: string, run: () => void) {
    this.tools.push({ label, run });
  }
  hit(
    label: string,
    x: number,
    z: number,
    w: number,
    d: number,
    run: () => void,
    y = 15,
    drag?: Drag,
    pieceKey?: string,
  ) {
    const key = "hit" + label;
    const button =
      this.hits.get(key)?.button ?? document.createElement("button");
    if (!button.parentElement) {
      button.className = "bench-hit";
      button.setAttribute("aria-label", label);
      this.host.append(button);
    }
    button.onclick = (event) => {
      if (event.detail && button.dataset.dragged) {
        delete button.dataset.dragged;
        return;
      }
      run();
    };
    button.onpointerdown = drag
      ? (e) => {
          if (e.button !== 0 || !e.isPrimary) return;
          delete button.dataset.dragged;
          button.setPointerCapture(e.pointerId);
          const point = (event: PointerEvent) => {
            const ray = new T.Raycaster();
            ray.setFromCamera(
              new T.Vector2(
                (event.clientX / innerWidth) * 2 - 1,
                1 - (event.clientY / innerHeight) * 2,
              ),
              this.camera,
            );
            const p = ray.ray.intersectPlane(
              new T.Plane(
                new T.Vector3(0, 1, 0),
                -this.root.position.y - y * 0.001,
              ),
              new T.Vector3(),
            );
            return p
              ? p.sub(this.root.position).multiplyScalar(1000)
              : new T.Vector3(x, y, z);
          };
          const first = point(e);
          const send = (phase: Parameters<Drag>[0], event: PointerEvent) => {
            const pos = point(event);
            drag(phase, pos.x, pos.z);
          };
          const piece = pieceKey ? this.objects.get(pieceKey) : undefined;
          const origin = piece?.position.clone();
          let moved = false;
          button.onpointermove = (ev) => {
            if (ev.pointerId !== e.pointerId) return;
            if (piece && origin) {
              const dx = ev.clientX - e.clientX,
                dy = ev.clientY - e.clientY;
              if (!moved && Math.hypot(dx, dy) < 5) return;
              moved = true;
              this.motions.delete(piece);
              const pos = point(ev);
              piece.position.set(
                origin.x + pos.x - first.x,
                Math.max(origin.y + 34, 55),
                origin.z + pos.z - first.z,
              );
              this.redraw();
            } else send("move", ev);
          };
          const stop = () => {
            button.onpointermove = null;
            button.onlostpointercapture = null;
            button.onpointerup = null;
          };
          button.onpointerup = (ev) => {
            if (ev.pointerId !== e.pointerId) return;
            stop();
            if (moved) button.dataset.dragged = "true";
            if (!piece || moved) send("end", ev);
          };
          button.onlostpointercapture = (ev) => {
            stop();
            if (piece && origin) {
              piece.position.copy(origin);
              this.redraw();
            } else send("end", ev);
          };
          send("start", e);
        }
      : null;
    this.keys.add(key);
    this.hits.set(key, { button, x, z, w, d, y });
    return button;
  }
  get carried() {
    return this.carry;
  }
  draw(
    t: number,
    camera: T.PerspectiveCamera,
    width: number,
    height: number,
    hidden: boolean,
  ) {
    this.camera = camera;
    for (const [object, { from, to, start }] of this.motions) {
      const p = T.MathUtils.clamp(
        (t - start) / (this.demonstrating ? 720 : 340),
        0,
        1,
      );
      const travel = T.MathUtils.smoothstep(p, 0.1, 0.9);
      object.position.lerpVectors(from, to, travel);
      const lift = Math.min(
        62,
        Math.hypot(to.x - from.x, to.z - from.z) * 0.32,
      );
      object.position.y =
        T.MathUtils.lerp(from.y, to.y, T.MathUtils.smoothstep(p, 0, 1)) +
        Math.sin(Math.PI * p) * lift;
      if (p === 1) this.motions.delete(object);
    }
    const project = (x: number, z: number, y: number) =>
      new T.Vector3(x, y, z)
        .multiplyScalar(0.001)
        .add(this.root.position)
        .project(camera);
    for (const { button, x, z, w, d, y } of this.hits.values()) {
      if (button.hidden !== hidden) button.hidden = hidden;
      if (hidden) continue;
      const a = project(x, z, y),
        b = project(x + w / 2, z + d / 2, y);
      button.style.width = Math.max(10, (b.x - a.x) * width) + "px";
      button.style.height = Math.max(10, (a.y - b.y) * height) + "px";
      button.style.transform =
        "translate3d(" +
        ((a.x + 1) * width) / 2 +
        "px," +
        ((1 - a.y) * height) / 2 +
        "px,0) translate(-50%,-50%)";
    }
    return this.motions.size > 0;
  }
}
