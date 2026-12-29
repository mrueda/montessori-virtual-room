import { ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { topics, tourHost } from "../../src/content/en/assistant";
import type { TopicId } from "../../src/people/director";
import "./AskAssistant.css";

export type AnswerVoice = {
  playing: boolean;
  play: (topic: TopicId) => void;
  stop: () => void;
};

export function AskAssistant({
  narrate,
  answers,
  onChoose,
}: {
  narrate: boolean;
  answers: AnswerVoice;
  onChoose: (id: TopicId) => void;
}) {
  const [selected, select] = useState<TopicId | null>(null);
  const topic = selected && topics[selected];
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selected) result.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  return (
    <details
      className="ask-assistant"
      onToggle={(event) => {
        if (event.currentTarget.open) {
          event.currentTarget.scrollIntoView({ block: "nearest" });
        } else {
          if (selected) answers.stop();
          select(null);
        }
      }}
    >
      <summary>Questions for {tourHost}</summary>
      <div className="ask-options">
        {(Object.keys(topics) as TopicId[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === selected}
            aria-controls="assistant-answer"
            onClick={() => {
              if (selected) answers.stop();
              select(id);
              if (narrate) answers.play(id);
            }}
          >
            {topics[id].title}
          </button>
        ))}
      </div>
      <div ref={result} className="ask-result">
        <div id="assistant-answer" role="status" aria-atomic="true">
          {topic && (
            <p>
              <strong>{topic.title}</strong> {topic.answer}
            </p>
          )}
        </div>
        {selected && topic && (
          <div className="ask-actions">
            {narrate && (
              <button
                type="button"
                onClick={() =>
                  answers.playing ? answers.stop() : answers.play(selected)
                }
              >
                {answers.playing ? (
                  <>
                    <Pause /> Pause answer
                  </>
                ) : (
                  <>
                    <Play /> Play answer
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              className="primary"
              onClick={() => onChoose(selected)}
            >
              {topic.action} <ArrowRight />
            </button>
          </div>
        )}
      </div>
    </details>
  );
}
