/**
 * SingleOscillatorScreenView is the view for the Single Oscillator screen.
 * It extends BaseOscillatorScreenView and adds:
 * - Velocity, acceleration, and applied force vector arrows on the mass
 * - A control panel with checkboxes to toggle vector visibility
 * - A configurable graph for plotting physical quantities
 */

import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import {
  BaseOscillatorScreenView,
  type BaseOscillatorScreenViewOptions,
} from "../../common/view/BaseOscillatorScreenView.js";
import type { ConfigurableGraph } from "../../common/view/graph/ConfigurableGraph.js";
import type { PlottableProperty } from "../../common/view/graph/PlottableProperty.js";
import { StringManager } from "../../i18n/StringManager.js";
import ResonanceConstants from "../../ResonanceConstants.js";
import type { SingleOscillatorModel } from "../model/SingleOscillatorModel.js";
import { OscillatorVectorControlPanel } from "./OscillatorVectorControlPanel.js";
import { OscillatorVectorNode } from "./OscillatorVectorNode.js";

const controlStrings = StringManager.getInstance().getControlStrings();

// ===== Graph layout (view px) =====
// The graph fills the space right of the mass and left of the control panel, from just below
// the panel top down to just above the driver plate, up to a maximum size.
const GRAPH_MAX_WIDTH = 350;
const GRAPH_MAX_HEIGHT = 300;
const GRAPH_MARGIN_AFTER_MASS = 60;
const GRAPH_MARGIN_BEFORE_CONTROL_PANEL = 20;
const GRAPH_MARGIN_ABOVE_DRIVER = 40;

/** Room above the graph for its header bar and "(Y vs X)" title. */
const GRAPH_HEADER_OFFSET = 60;

/** Gap between the vector control panel and the Graph checkbox below it. */
const GRAPH_CHECKBOX_TOP_MARGIN = 10;

export type SingleOscillatorScreenViewOptions = BaseOscillatorScreenViewOptions;

export class SingleOscillatorScreenView extends BaseOscillatorScreenView {
  private readonly vectorNode: OscillatorVectorNode;
  private readonly vectorControlPanel: OscillatorVectorControlPanel;
  private readonly configurableGraph: ConfigurableGraph;

  public constructor(model: SingleOscillatorModel, providedOptions?: SingleOscillatorScreenViewOptions) {
    const options = optionize<SingleOscillatorScreenViewOptions, EmptySelfOptions, BaseOscillatorScreenViewOptions>()(
      {},
      providedOptions,
    );
    super(model, StringManager.getInstance().getSingleOscillatorA11yStrings(), options);

    // Create the vector control panel (positioned in upper-left)
    this.vectorControlPanel = new OscillatorVectorControlPanel();
    this.vectorControlPanel.left = this.layoutBounds.minX + ResonanceConstants.CONTROL_PANEL_X_MARGIN;
    this.vectorControlPanel.top = this.layoutBounds.minY + ResonanceConstants.CONTROL_PANEL_TOP_MARGIN;
    this.addChild(this.vectorControlPanel);

    // Create the vector node that displays arrows on the mass
    this.vectorNode = new OscillatorVectorNode(model.resonanceModel, this.modelViewTransform, {
      velocityVisibleProperty: this.vectorControlPanel.velocityVisibleProperty,
      accelerationVisibleProperty: this.vectorControlPanel.accelerationVisibleProperty,
      appliedForceVisibleProperty: this.vectorControlPanel.appliedForceVisibleProperty,
    });

    // Add vector node to the resonators node so it appears with the mass
    this.resonatorsNode.addChild(this.vectorNode);

    // Initial vector position update
    this.updateVectorPosition();

    // ===== CONFIGURABLE GRAPH =====
    const resonanceModel = model.resonanceModel;

    const plottableProperties: PlottableProperty[] = [
      {
        name: controlStrings.timeStringProperty,
        property: resonanceModel.timer.timeProperty,
        unit: "s",
        subStepAccessor: (point) => point.time,
      },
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
        name: controlStrings.appliedForceStringProperty,
        property: resonanceModel.appliedForceProperty,
        unit: "N",
        subStepAccessor: (point) => point.appliedForce,
      },
      {
        name: controlStrings.frequencyStringProperty,
        property: resonanceModel.drivingFrequencyProperty,
        unit: "Hz",
      },
    ];

    // Calculate graph position:
    // - Right of the mass (mass is at layoutBounds.centerX + DRIVER_CENTER_X_OFFSET)
    // - Left of the control panel
    const massAreaRight =
      this.layoutBounds.centerX +
      ResonanceConstants.DRIVER_CENTER_X_OFFSET +
      ResonanceConstants.MAX_MASS_SIZE / 2 +
      GRAPH_MARGIN_AFTER_MASS;
    const controlPanelLeft = this.controlPanel.left - GRAPH_MARGIN_BEFORE_CONTROL_PANEL;
    const graphWidth = Math.min(GRAPH_MAX_WIDTH, controlPanelLeft - massAreaRight);

    // Calculate height: from control panel top to above driver plate
    const driverPlateTopViewY = this.modelViewTransform.modelToViewY(ResonanceConstants.DRIVER_PLATE_REST_MODEL_Y);
    const graphTop = this.controlPanel.top + GRAPH_HEADER_OFFSET;
    const graphBottom = driverPlateTopViewY - GRAPH_MARGIN_ABOVE_DRIVER;
    const graphHeight = Math.min(GRAPH_MAX_HEIGHT, graphBottom - graphTop);

    // Create graph, checkbox, and combo box parent via shared helper
    const { graph, checkbox } = this.createConfigurableGraphSetup({
      plottableProperties,
      initialXIndex: 0, // Time
      initialYIndex: 1, // Position
      graphWidth,
      graphHeight,
    });

    this.configurableGraph = graph;

    // Position the graph
    this.configurableGraph.x = massAreaRight;
    this.configurableGraph.y = graphTop;

    // Position the checkbox below the vector control panel
    checkbox.left = this.vectorControlPanel.left;
    checkbox.top = this.vectorControlPanel.bottom + GRAPH_CHECKBOX_TOP_MARGIN;
  }

  /**
   * Update the position of the vector node to match the mass bottom.
   * The vectors originate from the bottom of the mass (the spring connection point).
   */
  private updateVectorPosition(): void {
    const massNode = this.resonatorsNode.massNodes[0];
    if (massNode) {
      // Get the bottom of the mass node in parent coordinates
      // massNode.y is already the bottom of the mass (local origin is at bottom)
      const massBottomX = massNode.x;
      const massBottomY = massNode.y;
      this.vectorNode.setMassBottom(massBottomX, massBottomY);
    }
  }

  public override reset(): void {
    super.reset();
    this.vectorControlPanel.reset();
    this.configurableGraph.reset();
  }

  public override step(dt: number): void {
    super.step(dt);

    // Update vector position to follow the mass
    this.updateVectorPosition();

    // Update the vector arrows based on current physics values
    this.vectorNode.updateVectors();

    // Feed data to graph
    this.stepConfigurableGraph(this.configurableGraph);
  }
}
