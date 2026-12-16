/**
 * Header-bar drag that moves the whole graph panel.
 *
 * Pointer-only: moving the graph window is layout chrome; it does not change the data.
 * Keyboard users read the same graph in place and pan it from the focused chart area.
 */

import type { BooleanProperty } from "scenerystack/axon";
import { Vector2 } from "scenerystack/dot";
import { DragListener, type Node, type Rectangle } from "scenerystack/scenery";
import ResonanceNamespace from "../../../ResonanceNamespace.js";
import type { GraphListenerSet } from "./GraphTypes.js";

export class HeaderDragHandler {
  private readonly headerBar: Rectangle;
  private readonly graphNode: Node;
  private readonly isDraggingProperty: BooleanProperty;
  private readonly listeners: GraphListenerSet;

  public constructor(
    headerBar: Rectangle,
    graphNode: Node,
    isDraggingProperty: BooleanProperty,
    listeners: GraphListenerSet,
  ) {
    this.headerBar = headerBar;
    this.graphNode = graphNode;
    this.isDraggingProperty = isDraggingProperty;
    this.listeners = listeners;
  }

  /**
   * Setup drag functionality for the header bar to move the entire graph
   */
  public attach(): void {
    let dragStartPosition: Vector2 | null = null;
    let dragStartPointerPoint: Vector2 | null = null;

    const dragListener = new DragListener({
      start: (event) => {
        // Record the starting position of the graph and pointer
        dragStartPosition = new Vector2(this.graphNode.x, this.graphNode.y);
        dragStartPointerPoint = event.pointer.point.copy();
        this.isDraggingProperty.value = true;
      },

      drag: (event) => {
        if (dragStartPosition && dragStartPointerPoint) {
          // Move the entire graph node
          const delta = event.pointer.point.minus(dragStartPointerPoint);
          this.graphNode.x = dragStartPosition.x + delta.x;
          this.graphNode.y = dragStartPosition.y + delta.y;
        }
      },

      end: () => {
        dragStartPosition = null;
        dragStartPointerPoint = null;
        this.isDraggingProperty.value = false;
      },
    });

    this.listeners.attach(this.headerBar, dragListener);
  }
}

ResonanceNamespace.register("HeaderDragHandler", HeaderDragHandler);
