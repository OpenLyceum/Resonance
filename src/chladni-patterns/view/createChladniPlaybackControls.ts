/**
 * The Chladni screen's playback row: slow/normal speed radio buttons beside the play/pause and
 * step buttons. The caller positions the returned row.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { HBox, Text } from "scenerystack/scenery";
import { PlayPauseStepButtonGroup, TimeSpeed } from "scenerystack/scenery-phet";
import { AquaRadioButtonGroup } from "scenerystack/sun";
import { StringManager } from "../../i18n/StringManager.js";
import ResonanceColors from "../../ResonanceColors.js";
import ResonanceConstants from "../../ResonanceConstants.js";
import type { ChladniModel } from "../model/ChladniModel.js";

const controlStrings = StringManager.getInstance().getControlStrings();
const a11yStrings = StringManager.getInstance().getChladniPatternsA11yStrings();

/**
 * @param model - supplies the time speed and play/pause state, and is stepped by the step button
 * @param onStep - called after each manual step so the view can redraw while paused
 */
export function createChladniPlaybackControls(model: ChladniModel, onStep: () => void): HBox {
  const createSpeedLabel = (stringProperty: TReadOnlyProperty<string>) => () =>
    new Text(stringProperty, {
      font: ResonanceConstants.CONTROL_FONT,
      fill: ResonanceColors.textProperty,
    });

  const speedControl = new AquaRadioButtonGroup(
    model.timer.timeSpeedProperty,
    [
      { value: TimeSpeed.SLOW, createNode: createSpeedLabel(controlStrings.slowStringProperty) },
      { value: TimeSpeed.NORMAL, createNode: createSpeedLabel(controlStrings.normalStringProperty) },
    ],
    {
      orientation: "horizontal",
      spacing: ResonanceConstants.SPEED_CONTROL_SPACING,
      radioButtonOptions: {
        radius: ResonanceConstants.SPEED_RADIO_BUTTON_RADIUS,
      },
      accessibleName: a11yStrings.speedControlLabelStringProperty,
    },
  );

  const playPauseStepButtonGroup = new PlayPauseStepButtonGroup(model.isPlayingProperty, {
    stepForwardButtonOptions: {
      listener: () => {
        model.step(ResonanceConstants.STEP_DT, true);
        onStep();
      },
    },
  });

  return new HBox({
    children: [speedControl, playPauseStepButtonGroup],
    spacing: ResonanceConstants.PLAYBACK_CONTROLS_SPACING,
  });
}
