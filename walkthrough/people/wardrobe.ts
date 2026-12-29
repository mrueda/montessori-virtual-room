import * as T from "three";
import { costumes, type Actor } from "./cast";

// A pin identifies a connected pattern piece in the indexed garment mesh.
// Some of these atlases also contain skin, jewellery and hands. Leave
// unpinned pieces untouched, even when they share the same texture.
type Cloth = [colour: string, midtone: number, pins: number[]];
const ivory = "#e8decb";
function panels(actor: Actor): Cloth[] {
  const { sleeve, trousers } = costumes[actor];
  switch (actor) {
    case "clara":
      return [
        [sleeve, 37, [0, 223, 273, 227, 255, 232, 317, 382, 61]],
        [ivory, 145, [587, 577, 380, 354]],
        [trousers, 29, [815, 820]],
      ];
    case "mia":
      return [
        [sleeve, 176, [0, 2, 209, 37, 239, 46, 986, 992, 181, 183, 157, 1055]],
        [ivory, 166, [708, 752, 709, 47, 711, 765]],
        [trousers, 96, [733, 734, 1242, 1286]],
      ];
    case "sofia":
      return [
        [sleeve, 151, [7, 14, 2]],
        [ivory, 159, [266]],
        [trousers, 159, [0, 1]],
        ["#865e3a", 61, [1268, 1271, 1267, 1313]],
      ];
    case "ella":
      return [
        [
          sleeve,
          134,
          [0, 7, 740, 888, 737, 886, 744, 890, 36, 197, 453, 397, 584, 678],
        ],
        [trousers, 98, [1269, 1270]],
      ];
    case "anna":
      return [
        ["#87463f", 79, [260, 257, 121, 519, 572, 626, 1146, 867]],
        ["#703a32", 64, [1205, 1185, 1357, 1292, 1373, 1195, 1306, 1358, 1291]],
        [sleeve, 150, [0, 269, 548, 536]],
        [trousers, 31, [884, 1169]],
        [
          "#925535",
          62,
          [
            1756, 1754, 1764, 1769, 1835, 1837, 1839, 1841, 1859, 1865, 1834,
            1904,
          ],
        ],
      ];
    default:
      return [];
  }
}

