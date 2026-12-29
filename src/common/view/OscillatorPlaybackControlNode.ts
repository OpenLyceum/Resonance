/**
 * OscillatorPlaybackControlNode contains the simulation speed radio buttons (slow/normal)
 * and the play/pause/step button group.
 *
 * This is a shared control node used by all oscillator-based screens:
 * - Single Oscillator
 * - Multiple Oscillators
 * - Phase Analysis
 */

import type { Bounds2 } from "scenerystack/dot";
import { HBox, Text } from "scenerystack/scenery";
import { PlayPauseStepButtonGroup, TimeSpeed } from "scenerystack/scenery-phet";
import { AquaRadioButtonGroup } from "scenerystack/sun";
import { StringManager } from "../../i18n/StringManager.js";
import ResonanceColors from "../../ResonanceColors.js";
import ResonanceConstants from "../../ResonanceConstants.js";
import type { BaseOscillatorScreenModel } from "../model/BaseOscillatorScreenModel.js";

const controlStrings = StringManager.getInstance().getControlStrings();
const a11yStrings = StringManager.getInstance().getA11yStrings().common;

export class OscillatorPlaybackControlNode extends HBox {
  public constructor(model: BaseOscillatorScreenModel, layoutBounds: Bounds2) {
    // Speed radio buttons
    const speedButtons = [
      {
        value: TimeSpeed.SLOW,
        createNode: () =>
          new Text(controlStrings.slowStringProperty, {
            font: ResonanceConstants.CONTROL_FONT,
            fill: ResonanceColors.textProperty,
          }),
      },
      {
        value: TimeSpeed.NORMAL,
        createNode: () =>
          new Text(controlStrings.normalStringProperty, {
            font: ResonanceConstants.CONTROL_FONT,
            fill: ResonanceColors.textProperty,
          }),
      },
    ];

    const speedControl = new AquaRadioButtonGroup(model.resonanceModel.timer.timeSpeedProperty, speedButtons, {
      orientation: "horizontal",
      spacing: ResonanceConstants.SPEED_CONTROL_SPACING,
      radioButtonOptions: {
        radius: ResonanceConstants.SPEED_RADIO_BUTTON_RADIUS,
      },
      // Accessibility
      accessibleName: a11yStrings.controls.playbackControl.speedControlLabelStringProperty,
      accessibleHelpText: a11yStrings.controls.playbackControl.speedControlDescriptionStringProperty,
    });

    // Play/Pause/Step buttons
    const playPauseStepButtonGroup = new PlayPauseStepButtonGroup(model.resonanceModel.timer.isPlayingProperty, {
      includeStepBackwardButton: true,
      stepForwardButtonOptions: {
        listener: () => {
          model.step(ResonanceConstants.STEP_DT, true);
        },
      },
      stepBackwardButtonOptions: {
        accessibleName: a11yStrings.controls.playbackControl.stepBackwardStringProperty,
        listener: () => {
          model.step(-ResonanceConstants.STEP_DT, true);
        },
      },
    });

    super({
      children: [speedControl, playPauseStepButtonGroup],
      spacing: ResonanceConstants.PLAYBACK_CONTROLS_SPACING,
      centerX: layoutBounds.centerX + ResonanceConstants.DRIVER_CENTER_X_OFFSET,
      bottom: layoutBounds.bottom - ResonanceConstants.PLAYBACK_BOTTOM_MARGIN,
      // Accessibility
      tagName: "div",
      labelTagName: "h3",
      labelContent: a11yStrings.controls.playbackControl.labelStringProperty,
      descriptionContent: a11yStrings.controls.playbackControl.descriptionStringProperty,
    });
  }
}
