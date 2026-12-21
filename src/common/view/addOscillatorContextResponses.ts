/** Playback and resonator count announcements shared by the oscillator screens. */

import { StringUtils } from "scenerystack/phetcommon";
import { StringManager } from "../../i18n/StringManager.js";
import type { BaseOscillatorScreenModel } from "../model/BaseOscillatorScreenModel.js";
import type { ScreenResponseNode } from "./ScreenResponseNode.js";

const alerts = StringManager.getInstance().getA11yStrings().common.alerts;

export function addOscillatorContextResponses(responses: ScreenResponseNode, model: BaseOscillatorScreenModel): void {
  const announcePlayback = responses.createResponse("context");
  model.isPlayingProperty.lazyLink((isPlaying) => {
    announcePlayback(isPlaying ? alerts.simulationPlayingStringProperty : alerts.simulationPausedStringProperty);
  });

  if (!model.singleOscillatorMode) {
    const announceCount = responses.createResponse("object");
    model.resonatorCountProperty.lazyLink((count) => {
      announceCount(StringUtils.fillIn(alerts.resonatorCountStringProperty, { count }));
    });
  }
}
