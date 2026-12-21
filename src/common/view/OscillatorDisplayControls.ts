/**
 * Factories for the display toggles in OscillatorControlPanel: gravity, ruler, grid and trace.
 */

import type { Property } from "scenerystack/axon";
import { HBox, SceneryConstants, Text } from "scenerystack/scenery";
import { GridIcon } from "scenerystack/scenery-phet";
import { Checkbox, ToggleSwitch } from "scenerystack/sun";
import { StringManager } from "../../i18n/StringManager.js";
import ResonanceColors from "../../ResonanceColors.js";
import ResonanceConstants from "../../ResonanceConstants.js";
import type { ListenerTracker } from "../util/ListenerTracker.js";

const controlStrings = StringManager.getInstance().getControlStrings();
const a11yStrings = StringManager.getInstance().getA11yStrings().common;

/**
 * Creates the gravity toggle switch and label with voicing support.
 */
export function createGravityToggle(gravityEnabledProperty: Property<boolean>): HBox {
  const gravityToggleSwitch = new ToggleSwitch(gravityEnabledProperty, false, true, {
    trackFillLeft: ResonanceColors.gravityToggleOffProperty,
    trackFillRight: ResonanceColors.gravityToggleOnProperty,
    scale: 0.7,
    // Accessibility
    accessibleName: a11yStrings.controls.resonatorPanel.gravityToggleLabelStringProperty,
    accessibleHelpText: a11yStrings.controls.resonatorPanel.gravityToggleDescriptionStringProperty,
    accessibleContextResponseLeftValue: a11yStrings.alerts.gravityOffStringProperty,
    accessibleContextResponseRightValue: a11yStrings.alerts.gravityOnStringProperty,
    voicingHintResponse: a11yStrings.controls.resonatorPanel.gravityToggleDescriptionStringProperty,
  });

  const gravityLabel = new Text(controlStrings.gravityStringProperty, {
    font: ResonanceConstants.LABEL_FONT,
    fill: ResonanceColors.textProperty,
  });

  return new HBox({
    children: [gravityLabel, gravityToggleSwitch],
    spacing: ResonanceConstants.GRAVITY_BOX_SPACING,
  });
}

/**
 * Creates the ruler visibility checkbox with voicing support.
 */
export function createRulerCheckbox(rulerVisibleProperty: Property<boolean>): Checkbox {
  return new Checkbox(
    rulerVisibleProperty,
    new Text(controlStrings.rulerStringProperty, {
      font: ResonanceConstants.CONTROL_FONT,
      fill: ResonanceColors.textProperty,
    }),
    {
      boxWidth: ResonanceConstants.RULER_CHECKBOX_BOX_WIDTH,
      checkboxColor: ResonanceColors.textProperty,
      checkboxColorBackground: ResonanceColors.panelFillProperty,
      // Accessibility
      accessibleName: a11yStrings.controls.resonatorPanel.rulerCheckboxLabelStringProperty,
      accessibleHelpText: a11yStrings.controls.resonatorPanel.rulerCheckboxDescriptionStringProperty,
      accessibleContextResponseChecked: a11yStrings.alerts.rulerShownStringProperty,
      accessibleContextResponseUnchecked: a11yStrings.alerts.rulerHiddenStringProperty,
      voicingHintResponse: a11yStrings.controls.resonatorPanel.rulerCheckboxDescriptionStringProperty,
    },
  );
}

/**
 * Creates the grid visibility checkbox with a grid icon and voicing support.
 */
export function createGridCheckbox(gridVisibleProperty: Property<boolean>): Checkbox {
  // Use GridIcon instead of text - color adapts to color profile
  const gridIcon = new GridIcon({
    size: 24,
    numberOfRows: 4,
    stroke: ResonanceColors.gridIconProperty,
  });

  return new Checkbox(gridVisibleProperty, gridIcon, {
    boxWidth: ResonanceConstants.RULER_CHECKBOX_BOX_WIDTH,
    checkboxColor: ResonanceColors.textProperty,
    checkboxColorBackground: ResonanceColors.panelFillProperty,
    // Accessibility
    accessibleName: a11yStrings.controls.resonatorPanel.gridCheckboxLabelStringProperty,
    accessibleHelpText: a11yStrings.controls.resonatorPanel.gridCheckboxDescriptionStringProperty,
    accessibleContextResponseChecked: a11yStrings.alerts.gridShownStringProperty,
    accessibleContextResponseUnchecked: a11yStrings.alerts.gridHiddenStringProperty,
    voicingHintResponse: a11yStrings.controls.resonatorPanel.gridCheckboxDescriptionStringProperty,
  });
}

/**
 * Creates the trace mode checkbox.
 * Trace is only available when the grid is visible.
 * When the grid is hidden, trace is automatically disabled and the checkbox is disabled.
 */
export function createTraceCheckbox(
  traceEnabledProperty: Property<boolean>,
  gridVisibleProperty: Property<boolean>,
  listenerTracker: ListenerTracker,
): Checkbox {
  const checkbox = new Checkbox(
    traceEnabledProperty,
    new Text(controlStrings.traceStringProperty, {
      font: ResonanceConstants.CONTROL_FONT,
      fill: ResonanceColors.textProperty,
    }),
    {
      boxWidth: ResonanceConstants.RULER_CHECKBOX_BOX_WIDTH,
      checkboxColor: ResonanceColors.textProperty,
      checkboxColorBackground: ResonanceColors.panelFillProperty,
      accessibleName: a11yStrings.controls.resonatorPanel.traceCheckboxLabelStringProperty,
      accessibleHelpText: a11yStrings.controls.resonatorPanel.traceCheckboxDescriptionStringProperty,
      accessibleContextResponseChecked: a11yStrings.alerts.traceStartedStringProperty,
      accessibleContextResponseUnchecked: a11yStrings.alerts.traceStoppedStringProperty,
      voicingHintResponse: a11yStrings.controls.resonatorPanel.traceCheckboxDescriptionStringProperty,
    },
  );

  // Disable the trace checkbox when grid is not visible.
  // When grid becomes hidden, also turn off trace.
  listenerTracker.link(gridVisibleProperty, (gridVisible: boolean) => {
    checkbox.enabled = gridVisible;
    checkbox.opacity = gridVisible ? 1 : SceneryConstants.DISABLED_OPACITY;
    if (!gridVisible) {
      traceEnabledProperty.value = false;
    }
  });

  return checkbox;
}
