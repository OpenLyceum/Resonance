/**
 * Coordinates all user interactions for the configurable graph by delegating to
 * focused sub-handlers:
 *
 * - ZoomGestureHandler   — mouse-wheel zoom, pinch-to-zoom, double-click reset,
 *                          zoomIn() / zoomOut() buttons
 * - PanGestureHandler    — drag-to-pan, arrow-key pan, pan() button API
 * - AxisGestureHandler   — per-axis touch pan/pinch and mouse drag/wheel
 * - HeaderDragHandler    — header-bar drag to reposition the graph panel
 * - ResizeGestureHandler — corner handles for resizing the graph panel
 *
 * The sub-handlers share one GraphListenerSet (so dispose() removes every listener)
 * and one GraphDimensions object (so a resize reaches all of them).
 */

import type { Rectangle } from "scenerystack/scenery";
import ResonanceNamespace from "../../../ResonanceNamespace.js";
import { AxisGestureHandler } from "./AxisGestureHandler.js";
import {
  type ChartConfig,
  type GraphDimensions,
  GraphListenerSet,
  type GraphUIElements,
  type GraphUIState,
} from "./GraphTypes.js";
import { HeaderDragHandler } from "./HeaderDragHandler.js";
import { PanGestureHandler } from "./PanGestureHandler.js";
import { ResizeGestureHandler } from "./ResizeGestureHandler.js";
import { ZoomGestureHandler } from "./ZoomGestureHandler.js";

export class GraphInteractionHandler {
  private readonly listeners = new GraphListenerSet();
  private readonly dimensions: GraphDimensions;
  private readonly uiElements: GraphUIElements;
  private readonly zoomHandler: ZoomGestureHandler;
  private readonly panHandler: PanGestureHandler;
  private readonly axisHandler: AxisGestureHandler;
  private readonly headerDragHandler: HeaderDragHandler;
  private readonly resizeHandler: ResizeGestureHandler;

  /**
   * @param chartConfig - Chart transform, chart rectangle, and data manager
   * @param uiState - Observable flags for drag/resize in-progress state
   * @param uiElements - The visual nodes that receive input listeners
   * @param dimensions - Initial graph width/height in view coordinates
   * @param onResize - Callback invoked with the new (width, height) after a resize drag
   */
  public constructor(
    chartConfig: ChartConfig,
    uiState: GraphUIState,
    uiElements: GraphUIElements,
    dimensions: GraphDimensions,
    onResize: (width: number, height: number) => void,
  ) {
    this.dimensions = { width: dimensions.width, height: dimensions.height };
    this.uiElements = uiElements;
    this.zoomHandler = new ZoomGestureHandler(chartConfig, this.dimensions, this.listeners);
    this.panHandler = new PanGestureHandler(chartConfig, this.dimensions, this.listeners);
    this.axisHandler = new AxisGestureHandler(chartConfig, this.dimensions, this.listeners);
    this.headerDragHandler = new HeaderDragHandler(
      uiElements.headerBar,
      uiElements.graphNode,
      uiState.isDraggingProperty,
      this.listeners,
    );
    this.resizeHandler = new ResizeGestureHandler(
      uiElements.graphNode,
      uiState.isResizingProperty,
      this.dimensions,
      onResize,
      this.listeners,
    );
  }

  /**
   * Initialize all interaction handlers. Listeners on the chart area go on in the
   * order wheel/double-click, drag-pan, pinch, as they always have.
   */
  public initialize(): void {
    this.zoomHandler.attachWheelAndReset();
    this.panHandler.attach();
    this.zoomHandler.attachPinch();
    this.axisHandler.attach("y", this.uiElements.yAxisInteractionRegion);
    this.axisHandler.attach("x", this.uiElements.xAxisInteractionRegion);
    this.headerDragHandler.attach();
  }

  /**
   * Detach every listener the sub-handlers added, dispose the ones that own
   * resources (drag listeners), and dispose the resize handles.
   */
  public dispose(): void {
    this.listeners.dispose();
    this.resizeHandler.dispose();
  }

  /**
   * Create and return resize handles for the graph corners.
   * The caller is responsible for adding them to the scene graph.
   */
  public createResizeHandles(): Rectangle[] {
    return this.resizeHandler.createResizeHandles();
  }

  /**
   * Update graph dimensions (called when graph is resized)
   */
  public updateDimensions(width: number, height: number): void {
    this.dimensions.width = width;
    this.dimensions.height = height;
  }

  /**
   * Update resize handle positions after a resize
   */
  public updateResizeHandlePositions(): void {
    this.resizeHandler.updateResizeHandlePositions();
  }

  public zoomIn(): void {
    this.zoomHandler.zoomIn();
  }

  public zoomOut(): void {
    this.zoomHandler.zoomOut();
  }

  public pan(direction: "left" | "right" | "up" | "down"): void {
    this.panHandler.pan(direction);
  }
}

// Register with namespace for debugging accessibility
ResonanceNamespace.register("GraphInteractionHandler", GraphInteractionHandler);
