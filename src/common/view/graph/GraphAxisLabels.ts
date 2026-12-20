/**
 * The horizontal and vertical axis titles of a ConfigurableGraph, each naming the plotted quantity
 * and its unit. The titles follow the axis selections and the locale, and stay centered on their
 * axes when the graph is resized.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { Node, Text } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { StringManager } from "../../../i18n/StringManager.js";
import ResonanceColors from "../../../ResonanceColors.js";
import type { PlottableProperty } from "./PlottableProperty.js";

const AXIS_LABEL_FONT = new PhetFont({ size: 12 });

/** Distance from the chart edge to the axis title (view px). */
const AXIS_LABEL_OFFSET = 35;

const axisLabelPatternStringProperty =
  StringManager.getInstance().getControlStrings().graphAxisLabelPatternStringProperty;

export class GraphAxisLabels extends Node {
  private readonly xAxisLabelNode: Text;
  private readonly yAxisLabelNode: Text;
  private readonly disposeAxisTitleLinks: () => void;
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

    this.xAxisLabelNode = new Text("", {
      font: AXIS_LABEL_FONT,
      fill: ResonanceColors.textProperty,
      top: graphHeight + AXIS_LABEL_OFFSET,
    });

    this.yAxisLabelNode = new Text("", {
      font: AXIS_LABEL_FONT,
      fill: ResonanceColors.textProperty,
      rotation: -Math.PI / 2,
      right: -AXIS_LABEL_OFFSET,
    });

    this.children = [this.xAxisLabelNode, this.yAxisLabelNode];

    const disposeX = linkAxisTitle(this.xAxisLabelNode, xPropertyProperty, () => {
      this.xAxisLabelNode.centerX = this.graphWidth / 2;
    });
    const disposeY = linkAxisTitle(this.yAxisLabelNode, yPropertyProperty, () => {
      this.yAxisLabelNode.centerY = this.graphHeight / 2;
    });
    this.disposeAxisTitleLinks = () => {
      disposeX();
      disposeY();
    };
  }

  /** Re-center the titles on a resized chart. */
  public layout(graphWidth: number, graphHeight: number): void {
    this.graphWidth = graphWidth;
    this.graphHeight = graphHeight;
    this.xAxisLabelNode.centerX = graphWidth / 2;
    this.xAxisLabelNode.top = graphHeight + AXIS_LABEL_OFFSET;
    this.yAxisLabelNode.centerY = graphHeight / 2;
  }

  public override dispose(): void {
    this.disposeAxisTitleLinks();
    super.dispose();
  }
}

/**
 * Keep `text` showing the title of the quantity selected by `axisProperty`, re-centering it with
 * `recenter` after each change. Returns a function that removes every listener it added.
 */
function linkAxisTitle(
  text: Text,
  axisProperty: TReadOnlyProperty<PlottableProperty>,
  recenter: () => void,
): () => void {
  let nameProperty: TReadOnlyProperty<string> | null = null;

  const update = (): void => {
    text.string = formatAxisLabel(axisProperty.value);
    recenter();
  };

  const axisListener = (plottable: PlottableProperty): void => {
    nameProperty?.unlink(update);
    nameProperty = typeof plottable.name === "string" ? null : plottable.name;
    nameProperty?.lazyLink(update);
    update();
  };

  axisProperty.link(axisListener);
  axisLabelPatternStringProperty.lazyLink(update);

  return () => {
    axisProperty.unlink(axisListener);
    nameProperty?.unlink(update);
    axisLabelPatternStringProperty.unlink(update);
  };
}

/** The quantity name followed by its unit in parentheses, when it has one. */
function formatAxisLabel(property: PlottableProperty): string {
  const name = typeof property.name === "string" ? property.name : property.name.value;
  return property.unit ? StringUtils.fillIn(axisLabelPatternStringProperty.value, { name, unit: property.unit }) : name;
}
