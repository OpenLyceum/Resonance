/**
 * Screen-reader context responses for the Chladni screen: a resonance peak being reached, a
 * frequency sweep finishing, play/pause, and material changes.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import type { Node } from "scenerystack/scenery";
import { Utterance } from "scenerystack/utterance-queue";
import { StringManager } from "../../i18n/StringManager.js";
import type { ChladniModel } from "../model/ChladniModel.js";
import { getMaterialStringProperty } from "./MaterialStrings.js";

const a11yStrings = StringManager.getInstance().getChladniPatternsA11yStrings();

/** Wait this long for the frequency to settle before announcing a resonance peak (ms). */
const RESONANCE_ALERT_STABLE_DELAY = 500;

/**
 * @param view - the node that announces the responses
 * @param model - the Chladni model whose changes are announced
 * @param isAtResonanceProperty - true while the driving frequency sits on a resonance peak
 */
export function addChladniContextResponses(
  view: Node,
  model: ChladniModel,
  isAtResonanceProperty: TReadOnlyProperty<boolean>,
): void {
  const resonanceUtterance = new Utterance({
    alertStableDelay: RESONANCE_ALERT_STABLE_DELAY,
    priority: Utterance.MEDIUM_PRIORITY,
  });
  const sweepUtterance = new Utterance({
    alert: a11yStrings.sweepCompleteAlertStringProperty,
    priority: Utterance.LOW_PRIORITY,
  });
  const playingUtterance = new Utterance({ priority: Utterance.LOW_PRIORITY });
  const materialUtterance = new Utterance({ priority: Utterance.LOW_PRIORITY });

  isAtResonanceProperty.lazyLink((isAtResonance) => {
    if (isAtResonance) {
      resonanceUtterance.alert = StringUtils.fillIn(a11yStrings.resonancePeakAlertStringProperty, {
        frequency: toFixed(model.frequencyProperty.value, 0),
      });
      view.addAccessibleContextResponse(resonanceUtterance);
    }
  });

  model.sweepCompletedEmitter.addListener(() => {
    view.addAccessibleContextResponse(sweepUtterance);
  });

  model.isPlayingProperty.lazyLink((isPlaying) => {
    playingUtterance.alert = isPlaying
      ? a11yStrings.simulationPlayingAlertStringProperty
      : a11yStrings.simulationPausedAlertStringProperty;
    view.addAccessibleContextResponse(playingUtterance);
  });

  model.materialProperty.lazyLink((material) => {
    materialUtterance.alert = StringUtils.fillIn(a11yStrings.materialChangedAlertStringProperty, {
      material: getMaterialStringProperty(material),
    });
    view.addAccessibleContextResponse(materialUtterance);
  });
}
