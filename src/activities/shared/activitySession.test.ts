import { describe, expect, it } from "vitest";
import {
  activitySessionKey,
  forgetActivitySession,
  restoreActivitySession,
  saveActivitySession,
} from "./activitySession";
import * as tower from "../pink-tower/model";
import * as rods from "../number-rods/model";
import * as alphabet from "../movable-alphabet/model";
import * as transferring from "../transferring/model";

let sequence = 0;
function setup() {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
  const definition = {
    id: `test-${sequence++}`,
    version: 1,
    initialState: () => ({
      selected: null as number | null,
      stack: [] as number[],
      slots: [false, false],
      tilt: 0,
    }),
    isComplete: (state: { stack: number[] }) => state.stack.length === 10,
  };
  return { definition, storage, values };
}

describe("device-local activity arrangements", () => {
  it("round-trips a changed arrangement through storage and isolates activity versions", () => {
    const { definition, storage } = setup();
    const state = { ...definition.initialState(), selected: 2, stack: [10, 9] };
    expect(saveActivitySession(definition, state, storage)).toBe(true);
    forgetActivitySession(definition, null);
    expect(restoreActivitySession(definition, storage)).toEqual({
      state,
      restored: true,
    });
    expect(
      restoreActivitySession({ ...definition, version: 2 }, storage).restored,
    ).toBe(false);
    expect(
      restoreActivitySession({ ...definition, id: "another-material" }, storage)
        .restored,
    ).toBe(false);
  });

  it("falls back to fresh work for malformed or tampered snapshots", () => {
    const { definition, storage, values } = setup();
    const key = activitySessionKey(definition.id, definition.version);
    values.set(key, "{truncated");
    expect(restoreActivitySession(definition, storage).restored).toBe(false);
    expect(values.has(key)).toBe(false);
    saveActivitySession(definition, definition.initialState(), storage);
    forgetActivitySession(definition, null);
    const record = JSON.parse(values.get(key)!);
    record.payload = '{"stack":[10]}';
    values.set(key, JSON.stringify(record));
    expect(restoreActivitySession(definition, storage).restored).toBe(false);
  });

  it("rejects missing fields, wrong primitive types, and invalid array elements", () => {
    const { definition, storage } = setup();
    for (const state of [
      { stack: [] },
      { ...definition.initialState(), tilt: "tilted" },
      { ...definition.initialState(), slots: ["wrong"] },
    ]) {
      saveActivitySession(definition, state, storage);
      forgetActivitySession(definition, null);
      expect(restoreActivitySession(definition, storage)).toEqual({
        state: definition.initialState(),
        restored: false,
      });
    }
  });

  it("restores actual tower, rods, letter and transferring arrangements after manipulation", () => {
    const { storage } = setup();
    let towerState = tower.reduce(tower.initialState(), {
      type: "select",
      size: 10,
    });
    towerState = tower.reduce(towerState, { type: "place", offset: 0 });
    let rodsState = rods.reduce(rods.initialState(), {
      type: "select",
      size: 10,
    });
    rodsState = rods.reduce(rodsState, { type: "place" });
    let letterState = alphabet.reduce(alphabet.initialState(), {
      type: "choose",
      letter: "a",
    });
    letterState = alphabet.reduce(letterState, { type: "slot", index: 0 });
    let transferState = transferring.reduce(transferring.initialState(), {
      type: "select",
      id: 0,
    });
    transferState = transferring.reduce(transferState, {
      type: "place",
      bowl: "right",
    });
    function roundTrip<S>(
      definition: {
        id: string;
        version: number;
        initialState: () => S;
        isComplete: (s: S) => boolean;
      },
      state: S,
    ) {
      expect(saveActivitySession(definition, state, storage)).toBe(true);
      forgetActivitySession(definition, null);
      expect(restoreActivitySession(definition, storage)).toEqual({
        state,
        restored: true,
      });
    }
    roundTrip({ ...tower, id: "tower-actual", version: 1 }, towerState);
    roundTrip({ ...rods, id: "rods-actual", version: 2 }, rodsState);
    roundTrip({ ...alphabet, id: "alphabet-actual", version: 2 }, letterState);
    roundTrip(
      { ...transferring, id: "transferring-actual", version: 1 },
      transferState,
    );
    expect(rodsState.loose).toHaveLength(9);
    expect(rodsState.placed).toEqual([10]);
  });

  it("keeps session memory when persistent storage is unavailable", () => {
    const { definition } = setup();
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("full");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(restoreActivitySession(definition, blocked).restored).toBe(false);
    const state = { ...definition.initialState(), stack: [10] };
    expect(saveActivitySession(definition, state, blocked)).toBe(false);
    expect(restoreActivitySession(definition, blocked)).toEqual({
      state,
      restored: true,
    });
    forgetActivitySession(definition, blocked);
    expect(restoreActivitySession(definition, blocked).restored).toBe(false);
  });

  it("does not serialize oversized, nonfinite, or cyclic work", () => {
    const { definition, storage } = setup();
    expect(
      saveActivitySession(
        definition,
        { value: "a".repeat(1_000_001) },
        storage,
      ),
    ).toBe(false);
    expect(saveActivitySession(definition, { value: Infinity }, storage)).toBe(
      false,
    );
    const cyclic: { self?: unknown } = {};
    cyclic.self = cyclic;
    expect(saveActivitySession(definition, cyclic, storage)).toBe(false);
    expect(restoreActivitySession(definition, storage).restored).toBe(false);
  });

  it("lets a material restore its arrangement with active movement paused", () => {
    const { definition, storage } = setup();
    const state = { ...definition.initialState(), tilt: 60 };
    saveActivitySession(definition, state, storage);
    const restoring = {
      ...definition,
      restoreState: (saved: typeof state) => ({ ...saved, tilt: 0 }),
    };
    expect(restoreActivitySession(restoring, storage).state.tilt).toBe(0);
    expect(state.tilt).toBe(60);
  });

  it("resetting the saved arrangement affects only that activity", () => {
    const { definition, storage } = setup();
    const another = { ...definition, id: "independent-material" };
    saveActivitySession(
      definition,
      { ...definition.initialState(), stack: [10] },
      storage,
    );
    saveActivitySession(
      another,
      { ...definition.initialState(), stack: [8] },
      storage,
    );
    saveActivitySession(definition, definition.initialState(), storage);
    expect(restoreActivitySession(definition, storage).state.stack).toEqual([]);
    expect(restoreActivitySession(another, storage).state.stack).toEqual([8]);
  });
});
