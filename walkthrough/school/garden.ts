import { greenhouse } from "./greenhouse";
import * as T from "three";
import type { Space, Finishes } from "../architecture";
import { randomSequence } from "../textures";
import type { Foliage } from "./orchard";
import { terracotta, limestone, skyTexture } from "./gardenTextures";

const iron = "#426559",
  clay = "#bc633c",
  trim = "#f5eace";
const up = new T.Vector3(0, 1, 0);

// Model leaves and petals together. Even the whole strip of wildflowers
// needs only one indexed mesh, with a different tint at each stem and tip.
export function flowers(space: Space) {
  const rand = randomSequence(442);
  const position: number[] = [],
    color: number[] = [],
    indices: number[] = [];
  const palette = new Map<string, T.Color>();
  function point(x: number, y: number, z: number, tint: string, light: number) {
    if (!palette.has(tint)) palette.set(tint, new T.Color(tint));
    const { r, g, b } = palette.get(tint)!;
    position.push(x, y, z);
    color.push(r * light, g * light, b * light);
  }
  function leaf(
    x: number,
    y: number,
    z: number,
    a: number,
    length: number,
    width: number,
    rise: number,
    tint: string,
  ) {
    const i = position.length / 3,
      dx = Math.sin(a),
      dz = Math.cos(a);
    const petal = width > length * 0.32;
    const edge = petal ? 0.59 : 0.7;
    // Raised midrib and a cupped rim, with shade where the leaves meet.
    function at(u: number, v: number, shade: number, fold = 0) {
      point(
        x + length * u * dx - width * v * dz,
        y + rise * u + fold * width,
        z + length * u * dz + width * v * dx,
        tint,
        shade,
      );
    }
    at(0, 0, 0.37);
    at(0.47, 0, 0.86, 0.27);
    at(edge, 1, 0.75);
    at(petal ? 0.86 : 1, petal ? 0.78 : 0, 1.14, 0.28);
    at(edge, -1, 1.02);
    indices.push(i, i + 1, i + 2, i, i + 4, i + 1, i + 1, i + 3, i + 2);
    if (petal) {
      at(0.86, -0.78, 1.04, 0.28);
      at(1.02, 0, 1.22, 0.39);
      indices.push(
        i + 1,
        i + 5,
        i + 6,
        i + 1,
        i + 6,
        i + 3,
        i + 1,
        i + 4,
        i + 5,
      );
    } else indices.push(i + 1, i + 4, i + 3);
  }
  function bloom(x: number, y: number, z: number, size: number, tint: string) {
    const h = (0.61 + rand() * 0.45) * size;
    const angle = rand() * 6.28,
      green = rand() > 0.42 ? "#648038" : "#488250";
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + angle;
      leaf(
        x,
        y,
        z,
        a,
        (0.24 + rand() * 0.23) * size,
        0.085 * size,
        h * (0.35 + rand() * 0.36),
        green,
      );
    }
    const i = position.length / 3;
    point(x - size * 0.014, y, z, green, 0.72);
    point(x + size * 0.014, y, z, green, 0.78);
    point(x + 0.009 * size, y + h, z, green, 1);
    point(x - 0.009 * size, y + h, z, green, 0.78);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    point(x, y, z - size * 0.014, green, 0.72);
    point(x, y, z + size * 0.014, green, 0.78);
    point(x, y + h, z + size * 0.009, green, 1);
    point(x, y + h, z - size * 0.009, green, 0.78);
    indices.push(i + 4, i + 5, i + 6, i + 4, i + 6, i + 7);
    const r = (0.12 + rand() * 0.064) * size;
    for (let j = 0; j < 7; j++) {
      const a = angle + (j * Math.PI * 2) / 7;
      leaf(
        x,
        y + h,
        z,
        a,
        r,
        r * 0.44,
        r * (0.42 + 0.59 * Math.sin(a + angle)),
        tint,
      );
    }
    const middle = position.length / 3;
    point(x, y + h + r * 0.36, z, "#ffcf59", 1.24);
    for (let j = 0; j < 7; j++) {
      const a = (j * 6.283) / 7;
      point(
        x + Math.cos(a) * r * 0.33,
        y + h + r * 0.13,
        z + Math.sin(a) * r * 0.33,
        "#df941e",
        0.82,
      );
      indices.push(middle, middle + 1 + j, middle + 1 + ((j + 1) % 7));
    }
  }
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute("position", new T.Float32BufferAttribute(position, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(color, 3));
    const patch = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        name: "Garden flowers",
        vertexColors: true,
        side: T.DoubleSide,
      }),
    );
    patch.castShadow = true;
    space.scene.add(patch);
  }
  return { bloom, finish };
}

