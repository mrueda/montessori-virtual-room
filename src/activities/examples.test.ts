import { expect, test } from "vitest";
import { materialSession } from "./shared/materialSession";
import {
  saveActivitySession,
  restoreActivitySession,
  forgetActivitySession,
} from "./shared/activitySession";
import { materials } from "../content/materials";
import type { ActivityDefinition } from "../domain/activity";

const modules = import.meta.glob<{
  default: ActivityDefinition<unknown, never>;
}>("./*/index.tsx", { eager: true });

test.each(materials)(
  "the 2D example for $id uses a fresh, complete arrangement",
  ({ id }) => {
    const definition = modules[`./${id}/index.tsx`].default;
    const fresh = definition.initialState();
    const first = definition.example!();
    expect(first.length).toBeGreaterThan(1);
    expect(first.every((s) => s.caption.trim())).toBe(true);
    expect(definition.isComplete(first.at(-1)!.state)).toBe(true);
    const replay = definition.example!();
    expect(replay).toEqual(first);
    expect(replay.at(-1)!.state).not.toBe(first.at(-1)!.state);
    expect(definition.initialState()).toEqual(fresh);
  },
);

test.each(materials)(
  "the 2D and 3D surfaces share $id work in both directions",
  ({ id }) => {
    const definition = modules[`./${id}/index.tsx`].default;
    const steps = definition.example!();
    const work = materialSession(id, definition);
    const mid = steps[Math.floor(steps.length / 2)].state;
    saveActivitySession(definition, mid);
    expect(work.read()).toEqual(definition.restoreState?.(mid) ?? mid);
    const final = steps.at(-1)!.state;
    work.write(final);
    work.flush();
    expect(restoreActivitySession(definition)).toEqual({
      restored: true,
      state: definition.restoreState?.(final) ?? final,
    });
    forgetActivitySession(definition);
  },
);
