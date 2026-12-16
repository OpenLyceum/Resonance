/**
 * Corner handles that resize the graph panel.
 *
 * Pointer-only: resizing the graph window is layout chrome. Keyboard users pan the
 * focused chart area with arrow keys instead.
 */

import type { BooleanProperty } from "scenerystack/axon";
import type { Vector2 } from "scenerystack/dot";
import { DragListener, type Node, Rectangle } from "scenerystack/scenery";
import ResonanceColors from "../../../ResonanceColors.js";
import ResonanceNamespace from "../../../ResonanceNamespace.js";
import type { GraphDimensions, GraphListenerSet } from "./GraphTypes.js";

const HANDLE_SIZE = 12;
/** Centers each handle on its corner. */
const HANDLE_OFFSET = -HANDLE_SIZE / 2;
const MIN_WIDTH = 200;
const MIN_HEIGHT = 150;
const BOTTOM_RIGHT = 3;

export class ResizeGestureHandler {
  private readonly resizeHandles: Rectangle[] = [];
  private readonly graphNode: Node;
  private readonly isResizingProperty: BooleanProperty;
  private readonly dimensions: GraphDimensions;
  private readonly onResize: (width: number, height: number) => void;
  private readonly listeners: GraphListenerSet;

  public constructor(
    graphNode: Node,
    isResizingProperty: BooleanProperty,
    dimensions: GraphDimensions,
    onResize: (width: number, height: number) => void,
    listeners: GraphListenerSet,
  ) {
    this.graphNode = graphNode;
    this.isResizingProperty = isResizingProperty;
    this.dimensions = dimensions;
    this.onResize = onResize;
    this.listeners = listeners;
  }

  /**
   * Create and return resize handles for the graph corners
   */
  public createResizeHandles(): Rectangle[] {
    const cursors = ["nwse-resize", "nesw-resize", "nesw-resize", "nwse-resize"];

    this.corners().forEach((corner, index) => {
      const handle = new Rectangle(corner.x + HANDLE_OFFSET, corner.y + HANDLE_OFFSET, HANDLE_SIZE, HANDLE_SIZE, 2, 2, {
        fill: ResonanceColors.controlPanelFillProperty,
        stroke: ResonanceColors.controlPanelStrokeProperty,
        lineWidth: 2,
        cursor: cursors[index] ?? null,
      });

      this.resizeHandles.push(handle);
      this.attachHandleDrag(handle, index);
    });

    return this.resizeHandles;
  }

  /**
   * Update resize handle positions after a resize
   */
  public updateResizeHandlePositions(): void {
    const corners = this.corners();
    this.resizeHandles.forEach((handle, index) => {
      const corner = corners[index];
      if (corner) {
        handle.setRect(corner.x + HANDLE_OFFSET, corner.y + HANDLE_OFFSET, HANDLE_SIZE, HANDLE_SIZE);
      }
    });
  }

  /** Dispose the handles. Their listeners are removed with the shared listener set. */
  public dispose(): void {
    for (const handle of this.resizeHandles) {
      handle.dispose();
    }
    this.resizeHandles.length = 0;
  }

  /** Corner positions: top-left, top-right, bottom-left, bottom-right. */
  private corners(): { x: number; y: number }[] {
    const { width, height } = this.dimensions;
    return [
      { x: 0, y: 0 },
      { x: width, y: 0 },
      { x: 0, y: height },
      { x: width, y: height },
    ];
  }

  /**
   * Setup drag listener for a resize handle
   */
  private attachHandleDrag(handle: Rectangle, cornerIndex: number): void {
    let dragStartGraphBounds: { width: number; height: number; x: number; y: number } | null = null;
    let dragStartPointerPoint: Vector2 | null = null;

    const dragListener = new DragListener({
      start: (event) => {
        dragStartGraphBounds = {
          width: this.dimensions.width,
          height: this.dimensions.height,
          x: this.graphNode.x,
          y: this.graphNode.y,
        };
        dragStartPointerPoint = event.pointer.point.copy();
        this.isResizingProperty.value = true;
      },

      drag: (event) => {
        if (!(dragStartGraphBounds && dragStartPointerPoint)) {
          return;
        }

        const delta = event.pointer.point.minus(dragStartPointerPoint);
        let newWidth = dragStartGraphBounds.width;
        let newHeight = dragStartGraphBounds.height;
        let deltaX = 0;
        let deltaY = 0;

        // Handle different corners
        switch (cornerIndex) {
          case 0: // Top-left
            newWidth = Math.max(MIN_WIDTH, dragStartGraphBounds.width - delta.x);
            newHeight = Math.max(MIN_HEIGHT, dragStartGraphBounds.height - delta.y);
            deltaX = dragStartGraphBounds.width - newWidth;
            deltaY = dragStartGraphBounds.height - newHeight;
            break;
          case 1: // Top-right
            newWidth = Math.max(MIN_WIDTH, dragStartGraphBounds.width + delta.x);
            newHeight = Math.max(MIN_HEIGHT, dragStartGraphBounds.height - delta.y);
            deltaY = dragStartGraphBounds.height - newHeight;
            break;
          case 2: // Bottom-left
            newWidth = Math.max(MIN_WIDTH, dragStartGraphBounds.width - delta.x);
            newHeight = Math.max(MIN_HEIGHT, dragStartGraphBounds.height + delta.y);
            deltaX = dragStartGraphBounds.width - newWidth;
            break;
          case BOTTOM_RIGHT:
            newWidth = Math.max(MIN_WIDTH, dragStartGraphBounds.width + delta.x);
            newHeight = Math.max(MIN_HEIGHT, dragStartGraphBounds.height + delta.y);
            break;
        }

        // Call the resize callback with new dimensions
        this.onResize(newWidth, newHeight);

        // Update position if needed (for top-left and bottom-left corners)
        if (deltaX !== 0 || deltaY !== 0) {
          this.graphNode.x = dragStartGraphBounds.x + deltaX;
          this.graphNode.y = dragStartGraphBounds.y + deltaY;
        }
      },

      end: () => {
        dragStartGraphBounds = null;
        dragStartPointerPoint = null;
        this.isResizingProperty.value = false;
      },
    });

    this.listeners.attach(handle, dragListener);
  }
}

ResonanceNamespace.register("ResizeGestureHandler", ResizeGestureHandler);
