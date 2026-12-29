import type { ActivityDefinition } from "../../domain/activity";

type StoragePort = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type SessionDefinition<S> = Pick<
  ActivityDefinition<S, never>,
  "id" | "version" | "initialState" | "isComplete" | "restoreState"
>;
const MAX_BYTES = 1_000_000;
const memory = new Map<string, string>();
export const activitySessionKey = (id: string, version: number) =>
  `montessori:work:${id}:v${version}`;

function deviceStorage(): StoragePort | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

// An integrity check catches truncated or accidentally edited local snapshots.
// It is not an authentication mechanism; these are device-local arrangements.
function checksum(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++)
    hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16);
}

function jsonValue(value: unknown, depth = 0): boolean {
  if (depth > 16) return false;
  if (value === null || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") return value.length <= 100_000;
  if (Array.isArray(value))
    return (
      value.length <= 50_000 && value.every((v) => jsonValue(v, depth + 1))
    );
  if (typeof value !== "object") return false;
  return Object.entries(value).every(
    ([key, v]) =>
      !["__proto__", "constructor", "prototype"].includes(key) &&
      jsonValue(v, depth + 1),
  );
}

// Arrays may grow or shrink as materials move between trays and work surfaces.
// Nonempty templates describe allowed element shapes, not collection lengths.
// Initially empty arrays and nullable fields belong to the individual module.
function sameShape(template: unknown, value: unknown): boolean {
  if (template === null) return true;
  if (Array.isArray(template))
    return (
      Array.isArray(value) &&
      (template.length === 0 ||
        value.every((item) =>
          template.some((example) => sameShape(example, item)),
        ))
    );
  if (typeof template === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value))
      return false;
    const fields = Object.keys(template);
    return (
      fields.length === Object.keys(value).length &&
      fields.every(
        (key) =>
          Object.hasOwn(value, key) &&
          sameShape(
            (template as Record<string, unknown>)[key],
            (value as Record<string, unknown>)[key],
          ),
      )
    );
  }
  return typeof value === typeof template;
}

export function saveActivitySession<S>(
  definition: Pick<SessionDefinition<S>, "id" | "version">,
  state: S,
  storage: StoragePort | null = deviceStorage(),
): boolean {
  const key = activitySessionKey(definition.id, definition.version);
  try {
    const payload = JSON.stringify(state);
    if (payload.length > MAX_BYTES || !jsonValue(state)) return false;
    const snapshot = JSON.stringify({
      schema: 1,
      id: definition.id,
      version: definition.version,
      payload,
      checksum: checksum(payload),
    });
    memory.set(key, snapshot);
    if (!storage) return false;
    storage.setItem(key, snapshot);
    // Keep an in-memory copy only as a fallback. A page restored from
    // browser history must see work written in the other view.
    memory.delete(key);
    return true;
  } catch {
    // Session memory remains available when browser storage is full or blocked.
    return false;
  }
}

export function restoreActivitySession<S>(
  definition: SessionDefinition<S>,
  storage: StoragePort | null = deviceStorage(),
): { state: S; restored: boolean } {
  const initial = definition.initialState();
  const key = activitySessionKey(definition.id, definition.version);
  try {
    const raw = memory.get(key) ?? storage?.getItem(key);
    if (!raw || raw.length > MAX_BYTES * 2)
      return { state: initial, restored: false };
    const snapshot = JSON.parse(raw);
    if (
      snapshot.schema !== 1 ||
      snapshot.id !== definition.id ||
      snapshot.version !== definition.version ||
      typeof snapshot.payload !== "string" ||
      snapshot.payload.length > MAX_BYTES ||
      snapshot.checksum !== checksum(snapshot.payload)
    )
      throw new Error("Invalid activity snapshot");
    const value: unknown = JSON.parse(snapshot.payload);
    if (!jsonValue(value) || !sameShape(initial, value))
      throw new Error("Invalid activity state");
    const state = definition.restoreState?.(value as S) ?? (value as S);
    definition.isComplete(state);
    return { state, restored: true };
  } catch {
    memory.delete(key);
    try {
      storage?.removeItem(key);
    } catch {
      // A restricted storage implementation must not prevent fresh work.
    }
    return { state: initial, restored: false };
  }
}

export function forgetActivitySession(
  definition: { id: string; version: number },
  storage: StoragePort | null = deviceStorage(),
) {
  const key = activitySessionKey(definition.id, definition.version);
  memory.delete(key);
  try {
    storage?.removeItem(key);
  } catch {
    // Starting over is always available, even when storage is blocked.
  }
}
