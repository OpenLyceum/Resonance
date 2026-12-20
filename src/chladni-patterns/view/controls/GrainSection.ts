/**
 * GrainSection.ts
 *
 * Control panel section for grain (particle) control in the Chladni plate visualization.
 * Includes grain count selection, actual count display, and replenish button.
 */

import { DerivedProperty, PatternStringProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { HBox, type Node, Text, VBox } from "scenerystack/scenery";
import type { ComboBoxItem } from "scenerystack/sun";
import { AquaRadioButtonGroup, ComboBox, TextPushButton } from "scenerystack/sun";
import { StringManager } from "../../../i18n/StringManager.js";
import ResonanceColors from "../../../ResonanceColors.js";
import ResonanceConstants from "../../../ResonanceConstants.js";
import {
  type BoundaryMode,
  type ChladniModel,
  GRAIN_COUNT_OPTIONS,
  type GrainCountOption,
} from "../../model/ChladniModel.js";

const chladniStrings = StringManager.getInstance().getChladniStrings();
const a11yStrings = StringManager.getInstance().getChladniPatternsA11yStrings();

/**
 * Map of grain count values to their string properties.
 */
const GRAIN_COUNT_STRINGS = new Map<number, TReadOnlyProperty<string>>([
  [1000, chladniStrings.grains1000StringProperty],
  [5000, chladniStrings.grains5000StringProperty],
  [10000, chladniStrings.grains10000StringProperty],
  [25000, chladniStrings.grains25000StringProperty],
]);

export class GrainSection extends VBox {
  public constructor(model: ChladniModel, comboBoxListParent: Node) {
    // --- Grain Count Selection ---
    const grainCountLabel = new Text(chladniStrings.grainsStringProperty, {
      font: ResonanceConstants.LABEL_FONT,
      fill: ResonanceColors.textProperty,
    });

    const grainCountComboBoxItems: ComboBoxItem<GrainCountOption>[] = GRAIN_COUNT_OPTIONS.map((option) => ({
      value: option,
      createNode: () => {
        const stringProperty = GRAIN_COUNT_STRINGS.get(option.value) ?? chladniStrings.grains10000StringProperty;
        return new Text(stringProperty, {
          font: ResonanceConstants.CONTROL_FONT,
        });
      },
    }));

    const grainCountComboBox = new ComboBox(model.grainCountProperty, grainCountComboBoxItems, comboBoxListParent, {
      xMargin: ResonanceConstants.COMBO_BOX_X_MARGIN,
      yMargin: ResonanceConstants.COMBO_BOX_Y_MARGIN,
      cornerRadius: ResonanceConstants.COMBO_BOX_CORNER_RADIUS,
      // Accessibility
      accessibleName: a11yStrings.controls.grainsLabelStringProperty,
      accessibleHelpText: a11yStrings.controls.grainsDescriptionStringProperty,
    });

    // --- Actual Grain Count Display ---
    const actualCountStringProperty = new PatternStringProperty(
      chladniStrings.actualGrainCountPatternStringProperty,
      { count: model.actualParticleCountProperty },
      { maps: { count: (count: number) => count.toLocaleString() } },
    );
    const actualCountText = new Text(actualCountStringProperty, {
      font: ResonanceConstants.CONTROL_FONT,
      fill: ResonanceColors.textProperty,
    });

    // --- Replenish Button ---
    const replenishEnabledProperty = new DerivedProperty(
      [model.actualParticleCountProperty, model.grainCountProperty],
      (actualCount, grainOption) => actualCount !== grainOption.value,
    );

    // Text fill changes based on enabled state and color profile
    const replenishTextFillProperty = new DerivedProperty(
      [replenishEnabledProperty, ResonanceColors.textProperty, ResonanceColors.textDisabledProperty],
      (enabled, textColor, disabledColor) => (enabled ? textColor : disabledColor),
    );

    const replenishButton = new TextPushButton(chladniStrings.replenishStringProperty, {
      font: ResonanceConstants.CONTROL_FONT,
      listener: () => {
        model.regenerateParticles();
      },
      baseColor: ResonanceColors.subPanelFillProperty,
      textFill: replenishTextFillProperty,
      enabledProperty: replenishEnabledProperty,
      // Accessibility
      accessibleName: a11yStrings.controls.replenishButtonLabelStringProperty,
      accessibleHelpText: a11yStrings.controls.replenishButtonDescriptionStringProperty,
      accessibleContextResponse: a11yStrings.grainsReplenishedAlertStringProperty,
    });

    const grainCountRow = new HBox({
      children: [grainCountComboBox, actualCountText, replenishButton],
      spacing: 10,
      align: "center",
    });

    const grainCountBox = new VBox({
      children: [grainCountLabel, grainCountRow],
      spacing: ResonanceConstants.COMBO_BOX_SPACING,
      align: "left",
    });

    // --- Boundary Mode Radio Buttons ---
    const boundaryModeLabel = new Text(chladniStrings.boundaryModeStringProperty, {
      font: ResonanceConstants.LABEL_FONT,
      fill: ResonanceColors.textProperty,
    });

    const boundaryModeItems: { value: BoundaryMode; createNode: () => Node }[] = [
      {
        value: "clamp",
        createNode: () =>
          new Text(chladniStrings.boundaryClampStringProperty, {
            font: ResonanceConstants.CONTROL_FONT,
            fill: ResonanceColors.textProperty,
          }),
      },
      {
        value: "remove",
        createNode: () =>
          new Text(chladniStrings.boundaryRemoveStringProperty, {
            font: ResonanceConstants.CONTROL_FONT,
            fill: ResonanceColors.textProperty,
          }),
      },
    ];

    const boundaryModeRadioButtons = new AquaRadioButtonGroup(model.boundaryModeProperty, boundaryModeItems, {
      orientation: "horizontal",
      spacing: 15,
      radioButtonOptions: {
        radius: 8,
      },
      // Accessibility
      accessibleName: a11yStrings.controls.boundaryModeLabelStringProperty,
      accessibleHelpText: a11yStrings.controls.boundaryModeDescriptionStringProperty,
    });

    const boundaryModeBox = new HBox({
      children: [boundaryModeLabel, boundaryModeRadioButtons],
      spacing: 10,
      align: "center",
    });

    super({
      children: [grainCountBox, boundaryModeBox],
      spacing: ResonanceConstants.CONTROL_PANEL_SPACING,
      align: "left",
    });
  }
}
