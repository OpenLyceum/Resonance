/**
 * BaseOscillatorScreenView is the shared view for oscillator-based screens.
 * It provides the common UI elements for:
 * - Single Oscillator
 * - Multiple Oscillators
 * - Phase Analysis
 *
 * This includes:
 * - Driver control box, plate and connection rod (OscillatorDriverControlNode, OscillatorDriverLinkage)
 * - Measurement lines
 * - Resonators, springs + masses (OscillatorResonatorsNode)
 * - Control panel
 * - Reset button
 * - Playback controls
 * - Ruler (OscillatorRulerNode)
 * - Trace mode (strip-chart recording of mass motion)
 * - Accessible context responses (addOscillatorContextResponses)
 */

import { BooleanProperty } from "scenerystack/axon";
import { Vector2, Vector2Property } from "scenerystack/dot";
import { optionize } from "scenerystack/phet-core";
import { ModelViewTransform2 } from "scenerystack/phetcommon";
import { Node } from "scenerystack/scenery";
import { ResetAllButton } from "scenerystack/scenery-phet";
import { ScreenView, type ScreenViewOptions } from "scenerystack/sim";
import type { OscillatorA11yStrings } from "../../i18n/StringManager.js";
import ResonanceConstants from "../../ResonanceConstants.js";
import type { BaseOscillatorScreenModel } from "../model/BaseOscillatorScreenModel.js";
import { TraceDataModel } from "../model/TraceDataModel.js";
import { FLAT_RESET_ALL_BUTTON_OPTIONS } from "../ResonanceButtonOptions.js";
import { addOscillatorContextResponses } from "./addOscillatorContextResponses.js";
import { createOscillatorGraph, type OscillatorGraph, type OscillatorGraphOptions } from "./createOscillatorGraph.js";
import type { ConfigurableGraph } from "./graph/ConfigurableGraph.js";
import { OscillatorControlPanel } from "./OscillatorControlPanel.js";
import { OscillatorDriverControlNode } from "./OscillatorDriverControlNode.js";
import { OscillatorDriverLinkage } from "./OscillatorDriverLinkage.js";
import { OscillatorGridNode } from "./OscillatorGridNode.js";
import { OscillatorMeasurementLinesNode } from "./OscillatorMeasurementLinesNode.js";
import { OscillatorPlaybackControlNode } from "./OscillatorPlaybackControlNode.js";
import { OscillatorResonatorsNode } from "./OscillatorResonatorsNode.js";
import { OscillatorRulerNode } from "./OscillatorRulerNode.js";
import { OscillatorScreenSummaryContent } from "./OscillatorScreenSummaryContent.js";
import { OscillatorTraceNode } from "./OscillatorTraceNode.js";
import { ScreenResponseNode } from "./ScreenResponseNode.js";

// ===== Grid constants =====
const GRID_MAJOR_SPACING = 0.05; // 5 cm between major grid lines (model meters)
const GRID_MINOR_DIVISIONS_PER_MAJOR = 5; // 1 cm minor grid lines
const GRID_WIDTH = 550; // grid width in view pixels
const GRID_TOP_MODEL = 0.3; // 30 cm above equilibrium (model meters)
const GRID_BOTTOM_MODEL = -0.25; // 25 cm below equilibrium (model meters)

type SelfOptions = {
  /** Whether the control panel offers the trace (strip-chart) checkbox. */
  showTrace?: boolean;
};

export type BaseOscillatorScreenViewOptions = SelfOptions & ScreenViewOptions;

/** Least gap between the control panel and the Reset All button below it, px. */
const CONTROL_PANEL_BOTTOM_GAP = 6;

export class BaseOscillatorScreenView extends ScreenView {
  protected readonly model: BaseOscillatorScreenModel;
  protected readonly modelViewTransform: ModelViewTransform2;

  /** Springs and masses; subclasses may add nodes that move with the masses. */
  protected readonly resonatorsNode: OscillatorResonatorsNode;
  protected readonly controlPanel: OscillatorControlPanel;

