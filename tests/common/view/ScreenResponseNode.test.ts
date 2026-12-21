import { responseCollector, Utterance } from "scenerystack/utterance-queue";
import { afterEach, expect, it, vi } from "vitest";
import { ScreenResponseNode } from "../../../src/common/view/ScreenResponseNode.js";

afterEach(() => {
  responseCollector.reset();
  vi.restoreAllMocks();
});

it.each(["object", "context"] as const)(
  "keeps screen reader alerts independent of %s speech preferences",
  (category) => {
    const node = new ScreenResponseNode();
    const announce = node.createResponse(category, { alertStableDelay: 500 });
    const descriptions = vi.spyOn(node, "addAccessibleContextResponse").mockReturnValue(undefined);
    const spoken = vi.spyOn(node, "speakContent").mockReturnValue(undefined);

    responseCollector.reset();
    announce("first");
    const description = descriptions.mock.calls[0]?.[0];
    const speech = spoken.mock.calls[0]?.[0];
    if (!(description instanceof Utterance && speech instanceof Utterance)) {
      throw new Error("Expected reusable utterances for both channels");
    }
    expect(description.getAlertText()).toBe("first");
    expect(speech.getAlertText()).toBe("");
    expect(speech.voicingCanAnnounceProperties).toHaveLength(1);
    expect(speech.alertStableDelay).toBe(500);
    expect(description.alertStableDelay).toBe(500);

    responseCollector[
      category === "object" ? "objectResponsesEnabledProperty" : "contextResponsesEnabledProperty"
    ].value = true;
    announce("second");
    expect(descriptions.mock.calls[1]?.[0]).toBe(description);
    expect(spoken.mock.calls[1]?.[0]).toBe(speech);
    expect(description.getAlertText()).toBe("second");
    expect(speech.getAlertText()).toContain("second");
    node.dispose();
  },
);
