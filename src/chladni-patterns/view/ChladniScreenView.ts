/**
 * ChladniScreenView.ts
 *
 * View for the Chladni plate pattern visualization.
 * Contains the particle visualization with its overlays (grid, ruler, displacement colormap,
 * modal shape), the control panel and resonance curve, and playback controls.
 * Supports resizing the plate via a corner drag handle (ChladniResizeHandle).
 * Keyboard shortcuts are in addChladniKeyboardControls; screen reader and Voicing responses
 * are in addChladniContextResponses.
 *
 * Coordinate System:
 * - Model: (0,0) at plate center, x in [-width/2, width/2], y in [-height/2, height/2], +Y up
 * - View: (0,0) at top-left of visualization, +Y down
 * - ModelViewTransform2 handles the conversion with Y inversion
 */

import { Multilink } from "scenerystack/axon";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import { Node, Text, VBox } from "scenerystack/scenery";
import { ResetAllButton } from "scenerystack/scenery-phet";
import { audioManager, ScreenView, type ScreenViewOptions } from "scenerystack/sim";
import { FLAT_RESET_ALL_BUTTON_OPTIONS } from "../../common/ResonanceButtonOptions.js";
import { ScreenResponseNode } from "../../common/view/ScreenResponseNode.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { ResonancePreferencesModel } from "../../preferences/ResonancePreferencesModel.js";
import ResonanceColors from "../../ResonanceColors.js";
import ResonanceConstants from "../../ResonanceConstants.js";
import type { ChladniModel } from "../model/ChladniModel.js";
import { addChladniContextResponses } from "./addChladniContextResponses.js";
import { addChladniKeyboardControls } from "./addChladniKeyboardControls.js";
import { ChladniControlPanel } from "./ChladniControlPanel.js";
import { ChladniGridNode } from "./ChladniGridNode.js";
import { ChladniResizeHandle } from "./ChladniResizeHandle.js";
import { ChladniRulerNode } from "./ChladniRulerNode.js";
import { ChladniScreenSummaryContent } from "./ChladniScreenSummaryContent.js";
import { createChladniTransform } from "./ChladniTransformFactory.js";
import { ChladniVisualizationNode } from "./ChladniVisualizationNode.js";
import { createChladniPlaybackControls } from "./createChladniPlaybackControls.js";
import { DisplacementColormapNode } from "./DisplacementColormapNode.js";
import { ExcitationMarkerNode } from "./ExcitationMarkerNode.js";
import { ModalShapeNode } from "./ModalShapeNode.js";
import { ResonanceCurveNode } from "./ResonanceCurveNode.js";
import { ResonanceSonification } from "./ResonanceSonification.js";

const chladniStrings = StringManager.getInstance().getChladniStrings();

// Base size for the Chladni plate visualization (pixels per meter of plate)
const PIXELS_PER_METER = 1400;

/** The plate is centered this far left of the layout center, leaving room for the control panel (view px). */
const VISUALIZATION_LEFT_SHIFT = 100;

/** Gap between the "Resonance Curve" label and the curve (view px). */
const CURVE_LABEL_SPACING = 5;

/** Gap between the control panel and the resonance curve below it (view px). */
const CURVE_TOP_MARGIN = 15;
const CURVE_RIGHT_MARGIN = 28; // px between the resonance curve and Reset All

/** An overlay drawn over the plate, sized to the visualization and pinned to its top-left corner. */
type PlateOverlay = Node & {
  updateDimensions(viewWidth: number, viewHeight: number, plateWidth: number, plateHeight: number): void;
};

export type ChladniScreenViewOptions = ScreenViewOptions;

export class ChladniScreenView extends ScreenView {
  private readonly model: ChladniModel;
  private readonly visualizationNode: ChladniVisualizationNode;
  private readonly excitationMarker: ExcitationMarkerNode;
  private readonly resizeHandle: ChladniResizeHandle;
  private readonly controlPanel: ChladniControlPanel;
  private readonly colormapNode: DisplacementColormapNode;
  private readonly modalShapeNode: ModalShapeNode;
  private readonly plateOverlays: readonly PlateOverlay[];

  // Center position of the visualization in screen coordinates (fixed during resize)
  private readonly visualizationCenterX: number;
  private readonly visualizationCenterY: number;

  // Model-View transform for coordinate conversion
  private modelViewTransform: ModelViewTransform2;

