/**
 * The horizontal and vertical axis titles of a ConfigurableGraph, each naming the plotted quantity
 * and its unit. The titles follow the axis selections and stay centered on their axes when the
 * graph is resized.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { Node, Text } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import ResonanceColors from "../../../ResonanceColors.js";
import type { PlottableProperty } from "./PlottableProperty.js";

const AXIS_LABEL_FONT = new PhetFont({ size: 12 });

/** Distance from the chart edge to the axis title (view px). */
const AXIS_LABEL_OFFSET = 35;

export class GraphAxisLabels extends Node {
  private readonly xAxisLabelNode: Text;
  private readonly yAxisLabelNode: Text;
  private graphWidth: number;
  private graphHeight: number;

  public constructor(
    xPropertyProperty: TReadOnlyProperty<PlottableProperty>,
    yPropertyProperty: TReadOnlyProperty<PlottableProperty>,
    graphWidth: number,
    graphHeight: number,
  ) {
    super();
    this.graphWidth = graphWidth;
    this.graphHeight = graphHeight;

    this.xAxisLabelNode = new Text(formatAxisLabel(xPropertyProperty.value), {
      font: AXIS_LABEL_FONT,
      fill: ResonanceColors.textProperty,
      centerX: graphWidth / 2,
      top: graphHeight + AXIS_LABEL_OFFSET,
    });

    this.yAxisLabelNode = new Text(formatAxisLabel(yPropertyProperty.value), {
      font: AXIS_LABEL_FONT,
      fill: ResonanceColors.textProperty,
      rotation: -Math.PI / 2,
      centerY: graphHeight / 2,
      right: -AXIS_LABEL_OFFSET,
    });

    this.children = [this.xAxisLabelNode, this.yAxisLabelNode];

    // The axis Properties belong to the graph, so these links go away with them.
    xPropertyProperty.link((property) => {
      this.xAxisLabelNode.string = formatAxisLabel(property);
      this.xAxisLabelNode.centerX = this.graphWidth / 2;
    });
    yPropertyProperty.link((property) => {
      this.yAxisLabelNode.string = formatAxisLabel(property);
      this.yAxisLabelNode.centerY = this.graphHeight / 2;
    });
  }

  /** Re-center the titles on a resized chart. */
  public layout(graphWidth: number, graphHeight: number): void {
    this.graphWidth = graphWidth;
    this.graphHeight = graphHeight;
    this.xAxisLabelNode.centerX = graphWidth / 2;
    this.xAxisLabelNode.top = graphHeight + AXIS_LABEL_OFFSET;
    this.yAxisLabelNode.centerY = graphHeight / 2;
  }
}

/** The quantity name followed by its unit in parentheses, when it has one. */
function formatAxisLabel(property: PlottableProperty): string {
  const nameValue = typeof property.name === "string" ? property.name : property.name.value;
  if (property.unit) {
    return `${nameValue} (${property.unit})`;
  }
  return nameValue;
}
