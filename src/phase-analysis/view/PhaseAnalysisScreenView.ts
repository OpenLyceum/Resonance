/**
 * PhaseAnalysisScreenView is the view for the Phase Analysis screen.
 * It extends BaseOscillatorScreenView and adds a configurable graph
 * that lets users plot various physical quantities against each other.
 */

import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import {
  BaseOscillatorScreenView,
  type BaseOscillatorScreenViewOptions,
} from "../../common/view/BaseOscillatorScreenView.js";
import type { ConfigurableGraph } from "../../common/view/graph/ConfigurableGraph.js";
import type { PlottableProperty } from "../../common/view/graph/PlottableProperty.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { PhaseAnalysisModel } from "../model/PhaseAnalysisModel.js";

const controlStrings = StringManager.getInstance().getControlStrings();

// ===== Graph layout (view px), in the upper-left area of the screen =====
const GRAPH_WIDTH = 305;
const GRAPH_HEIGHT = 250;
const GRAPH_LEFT_MARGIN = 65; // room for the vertical axis labels
const GRAPH_TOP_MARGIN = 60; // leaves room for the checkbox, header bar and title above
const GRAPH_CHECKBOX_TOP_MARGIN = 10;
const CHECKBOX_LEFT_MARGIN = 20;

export type PhaseAnalysisScreenViewOptions = BaseOscillatorScreenViewOptions;

export class PhaseAnalysisScreenView extends BaseOscillatorScreenView {
  private readonly configurableGraph: ConfigurableGraph;

  public constructor(model: PhaseAnalysisModel, providedOptions?: PhaseAnalysisScreenViewOptions) {
    const options = optionize<PhaseAnalysisScreenViewOptions, EmptySelfOptions, BaseOscillatorScreenViewOptions>()(
      {},
      providedOptions,
    );
    super(model, StringManager.getInstance().getPhaseAnalysisA11yStrings(), options);

    const resonanceModel = model.resonanceModel;

    // Define the plottable properties available in the combo box.
    // Organized by category: kinematics, forces, energy, driver/ratios.
    const plottableProperties: PlottableProperty[] = [
      // Time
      {
        name: controlStrings.timeStringProperty,
        property: resonanceModel.timer.timeProperty,
        unit: "s",
        subStepAccessor: (point) => point.time,
      },
      // Kinematics
      {
        name: controlStrings.positionStringProperty,
        property: resonanceModel.positionProperty,
        unit: "m",
        subStepAccessor: (point) => point.position,
      },
      {
        name: controlStrings.velocityStringProperty,
        property: resonanceModel.velocityProperty,
        unit: "m/s",
        subStepAccessor: (point) => point.velocity,
      },
      {
        name: controlStrings.accelerationStringProperty,
        property: resonanceModel.accelerationProperty,
        unit: "m/s\u00B2",
        subStepAccessor: (point) => point.acceleration,
      },
      {
        name: controlStrings.rmsDisplacementStringProperty,
        property: resonanceModel.rmsDisplacementProperty,
        unit: "m",
      },
      {
        name: controlStrings.rmsVelocityStringProperty,
        property: resonanceModel.rmsVelocityProperty,
        unit: "m/s",
      },
      // Forces
      {
        name: controlStrings.appliedForceStringProperty,
        property: resonanceModel.appliedForceProperty,
        unit: "N",
        subStepAccessor: (point) => point.appliedForce,
      },
      {
        name: controlStrings.springForceStringProperty,
        property: resonanceModel.springForceProperty,
        unit: "N",
      },
      {
        name: controlStrings.dampingForceStringProperty,
        property: resonanceModel.dampingForceProperty,
        unit: "N",
      },
      {
        name: controlStrings.netForceStringProperty,
        property: resonanceModel.netForceProperty,
        unit: "N",
      },
      // Energy
      {
        name: controlStrings.kineticEnergyStringProperty,
        property: resonanceModel.kineticEnergyProperty,
        unit: "J",
      },
      {
        name: controlStrings.springPotentialEnergyStringProperty,
        property: resonanceModel.springPotentialEnergyProperty,
        unit: "J",
      },
      {
        name: controlStrings.gravitationalPotentialEnergyStringProperty,
        property: resonanceModel.gravitationalPotentialEnergyProperty,
        unit: "J",
      },
      {
        name: controlStrings.totalPotentialEnergyStringProperty,
        property: resonanceModel.potentialEnergyProperty,
        unit: "J",
      },
      {
        name: controlStrings.totalEnergyStringProperty,
        property: resonanceModel.totalEnergyProperty,
        unit: "J",
      },
      {
        name: controlStrings.driverEnergyStringProperty,
        property: resonanceModel.driverEnergyProperty,
        unit: "J",
      },
      {
        name: controlStrings.thermalEnergyStringProperty,
        property: resonanceModel.thermalEnergyProperty,
        unit: "J",
      },
      // Driver and dimensionless ratios
      {
        name: controlStrings.driverPositionStringProperty,
        property: resonanceModel.driverPositionProperty,
        unit: "m",
      },
      {
        name: controlStrings.frequencyRatioStringProperty,
        property: resonanceModel.frequencyRatioProperty,
      },
      {
        name: controlStrings.amplitudeRatioStringProperty,
        property: resonanceModel.analysis.amplitudeRatioProperty,
      },
      {
        name: controlStrings.frequencyStringProperty,
        property: resonanceModel.drivingFrequencyProperty,
        unit: "Hz",
      },
      {
        name: controlStrings.phaseStringProperty,
        property: resonanceModel.analysis.displacementPhaseProperty,
        unit: "rad",
      },
    ];

    // Create graph, checkbox, and combo box parent via shared helper
    const { graph, checkbox } = this.createConfigurableGraphSetup({
      plottableProperties,
      initialXIndex: 0, // Time
      initialYIndex: 2, // Velocity
      graphWidth: GRAPH_WIDTH,
      graphHeight: GRAPH_HEIGHT,
      initiallyVisible: true,
    });

    this.configurableGraph = graph;

    // Position the graph in the upper-left area of the screen
    this.configurableGraph.x = this.layoutBounds.left + GRAPH_LEFT_MARGIN;
    this.configurableGraph.y = this.layoutBounds.top + GRAPH_TOP_MARGIN;

    // Position the checkbox above the graph
    checkbox.left = this.layoutBounds.left + CHECKBOX_LEFT_MARGIN;
    checkbox.top = this.layoutBounds.top + GRAPH_CHECKBOX_TOP_MARGIN;
  }

  public override step(dt: number): void {
    super.step(dt);
    this.stepConfigurableGraph(this.configurableGraph);
  }

  public override reset(): void {
    super.reset();
    this.configurableGraph.reset();
  }
}
