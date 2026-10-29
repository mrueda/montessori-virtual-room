import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { parentGuide as c } from "../content/en/parent-guide";
import { content } from "../content/en/materials";
import type { MaterialId } from "../domain/material";
import MaterialArt from "./MaterialArt";
export default function ParentGuide({
  onBack,
  onSelect,
}: {
  onBack: () => void;
  onSelect: (id: MaterialId) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <main id="main" className="parent-guide">
      <button className="text-button" onClick={onBack}>
        <ArrowLeft size={16} /> Back to the classroom
      </button>
      <p className="eyebrow">EXPLORE TOGETHER</p>
      <h1 ref={heading} tabIndex={-1}>
        {c.title}
      </h1>
      <p className="parent-guide-introduction">{c.introduction}</p>
      <div className="guide-cards">
        {c.steps.map((step, i) => (
          <article className="guide-card" key={step.title}>
            <span className="eyebrow">0{i + 1}</span>
            <h2>{step.title}</h2>
            <p>{step.description}</p>
          </article>
        ))}
      </div>
      <h2>Three places to begin</h2>
      <p>
        Open a material to read its purpose and the parent & educator notes.
      </p>
      <div className="guide-cards">
        {c.starters.map((item) => (
          <a
            className="guide-card guide-material"
            key={item.id}
            href={`#/material/${item.id}`}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              event.preventDefault();
              onSelect(item.id);
            }}
          >
            <MaterialArt id={item.id} />
            <h3>
              {content[item.id].name} <ArrowUpRight size={16} />
            </h3>
            <p>{item.description}</p>
          </a>
        ))}
      </div>
      <p className="gentle-note">{c.note}</p>
      <p className="work-caption">
        Your activity arrangements are remembered on this device when browser
        storage is available. No account is needed. Use Start again in an
        activity to clear its arrangement.
      </p>
    </main>
  );
}
