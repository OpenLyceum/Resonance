/**
 * Context responses for the Chladni screen: a resonance peak being reached, a
 * frequency sweep finishing, play/pause, and material changes.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { Utterance } from "scenerystack/utterance-queue";
import type { ScreenResponseNode } from "../../common/view/ScreenResponseNode.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { ChladniModel } from "../model/ChladniModel.js";
import { getMaterialStringProperty } from "./MaterialStrings.js";

const a11yStrings = StringManager.getInstance().getChladniPatternsA11yStrings();

/** Wait this long for the frequency to settle before announcing a resonance peak (ms). */
const RESONANCE_ALERT_STABLE_DELAY = 500;

/**
 * @param responses - the node that announces the responses
 * @param model - the Chladni model whose changes are announced
 * @param isAtResonanceProperty - true while the driving frequency sits on a resonance peak
 */
export function addChladniContextResponses(
  responses: ScreenResponseNode,
  model: ChladniModel,
  isAtResonanceProperty: TReadOnlyProperty<boolean>,
): void {
  const announceResonance = responses.createResponse("context", {
    alertStableDelay: RESONANCE_ALERT_STABLE_DELAY,
    priority: Utterance.MEDIUM_PRIORITY,
  });
  const announceSweep = responses.createResponse("context");
  const announcePlayback = responses.createResponse("context");
  const announceMaterial = responses.createResponse("context");

  isAtResonanceProperty.lazyLink((isAtResonance) => {
    if (isAtResonance) {
      announceResonance(
        StringUtils.fillIn(a11yStrings.resonancePeakAlertStringProperty, {
          frequency: toFixed(model.frequencyProperty.value, 0),
        }),
      );
    }
  });

  model.sweepCompletedEmitter.addListener(() => {
    announceSweep(a11yStrings.sweepCompleteAlertStringProperty);
  });

  model.isPlayingProperty.lazyLink((isPlaying) => {
    announcePlayback(
      isPlaying ? a11yStrings.simulationPlayingAlertStringProperty : a11yStrings.simulationPausedAlertStringProperty,
    );
  });

  model.materialProperty.lazyLink((material) => {
    announceMaterial(
      StringUtils.fillIn(a11yStrings.materialChangedAlertStringProperty, {
        material: getMaterialStringProperty(material),
      }),
    );
  });
}
