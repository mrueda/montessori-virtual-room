import * as T from "three";
import type { Actor } from "./cast";
import faces from "./lipShapes.json";

// Each sparse row holds a Body vertex index followed by three relative
// XYZ offsets in tenths of a millimetre. The third shape combines the two
// mouthStretch sides from Avatar Studio (see public/guide/source.md).
const names = ["mouthPucker", "mouthFunnel", "mouthStretch"];

/** Install once on a freshly loaded guide before the renderer sees it. */
export function addLipShapes(root: T.Group, id: Actor) {
  const shape = (faces as Partial<Record<Actor, (typeof faces)["guide"]>>)[id];
  if (!shape) return;
  const body = root.getObjectByName("Body") as T.SkinnedMesh | undefined;
  if (!body?.isSkinnedMesh) return;
  const {
    geometry,
    morphTargetDictionary: keys,
    morphTargetInfluences: weights,
  } = body;
  const { position, normal, color } = geometry.morphAttributes;
  const { count, rows } = shape;
  // The packed guides have only relative position targets. If a replacement
  // mesh uses other channels or a different topology, retain its own shapes.
  if (
    !keys ||
    !weights ||
    !position ||
    normal ||
    color ||
    !geometry.morphTargetsRelative ||
    geometry.attributes.position.count !== count ||
    weights.length !== position.length ||
    names.some((name) => name in keys)
  )
    return;
  names.forEach((name, i) => {
    const delta = new T.BufferAttribute(new Float32Array(count * 3), 3);
    delta.name = name;
    const offset = 1 + i * 3;
    for (const row of rows)
      delta.setXYZ(
        row[0],
        row[offset] / 10000,
        row[offset + 1] / 10000,
        row[offset + 2] / 10000,
      );
    // Keep existing indices and the live weights already used by the rig.
    keys[name] = position.length;
    position.push(delta);
    weights.push(0);
  });
}
