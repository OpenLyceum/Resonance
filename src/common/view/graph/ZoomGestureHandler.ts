/**
 * Zoom interactions for the configurable graph:
 * - Mouse wheel on the chart area zooms both axes around the pointer
 * - Double-click resets to auto-scale
 * - Two-finger pinch on the chart area zooms both axes
 * - zoomIn() / zoomOut() for toolbar buttons and keyboard shortcuts
 */

import { Range, Vector2 } from "scenerystack/dot";
import type { Pointer } from "scenerystack/scenery";
import ResonanceNamespace from "../../../ResonanceNamespace.js";
import {
  type ChartConfig,
  type GraphDimensions,
  type GraphListenerSet,
  MIN_PINCH_DISTANCE,
  ZOOM_FACTOR,
} from "./GraphTypes.js";

export class ZoomGestureHandler {
  private readonly chartConfig: ChartConfig;
  private readonly dimensions: GraphDimensions;
  private readonly listeners: GraphListenerSet;

  public constructor(chartConfig: ChartConfig, dimensions: GraphDimensions, listeners: GraphListenerSet) {
    this.chartConfig = chartConfig;
    this.dimensions = dimensions;
    this.listeners = listeners;
  }

  /**
   * Setup non-intrusive zoom controls using mouse wheel and keyboard
   */
  public attachWheelAndReset(): void {
    const { chartRectangle } = this.chartConfig;

    // Mouse wheel zoom on the chart area
    this.listeners.attach(chartRectangle, {
      wheel: (event) => {
        if (!event.domEvent) {
          return;
        }
        event.handle();
        const delta = event.domEvent.deltaY;

        // Get mouse position relative to chart
        const pointerPoint = chartRectangle.globalToLocalPoint(event.pointer.point);

        // Zoom in or out
        if (delta < 0) {
          this.zoom(ZOOM_FACTOR, pointerPoint);
        } else {
          this.zoom(1 / ZOOM_FACTOR, pointerPoint);
        }
      },
    });

    // Double-click to reset to auto-scale
    this.listeners.attach(chartRectangle, {
      down: (event) => {
        if (event.domEvent && event.domEvent.detail === 2) {
          // Double click detected
          event.handle();
          this.resetZoom();
        }
      },
    });

    // Make chart rectangle pickable so it can receive input
    chartRectangle.pickable = true;
  }

  /**
   * Setup touch-based pinch-to-zoom on the chart area
   */
  public attachPinch(): void {
    const { chartRectangle, chartTransform, dataManager } = this.chartConfig;

    // Track active touch pointers
    const activePointers = new Map<Pointer, Vector2>();
    let initialDistance: number | null = null;
    let initialMidpoint: Vector2 | null = null;
    let initialXRange: Range | null = null;
    let initialYRange: Range | null = null;

    const endPinchIfFewerThanTwo = (): void => {
      if (activePointers.size < 2) {
        initialDistance = null;
        initialMidpoint = null;
        initialXRange = null;
        initialYRange = null;
      }
    };

    this.listeners.attach(chartRectangle, {
      down: (event) => {
        // Only track touch events (not mouse)
        if (event.pointer.type === "touch") {
          const localPoint = chartRectangle.globalToLocalPoint(event.pointer.point);
          activePointers.set(event.pointer, localPoint);

          // If we now have exactly 2 touches, start pinch gesture
          if (activePointers.size === 2) {
            const [firstPoint, secondPoint] = activePointers.values();
            if (!(firstPoint && secondPoint)) {
              return;
            }
            initialDistance = firstPoint.distance(secondPoint);
            initialMidpoint = firstPoint.average(secondPoint);
            initialXRange = chartTransform.modelXRange.copy();
            initialYRange = chartTransform.modelYRange.copy();
            dataManager.setManuallyZoomed(true);
          }
        }
      },

      move: (event) => {
        // Only handle touch events
        if (event.pointer.type === "touch" && activePointers.has(event.pointer)) {
          const localPoint = chartRectangle.globalToLocalPoint(event.pointer.point);
          activePointers.set(event.pointer, localPoint);

          // If we have exactly 2 touches, perform pinch zoom
          if (activePointers.size === 2 && initialDistance && initialMidpoint && initialXRange && initialYRange) {
            const [firstPoint, secondPoint] = activePointers.values();
            if (!(firstPoint && secondPoint)) {
              return;
            }
            const currentDistance = firstPoint.distance(secondPoint);

            // Calculate zoom factor from distance ratio
            const zoomFactor = initialDistance / Math.max(currentDistance, MIN_PINCH_DISTANCE);

            // Convert initial midpoint to model coordinates
            const initialModelCenter = chartTransform.viewToModelPosition(initialMidpoint);

            // Calculate new ranges centered on the initial midpoint
            const xMin = initialModelCenter.x - (initialModelCenter.x - initialXRange.min) * zoomFactor;
            const xMax = initialModelCenter.x + (initialXRange.max - initialModelCenter.x) * zoomFactor;
            const yMin = initialModelCenter.y - (initialModelCenter.y - initialYRange.min) * zoomFactor;
            const yMax = initialModelCenter.y + (initialYRange.max - initialModelCenter.y) * zoomFactor;

            // Apply the zoom
            chartTransform.setModelXRange(new Range(xMin, xMax));
            chartTransform.setModelYRange(new Range(yMin, yMax));

            // Update tick spacing
            dataManager.updateTickSpacing(chartTransform.modelXRange, chartTransform.modelYRange);

            // Update trail
            dataManager.updateTrail();
          }
        }
      },

      up: (event) => {
        // Remove this pointer from tracking
        if (event.pointer.type === "touch") {
          activePointers.delete(event.pointer);

          // Reset pinch state if we no longer have 2 touches
          endPinchIfFewerThanTwo();
        }
      },

      cancel: (event) => {
        // Handle cancelled touches (e.g., when gesture is interrupted)
        if (event.pointer.type === "touch") {
          activePointers.delete(event.pointer);
          endPinchIfFewerThanTwo();
        }
      },
    });
  }