  private readonly rulerNode: OscillatorRulerNode;
  private readonly rulerVisibleProperty: BooleanProperty;
  private readonly rulerPositionProperty: Vector2Property;
  private readonly gridNode: OscillatorGridNode;
  private readonly gridVisibleProperty: BooleanProperty;
  private readonly measurementLinesNode: OscillatorMeasurementLinesNode;
  private readonly driverNode: OscillatorDriverControlNode;
  private readonly driverLinkage: OscillatorDriverLinkage;
  private readonly traceDataModel: TraceDataModel;
  private readonly traceNode: OscillatorTraceNode;

  public constructor(
    model: BaseOscillatorScreenModel,
    screenA11y: OscillatorA11yStrings,
    providedOptions?: BaseOscillatorScreenViewOptions,
  ) {
    // Register the accessible screen summary (Interactive Description). Shared by
    // the oscillator-based screens; current details are derived live from the model.
    const options = optionize<BaseOscillatorScreenViewOptions, SelfOptions, ScreenViewOptions>()(
      {
        showTrace: true,
        screenSummaryContent: new OscillatorScreenSummaryContent(model, screenA11y),
      },
      providedOptions,
    );
    super(options);

    this.model = model;

    // Isometric scaling with inverted Y: model origin (0, 0) is the equilibrium position of a
    // mass, and positive model Y is upward on screen.
    this.modelViewTransform = ModelViewTransform2.createSinglePointScaleInvertedYMapping(
      new Vector2(0, 0),
      new Vector2(ResonanceConstants.EQUILIBRIUM_VIEW_X, ResonanceConstants.EQUILIBRIUM_VIEW_Y),
      ResonanceConstants.MODEL_VIEW_SCALE,
    );

    this.rulerVisibleProperty = new BooleanProperty(false);
    const initialRulerViewX = this.layoutBounds.left + ResonanceConstants.RULER_LEFT_MARGIN;
    const initialRulerViewY = this.layoutBounds.top + ResonanceConstants.RULER_TOP_MARGIN;
    this.rulerPositionProperty = new Vector2Property(
      new Vector2(
        this.modelViewTransform.viewToModelX(initialRulerViewX),
        this.modelViewTransform.viewToModelY(initialRulerViewY),
      ),
    );

    this.gridVisibleProperty = new BooleanProperty(false);
    this.traceDataModel = new TraceDataModel();

    const simulationArea = new Node();

    // ===== DRIVER CONTROL BOX =====
    // Positioned through the model-view transform so the driver plate, connection rod
    // and driver box line up
    this.driverNode = new OscillatorDriverControlNode(model);
    this.driverNode.centerX = this.layoutBounds.centerX + ResonanceConstants.DRIVER_CENTER_X_OFFSET;
    this.driverNode.top = this.modelViewTransform.modelToViewY(ResonanceConstants.DRIVER_BOX_TOP_MODEL_Y);
    const driverCenterX = this.driverNode.centerX;

    // ===== GRID (behind everything else) =====
    const gridGeometry = {
      gridWidth: GRID_WIDTH,
      gridTopModel: GRID_TOP_MODEL,
      gridBottomModel: GRID_BOTTOM_MODEL,
      gridCenterX: driverCenterX,
    };
    this.gridNode = new OscillatorGridNode(this.modelViewTransform, this.layoutBounds, {
      majorSpacing: GRID_MAJOR_SPACING,
      minorDivisionsPerMajor: GRID_MINOR_DIVISIONS_PER_MAJOR,
      ...gridGeometry,
    });
    this.gridNode.visible = false;
    simulationArea.addChild(this.gridNode);

    // ===== TRACE NODE =====
    // Its own scrolling grid plus the trace line, on the same layer as the static grid,
    // which it replaces while trace is active.
    this.traceNode = new OscillatorTraceNode(this.modelViewTransform, this.traceDataModel, this.layoutBounds, {
      penViewX: driverCenterX,
      timer: model.resonanceModel.timer,
      ...gridGeometry,
    });
    this.traceNode.visible = false;
    simulationArea.addChild(this.traceNode);

    // ===== DRIVER LINKAGE =====
    // The rod goes behind the driver box (which covers its bottom); the plate and marker in front.
    this.driverLinkage = new OscillatorDriverLinkage(this.modelViewTransform, driverCenterX);
    simulationArea.addChild(this.driverLinkage.connectionRod);
    simulationArea.addChild(this.driverNode);
    simulationArea.addChild(this.driverLinkage.connectionRodMarker);
    simulationArea.addChild(this.driverLinkage.driverPlate);

    // ===== MEASUREMENT LINES (behind the resonators) =====
    this.measurementLinesNode = new OscillatorMeasurementLinesNode(
      this.driverLinkage.driverPlate.centerX,
      ResonanceConstants.DRIVER_BOX_WIDTH,
      this.modelViewTransform,
    );
    this.measurementLinesNode.visible = false;
    simulationArea.addChild(this.measurementLinesNode);

    // ===== RESONATORS (springs + masses) =====
    // All resonators are built once; the count controls which are visible.
    this.resonatorsNode = new OscillatorResonatorsNode(
      model.resonatorModels,
      this.modelViewTransform,
      this.layoutBounds,
      model.selectedResonatorIndexProperty,
    );
    simulationArea.addChild(this.resonatorsNode);
    model.resonatorCountProperty.link((count: number) => {
      this.resonatorsNode.setVisibleCount(count);
      this.updateSpringAndMass();
    });

    this.addChild(simulationArea);

    // ===== CONTROL PANEL (right side) =====
    this.controlPanel = new OscillatorControlPanel(
      model,
      this.layoutBounds,
      this.rulerVisibleProperty,
      this.gridVisibleProperty,
      this.traceDataModel.traceEnabledProperty,
      {
        singleOscillatorMode: model.singleOscillatorMode,
        showTrace: options.showTrace,
      },
    );
    this.addChild(this.controlPanel);
    this.addChild(this.controlPanel.comboBoxListParent);
    this.addChild(this.controlPanel.presetComboBoxListParent);

    // ===== RESET ALL BUTTON =====
    const resetAllButton = new ResetAllButton({
      ...FLAT_RESET_ALL_BUTTON_OPTIONS,
      listener: () => {
        model.reset();
        this.reset();
        this.controlPanel.gravityEnabledProperty.value = model.resonanceModel.gravityProperty.value > 0;
      },
      right: this.layoutBounds.maxX - ResonanceConstants.RESET_ALL_RIGHT_MARGIN,
      bottom: this.layoutBounds.maxY - ResonanceConstants.RESET_ALL_BOTTOM_MARGIN,
    });
    this.addChild(resetAllButton);

    // The tallest panels would reach under the Reset All button, so scale them to end above it.
    const { right: panelRight, top: panelTop } = this.controlPanel;
    this.controlPanel.maxHeight = resetAllButton.top - CONTROL_PANEL_BOTTOM_GAP - panelTop;
    this.controlPanel.right = panelRight;
    this.controlPanel.top = panelTop;

    // ===== PLAYBACK CONTROLS =====
    const playbackControls = new OscillatorPlaybackControlNode(model, this.layoutBounds);
    this.addChild(playbackControls);

    // ===== RULER =====
    // Added last so it appears on top of control panel and playback controls when dragged
    this.rulerNode = new OscillatorRulerNode(this.rulerPositionProperty, this.modelViewTransform, this.layoutBounds);
    this.addChild(this.rulerNode);

    // The ruler and the measurement lines are shown together
    this.rulerVisibleProperty.link((visible: boolean) => {
      this.rulerNode.visible = visible;
      this.measurementLinesNode.visible = visible;
    });

    // With the grid on, the scrolling trace node replaces the static grid while trace is
    // enabled. With the grid off, neither is shown.
    const updateGridTraceVisibility = () => {
      const gridOn = this.gridVisibleProperty.value;
      const traceOn = this.traceDataModel.traceEnabledProperty.value;
      this.gridNode.visible = gridOn && !traceOn;
      this.traceNode.visible = gridOn && traceOn;
    };
    this.gridVisibleProperty.link(updateGridTraceVisibility);
    this.traceDataModel.traceEnabledProperty.link((traceOn: boolean) => {
      updateGridTraceVisibility();

      // Start each trace from a clean strip
      if (traceOn) {
        this.traceNode.clear();
      }
    });

    const responses = new ScreenResponseNode();
    this.addChild(responses);
    addOscillatorContextResponses(responses, model);

    // ── Accessibility: keyboard / reading traversal order ───────────────────────
    // Deterministic Tab/reading order: the resonators (draggable masses) and
    // driver first, then the control panel and playback controls, the ruler, and
    // Reset All last. ScreenView throws if you set pdomOrder on itself, so use a
    // wrapper Node.
    this.addChild(
      new Node({
        pdomOrder: [
          this.resonatorsNode,
          this.driverNode,
          this.controlPanel,
          playbackControls,
          this.rulerNode,
          resetAllButton,
        ],
      }),
    );

    this.updateSpringAndMass();
  }

