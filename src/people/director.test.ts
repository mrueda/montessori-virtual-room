import { describe, expect, it } from "vitest";
import { topics } from "../content/en/assistant";
import { isDecision, scriptedDirector } from "./director";

describe("scripted classroom assistant", () => {
  const signal = new AbortController().signal;
  it("matches each suggested question to its own lesson", async () => {
    for (const [id, topic] of Object.entries(topics)) {
      const match = await scriptedDirector.choose(topic.title, signal);
      expect(isDecision(match)).toBe(true);
      expect(match.topic).toBe(id);
      expect(topic.answer).not.toHaveLength(0);
    }
  });

  it.each([
    ["How do three-year-olds count?", "math"],
    ["When can I step in?", "help"],
    ["Is the Pink Tower suitable for preschool?", "three"],
    ["Show me the garden", "school"],
    ["Something unrelated", "intro"],
  ])("routes %s to %s", async (question, topic) => {
    expect(await scriptedDirector.choose(question, signal)).toEqual({
      role: topic === "intro" ? "guide" : "assistant",
      topic,
    });
  });

  it("accepts only known roles and lesson identifiers", () => {
    expect(isDecision({ role: "guide", topic: "__proto__" })).toBe(false);
    expect(isDecision({ role: "visitor", topic: "math" })).toBe(false);
    expect(isDecision({ role: "assistant", topic: ["intro"] })).toBe(false);
    expect(isDecision(null)).toBe(false);
  });

  it("honours cancellation", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      scriptedDirector.choose("Count", controller.signal),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});
