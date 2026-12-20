/**
 * Pan interactions for the configurable graph:
 * - Pointer drag on the chart area pans both axes
 * - Arrow keys on the focused chart area pan both axes (the keyboard route for every
 *   graph gesture: header drag and resize are pointer-only layout chrome)
 * - pan() for toolbar buttons and keyboard shortcuts
 */

import { Range, type Vector2 } from "scenerystack/dot";
import { RichDragListener } from "scenerystack/scenery";
import ResonanceNamespace from "../../../ResonanceNamespace.js";
import type { ChartConfig, GraphDimensions, GraphListenerSet } from "./GraphTypes.js";

/** Direction of a pan step, as offered by the graph's pan buttons. */
export type PanDirection = "left" | "right" | "up" | "down";

export class PanGestureHandler {
  private readonly chartConfig: ChartConfig;
  private readonly dimensions: GraphDimensions;
  private readonly listeners: GraphListenerSet;

  public constructor(chartConfig: ChartConfig, dimensions: GraphDimensions, listeners: GraphListenerSet) {
    this.chartConfig = chartConfig;
    this.dimensions = dimensions;
    this.listeners = listeners;
  }

  /**
   * Setup pan controls using drag
   */
  public attach(): void {
    const { chartRectangle, chartTransform, dataManager } = this.chartConfig;
    let dragStartModelPoint: Vector2 | null = null;
    let dragStartXRange: Range | null = null;
    let dragStartYRange: Range | null = null;

    const dragListener = new RichDragListener({
      dragListenerOptions: {
        start: (event) => {
          const viewPoint = chartRectangle.globalToLocalPoint(event.pointer.point);
          dragStartModelPoint = chartTransform.viewToModelPosition(viewPoint);
          dragStartXRange = chartTransform.modelXRange.copy();
          dragStartYRange = chartTransform.modelYRange.copy();
          dataManager.setManuallyZoomed(true);
        },
        drag: (event) => {
          if (dragStartModelPoint && dragStartXRange && dragStartYRange) {
            const viewPoint = chartRectangle.globalToLocalPoint(event.pointer.point);
            const currentModelPoint = chartTransform.viewToModelPosition(viewPoint);
            const deltaX = dragStartModelPoint.x - currentModelPoint.x;
            const deltaY = dragStartModelPoint.y - currentModelPoint.y;
            this.setRanges(
              new Range(dragStartXRange.min + deltaX, dragStartXRange.max + deltaX),
              new Range(dragStartYRange.min + deltaY, dragStartYRange.max + deltaY),
            );
          }
        },
        end: () => {
          dragStartModelPoint = null;
          dragStartXRange = null;
          dragStartYRange = null;
        },
      },
      keyboardDragListenerOptions: {
        dragSpeed: 200,
        shiftDragSpeed: 60,
        start: () => {
          dataManager.setManuallyZoomed(true);
        },
        drag: (_event, listener) => {
          const xRange = chartTransform.modelXRange;
          const yRange = chartTransform.modelYRange;
          const viewW = Math.max(1, this.dimensions.width);
          const viewH = Math.max(1, this.dimensions.height);
          const deltaX = (-listener.modelDelta.x * xRange.getLength()) / viewW;
          const deltaY = (listener.modelDelta.y * yRange.getLength()) / viewH;
          this.setRanges(
            new Range(xRange.min + deltaX, xRange.max + deltaX),
            new Range(yRange.min + deltaY, yRange.max + deltaY),
          );
        },
      },
    });

    this.listeners.attach(chartRectangle, dragListener);
    chartRectangle.cursor = "move";

    // Keyboard pan: arrow keys translate the chart model ranges.
    chartRectangle.focusable = true;
    chartRectangle.tagName = "div";
  }

  /**
   * Pan the graph in a given direction by 10% of the current range
   * Note: Does not disable auto-rescaling, allowing the graph to continue adjusting to new data
   */
  public pan(direction: PanDirection): void {
    const { chartTransform } = this.chartConfig;
    const currentXRange = chartTransform.modelXRange;
    const currentYRange = chartTransform.modelYRange;

    // Pan by 10% of the current range
    const xDelta = (currentXRange.max - currentXRange.min) * 0.1;
    const yDelta = (currentYRange.max - currentYRange.min) * 0.1;

    let newXRange = currentXRange;
    let newYRange = currentYRange;

    switch (direction) {
      case "left":
        newXRange = new Range(currentXRange.min - xDelta, currentXRange.max - xDelta);
        break;
      case "right":
        newXRange = new Range(currentXRange.min + xDelta, currentXRange.max + xDelta);
        break;
      case "up":
        newYRange = new Range(currentYRange.min + yDelta, currentYRange.max + yDelta);
        break;
      case "down":
        newYRange = new Range(currentYRange.min - yDelta, currentYRange.max - yDelta);
        break;
    }

    this.setRanges(newXRange, newYRange);
  }

  /** Apply both ranges, then refresh tick spacing and the trail. */
  private setRanges(xRange: Range, yRange: Range): void {
    const { chartTransform, dataManager } = this.chartConfig;
    chartTransform.setModelXRange(xRange);
    chartTransform.setModelYRange(yRange);
    dataManager.updateTickSpacing(xRange, yRange);
    dataManager.updateTrail();
  }
}

ResonanceNamespace.register("PanGestureHandler", PanGestureHandler);
