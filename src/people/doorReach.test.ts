import { readFile } from "node:fs/promises";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { expect, test } from "vitest";
import { createDoorReach } from "../../walkthrough/school/doorReach";

async function guide() {
  const file = await readFile("public/guide/guide.glb");
  const { scene, animations } = await new GLTFLoader()
    .register(() => ({
      name: "untextured",
      loadMaterial: async () => new T.MeshBasicMaterial(),
    }))
    .parseAsync(Uint8Array.from(file).buffer, "");
  const mixer = new T.AnimationMixer(scene);
  mixer.clipAction(T.AnimationClip.findByName(animations, "Idle")!).play();
  mixer.update(0);
  return { scene, reach: createDoorReach(scene) };
}

test.each(["Left", "Right"] as const)(
  "%s fingers meet the moving pull and lever",
  async (side) => {
    const { scene, reach } = await guide();
    const sign = side === "Right" ? 1 : -1;
    const skin = scene.getObjectByName("Skin_shirt") as T.SkinnedMesh;
    const indices = skin.geometry.attributes.skinIndex;
    const finger = new RegExp("^mixamorig" + side + "Hand([A-Za-z]+)[123]$");
    const point = new T.Vector3();
    for (const pull of [true, false]) {
      if (pull) scene.position.set(-0.34 * sign, 0.011, 9.04);
      else scene.position.set(1.9 * sign, 0.006, 0.15);
      scene.rotation.y = pull ? Math.PI : (sign * Math.PI) / 2;
      for (const [weight, press] of [
        [0.56, 0],
        [0.6, 0],
        [0.7, 0],
        [0.9, 0],
        [1, 0],
        [1, 0.5],
        [1, 1],
      ]) {
        const angle = Math.asin(0.05 / 0.11) * press;
        const axis = pull
          ? new T.Vector3(0, 1, 0)
          : new T.Vector3(0, -Math.sin(angle), -Math.cos(angle));
        const target = pull
          ? new T.Vector3(-0.105 * sign, 1.173, 8.643 - 0.008 * press)
          : new T.Vector3(2.24 * sign, 1.1, 0.49).addScaledVector(axis, 0.11);
        reach.apply(target, side, weight);
        scene.updateMatrixWorld(true);

        // Check the skinned finger surfaces, not just the wrist or bones.
        const gaps = new Map<string, number>();
        for (let i = 0; i < indices.count; i++) {
          const bone = skin.skeleton.bones[indices.getX(i)];
          const digit = bone.name.match(finger)?.[1];
          if (!digit) continue;
          skin
            .getVertexPosition(i, point)
            .applyMatrix4(skin.matrixWorld)
            .sub(target);
          const along = point.dot(axis);
          if (Math.abs(along) > (pull ? 0.148 : 0.07)) continue;
          const gap =
            point.addScaledVector(axis, -along).length() -
            (pull ? 0.019 : 0.016);
          gaps.set(digit, Math.min(gaps.get(digit) ?? Infinity, gap));
        }
        if (weight === 1) expect(gaps.size).toBe(5);
        for (const gap of gaps.values()) {
          expect(gap).toBeGreaterThan(-0.0015);
          if (weight === 1) expect(gap).toBeLessThan(0.0015);
        }
      }
    }
  },
);

test("the arm stays bounded when the handle moves away and releases back to the mixer pose", async () => {
  const { scene, reach } = await guide();
  const joint = (name: string) =>
    scene.getObjectByName("mixamorigRight" + name)!;
  const position = (name: string) =>
    joint(name).getWorldPosition(new T.Vector3());
  const rest = new Map<T.Object3D, T.Quaternion>();
  scene.traverse((node) => {
    if (node instanceof T.Bone) rest.set(node, node.quaternion.clone());
  });
  const target = new T.Vector3(-0.22, 1.173, 1.5);
  for (const weight of [0.2, 0.6, 1, 0.5, 0]) {
    reach.apply(target, "Right", weight);
    const wrist = position("Hand");
    expect(wrist.distanceTo(position("Arm"))).toBeLessThan(0.49);
    const pointing = new T.Vector3(1, 0, 0).applyQuaternion(
      joint("Hand").getWorldQuaternion(new T.Quaternion()),
    );
    expect(pointing.angleTo(wrist.sub(position("ForeArm")))).toBeLessThan(0.73);
    reach.restore();
    for (const [bone, quaternion] of rest)
      expect(bone.quaternion.equals(quaternion)).toBe(true);
  }
});
