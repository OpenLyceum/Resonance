/**
 * ResonancePreferencesNode - Custom preferences UI panel for the Resonance simulation.
 *
 * Renders the simulation-specific preferences content shown in the Preferences dialog,
 * organized into two sections:
 * - Oscillator Screens: solver method selection
 * - Chladni Screen: modal controls toggle and renderer selection
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { HStrut, type Node, Text, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { Checkbox, VerticalAquaRadioButtonGroup } from "scenerystack/sun";
import { SolverType } from "../common/model/SolverType.js";
import { StringManager } from "../i18n/StringManager.js";
import ResonanceColors from "../ResonanceColors.js";
import { RendererType } from "./RendererType.js";
import type { ResonancePreferencesModel } from "./ResonancePreferencesModel.js";

const screenNames = StringManager.getInstance().getScreenNames();
const preferenceStrings = StringManager.getInstance().getPreferences().simulation;

const SECTION_HEADER_FONT = new PhetFont({ size: 18, weight: "bold" });
const SUBSECTION_TITLE_FONT = new PhetFont({ size: 14, weight: "bold" });
const OPTION_TITLE_FONT = new PhetFont(14);
const DESCRIPTION_FONT = new PhetFont(11);

// Vertical spacing (view px), from the gap between screen sections down to the gap between a
// label's title and description lines
const SECTION_SPACING = 24;
const SECTION_CONTENT_SPACING = 12;
const SUBSECTION_SPACING = 8;
const RADIO_BUTTON_SPACING = 10;
const RADIO_LABEL_LINE_SPACING = 4;
const CHECKBOX_LABEL_LINE_SPACING = 2;

/** Minimum width of the preferences content (view px). */
const MIN_CONTENT_WIDTH = 600;

/** Wrap widths for description text (view px); option descriptions sit indented beside a button. */
const SUBSECTION_DESCRIPTION_MAX_WIDTH = 550;
const OPTION_DESCRIPTION_MAX_WIDTH = 500;

const RADIO_BUTTON_RADIUS = 8;
const CHECKBOX_BOX_WIDTH = 16;

export class ResonancePreferencesNode extends VBox {
  public constructor(preferencesModel: ResonancePreferencesModel) {
    super({
      align: "left",
      spacing: SECTION_SPACING,
      children: [
        createOscillatorSection(preferencesModel),
        new HStrut(MIN_CONTENT_WIDTH),
        createChladniSection(preferencesModel),
      ],
    });
  }
}

/**
 * Create the Oscillator Screens preferences section:
 * solver method radio buttons.
 */
function createOscillatorSection(preferencesModel: ResonancePreferencesModel): VBox {
  return new VBox({
    align: "left",
    spacing: SECTION_CONTENT_SPACING,
    children: [createSectionHeader(screenNames.singleOscillatorStringProperty), createSolverSection(preferencesModel)],
  });
}

/**
 * Create the solver method radio button group section.
 */
function createSolverSection(preferencesModel: ResonancePreferencesModel): VBox {
  const solverRadioButtonGroup = new VerticalAquaRadioButtonGroup(
    preferencesModel.solverTypeProperty,
    [
      {
        value: SolverType.RUNGE_KUTTA_4,
        createNode: () =>
          createRadioButtonLabel(
            preferenceStrings.solverRK4StringProperty,
            preferenceStrings.solverRK4DescriptionStringProperty,
          ),
        tandemName: "rk4RadioButton",
      },
      {
        value: SolverType.ADAPTIVE_RK45,
        createNode: () =>
          createRadioButtonLabel(
            preferenceStrings.solverAdaptiveRK45StringProperty,
            preferenceStrings.solverAdaptiveRK45DescriptionStringProperty,
          ),
        tandemName: "adaptiveRK45RadioButton",
      },
      {
        value: SolverType.ANALYTICAL,
        createNode: () =>
          createRadioButtonLabel(
            preferenceStrings.solverAnalyticalStringProperty,
            preferenceStrings.solverAnalyticalDescriptionStringProperty,
          ),
        tandemName: "analyticalRadioButton",
      },
    ],
    {
      spacing: RADIO_BUTTON_SPACING,
      radioButtonOptions: { radius: RADIO_BUTTON_RADIUS },
      accessibleName: preferenceStrings.solverMethodStringProperty,
    },
  );

  return createSubsection(
    preferenceStrings.solverMethodStringProperty,
    preferenceStrings.solverDescriptionStringProperty,
    solverRadioButtonGroup,
  );
}

/**
 * Create the Chladni Patterns screen preferences section:
 * modal controls toggle and renderer selection.
 */