  /**
   * Zoom in centered on the graph
   * Note: Does not disable auto-rescaling, allowing the graph to continue adjusting to new data
   */
  public zoomIn(): void {
    this.zoom(ZOOM_FACTOR, this.graphCenter(), false);
  }

  /**
   * Zoom out centered on the graph
   * Note: Does not disable auto-rescaling, allowing the graph to continue adjusting to new data
   */
  public zoomOut(): void {
    this.zoom(1 / ZOOM_FACTOR, this.graphCenter(), false);
  }

  private graphCenter(): Vector2 {
    return new Vector2(this.dimensions.width / 2, this.dimensions.height / 2);
  }

  /**
   * Zoom the graph by a given factor, centered on a point
   * @param factor - Zoom factor (>1 zooms in, <1 zooms out)
   * @param centerPoint - Point to zoom around (in view coordinates)
   * @param setManualFlag - Whether to set the manual zoom flag (default: true)
   */
  private zoom(factor: number, centerPoint: Vector2, setManualFlag: boolean = true): void {
    const { chartTransform, dataManager } = this.chartConfig;
    if (setManualFlag) {
      dataManager.setManuallyZoomed(true);
    }

    const currentXRange = chartTransform.modelXRange;
    const currentYRange = chartTransform.modelYRange;

    // Convert center point from view to model coordinates
    const modelCenter = chartTransform.viewToModelPosition(centerPoint);

    // Calculate new ranges centered on the mouse position
    const xMin = modelCenter.x - (modelCenter.x - currentXRange.min) / factor;
    const xMax = modelCenter.x + (currentXRange.max - modelCenter.x) / factor;
    const yMin = modelCenter.y - (modelCenter.y - currentYRange.min) / factor;
    const yMax = modelCenter.y + (currentYRange.max - modelCenter.y) / factor;

    const newXRange = new Range(xMin, xMax);
    const newYRange = new Range(yMin, yMax);

    // Update chart transform
    chartTransform.setModelXRange(newXRange);
    chartTransform.setModelYRange(newYRange);

    // Update tick spacing
    dataManager.updateTickSpacing(newXRange, newYRange);

    // Update trail with new transform
    dataManager.updateTrail();
  }

  /**
   * Reset zoom to auto-scale mode
   */
  private resetZoom(): void {
    const { dataManager } = this.chartConfig;
    dataManager.setManuallyZoomed(false);

    // Recalculate axis ranges based on current data
    if (dataManager.getDataPointCount() > 1) {
      dataManager.updateAxisRanges();
    }
  }
}

ResonanceNamespace.register("ZoomGestureHandler", ZoomGestureHandler);
