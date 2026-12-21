/** A screen-owned speaker for simulation events that are not already announced by a control. */
import type { TReadOnlyProperty } from "scenerystack/axon";
import { Voicing, VoicingNode } from "scenerystack/scenery";
import { Utterance, type UtteranceOptions } from "scenerystack/utterance-queue";

type ResponseText = string | TReadOnlyProperty<string>;

export class ScreenResponseNode extends VoicingNode {
  /** Reuse one utterance per channel for each event so rapid updates replace pending speech. */
  public createResponse(
    category: "context" | "object",
    options: Pick<UtteranceOptions, "priority" | "alertStableDelay"> = {},
  ): (text: ResponseText) => void {
    const settings = { priority: Utterance.LOW_PRIORITY, ...options };
    // Voicing overwrites its utterance's alert after filtering. Keep the screen reader's text independent.
    const description = new Utterance(settings);
    const utterance = new Utterance(settings);
    Voicing.registerUtteranceToVoicingNode(utterance, this);

    return (text) => {
      description.alert = text;
      this.addAccessibleContextResponse(description);
      if (category === "object") {
        this.voicingSpeakObjectResponse({ objectResponse: text, utterance });
      } else {
        this.voicingSpeakContextResponse({ contextResponse: text, utterance });
      }
    };
  }
}