  /**
   * Move the driver plate, rod, springs and masses to the current model state.
   *
   * The driver plate top rests at y = −naturalLength and, while driving, oscillates around it as
   * −naturalLength + A·sin(phase).
   */
  private updateSpringAndMass(): void {
    const count = this.model.resonatorCountProperty.value;
    if (count === 0) {
      return;
    }

    const driverModel = this.model.resonanceModel;
    const naturalLength = driverModel.naturalLengthProperty.value;
    let driverTopModelY = -naturalLength;
    if (driverModel.drivingEnabledProperty.value) {
      driverTopModelY += driverModel.drivingAmplitudeProperty.value * Math.sin(driverModel.drivingPhaseProperty.value);
    }

    this.driverLinkage.update(driverTopModelY, naturalLength);
    this.resonatorsNode.update(count, driverTopModelY, this.driverLinkage.driverPlate.centerX);
  }

  public reset(): void {
    this.rulerVisibleProperty.reset();
    this.rulerPositionProperty.reset();
    this.gridVisibleProperty.reset();
    this.traceDataModel.reset();
    this.traceNode.reset();
    this.measurementLinesNode.reset();
    this.controlPanel.reset();
  }

  public override step(dt: number): void {
    // Note: model.step(dt) is called by the Screen base class, not here
    // to avoid double-stepping

    this.updateSpringAndMass();

    // Record the selected resonator and scroll the trace only while playing (the strip stops
    // when paused)
    if (this.traceDataModel.traceEnabledProperty.value && this.model.isPlayingProperty.value) {
      const selectedIndex = this.model.selectedResonatorIndexProperty.value;
      const position = this.model.getResonatorModel(selectedIndex).positionProperty.value;

      // Pass current scroll offset so points maintain position when speed changes
      this.traceDataModel.addPoint(this.traceNode.getScrollOffset(), position);
      this.traceNode.step(dt);
    }
  }