  public constructor(
    model: ChladniModel,
    preferencesModel: ResonancePreferencesModel,
    providedOptions?: ChladniScreenViewOptions,
  ) {
    // Register the accessible screen summary (Interactive Description); current
    // details are derived live from the model.
    const options = optionize<ChladniScreenViewOptions, EmptySelfOptions, ScreenViewOptions>()(
      {
        screenSummaryContent: new ChladniScreenSummaryContent(model),
      },
      providedOptions,
    );
    super(options);
    this.model = model;

    // Fixed center position for the visualization
    this.visualizationCenterX = this.layoutBounds.centerX - VISUALIZATION_LEFT_SHIFT;
    this.visualizationCenterY = this.layoutBounds.centerY;

    // Calculate initial visualization dimensions
    const initialWidth = model.plateWidth * PIXELS_PER_METER;
    const initialHeight = model.plateHeight * PIXELS_PER_METER;

    // Create the model-view transform using the shared factory
    this.modelViewTransform = createChladniTransform(model.plateWidth, model.plateHeight, initialWidth, initialHeight);

    // Create the particle visualization with proper dimensions and transform
    this.visualizationNode = new ChladniVisualizationNode(model, preferencesModel.rendererTypeProperty, {
      visualizationWidth: initialWidth,
      visualizationHeight: initialHeight,
    });
    this.visualizationNode.centerX = this.visualizationCenterX;
    this.visualizationNode.centerY = this.visualizationCenterY;
    this.addChild(this.visualizationNode);

    // Overlays start hidden; updateVisualizationSize() sizes and positions them.
    const gridNode = new ChladniGridNode(initialWidth, initialHeight, model.plateWidth, model.plateHeight);
    gridNode.visible = false;
    this.addChild(gridNode);

    const rulerNode = new ChladniRulerNode(initialWidth, initialHeight, model.plateWidth, model.plateHeight);
    rulerNode.visible = false;
    this.addChild(rulerNode);

    this.colormapNode = new DisplacementColormapNode(
      initialWidth,
      initialHeight,
      model.plateWidth,
      model.plateHeight,
      (x: number, y: number) => model.psi(x, y),
    );
    this.colormapNode.visible = false;
    this.addChild(this.colormapNode);

    // Resize handle at the bottom-right corner of the plate
    this.resizeHandle = new ChladniResizeHandle(model, PIXELS_PER_METER);
    this.addChild(this.resizeHandle);
    this.updateResizeHandlePosition();

    // Draggable excitation marker
    this.excitationMarker = new ExcitationMarkerNode(model, {
      getModelViewTransform: () => this.modelViewTransform,
      getVisualizationBounds: () => this.visualizationNode.bounds,
      getVisualizationNode: () => this.visualizationNode,
      onDragEnd: () => this.visualizationNode.update(),
    });
    this.addChild(this.excitationMarker);
    this.excitationMarker.updatePosition();

    // Create the control panel first so we can position the curve relative to it
    this.controlPanel = new ChladniControlPanel(model, this.layoutBounds, {
      showModalControlsProperty: preferencesModel.showModalControlsProperty,
    });
    this.addChild(this.controlPanel);
    this.addChild(this.controlPanel.comboBoxListParent);

    // Resonance curve display, below the control panel and aligned to its right side
    const curveContainer = new VBox({
      children: [
        new Text(chladniStrings.resonanceCurveStringProperty, {
          font: ResonanceConstants.LABEL_FONT,
          fill: ResonanceColors.textProperty,
        }),
        new ResonanceCurveNode(model),
      ],
      spacing: CURVE_LABEL_SPACING,
      align: "center",
    });
    curveContainer.top = this.controlPanel.bottom + CURVE_TOP_MARGIN;
    this.addChild(curveContainer);

    // The modal shape overlay follows the control panel's mode selection
    this.modalShapeNode = new ModalShapeNode(
      initialWidth,
      initialHeight,
      model.plateWidth,
      model.plateHeight,
      this.controlPanel.selectedModeProperty,
    );
    this.modalShapeNode.visible = false;
    this.addChild(this.modalShapeNode);

    this.plateOverlays = [gridNode, rulerNode, this.colormapNode, this.modalShapeNode];

    // Show each display element when its checkbox is checked
    this.controlPanel.showResonanceCurveProperty.linkAttribute(curveContainer, "visible");
    this.controlPanel.showRulerProperty.linkAttribute(rulerNode, "visible");
    this.controlPanel.showGridProperty.linkAttribute(gridNode, "visible");
    this.controlPanel.showColormapProperty.linkAttribute(this.colormapNode, "visible");
    this.controlPanel.showModalShapeProperty.linkAttribute(this.modalShapeNode, "visible");

    // Playback controls at the bottom, centered under the plate
    const playbackControls = createChladniPlaybackControls(model, () => this.visualizationNode.update());
    playbackControls.centerX = this.visualizationNode.centerX;
    playbackControls.bottom = this.layoutBounds.maxY - ResonanceConstants.PLAYBACK_BOTTOM_MARGIN;
    this.addChild(playbackControls);

    const resetAll = () => {
      model.reset();
      this.reset();
    };
    const resetAllButton = new ResetAllButton({
      ...FLAT_RESET_ALL_BUTTON_OPTIONS,
      listener: resetAll,
      right: this.layoutBounds.maxX - ResonanceConstants.RESET_ALL_RIGHT_MARGIN,
      bottom: this.layoutBounds.maxY - ResonanceConstants.RESET_ALL_BOTTOM_MARGIN,
    });
    this.addChild(resetAllButton);

    // Beside the button rather than under it, with room for the "Hz" that hangs off the axis
    curveContainer.right = resetAllButton.left - CURVE_RIGHT_MARGIN;

    // Resize the visualization and its overlays whenever the plate dimensions change
    Multilink.multilink([model.plateWidthProperty, model.plateHeightProperty], () => this.updateVisualizationSize());

    const responses = new ScreenResponseNode();
    this.addChild(responses);
    addChladniKeyboardControls(this, model, resetAll, responses);

    // Audio sonification for resonance peaks, also announced by the screen response node
    const sonification = new ResonanceSonification(model, audioManager.audioAndSoundEnabledProperty);
    addChladniContextResponses(responses, model, sonification.isAtResonanceProperty);

    // ── Accessibility: keyboard / reading traversal order ───────────────────────
    // Deterministic Tab/reading order: the plate visualization and excitation
    // marker first, then the controls, the resize handle, playback controls, and
    // Reset All last. ScreenView throws if you set pdomOrder on itself, so use a
    // wrapper Node.
    this.addChild(
      new Node({
        pdomOrder: [
          this.visualizationNode,
          this.excitationMarker,
          this.controlPanel,
          this.resizeHandle,
          playbackControls,
          resetAllButton,
        ],
      }),
    );
  }

