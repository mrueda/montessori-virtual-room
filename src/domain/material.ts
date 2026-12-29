export const ageGroups = [
  "0-18m",
  "18m-3y",
  "3-6y",
  "6-9y",
  "9-12y",
  "12-18y",
] as const;
export type AgeGroupId = (typeof ageGroups)[number];

export function isAgeGroup(age: string | null): age is AgeGroupId {
  return ageGroups.some((id) => age === id);
}

export type Area =
  | "Practical Life"
  | "Sensorial"
  | "Language"
  | "Mathematics"
  | "Culture"
  | "Art"
  | "Grace and Courtesy";
export type MaterialId =
  | "metal-insets"
  | "movable-alphabet"
  | "checkerboard"
  | "cards-counters"
  | "stamp-game"
  | "fraction-insets"
  | "constructive-triangles"
  | "pink-tower"
  | "cylinder-blocks"
  | "pouring"
  | "dressing-frame"
  | "color-tablets"
  | "red-rods"
  | "broad-stair"
  | "number-rods"
  | "transferring"
  | "shape-puzzle"
  | "world-puzzle-map"
  | "land-water-forms"
  | "table-setting";
export type AssetReference =
  | { kind: "procedural"; modelKey: string }
  | { kind: "gltf"; url: string; thumbnail: string };
export interface Material {
  id: MaterialId;
  area: Area;
  ageMonths: readonly [number, number];
  activityId: string;
  interaction:
    | "stacking"
    | "fitting"
    | "pouring"
    | "fastening"
    | "matching"
    | "ordering"
    | "tracing"
    | "transferring";
  assets: AssetReference;
}
export interface MaterialContent {
  name: string;
  ageLabel: string;
  description: string;
  purpose: string;
  directAim: string;
  indirectAims: string[];
  skills: string[];
  presentation: string[];
  controlOfError: string;
  prerequisites: string;
  related: MaterialId[];
  next: string;
  adultNote: string;
  reviewStatus: "draft" | "educator-reviewed";
  sources: string[];
  narration?: { url: string; transcript: string };
}
export interface RoomDefinition {
  id: string;
  name: string;
  ageLabel: string;
  introduction: string;
  ageGroup: AgeGroupId;
  materials: MaterialId[];
  guide?: {
    introduction: string;
    audience: string;
    sources: { title: string; url: string }[];
    points: {
      id: string;
      title: string;
      description: string;
      position: [number, number, number];
    }[];
  };
}
