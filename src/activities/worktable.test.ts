import { projectIds } from "../content/en/community";
import { describe, expect, it } from "vitest";
import { rooms, materialsForRoom } from "../content/materials";
import { lessons } from "../../walkthrough/bench";
import { isTableId } from "../../walkthrough/table";
import { lesson } from "../../walkthrough/bench/lesson";
import type { Surface } from "../../walkthrough/bench/surface";
import * as puzzle from "./shape-puzzle/model";
import { materialVersion } from "./shared/materialSession";
import {
  restoreActivitySession,
  saveActivitySession,
  forgetActivitySession,
} from "./shared/activitySession";
import { puzzleCheck } from "./shared/checkWork";

describe("In-room activities", () => {
  it("provides an interaction for every material in every room", () => {
    const catalog = new Set<string>(
      Object.values(rooms).flatMap((room) =>
        materialsForRoom(room).map((m) => m.id),
      ),
    );
    for (const id of ["science-lab", ...projectIds]) catalog.add(id);
    for (const id of catalog) {
      expect(
        [id === "pink-tower", isTableId(id), Object.hasOwn(lessons, id)].filter(
          Boolean,
        ),
        id,
      ).toHaveLength(1);
    }
    for (const id of Object.keys(lessons)) expect([...catalog]).toContain(id);
  });
  it("preserves shared work when leaving a classroom during a demonstration", () => {
    const definition = {
      ...puzzle,
      ...materialVersion("shape-puzzle"),
      checkWork: puzzleCheck,
    };
    const before = puzzle.reduce(puzzle.initialState(), {
      type: "lift",
      shape: "triangle",
    });
    saveActivitySession(definition, before);
    let shown = puzzle.initialState();
    let act: (a: puzzle.PuzzleAction) => void = () => {};
    const create = lesson<puzzle.PuzzleState, puzzle.PuzzleAction>(
      definition,
      (_, s, dispatch) => {
        shown = s;
        act = dispatch;
      },
      [[{ type: "lift", shape: "square" }]],
    );
    const session = create(
      {} as Surface,
      () => session.render(false),
      undefined,
      "shape-puzzle",
    );
    session.render(false);
    expect(shown).toEqual(before);
    act({ type: "lift", shape: "circle" });
    const after = shown;
    session.demo();
    session.tick(session.nextStep);
    expect(shown.lifted).toEqual(["square"]);
    session.dispose?.();
    expect(restoreActivitySession(definition).state).toEqual(after);
    forgetActivitySession(definition);
  });
  it("isolates a movement example and restores the learner's arrangement", () => {
    let state = puzzle.initialState();
    let dispatch: (a: puzzle.PuzzleAction) => void = () => {};
    const create = lesson<puzzle.PuzzleState, puzzle.PuzzleAction>(
      { ...puzzle, checkWork: puzzleCheck },
      (_, s, act) => {
        state = s;
        dispatch = act;
      },
      [[{ type: "lift", shape: "square" }]],
    );
    const session = create({} as Surface, () => {
      session.render(false);
    });
    session.render(false);
    dispatch({ type: "lift", shape: "triangle" });
    const saved = state;
    session.demo();
    session.tick(session.nextStep);
    expect(state.lifted).toEqual(["square"]);
    dispatch({ type: "lift", shape: "circle" });
    expect(state.lifted).toEqual(["square"]);
    session.tick(session.nextStep);
    expect(state).toEqual(saved);
    session.demo();
    session.reset();
    session.tick(Infinity);
    expect(state).toEqual(puzzle.initialState());
  });
});
