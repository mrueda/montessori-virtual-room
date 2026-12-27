import { ArrowUpRight } from "lucide-react";
import type { ProjectId } from "../content/en/community";
import type { AgeGroupId, MaterialId } from "../domain/material";

type GuideTarget =
  | { id: MaterialId; age: AgeGroupId }
  | { id: ProjectId | "science-lab"; order?: number; tune?: number };

// Keep the lightweight work surface and its state in the original tab.
export function GuideLink(target: GuideTarget) {
  const age = "age" in target ? target.age : "12-18y";
  const params = new URLSearchParams({ age, demo: target.id });
  if (target.id === "market" && target.order)
    params.set("order", String(target.order));
  if (target.id === "piano" && target.tune)
    params.set("tune", String(target.tune));
  return (
    <a
      className="text-button demo-link"
      href={`${import.meta.env.BASE_URL}?${params}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-description="Opens in a new tab"
    >
      Watch the guide in 3D
      <ArrowUpRight size={17} aria-hidden="true" />
    </a>
  );
}
