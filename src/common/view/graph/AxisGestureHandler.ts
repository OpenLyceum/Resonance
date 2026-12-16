/**
 * Single-axis interactions on the tick-label strips beside the chart:
 * - One-finger touch drag or mouse drag pans that axis only
 * - Two-finger pinch zooms that axis only
 * - Mouse wheel zooms that axis around the pointer
 *
 * The x and y strips behave the same way; {@link attach} wires one of them.
 */

import { Range, Vector2 } from "scenerystack/dot";
import { DragListener, type Pointer, type Rectangle } from "scenerystack/scenery";
import ResonanceNamespace from "../../../ResonanceNamespace.js";
import {
  type ChartConfig,
  type GraphDimensions,
  type GraphListenerSet,
  MIN_PINCH_DISTANCE,
  ZOOM_FACTOR,
} from "./GraphTypes.js";

type Axis = "x" | "y";

export class AxisGestureHandler {
  private readonly chartConfig: ChartConfig;
  private readonly dimensions: GraphDimensions;
  private readonly listeners: GraphListenerSet;

  public constructor(chartConfig: ChartConfig, dimensions: GraphDimensions, listeners: GraphListenerSet) {
    this.chartConfig = chartConfig;
    this.dimensions = dimensions;
    this.listeners = listeners;
  }

  /**
   * Attach touch, mouse-drag and wheel controls for one axis to its interaction region.
   */
  public attach(axis: Axis, region: Rectangle): void {
    const { dataManager } = this.chartConfig;

    // Track active touch pointers for this axis
    const activePointers = new Map<Pointer, Vector2>();
    let initialDistance: number | null = null;
    let initialMidpoint: number | null = null;
    let initialRange: Range | null = null;
    let singleTouchStart: number | null = null;

    const releasePointer = (pointer: Pointer): void => {
      activePointers.delete(pointer);
      if (activePointers.size < 2) {
        initialDistance = null;
        initialMidpoint = null;
      }
      if (activePointers.size === 0) {
        singleTouchStart = null;
        initialRange = null;
      }
    };

    this.listeners.attach(region, {
      down: (event) => {
        if (event.pointer.type === "touch") {
          const globalPoint = event.pointer.point;
          activePointers.set(event.pointer, globalPoint);

          if (activePointers.size === 1) {
            // Single touch - prepare to pan along this axis
            singleTouchStart = globalPoint[axis];
            initialRange = this.getRange(axis).copy();
            dataManager.setManuallyZoomed(true);
          } else if (activePointers.size === 2) {
            // Two touches - prepare to pinch zoom this axis
            const [firstPoint, secondPoint] = activePointers.values();
            if (!(firstPoint && secondPoint)) {
              return;
            }
            initialDistance = Math.abs(firstPoint[axis] - secondPoint[axis]);
            initialMidpoint = (firstPoint[axis] + secondPoint[axis]) / 2;
            initialRange = this.getRange(axis).copy();
            singleTouchStart = null; // Cancel single touch
            dataManager.setManuallyZoomed(true);
          }
        }
      },

      move: (event) => {
        if (event.pointer.type === "touch" && activePointers.has(event.pointer)) {
          const globalPoint = event.pointer.point;
          activePointers.set(event.pointer, globalPoint);

          if (activePointers.size === 1 && singleTouchStart !== null && initialRange) {
            // Single touch - pan this axis
            this.panFrom(axis, initialRange, globalPoint[axis] - singleTouchStart);
          } else if (activePointers.size === 2 && initialDistance && initialMidpoint !== null && initialRange) {
            // Two touches - pinch zoom this axis only
            const [firstPoint, secondPoint] = activePointers.values();
            if (!(firstPoint && secondPoint)) {
              return;
            }
            const currentDistance = Math.abs(firstPoint[axis] - secondPoint[axis]);

            // Calculate zoom factor from the distance ratio along this axis
            const zoomFactor = initialDistance / Math.max(currentDistance, MIN_PINCH_DISTANCE);
            const modelMidpoint = this.modelCoordinate(axis, initialMidpoint);

            // Calculate the new range centered on the midpoint
            const min = modelMidpoint - (modelMidpoint - initialRange.min) * zoomFactor;
            const max = modelMidpoint + (initialRange.max - modelMidpoint) * zoomFactor;
            this.setRange(axis, new Range(min, max));
          }
        }
      },

      up: (event) => {
        if (event.pointer.type === "touch") {
          releasePointer(event.pointer);
        }
      },

      cancel: (event) => {
        if (event.pointer.type === "touch") {
          releasePointer(event.pointer);
        }
      },
    });

    // Add mouse drag support for panning this axis
    let mouseDragStart: number | null = null;
    let mouseDragInitialRange: Range | null = null;

    // pointer-only: keyboard users pan both axes with arrow keys on the focusable chart area
    // (PanGestureHandler).
    const mouseDragListener = new DragListener({
      start: (event) => {
        mouseDragStart = event.pointer.point[axis];
        mouseDragInitialRange = this.getRange(axis).copy();
        dataManager.setManuallyZoomed(true);
      },

      drag: (event) => {
        if (mouseDragStart !== null && mouseDragInitialRange) {
          this.panFrom(axis, mouseDragInitialRange, event.pointer.point[axis] - mouseDragStart);
        }
      },

      end: () => {
        mouseDragStart = null;
        mouseDragInitialRange = null;
      },
    });

    this.listeners.attach(region, mouseDragListener);

    // Make the interaction region pickable so it can receive input
    region.pickable = true;
    region.cursor = axis === "x" ? "ew-resize" : "ns-resize";

    // Add mouse wheel support for zooming this axis only
    this.listeners.attach(region, {
      wheel: (event) => {
        if (!event.domEvent) {
          return;
        }
        event.handle();
        const delta = event.domEvent.deltaY;

        // Get mouse position along this axis
        const modelCenter = this.modelCoordinate(axis, event.pointer.point[axis]);
        const currentRange = this.getRange(axis);

        // Zoom in or out on this axis only
        const zoomFactor = delta < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR;

        // Calculate the new range centered on the mouse position
        const min = modelCenter - (modelCenter - currentRange.min) / zoomFactor;
        const max = modelCenter + (currentRange.max - modelCenter) / zoomFactor;

        this.setRange(axis, new Range(min, max));
        dataManager.setManuallyZoomed(true);
      },
    });
  }