  /**
   * Update the visualization size based on the model's plate dimensions.
   */
  private updateVisualizationSize(): void {
    const newWidth = this.model.plateWidth * PIXELS_PER_METER;
    const newHeight = this.model.plateHeight * PIXELS_PER_METER;

    // Update the model-view transform using the shared factory
    this.modelViewTransform = createChladniTransform(
      this.model.plateWidth,
      this.model.plateHeight,
      newWidth,
      newHeight,
    );

    // Resize the visualization node
    this.visualizationNode.resize(newWidth, newHeight);

    // Re-center the visualization (keep center fixed)
    this.visualizationNode.centerX = this.visualizationCenterX;
    this.visualizationNode.centerY = this.visualizationCenterY;

    // Update dependent elements
    this.updateResizeHandlePosition();
    this.excitationMarker.updatePosition();
    this.updatePlateOverlays();
    this.visualizationNode.update();
  }

  /**
   * Size every plate overlay to the current visualization and pin it to the visualization's top-left corner.
   */
  private updatePlateOverlays(): void {
    const vizWidth = this.visualizationNode.getVisualizationWidth();
    const vizHeight = this.visualizationNode.getVisualizationHeight();
    const vizBounds = this.visualizationNode.bounds;

    for (const overlay of this.plateOverlays) {
      overlay.updateDimensions(vizWidth, vizHeight, this.model.plateWidth, this.model.plateHeight);
      overlay.x = vizBounds.minX;
      overlay.y = vizBounds.minY;
    }
  }

  /**
   * Update the position of the resize handle to the bottom-right corner.
   */
  private updateResizeHandlePosition(): void {
    const vizBounds = this.visualizationNode.bounds;
    this.resizeHandle.right = vizBounds.maxX;
    this.resizeHandle.bottom = vizBounds.maxY;
  }

  public reset(): void {
    this.controlPanel.reset();
    this.updateVisualizationSize();
    this.visualizationNode.update();
  }

  public override step(_dt: number): void {
    // Note: model.step(dt) is called by the Screen base class, not here
    // to avoid double-stepping

    // Update the visualization
    this.visualizationNode.update();

    // Update colormap if visible (reflects current displacement field)
    if (this.colormapNode.visible) {
      this.colormapNode.update();
    }

    // Update modal shape if visible (reflects current wave number and mode)
    if (this.modalShapeNode.visible) {
      this.modalShapeNode.update();
    }
  }
}
