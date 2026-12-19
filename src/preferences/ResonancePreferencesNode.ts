/**
 * ResonancePreferencesNode - Custom preferences UI panel for the Resonance simulation.
 *
 * Renders the simulation-specific preferences content shown in the Preferences dialog,
 * organized into two sections:
 * - Oscillator Screens: solver method selection
 * - Chladni Screen: modal controls toggle and renderer selection
 */

import { HStrut, Text, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { Checkbox, VerticalAquaRadioButtonGroup } from "scenerystack/sun";
import { SolverType } from "../common/model/SolverType.js";
import { StringManager } from "../i18n/StringManager.js";
import ResonanceColors from "../ResonanceColors.js";
import { RendererType } from "./RendererType.js";
import type { ResonancePreferencesModel } from "./ResonancePreferencesModel.js";

const screenNames = StringManager.getInstance().getScreenNames();
const preferenceStrings = StringManager.getInstance().getPreferences().simulation;

export class ResonancePreferencesNode extends VBox {
  public constructor(preferencesModel: ResonancePreferencesModel) {
    super({
      align: "left",
      spacing: 24,
      children: [
        ResonancePreferencesNode.createOscillatorSection(preferencesModel),
        new HStrut(600), // Set minimum width
        ResonancePreferencesNode.createChladniSection(preferencesModel),
      ],
    });
  }

  /**
   * Create the Oscillator Screens preferences section:
   * solver method radio buttons.
   */
  private static createOscillatorSection(preferencesModel: ResonancePreferencesModel): VBox {
    const header = new Text(screenNames.singleOscillatorStringProperty, {
      font: new PhetFont({ size: 18, weight: "bold" }),
      fill: ResonanceColors.preferencesTextProperty,
    });

    const solverSection = ResonancePreferencesNode.createSolverSection(preferencesModel);

    return new VBox({
      align: "left",
      spacing: 12,
      children: [header, solverSection],
    });
  }

  /**
   * Create the solver method radio button group section.
   */
  private static createSolverSection(preferencesModel: ResonancePreferencesModel): VBox {
    const solverRadioButtonGroup = new VerticalAquaRadioButtonGroup(
      preferencesModel.solverTypeProperty,
      [
        {
          value: SolverType.RUNGE_KUTTA_4,
          createNode: () =>
            ResonancePreferencesNode.createRadioButtonLabel(
              preferenceStrings.solverRK4StringProperty,
              preferenceStrings.solverRK4DescriptionStringProperty,
            ),
          tandemName: "rk4RadioButton",
        },
        {
          value: SolverType.ADAPTIVE_RK45,
          createNode: () =>
            ResonancePreferencesNode.createRadioButtonLabel(
              preferenceStrings.solverAdaptiveRK45StringProperty,
              preferenceStrings.solverAdaptiveRK45DescriptionStringProperty,
            ),
          tandemName: "adaptiveRK45RadioButton",
        },
        {
          value: SolverType.ANALYTICAL,
          createNode: () =>
            ResonancePreferencesNode.createRadioButtonLabel(
              preferenceStrings.solverAnalyticalStringProperty,
              preferenceStrings.solverAnalyticalDescriptionStringProperty,
            ),
          tandemName: "analyticalRadioButton",
        },
      ],
      {
        spacing: 10,
        radioButtonOptions: { radius: 8 },
        accessibleName: preferenceStrings.solverMethodStringProperty,
      },
    );

    return new VBox({
      align: "left",
      spacing: 8,
      children: [
        new Text(preferenceStrings.solverMethodStringProperty, {
          font: new PhetFont({ size: 14, weight: "bold" }),
          fill: ResonanceColors.preferencesTextProperty,
        }),
        new Text(preferenceStrings.solverDescriptionStringProperty, {
          font: new PhetFont(11),
          fill: ResonanceColors.preferencesTextSecondaryProperty,
          maxWidth: 550,
        }),
        solverRadioButtonGroup,
      ],
    });
  }

  /**
   * Create the Chladni Patterns screen preferences section:
   * modal controls toggle and renderer selection.
   */
  private static createChladniSection(preferencesModel: ResonancePreferencesModel): VBox {
    const header = new Text(screenNames.chladniPatternsStringProperty, {
      font: new PhetFont({ size: 18, weight: "bold" }),
      fill: ResonanceColors.preferencesTextProperty,
    });

    const modalControlsCheckbox = new Checkbox(
      preferencesModel.showModalControlsProperty,
      new VBox({
        align: "left",
        spacing: 2,
        children: [
          new Text(preferenceStrings.showModalControlsStringProperty, {
            font: new PhetFont(14),
            fill: ResonanceColors.preferencesTextProperty,
          }),
          new Text(preferenceStrings.showModalControlsDescriptionStringProperty, {
            font: new PhetFont(11),
            fill: ResonanceColors.preferencesTextSecondaryProperty,
            maxWidth: 500,
          }),
        ],
      }),
      {
        boxWidth: 16,
        checkboxColor: ResonanceColors.controlSurfaceTextColorProperty,
        checkboxColorBackground: ResonanceColors.controlSurfaceColorProperty,
      },
    );

    const rendererSection = ResonancePreferencesNode.createRendererSection(preferencesModel);

    return new VBox({
      align: "left",
      spacing: 12,
      children: [header, modalControlsCheckbox, rendererSection],
    });
  }

  /**
   * Create the renderer selection radio button group section.
   */
  private static createRendererSection(preferencesModel: ResonancePreferencesModel): VBox {
    const rendererRadioButtonGroup = new VerticalAquaRadioButtonGroup(
      preferencesModel.rendererTypeProperty,
      [
        {
          value: RendererType.CANVAS,
          createNode: () =>
            ResonancePreferencesNode.createRadioButtonLabel(
              preferenceStrings.rendererCanvasStringProperty,
              preferenceStrings.rendererCanvasDescriptionStringProperty,
            ),
          tandemName: "canvasRadioButton",
        },
        {
          value: RendererType.WEBGL,
          createNode: () =>
            ResonancePreferencesNode.createRadioButtonLabel(
              preferenceStrings.rendererWebGLStringProperty,
              preferenceStrings.rendererWebGLDescriptionStringProperty,
            ),
          tandemName: "webglRadioButton",
        },
      ],
      {
        spacing: 10,
        radioButtonOptions: { radius: 8 },
        accessibleName: preferenceStrings.rendererStringProperty,
      },
    );

    return new VBox({
      align: "left",
      spacing: 8,
      children: [
        new Text(preferenceStrings.rendererStringProperty, {
          font: new PhetFont({ size: 14, weight: "bold" }),
          fill: ResonanceColors.preferencesTextProperty,
        }),
        new Text(preferenceStrings.rendererDescriptionStringProperty, {
          font: new PhetFont(11),
          fill: ResonanceColors.preferencesTextSecondaryProperty,
          maxWidth: 550,
        }),
        rendererRadioButtonGroup,
      ],
    });
  }

  /**
   * Create a radio button label with title and description text.
   */
  private static createRadioButtonLabel(
    titleStringProperty: import("scenerystack/axon").TReadOnlyProperty<string>,
    descriptionStringProperty: import("scenerystack/axon").TReadOnlyProperty<string>,
  ): VBox {
    return new VBox({
      align: "left",
      spacing: 4,
      children: [
        new Text(titleStringProperty, {
          font: new PhetFont(14),
          fill: ResonanceColors.preferencesTextProperty,
        }),
        new Text(descriptionStringProperty, {
          font: new PhetFont(11),
          fill: ResonanceColors.preferencesTextSecondaryProperty,
          maxWidth: 500,
        }),
      ],
    });
  }
}
