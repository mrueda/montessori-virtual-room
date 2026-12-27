import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { topics } from "../../src/content/en/assistant";
import { scriptedDirector, type TopicId } from "../../src/people/director";
import "./AskAssistant.css";

export function AskAssistant({
  onChoose,
}: {
  onChoose: (id: TopicId) => void;
}) {
  const [selected, select] = useState<TopicId | null>(null);
  const [question, setQuestion] = useState("");
  const topic = selected && topics[selected];
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selected) result.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  return (
    <details
      className="ask-assistant"
      onToggle={(event) => {
        if (!event.currentTarget.open) {
          setQuestion("");
          select(null);
        } else {
          event.currentTarget.scrollIntoView({ block: "nearest" });
        }
      }}
    >
      <summary>Ask the assistant</summary>
      <p>
        For parents and educators. Choose a question or write your own to find a
        prewritten answer. Please leave out personal details.
      </p>
      <div className="ask-options">
        {(Object.keys(topics) as TopicId[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === selected}
            onClick={() => {
              setQuestion("");
              select(id);
            }}
          >
            {topics[id].title}
          </button>
        ))}
      </div>
      <form
        autoComplete="off"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!question.trim()) return;
          const match = await scriptedDirector.choose(
            question,
            new AbortController().signal,
          );
          select(match.topic);
        }}
      >
        <input
          aria-label="Your question"
          placeholder="Your question"
          spellCheck={false}
          maxLength={240}
          value={question}
          onChange={(event) => {
            setQuestion(event.target.value);
            select(null);
          }}
        />
        <button type="submit" className="primary" disabled={!question.trim()}>
          Ask
        </button>
      </form>
      <div ref={result}>
        <div role="status" aria-atomic="true">
          {topic && (
            <p>
              <strong>{topic.title}</strong> {topic.answer}
            </p>
          )}
        </div>
        {selected && topic && (
          <button
            type="button"
            className="primary"
            onClick={() => onChoose(selected)}
          >
            {topic.action} <ArrowRight />
          </button>
        )}
      </div>
    </details>
  );
}