  /**
   * Create a ConfigurableGraph with its visibility checkbox and add them to this view.
   * Sub-step data is collected only while the graph is visible. Callers position the
   * returned graph and checkbox.
   */
  protected createConfigurableGraphSetup(options: OscillatorGraphOptions): OscillatorGraph {
    const oscillatorGraph = createOscillatorGraph(options);
    const { graph, checkbox, comboBoxListParent } = oscillatorGraph;

    this.addChild(checkbox);
    this.addChild(graph);
    this.addChild(comboBoxListParent);

    // Collecting sub-step data costs time, so only do it while someone can see the plot
    graph.getGraphVisibleProperty().link((visible) => {
      this.model.resonanceModel.subStepCollectionEnabled = visible;
    });

    return oscillatorGraph;
  }

  /**
   * Feed sub-step (or single-point) data to a ConfigurableGraph during simulation step.
   * Call this from subclass step() methods.
   */
  protected stepConfigurableGraph(graph: ConfigurableGraph): void {
    if (this.model.isPlayingProperty.value) {
      const resonanceModel = this.model.resonanceModel;
      if (resonanceModel.hasSubStepData()) {
        graph.addDataPointsFromSubSteps(resonanceModel.flushSubStepData());
      } else {
        graph.addDataPoint();
      }
    }
  }
}