export function garden(space: Space, finishes: Finishes, leaves: Foliage) {
  const { box, board, block, cyl, mesh, contact, rand, scene } = space;
  const { bloom, finish } = flowers(space);
  const greens = ["#64944e", "#9fbc53", "#6d9650", "#82a755"];
  const colors = ["#e87251", "#ffd653", "#fff3d4", "#dd5369", "#ab93c5"];
  const ceramic = finishes.texture(terracotta);
  const pot = (x: number, y: number, z: number, r: number, kind: number) => {
    // Turn the wall and lip as a single piece, including the inside rim.
    const profile = [
      [0.68, 0],
      [0.73, 0.02],
      [0.735, 0.1],
      [0.93, 0.79],
      [1, 0.81],
      [1.025, 0.84],
      [1.025, 1.036],
      [0.99, 1.07],
      [0.907, 1.07],
      [0.89, 1.02],
      [0.88, 0.9],
    ];
    const geo = new T.LatheGeometry(
      profile.map(([u, v]) => new T.Vector2(u * r, v * r)),
      r > 0.25 ? 36 : 20,
    );
    mesh(geo, space.surface("#d9926b", ceramic), x, y, z);
    cyl(
      x,
      y + 0.95 * r,
      z,
      r * 0.9,
      r * 0.89,
      r * 0.026,
      "#524032",
      finishes.texture(limestone),
      20,
    );
    contact(x, y, z, r * 3.6, r * 3.6);
    contact(x, y, z, r * 2.5, r * 2.6);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      bloom(
        x + Math.cos(a) * r * 0.58,
        y + 0.946 * r,
        z + Math.sin(a) * r * 0.58,
        r * (1.15 + rand() * 0.64),
        colors[kind],
      );
    }
  };
  // A walk-in, gable-roofed glasshouse frames the end of the stone path.
  const vents: T.Group[] = [];
  const front = -28.36,
    back = -32.84,
    middle = (front + back) / 2;
  // Grazing-angle reflections make the glass readable from the path
  // without a second render of the garden for every pane.
  const glass = new T.ShaderMaterial({
    name: "Garden reflections",
    uniforms: {
      dome: { value: finishes.texture(skyTexture) },
      tint: { value: new T.Color() },
    },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 world, paneNormal;
      void main(){
        world = (modelMatrix * vec4(position, 1.)).xyz;
        paneNormal = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 world, paneNormal;
      uniform sampler2D dome;
      uniform vec3 tint;
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        vec3 reflection=reflect(ray,paneNormal);
        vec2 uv=vec2(atan(reflection.z,-reflection.x)/6.2831853,asin(clamp(reflection.y,-1.,1.))/3.14159265+.5);
        float glint=pow(1.-abs(dot(ray,paneNormal)),4.);
        vec3 light=texture2D(dome,uv).rgb*tint;
        gl_FragColor=vec4(light*vec3(.69,.85,.96),.16+.48*glint);
        #include <colorspace_fragment>
      }`,
  });
  glass.forceSinglePass = true;
  const pane = (w: number, h: number, x: number, y: number, z: number) => {
    const m = mesh(new T.PlaneGeometry(w, h), glass, x, y, z, scene);
    m.castShadow = false;
    return m;
  };
  const beam = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint = iron,
  ) => box(x, y, z, w, h, d, tint);
  box(
    0,
    0.01,
    middle,
    5.69,
    0.06,
    4.52,
    "#cfbca3",
    finishes.texture(limestone),
  ).castShadow = false;
  for (let i = 0; i < 9; i++) {
    const plank = box(
      i * 0.62 - 2.48,
      0.047,
      middle,
      4.45,
      0.02,
      0.61,
      i % 2 ? "#dbbe92" : "#d6b38d",
      finishes.wood,
    );
    plank.rotation.y = Math.PI / 2;
    const uv = plank.geometry.attributes.uv;
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, uv.getX(j) * 2 + i * 0.32, uv.getY(j) * 0.34 + i * 0.52);
    plank.castShadow = false;
  }
  for (const s of [-1, 1]) {
    const x = s * 2.8;
    block(x, middle, 0.115, 4.5);
    box(x, 0.217, middle, 0.17, 0.48, 4.5, clay, ceramic);
    pane(4.44, 1.94, x, 1.42, middle).rotation.y = Math.PI / 2;

    // The two central panes pivot from the ridge.
    for (let i = 0; i < 5; i++) {
      const d = front - (i + 0.5) * 0.896;
      const roof = pane(3.1, 0.896, x * 0.5, 3.012, d);
      roof.rotation.set(-Math.PI / 2, 0, -s * Math.atan2(1.33, 2.8), "ZXY");
      if (i === 2) {
        const hinge = new T.Group();
        hinge.position.set(0, 3.68, d);
        scene.add(hinge);
        hinge.attach(roof);
        for (const edge of [-1, 1]) {
          const bar = beam(
            x * 0.5,
            3.012,
            d + edge * 0.405,
            3.1,
            0.048,
            0.045,
            trim,
          );
          bar.rotation.z = -s * Math.atan2(1.33, 2.8);
          hinge.attach(bar);
        }
        hinge.attach(beam(x, 2.36, d, 0.064, 0.057, 0.85, trim));
        vents.push(hinge);
      }
    }
    for (let i = 0; i < 6; i++) {
      const z = front - i * 0.896;
      beam(x, 1.18, z, 0.09, 2.4, 0.09);
      beam(x * 0.5, 3.015, z, 3.15, 0.095, 0.105).rotation.z =
        -s * Math.atan2(1.33, 2.8);
    }
    for (const y of [0.5, 1.48, 2.34]) beam(x, y, middle, 0.11, 0.08, 4.67);
    beam(x, 2.45, middle, 0.155, 0.095, 4.75, trim);
    for (const z of [middle - 1.42, middle + 1.43]) {
      const hanger = s * 1.72;
      const hook = cyl(
        hanger,
        2.575,
        z,
        0.008,
        0.008,
        0.57,
        iron,
        undefined,
        6,
      );
      hook.castShadow = false;
      for (const az of [0, 2.095, 4.19]) {
        const radial = new T.Vector3(
          0.213 * Math.cos(az),
          -0.39,
          0.213 * Math.sin(az),
        );
        const cord = cyl(
          hanger + radial.x / 2,
          2.1,
          z + radial.z / 2,
          0.006,
          0.006,
          radial.length(),
          iron,
          undefined,
          6,
        );
        cord.quaternion.setFromUnitVectors(up, radial.normalize());
      }
      cyl(hanger, 1.83, z, 0.22, 0.123, 0.16, "#c58a60", ceramic, 20);
      for (let j = 0; j < 6; j++) {
        const a = j * 2.4;
        const edge = new T.Vector3(Math.cos(a), 0.2, Math.sin(a)).normalize();
        leaves.sprig(
          new T.Vector3(
            hanger + edge.x * 0.211,
            1.85 + Math.sin(5 * a) * 0.095,
            z + edge.z * 0.21,
          ),
          edge,
          0.61,
          greens[j % 4],
          1,
        );
      }
    }
    // Plant benches against the two long walls.
    block(s * 2.29, middle, 0.89, 3.51);
    board(s * 2.29, 0.843, middle, 0.89, 0.078, 3.51);
    board(s * 2.29, 0.28, middle, 0.86, 0.06, 3.48);
    for (const side of [-1, 1])
      for (const dz of [-1.52, 1.52])
        beam(s * 2.29 + side * 0.36, 0.42, middle + dz, 0.083, 0.82, 0.083);
    for (let i = 0; i < 6; i++) {
      const z = middle - 0.25 * 5 + 0.5 * i;
      pot(s * 2.25, 0.882, z, 0.14 + rand() * 0.066, (i + (s + 1)) % 5);
      if (i % 2 === 0) pot(s * 2.22, 0.31, z, 0.14, i);
    }
    pot(s * 1.36, -0.03, front + 0.51, 0.335, s < 0 ? 3 : 1);
    block(s * 1.36, front + 0.51, 0.66, 0.66);
    // The front bays flank an open door. The back is glazed across its full width.
    for (const z of [front, back]) {
      const w = z === front ? 1.91 : 2.8,
        mid = s * (2.8 - w / 2);
      box(mid, 0.205, z, w, 0.5, 0.18, clay, ceramic);
      for (let j = 1; j <= 4; j++)
        beam(mid, 0.025 + j * 0.09, z, w, 0.011, 0.187, "#a56349");
      beam(mid, 0.492, z, w, 0.08, 0.23, trim);
      pane(w, 1.86, mid, 1.43, z);
      for (const y of [1.48, 2.34]) beam(mid, y, z, w, 0.085, 0.12);
      for (let j = 1; j <= 2; j++)
        beam(s * (2.8 - (j * w) / 2), 1.2, z, 0.085, 2.42, 0.09);
      for (const dx of [0.91, 1.82])
        beam(
          s * dx,
          2.35 + (2.8 - dx) * 0.235,
          z,
          0.055,
          (2.8 - dx) * 0.47,
          0.07,
        );
    }
    block(s * 1.84, front, 1.94, 0.18);
    beam(s * 0.887, 1.21, front + 0.07, 0.142, 2.42, 0.16, trim);
  }
  block(0, back, 5.62, 0.18);
  beam(0, 3.7, middle, 0.16, 0.154, 4.81);
  for (const z of [front, back]) {
    beam(0, 2.35, z, 5.8, 0.14, 0.15);
    beam(0, 3.01, z, 0.079, 1.33, 0.092);
    const g = new T.BufferGeometry();
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [-2.8, 2.35, 0, 2.8, 2.35, 0, 0, 3.68, 0],
        3,
      ),
    );
    g.computeVertexNormals();
    mesh(g, glass, 0, 0, z, scene).castShadow = false;
  }
  for (const x of [-1, 1]) {
    const b = beam(x * 1.4, 3.04, front + 0.084, 3.26, 0.125, 0.11, trim);
    b.rotation.z = -x * Math.atan2(1.33, 2.8);
  }
  beam(0, 2.38, front + 0.101, 1.96, 0.122, 0.18, trim);
  // The vegetable bed by the terrace has its own changing crops.
  for (const side of [-1, 1]) {
    const x = side * 2.28;
    block(x, -13.97, 0.78, 0.78);
    pot(x, 0, -13.97, 0.39, side < 0 ? 0 : 3);
    pot(x + side * 0.61, 0, -13.71, 0.205, 2);
    block(x + side * 0.61, -13.71, 0.38, 0.38);
    for (let i = 0; i < 53; i++) {
      const t = rand(),
        z = -14.86 - t * 1.8;
      bloom(
        side * (1.5 + rand() * 2.42 + t * 0.59),
        -0.04,
        z,
        0.19 + rand() * 0.32,
        colors[i % 5],
      );
    }
    for (let i = 0; i < 47; i++) {
      bloom(
        side * (3.25 + rand() * 2.84),
        -0.04,
        -28.45 - rand() * 1.08,
        0.28 + rand() * 0.45,
        colors[i % 4],
      );
    }
    for (let j = 0; j < 6; j++) {
      const x = side * (3.35 + j * 0.489);
      leaves.sprig(
        new T.Vector3(x, 0.26, -29.03),
        up,
        1.28,
        greens[j % 4],
        0.92,
      );
    }
  }
  // Trailing vines soften the outer edge of the pergola.
  for (let j = 0; j < 24; j++) {
    const x = -12.26 + j * 0.31,
      z = -14.42 + rand() * 0.57;
    const length = rand() * 0.52;
    for (let k = 0; k < 4; k++) {
      const y = 3.35 - length * k * 0.6;
      leaves.sprig(
        new T.Vector3(x, y, z),
        new T.Vector3(0.26 * rand(), 0.35, 1).normalize(),
        0.96 - k * 0.153,
        greens[j % 4],
        0.83 + rand() * 0.35,
      );
      if (k === 3 && j % 2 === 1) bloom(x, y - 0.05, z + 0.1, 0.205, colors[4]);
    }
  }
  finish();
  return greenhouse(space, finishes, glass, vents);
}
