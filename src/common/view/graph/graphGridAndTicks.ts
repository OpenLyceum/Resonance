/**
 * Builds the grid lines, tick marks and numeric tick labels of a ConfigurableGraph for both axes.
 * GraphDataManager later updates their spacing as the axis ranges change.
 */

import { type ChartTransform, GridLineSet, TickLabelSet, TickMarkSet } from "scenerystack/bamboo";
import { toFixed } from "scenerystack/dot";
import { Orientation } from "scenerystack/phet-core";
import { Text } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import ResonanceColors from "../../../ResonanceColors.js";
import type { GridVisualizationConfig } from "./GraphDataManager.js";

const GRID_LINE_WIDTH = 0.5;
const TICK_EXTENT = 8;
const TICK_LABEL_FONT = new PhetFont({ size: 10 });
const TICK_LABEL_DECIMALS = 2;

/** Grid, tick-mark and tick-label sets for both axes, all at the same initial spacing. */
export function createGraphGridAndTicks(chartTransform: ChartTransform, spacing: number): GridVisualizationConfig {
  const createTickLabel = (value: number) =>
    new Text(toFixed(value, TICK_LABEL_DECIMALS), {
      font: TICK_LABEL_FONT,
      fill: ResonanceColors.textProperty,
    });

  return {
    verticalGridLineSet: new GridLineSet(chartTransform, Orientation.VERTICAL, spacing, {
      stroke: ResonanceColors.gridLinesProperty,
      lineWidth: GRID_LINE_WIDTH,
    }),
    horizontalGridLineSet: new GridLineSet(chartTransform, Orientation.HORIZONTAL, spacing, {
      stroke: ResonanceColors.gridLinesProperty,
      lineWidth: GRID_LINE_WIDTH,
    }),
    xTickMarkSet: new TickMarkSet(chartTransform, Orientation.HORIZONTAL, spacing, {
      edge: "min",
      extent: TICK_EXTENT,
      stroke: ResonanceColors.controlPanelStrokeProperty,
    }),
    yTickMarkSet: new TickMarkSet(chartTransform, Orientation.VERTICAL, spacing, {
      edge: "min",
      extent: TICK_EXTENT,
      stroke: ResonanceColors.controlPanelStrokeProperty,
    }),
    xTickLabelSet: new TickLabelSet(chartTransform, Orientation.HORIZONTAL, spacing, {
      edge: "min",
      createLabel: createTickLabel,
    }),
    yTickLabelSet: new TickLabelSet(chartTransform, Orientation.VERTICAL, spacing, {
      edge: "min",
      createLabel: createTickLabel,
    }),
  };
}