function createChladniSection(preferencesModel: ResonancePreferencesModel): VBox {
  const modalControlsCheckbox = new Checkbox(
    preferencesModel.showModalControlsProperty,
    createOptionLabel(
      preferenceStrings.showModalControlsStringProperty,
      preferenceStrings.showModalControlsDescriptionStringProperty,
      CHECKBOX_LABEL_LINE_SPACING,
    ),
    {
      boxWidth: CHECKBOX_BOX_WIDTH,
      checkboxColor: ResonanceColors.controlSurfaceTextColorProperty,
      checkboxColorBackground: ResonanceColors.controlSurfaceColorProperty,
      accessibleName: preferenceStrings.showModalControlsStringProperty,
      accessibleHelpText: preferenceStrings.showModalControlsDescriptionStringProperty,
    },
  );

  return new VBox({
    align: "left",
    spacing: SECTION_CONTENT_SPACING,
    children: [
      createSectionHeader(screenNames.chladniPatternsStringProperty),
      modalControlsCheckbox,
      createRendererSection(preferencesModel),
    ],
  });
}

/**
 * Create the renderer selection radio button group section.
 */
function createRendererSection(preferencesModel: ResonancePreferencesModel): VBox {
  const rendererRadioButtonGroup = new VerticalAquaRadioButtonGroup(
    preferencesModel.rendererTypeProperty,
    [
      {
        value: RendererType.CANVAS,
        createNode: () =>
          createRadioButtonLabel(
            preferenceStrings.rendererCanvasStringProperty,
            preferenceStrings.rendererCanvasDescriptionStringProperty,
          ),
        tandemName: "canvasRadioButton",
      },
      {
        value: RendererType.WEBGL,
        createNode: () =>
          createRadioButtonLabel(
            preferenceStrings.rendererWebGLStringProperty,
            preferenceStrings.rendererWebGLDescriptionStringProperty,
          ),
        tandemName: "webglRadioButton",
      },
    ],
    {
      spacing: RADIO_BUTTON_SPACING,
      radioButtonOptions: { radius: RADIO_BUTTON_RADIUS },
      accessibleName: preferenceStrings.rendererStringProperty,
    },
  );

  return createSubsection(
    preferenceStrings.rendererStringProperty,
    preferenceStrings.rendererDescriptionStringProperty,
    rendererRadioButtonGroup,
  );
}

/** A screen section's bold header. */
function createSectionHeader(stringProperty: TReadOnlyProperty<string>): Text {
  return new Text(stringProperty, {
    font: SECTION_HEADER_FONT,
    fill: ResonanceColors.preferencesTextProperty,
  });
}

/** A titled, described group of controls within a screen section. */
function createSubsection(
  titleStringProperty: TReadOnlyProperty<string>,
  descriptionStringProperty: TReadOnlyProperty<string>,
  content: Node,
): VBox {
  return new VBox({
    align: "left",
    spacing: SUBSECTION_SPACING,
    children: [
      new Text(titleStringProperty, {
        font: SUBSECTION_TITLE_FONT,
        fill: ResonanceColors.preferencesTextProperty,
      }),
      new Text(descriptionStringProperty, {
        font: DESCRIPTION_FONT,
        fill: ResonanceColors.preferencesTextSecondaryProperty,
        maxWidth: SUBSECTION_DESCRIPTION_MAX_WIDTH,
      }),
      content,
    ],
  });
}

/**
 * Create a radio button label with title and description text.
 */
function createRadioButtonLabel(
  titleStringProperty: TReadOnlyProperty<string>,
  descriptionStringProperty: TReadOnlyProperty<string>,
): VBox {
  return createOptionLabel(titleStringProperty, descriptionStringProperty, RADIO_LABEL_LINE_SPACING);
}

/** A checkbox or radio button label: a title line over a smaller description line. */
function createOptionLabel(
  titleStringProperty: TReadOnlyProperty<string>,
  descriptionStringProperty: TReadOnlyProperty<string>,
  lineSpacing: number,
): VBox {
  return new VBox({
    align: "left",
    spacing: lineSpacing,
    children: [
      new Text(titleStringProperty, {
        font: OPTION_TITLE_FONT,
        fill: ResonanceColors.preferencesTextProperty,
      }),
      new Text(descriptionStringProperty, {
        font: DESCRIPTION_FONT,
        fill: ResonanceColors.preferencesTextSecondaryProperty,
        maxWidth: OPTION_DESCRIPTION_MAX_WIDTH,
      }),
    ],
  });
}
