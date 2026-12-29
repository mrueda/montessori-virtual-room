import * as T from "three";
import type { createHand, Skin } from "./demonstratorHand";

type Hand = Awaited<ReturnType<typeof createHand>>;
export type Touch = {
  at: T.Vector3;
  kind: "hold" | "pinch" | "point";
  grip: number;
  yaw?: number;
  roll?: number;
};

// Each activity supplies a point on the live object in metres. Loading is
// independent of the room and never prevents the object demo from playing.
export function workHand(scene: T.Scene, redraw: () => void) {
  let hand: Hand | undefined;
  let request: AbortController | undefined;
  let actor: Skin | undefined;
  let started = 0;
  function dispose() {
    request?.abort();
    request = undefined;
    hand?.dispose();
    hand = undefined;
    started = 0;
  }
  function show(
    t: number,
    touch: Touch | undefined,
    reduced: boolean,
    skin: Skin,
  ) {
    if (!touch) {
      if (hand) hand.root.visible = false;
      started = 0;
      return;
    }
    if (actor !== skin) {
      dispose();
      actor = skin;
    }
    if (!request) {
      const current = new AbortController();
      request = current;
      void import("./demonstratorHand")
        .then(({ createHand }) => createHand(skin, current.signal))
        .then((asset) => {
          if (current.signal.aborted) return asset.dispose();
          hand = asset;
          hand.root.visible = false;
          // The room's shadow map is static. A cached silhouette would
          // remain on the mat once the fingers had moved away.
          hand.root.traverse((node) => {
            node.castShadow = false;
          });
          scene.add(hand.root);
          redraw();
        })
        .catch(() => {
          /* The material itself continues to demonstrate. */
        });
    }
    if (!hand) return;
    const { root } = hand;
    root.visible = true;
    root.rotation.set(0, touch.yaw ?? 0, touch.roll ?? 0, "YXZ");
    hand.pose(touch.grip, touch.kind);
    root.position.copy(touch.at);
    if (!started) started = t;
    if (!reduced && t - started < 350) {
      const reach = 1 - T.MathUtils.smoothstep(t - started, 0, 350);
      root.position.x += 0.12 * reach;
      root.position.z += 0.32 * reach;
      root.position.y += 0.08 * reach;
      redraw();
    }
  }
  return { show, dispose };
}
