/**
 * Accessible context responses shared by the oscillator screens: announce play/pause, gravity
 * on/off and (on screens with several resonators) changes to the resonator count. The links are
 * never removed: the screen model and view live as long as the sim.
 */

import { StringUtils } from "scenerystack/phetcommon";
import type { Node } from "scenerystack/scenery";
import { Utterance } from "scenerystack/utterance-queue";
import { StringManager } from "../../i18n/StringManager.js";
import type { BaseOscillatorScreenModel } from "../model/BaseOscillatorScreenModel.js";

const alerts = StringManager.getInstance().getA11yStrings().common.alerts;

/** Link the oscillator screen's announcements to `view`'s accessible context responses. */
export function addOscillatorContextResponses(view: Node, model: BaseOscillatorScreenModel): void {
  const playingUtterance = new Utterance({ priority: Utterance.LOW_PRIORITY });
  const gravityUtterance = new Utterance({ priority: Utterance.LOW_PRIORITY });
  const resonatorCountUtterance = new Utterance({ priority: Utterance.LOW_PRIORITY });

  model.isPlayingProperty.lazyLink((isPlaying: boolean) => {
    playingUtterance.alert = isPlaying ? alerts.simulationPlayingStringProperty : alerts.simulationPausedStringProperty;
    view.addAccessibleContextResponse(playingUtterance);
  });

  model.resonanceModel.gravityProperty.lazyLink((gravity: number) => {
    gravityUtterance.alert = gravity > 0 ? alerts.gravityOnStringProperty : alerts.gravityOffStringProperty;
    view.addAccessibleContextResponse(gravityUtterance);
  });

  if (!model.singleOscillatorMode) {
    model.resonatorCountProperty.lazyLink((count: number) => {
      resonatorCountUtterance.alert = StringUtils.fillIn(alerts.resonatorCountStringProperty, { count: count });
      view.addAccessibleContextResponse(resonatorCountUtterance);
    });
  }
}