function seams(geometry: T.BufferGeometry) {
  const index = geometry.getIndex()!;
  const parent = new Uint32Array(geometry.attributes.position.count);
  for (let i = 0; i < parent.length; i++) parent[i] = i;
  function root(i: number): number {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  for (let i = 0; i < index.count; i += 3) {
    const a = root(index.getX(i));
    parent[root(index.getX(i + 1))] = a;
    parent[root(index.getX(i + 2))] = a;
  }
  return root;
}

// The original fabric weaves, dart shadows, buttonholes and seams come
// from the diffuse map. Change only the dye, compressing bright threads
// in the darker cloth. All the patterns use a single shader variant.
function tailor(mesh: T.SkinnedMesh, actor: Actor, pieces: Cloth[]) {
  const geometry = mesh.geometry;
  const { position, normal } = geometry.attributes;
  const root = seams(geometry);
  const tunic = actor === "anna" && mesh.name === "Outfit";
  const roundNeck = actor === "sofia" && mesh.name === "Outfit";
  const shell = actor === "clara" && mesh.name === "Outfit";
  const swatches = new Map<number, T.Vector4>();
  for (const [hex, midtone, pins] of pieces) {
    const c = new T.Color(hex);
    const level = new T.Color().setRGB(midtone / 255, 0, 0, T.SRGBColorSpace).r;
    const colour = new T.Vector4(c.r, c.g, c.b, 1 / level);
    for (const pin of pins) swatches.set(root(pin), colour);
  }
  const fabric = new T.Float32BufferAttribute(
    new Float32Array(position.count * 4),
    4,
  );
  const detail = new T.Float32BufferAttribute(
    new Float32Array(position.count),
    1,
  );
  for (let i = 0; i < position.count; i++) {
    const colour = swatches.get(root(i));
    if (!colour) continue;
    // Measure the neckline and cuff in the rest pose so hems bend with
    // the skin weights. This keeps the edge clean even on a large face.
    const x = Math.abs(position.getX(i)),
      y = position.getY(i);
    const z = position.getZ(i);
    let seam = 1;
    if (
      (roundNeck && root(i) === root(266)) ||
      (tunic && root(i) === root(548))
    ) {
      seam = 1.346 + 3.45 * x * x - y;
    } else if (shell && root(i) === root(354)) {
      seam = 1.335 + 3.5 * x * x - y;
    } else if (tunic && (root(i) === root(0) || root(i) === root(269))) {
      seam = 0.438 - (x * 0.68 + (1.42 - y) * 0.72 + (z + 0.07) * 0.18);
      const ease =
        0.007 *
        T.MathUtils.smoothstep(x, 0.16, 0.27) *
        T.MathUtils.smoothstep(seam, -0.005, 0.009);
      position.setXYZ(
        i,
        position.getX(i) + normal.getX(i) * ease,
        position.getY(i) + normal.getY(i) * ease,
        z + normal.getZ(i) * ease,
      );
    }
    detail.setX(i, seam);
    fabric.setXYZW(i, colour.x, colour.y, colour.z, colour.w);
  }
  geometry.setAttribute("fabric", fabric);
  geometry.setAttribute("hem", detail);
  const cloth = (mesh.material = (
    mesh.material as T.MeshStandardMaterial
  ).clone());
  cloth.roughness = 0.89;
  cloth.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float hem; attribute vec4 fabric; varying float vHem; varying vec4 vFabric;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvFabric = fabric; vHem = hem;",
      );
    shader.fragmentShader =
      "varying float vHem; varying vec4 vFabric;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
      if (vFabric.a > 0.0 && vHem > 0.0) {
        float shade = dot(diffuseColor.rgb, vec3(0.2126,0.7152,0.0722))*vFabric.a;
        if (vFabric.a > 35.0) shade = min(shade, 1.43);
        vec3 dyed = vFabric.rgb * (0.18 + 1.64*shade/(1.0+shade));
        if (vHem < 0.5) {
          float line = smoothstep(0.001,0.004,abs(vHem-0.012));
          dyed = vFabric.rgb * (0.87 + line * 0.13);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, dyed, smoothstep(0.0,0.002,vHem));
      }`,
      );
  };
}

export function dress(model: T.Object3D, actor: Actor) {
  const look = costumes[actor];
  model.traverse((part) => {
    if (!(part instanceof T.SkinnedMesh)) return;
    if (part.name === "Top_shirt" || part.name === "Top_tee")
      part.material.color.set(look.sleeve);
    if (part.name === "Trousers") part.material.color.set(look.trousers);
    if (actor === "luca" && part.name === "Top_shirt") {
      // The tail and waistband originally met edge to edge. Tuck the
      // rear hem inside the belt so a turn cannot expose the shirt.
      const p = part.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        if (y > 1.019 || z > 0 || Math.abs(x) > 0.18) continue;
        // Keep the outside fold above the waist, tuck only the inside edge.
        if (z < -0.1) p.setY(i, 1.023);
        else p.setXYZ(i, x * 0.945, y - 0.009, z + 0.009);
      }
    }
    if (part.name === "Outfit") tailor(part, actor, panels(actor));
    if (part.name === "Hands") {
      if (actor === "clara") tailor(part, actor, [[look.sleeve, 37, [0, 38]]]);
      if (actor === "mia") tailor(part, actor, [[look.sleeve, 176, [0, 36]]]);
    }
    if (actor === "teacher" && part.name === "Skin_tee") {
      tailor(part, actor, [
        [look.sleeve, 159, [1, 26]],
        ["#724530", 66, [1389, 1392, 1388, 1434]],
      ]);
    }
    if (part.name === "Shoes") {
      // The cuffs on these rigs were exported with the shoes, to allow
      // the feet and the bottom of the trousers to flex together.
      if (actor === "clara")
        tailor(part, actor, [
          ["#633e2e", 25, [12, 35, 119, 265, 223, 268, 220, 266]],
          [look.trousers, 29, [0, 21]],
        ]);
      if (actor === "sofia")
        tailor(part, actor, [[look.trousers, 159, [218, 512, 242, 536]]]);
      if (actor === "ella")
        tailor(part, actor, [[look.trousers, 98, [206, 33]]]);
      if (actor === "mia") tailor(part, actor, [[look.trousers, 96, [0, 27]]]);
      if (actor === "anna")
        tailor(part, actor, [[look.trousers, 31, [0, 85, 1, 64]]]);
      if (actor === "teacher")
        tailor(part, actor, [
          [look.trousers, 98, [222, 64, 278, 121, 316, 321]],
        ]);
      if (actor === "guide")
        tailor(part, actor, [
          [look.trousers, 98, [222, 64, 278, 121, 316, 320]],
        ]);
    }
  });
}
