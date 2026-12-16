/**
 * Shared types and helpers for the configurable graph's gesture handlers.
 */

import type { BooleanProperty } from "scenerystack/axon";
import type { ChartRectangle, ChartTransform, TickLabelSet } from "scenerystack/bamboo";
import type { Node, Rectangle, TInputListener } from "scenerystack/scenery";
import ResonanceNamespace from "../../../ResonanceNamespace.js";
import type { GraphDataManager } from "./GraphDataManager.js";

/** Range scale per mouse-wheel tick or zoom button press (10 %). */
export const ZOOM_FACTOR = 1.1;

/**
 * Smallest finger separation (view px) used as a pinch-zoom divisor. Two fingers
 * that meet would otherwise divide by zero and push an infinite range into the
 * chart transform.
 */
export const MIN_PINCH_DISTANCE = 1;

/**
 * Configuration for the chart and its data management
 */
export interface ChartConfig {
  chartTransform: ChartTransform;
  chartRectangle: ChartRectangle;
  dataManager: GraphDataManager;
}

/**
 * UI state properties for graph interactions
 */
export interface GraphUIState {
  isDraggingProperty: BooleanProperty;
  isResizingProperty: BooleanProperty;
}

/**
 * UI elements that the interaction handler needs to reference
 */
export interface GraphUIElements {
  headerBar: Rectangle;
  graphNode: Node;
  xTickLabelSet: TickLabelSet;
  yTickLabelSet: TickLabelSet;
  xAxisInteractionRegion: Rectangle;
  yAxisInteractionRegion: Rectangle;
}

/**
 * Graph dimensions. The coordinator shares one mutable instance with every sub-handler
 * and updates it in place on resize.
 */
export interface GraphDimensions {
  width: number;
  height: number;
}

/**
 * Every input listener the gesture handlers attach, with the node it went on, so the
 * coordinator can take them all off again in one place.
 */
export class GraphListenerSet {
  private readonly attached: { node: Node; listener: TInputListener }[] = [];

  /** Attach an input listener and remember it for {@link dispose}. */
  public attach(node: Node, listener: TInputListener): void {
    node.addInputListener(listener);
    this.attached.push({ node: node, listener: listener });
  }

  /** Detach every listener and dispose the ones that own resources (drag listeners). */
  public dispose(): void {
    for (const { node, listener } of this.attached) {
      node.removeInputListener(listener);
      (listener as { dispose?: () => void }).dispose?.();
    }
    this.attached.length = 0;
  }
}

ResonanceNamespace.register("GraphListenerSet", GraphListenerSet);
