/**
 * Factories for the parameter controls in OscillatorControlPanel: preset, resonator count,
 * configuration mode, resonator selection, mass and spring constant, natural-frequency readout
 * and damping.
 */

import { NumberProperty, Property } from "scenerystack/axon";
import { Bounds2, Range, toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { AlignBox, HBox, Node, Text, VBox } from "scenerystack/scenery";
import type { NumberControl } from "scenerystack/scenery-phet";
import type { ComboBoxItem } from "scenerystack/sun";
import { ComboBox, NumberSpinner } from "scenerystack/sun";
import { StringManager } from "../../i18n/StringManager.js";
import ResonanceColors from "../../ResonanceColors.js";
import ResonanceConstants from "../../ResonanceConstants.js";
import type { BaseOscillatorScreenModel } from "../model/BaseOscillatorScreenModel.js";
import { getPresetName, type ResonancePreset, ResonancePresets } from "../model/ResonancePresets.js";
import type { ResonatorConfigModeType } from "../model/ResonatorConfigMode.js";
import { ResonatorConfigMode } from "../model/ResonatorConfigMode.js";
import type { ListenerTracker } from "../util/ListenerTracker.js";
import { NumberControlFactory } from "./NumberControlFactory.js";

const controlStrings = StringManager.getInstance().getControlStrings();
const unitStrings = StringManager.getInstance().getUnitStrings();
const a11yStrings = StringManager.getInstance().getA11yStrings().common;

/**
 * The presets to show in the combo box for single oscillator mode.
 * Excludes "resonanceDemo" as it's not a physical preset name.
 */
const DISPLAY_PRESETS: ResonancePreset[] = ResonancePresets.filter((p) => p.nameKey !== "resonanceDemo");

/**
 * Creates the preset combo box for single oscillator mode.
 * Allows the user to quickly set mass, spring constant, and damping
 * to predefined configurations.
 * @param model - The oscillator screen model
 * @param singleOscillatorMode - If true, applies preset values to the model
 */
export function createPresetControls(
  model: BaseOscillatorScreenModel,
  singleOscillatorMode: boolean,
): {
  presetBox: VBox;
  presetComboBoxListParent: Node;
  presetProperty: Property<ResonancePreset>;
} {
  const displayPresets = DISPLAY_PRESETS;

  // Default to "Heavy and Slow"
  const defaultPreset = displayPresets.find((p) => p.nameKey === "lightAndBouncy") ?? displayPresets[0];
  if (defaultPreset === undefined) {
    throw new Error("DISPLAY_PRESETS must be non-empty");
  }

  const presetProperty = new Property<ResonancePreset>(defaultPreset);

  const comboBoxItems: ComboBoxItem<ResonancePreset>[] = displayPresets.map((preset) => ({
    value: preset,
    createNode: () =>
      new Text(getPresetName(preset), {
        font: ResonanceConstants.CONTROL_FONT,
      }),
  }));

  const presetComboBoxListParent = new Node();

  const presetComboBox = new ComboBox(presetProperty, comboBoxItems, presetComboBoxListParent, {
    accessibleName: a11yStrings.controls.resonatorPanel.presetLabelStringProperty,
    xMargin: ResonanceConstants.COMBO_BOX_X_MARGIN,
    yMargin: ResonanceConstants.COMBO_BOX_Y_MARGIN,
    cornerRadius: ResonanceConstants.COMBO_BOX_CORNER_RADIUS,
  });

  const presetLabel = new Text(controlStrings.resonatorConfigStringProperty, {
    font: ResonanceConstants.LABEL_FONT,
    fill: ResonanceColors.textProperty,
  });

  const presetBox = new VBox({
    children: [presetLabel, presetComboBox],
    spacing: ResonanceConstants.COMBO_BOX_SPACING,
    align: "left",
  });

  // Apply preset when selection changes (only in single oscillator mode)
  // In multiple oscillator mode, the configuration mode (SAME_MASS, etc.) controls parameters
  if (singleOscillatorMode) {
    presetProperty.link((preset: ResonancePreset) => {
      const resonator = model.resonanceModel;
      resonator.massProperty.value = preset.mass;
      resonator.springConstantProperty.value = preset.springConstant;
      resonator.dampingProperty.value = preset.damping;
    });
  }

  return { presetBox, presetComboBoxListParent, presetProperty };
}

/**
 * Creates the resonator count slider control.
 */
export function createResonatorCountControl(model: BaseOscillatorScreenModel): NumberControl {
  return NumberControlFactory.create({
    titleProperty: controlStrings.resonatorsStringProperty,
    accessibleName: a11yStrings.controls.resonatorPanel.resonatorCountLabelStringProperty,
    accessibleHelpText: a11yStrings.controls.resonatorPanel.resonatorCountDescriptionStringProperty,
    numberProperty: model.resonatorCountProperty,
    range: ResonanceConstants.RESONATOR_COUNT_RANGE,
    delta: 1,
    decimalPlaces: 0,
    minorTickSpacing: 1,
    majorTicks: [ResonanceConstants.RESONATOR_COUNT_RANGE.min, ResonanceConstants.RESONATOR_COUNT_RANGE.max].map(
      (value) => ({
        value,
        label: new Text(toFixed(value, 0), {
          font: ResonanceConstants.TICK_LABEL_FONT,
          fill: ResonanceColors.textProperty,
        }),
      }),
    ),
  });
}

/**
 * Creates the resonator configuration combo box and its container.
 */
export function createConfigurationControls(model: BaseOscillatorScreenModel): {
  configBox: VBox;
  comboBoxListParent: Node;
} {
  const configLabel = new Text(controlStrings.resonatorConfigStringProperty, {
    font: ResonanceConstants.LABEL_FONT,
    fill: ResonanceColors.textProperty,
  });

  const comboBoxItems: ComboBoxItem<ResonatorConfigModeType>[] = [
    {
      value: ResonatorConfigMode.SAME_SPRING_CONSTANT,
      createNode: () =>
        new Text(controlStrings.sameSpringConstantStringProperty, {
          font: ResonanceConstants.CONTROL_FONT,
        }),
    },
    {
      value: ResonatorConfigMode.SAME_MASS,
      createNode: () =>
        new Text(controlStrings.sameMassStringProperty, {
          font: ResonanceConstants.CONTROL_FONT,
        }),
    },
    {
      value: ResonatorConfigMode.MIXED,
      createNode: () =>
        new Text(controlStrings.mixedStringProperty, {
          font: ResonanceConstants.CONTROL_FONT,
        }),
    },
    {
      value: ResonatorConfigMode.SAME_FREQUENCY,
      createNode: () =>
        new Text(controlStrings.sameFrequencyStringProperty, {
          font: ResonanceConstants.CONTROL_FONT,
        }),
    },
    {
      value: ResonatorConfigMode.CUSTOM,
      createNode: () =>
        new Text(controlStrings.customStringProperty, {
          font: ResonanceConstants.CONTROL_FONT,
        }),
    },
  ];

  const comboBoxListParent = new Node();

  const configComboBox = new ComboBox(model.resonatorConfigProperty, comboBoxItems, comboBoxListParent, {
    accessibleName: a11yStrings.controls.resonatorPanel.configLabelStringProperty,
    accessibleHelpText: a11yStrings.controls.resonatorPanel.configDescriptionStringProperty,
    xMargin: ResonanceConstants.COMBO_BOX_X_MARGIN,
    yMargin: ResonanceConstants.COMBO_BOX_Y_MARGIN,
    cornerRadius: ResonanceConstants.COMBO_BOX_CORNER_RADIUS,
  });

  const configBox = new VBox({
    children: [configLabel, configComboBox],
    spacing: ResonanceConstants.COMBO_BOX_SPACING,
    align: "left",
  });

  return { configBox, comboBoxListParent };
}

/**
 * Creates the resonator selection spinner and label.
 */
export function createResonatorSelectionControls(
  model: BaseOscillatorScreenModel,
  listenerTracker: ListenerTracker,
): {
  resonatorSelectionBox: HBox;
  displayResonatorNumberProperty: NumberProperty;
} {
  const displayResonatorNumberProperty = new NumberProperty(1);

  displayResonatorNumberProperty.link((displayNumber: number) => {
    model.selectedResonatorIndexProperty.value = displayNumber - 1;
  });
  listenerTracker.link(model.selectedResonatorIndexProperty, (index: number) => {
    displayResonatorNumberProperty.value = index + 1;
  });

  const spinnerRangeProperty = new Property(new Range(1, model.resonatorCountProperty.value));
  listenerTracker.link(model.resonatorCountProperty, (count: number) => {
    spinnerRangeProperty.value = new Range(1, count);
  });

  const resonatorSpinner = new NumberSpinner(displayResonatorNumberProperty, spinnerRangeProperty, {
    arrowsPosition: "bothRight",
    arrowsScale: 0.8,
    // Accessibility
    accessibleName: a11yStrings.controls.resonatorPanel.resonatorSelectorLabelStringProperty,
    accessibleHelpText: a11yStrings.controls.resonatorPanel.resonatorSelectorDescriptionStringProperty,
    // Voicing support
    voicingNameResponse: a11yStrings.controls.resonatorPanel.resonatorSelectorLabelStringProperty,
    voicingHintResponse: a11yStrings.controls.resonatorPanel.resonatorSelectorDescriptionStringProperty,
  });

  const resonatorLabel = new Text(controlStrings.resonatorStringProperty, {
    font: ResonanceConstants.TITLE_FONT,
    fill: ResonanceColors.textProperty,
  });

  const resonatorSelectionBox = new HBox({
    children: [resonatorLabel, resonatorSpinner],
    spacing: 10,
  });

  return { resonatorSelectionBox, displayResonatorNumberProperty };
}

/**
 * Creates the mass and spring constant controls.
 */
export function createMassSpringControls(model: BaseOscillatorScreenModel): {
  massControl: NumberControl;
  springConstantControl: NumberControl;
  displayMassProperty: NumberProperty;
  displaySpringConstantProperty: NumberProperty;
} {
  const displayMassProperty = new NumberProperty(model.resonanceModel.massProperty.value);
  const displaySpringConstantProperty = new NumberProperty(model.resonanceModel.springConstantProperty.value);

  const massControl = NumberControlFactory.create({
    titleProperty: controlStrings.massSimpleStringProperty,
    accessibleName: a11yStrings.controls.resonatorPanel.massControlLabelStringProperty,
    accessibleHelpText: a11yStrings.controls.resonatorPanel.massControlDescriptionStringProperty,
    numberProperty: displayMassProperty,
    range: ResonanceConstants.MASS_RANGE,
    delta: 0.01,
    decimalPlaces: 2,
    valuePattern: unitStrings.kgPatternStringProperty,
  });

  const springConstantControl = NumberControlFactory.create({
    titleProperty: controlStrings.springConstantSimpleStringProperty,
    accessibleName: a11yStrings.controls.resonatorPanel.springConstantControlLabelStringProperty,
    accessibleHelpText: a11yStrings.controls.resonatorPanel.springConstantControlDescriptionStringProperty,
    numberProperty: displaySpringConstantProperty,
    range: ResonanceConstants.SPRING_CONSTANT_RANGE,
    delta: 1,
    decimalPlaces: 0,
    valuePattern: unitStrings.newtonPerMeterPatternStringProperty,
  });

  return {
    massControl,
    springConstantControl,
    displayMassProperty,
    displaySpringConstantProperty,
  };
}

/**
 * Creates the natural frequency readout text and container.
 */
export function createNaturalFrequencyReadout(model: BaseOscillatorScreenModel): {
  naturalFrequencyText: Text;
  naturalFrequencyBox: AlignBox;
} {
  const naturalFrequencyText = new Text("", {
    font: ResonanceConstants.CONTROL_FONT,
    fill: ResonanceColors.textProperty,
  });

  // Initialize with first resonator's frequency
  naturalFrequencyText.string = formatNaturalFrequency(model.getResonatorModel(0).naturalFrequencyHzProperty.value);

  const naturalFrequencyBox = new AlignBox(naturalFrequencyText, {
    alignBounds: new Bounds2(0, 0, ResonanceConstants.SEPARATOR_WIDTH, 0),
  });

  return { naturalFrequencyText, naturalFrequencyBox };
}

/**
 * The natural-frequency readout text, e.g. "frequency = 1.592 Hz", in the current locale.
 */
export function formatNaturalFrequency(frequencyHz: number): string {
  return StringUtils.fillIn(controlStrings.naturalFrequencyReadoutPatternStringProperty, {
    label: controlStrings.frequencyEqualsStringProperty,
    value: StringUtils.fillIn(unitStrings.hertzPatternStringProperty, { value: toFixed(frequencyHz, 3) }),
  });
}

/**
 * Creates the damping slider control.
 */
export function createDampingControl(model: BaseOscillatorScreenModel): NumberControl {
  return NumberControlFactory.create({
    titleProperty: controlStrings.dampingStringProperty,
    accessibleName: a11yStrings.controls.resonatorPanel.dampingControlLabelStringProperty,
    accessibleHelpText: a11yStrings.controls.resonatorPanel.dampingControlDescriptionStringProperty,
    numberProperty: model.resonanceModel.dampingProperty,
    range: ResonanceConstants.DAMPING_RANGE,
    delta: 0.1,
    decimalPlaces: 1,
    valuePattern: unitStrings.dampingUnitsPatternStringProperty,
  });
}