  /**
   * Pan an axis from its range at the start of a gesture by a pointer displacement in
   * view pixels. Dragging right moves the x range left (content follows the pointer);
   * view +y is down, so dragging down moves the y range up.
   */
  private panFrom(axis: Axis, startRange: Range, viewDelta: number): void {
    const viewLength = axis === "x" ? this.dimensions.width : this.dimensions.height;
    const sign = axis === "x" ? -1 : 1;
    const modelDelta = sign * viewDelta * (startRange.getLength() / viewLength);
    this.setRange(axis, new Range(startRange.min + modelDelta, startRange.max + modelDelta));
  }

  /** Model coordinate along an axis for a global view coordinate along it. */
  private modelCoordinate(axis: Axis, globalCoordinate: number): number {
    const { chartRectangle, chartTransform } = this.chartConfig;
    const viewPoint =
      axis === "x"
        ? new Vector2(globalCoordinate, this.dimensions.height / 2)
        : new Vector2(this.dimensions.width / 2, globalCoordinate);
    const localPoint = chartRectangle.globalToLocalPoint(viewPoint);
    return chartTransform.viewToModelPosition(localPoint)[axis];
  }

  private getRange(axis: Axis): Range {
    const { chartTransform } = this.chartConfig;
    return axis === "x" ? chartTransform.modelXRange : chartTransform.modelYRange;
  }

  /** Apply one axis range, then refresh tick spacing and the trail. */
  private setRange(axis: Axis, range: Range): void {
    const { chartTransform, dataManager } = this.chartConfig;
    if (axis === "x") {
      chartTransform.setModelXRange(range);
      dataManager.updateTickSpacing(range, chartTransform.modelYRange);
    } else {
      chartTransform.setModelYRange(range);
      dataManager.updateTickSpacing(chartTransform.modelXRange, range);
    }
    dataManager.updateTrail();
  }
}

ResonanceNamespace.register("AxisGestureHandler", AxisGestureHandler);
