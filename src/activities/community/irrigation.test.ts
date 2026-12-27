import { afterEach, describe, expect, it, vi } from "vitest";
import {
  irrigationSession,
  irrigate,
} from "../../../walkthrough/school/irrigationState";
import { rainwater } from "../../../walkthrough/bench/community";
import type { Surface } from "../../../walkthrough/bench/surface";
import { isComplete, reading } from "./model";

function classroom() {
  const actions = new Map<string, () => void>();
  const surface = {
    tool: (label: string, act: () => void) => actions.set(label, act),
    hit: (
      label: string,
      _x: number,
      _z: number,
      _w: number,
      _h: number,
      act: () => void,
    ) => actions.set(label, act),
    box: () => {},
    disk: () => {},
    label: () => {},
    ball: () => ({ scale: { set: () => {} }, rotation: {} }),
  } as unknown as Surface;
  const lesson = rainwater(surface, () => {});
  return {
    ...lesson,
    perform(label: string) {
      actions.clear();
      lesson.render(false);
      actions.get(label)!();
    },
  };
}

describe("Rain harvest across the adolescent classroom and schoolyard", () => {
  afterEach(() => irrigate("reset"));
  it("uses the same water on the tabletop and in both beds", () => {
    const desk = classroom();
    desk.perform("Connect barrel");
    desk.perform("Run shower");
    desk.perform("Water bed A");
    expect(reading(irrigationSession.read()).left).toBe(70);
    irrigate("bed-0");
    irrigate("bed-0");
    for (let i = 0; i < 4; i++) irrigate("bed-1");
    const back = classroom();
    back.perform("Water bed B");
    expect(isComplete(irrigationSession.read())).toBe(true);
    expect(back.render(false).complete).toBe(true);
    expect(reading(irrigationSession.read()).levels).toEqual([0, 0]);
    back.reset();
    expect(irrigationSession.read().rained).toBe(false);
  });
  it("preserves the visitor's work when a classroom example plays", () => {
    irrigate("rain");
    const desk = classroom();
    const before = irrigationSession.read();
    const changed = vi.fn();
    const unsubscribe = irrigationSession.subscribe(changed);
    try {
      desk.demo();
      desk.tick(Infinity);
      desk.tick(Infinity);
      expect(irrigationSession.read()).toBe(before);
      desk.demo();
      expect(changed).not.toHaveBeenCalled();
      expect(reading(before).lost).toBe(20);
      desk.perform("Retry shower");
      expect(changed).toHaveBeenCalledOnce();
    } finally {
      unsubscribe();
    }
    desk.perform("Connect barrel");
    expect(changed).toHaveBeenCalledOnce();
  });
});
