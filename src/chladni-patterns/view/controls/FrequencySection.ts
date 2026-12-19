/**
 * FrequencySection.ts
 *
 * Control panel section for frequency control in the Chladni plate visualization.
 * Includes the frequency slider and sweep button.
 */

import { DerivedProperty } from "scenerystack/axon";
import { VBox } from "scenerystack/scenery";
import { NumberControlFactory } from "../../../common/view/NumberControlFactory.js";
import { SweepButton } from "../../../common/view/SweepButton.js";
import { StringManager } from "../../../i18n/StringManager.js";
import ResonanceColors from "../../../ResonanceColors.js";
import ResonanceConstants from "../../../ResonanceConstants.js";
import type { ChladniModel } from "../../model/ChladniModel.js";

const unitStrings = StringManager.getInstance().getUnitStrings();
const chladniStrings = StringManager.getInstance().getChladniStrings();
const a11yStrings = StringManager.getInstance().getChladniPatternsA11yStrings();

export class FrequencySection extends VBox {
  public constructor(model: ChladniModel) {
    // Create frequency slider
    const frequencyControl = NumberControlFactory.create({
      titleProperty: chladniStrings.frequencyStringProperty,
      accessibleName: a11yStrings.controls.frequencyLabelStringProperty,
      accessibleHelpText: a11yStrings.controls.frequencyDescriptionStringProperty,
      numberProperty: model.frequencyProperty,
      range: model.frequencyRange,
      delta: 1,
      decimalPlaces: 0,
      valuePattern: unitStrings.hertzPatternStringProperty,
      trackFill: ResonanceColors.frequencyTrackProperty,
      trackWidth: 150,
    });

    // Disable frequency control while sweeping
    const frequencyControlEnabledProperty = new DerivedProperty(
      [model.isSweepActiveProperty],
      (isSweepActive: boolean) => !isSweepActive,
    );
    frequencyControlEnabledProperty.linkAttribute(frequencyControl, "enabled");

    // Sweep button acts as a toggle: start sweep when not sweeping, stop when sweeping
    const sweepButton = new SweepButton({
      toggleSweep: () => {
        model.toggleSweep();
      },
      accessibleName: a11yStrings.controls.sweepButtonLabelStringProperty,
      accessibleHelpText: a11yStrings.controls.sweepButtonDescriptionStringProperty,
    });

    super({
      children: [frequencyControl, sweepButton],
      spacing: ResonanceConstants.CONTROL_PANEL_SPACING,
      align: "left",
    });
  }
}
