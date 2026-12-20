/**
 * Builds the configurable graph used on the Single Oscillator and Phase Analysis screens, with the
 * "Graph" checkbox that shows and hides it and the node its axis combo-box lists pop up in.
 * The caller adds the three nodes to its scene graph and positions them.
 */

import { Node, Text } from "scenerystack/scenery";
import { Checkbox } from "scenerystack/sun";
import { StringManager } from "../../i18n/StringManager.js";
import ResonanceColors from "../../ResonanceColors.js";
import ResonanceConstants from "../../ResonanceConstants.js";
import { ConfigurableGraph } from "./graph/ConfigurableGraph.js";
import type { PlottableProperty } from "./graph/PlottableProperty.js";

const controlStrings = StringManager.getInstance().getControlStrings();
const panelA11yStrings = StringManager.getInstance().getA11yStrings().common.controls.resonatorPanel;

const CHECKBOX_BOX_WIDTH = 14;
const CHECKBOX_SPACING = 6;

export type OscillatorGraphOptions = {
  /** Quantities offered on both axes. */
  plottableProperties: PlottableProperty[];
  /** Index into plottableProperties of the initial horizontal-axis quantity. */
  initialXIndex: number;
  /** Index into plottableProperties of the initial vertical-axis quantity. */
  initialYIndex: number;
  graphWidth: number;
  graphHeight: number;
  maxDataPoints?: number;
  initiallyVisible?: boolean;
};

export type OscillatorGraph = {
  graph: ConfigurableGraph;
  checkbox: Checkbox;
  comboBoxListParent: Node;
};

export function createOscillatorGraph(options: OscillatorGraphOptions): OscillatorGraph {
  const {
    plottableProperties,
    initialXIndex,
    initialYIndex,
    graphWidth,
    graphHeight,
    maxDataPoints = ResonanceConstants.GRAPH_MAX_DATA_POINTS,
    initiallyVisible = false,
  } = options;

  const initialXProperty = plottableProperties[initialXIndex];
  const initialYProperty = plottableProperties[initialYIndex];
  if (initialXProperty === undefined || initialYProperty === undefined) {
    throw new Error("plottableProperties indices out of range");
  }

  const comboBoxListParent = new Node();

  const graph = new ConfigurableGraph(
    plottableProperties,
    initialXProperty,
    initialYProperty,
    graphWidth,
    graphHeight,
    comboBoxListParent,
    maxDataPoints,
  );

  if (initiallyVisible) {
    graph.getGraphVisibleProperty().value = true;
  }

  const checkboxLabel = new Text(controlStrings.graphStringProperty, {
    font: ResonanceConstants.CONTROL_FONT,
    fill: ResonanceColors.textProperty,
  });
  const checkbox = new Checkbox(graph.getGraphVisibleProperty(), checkboxLabel, {
    boxWidth: CHECKBOX_BOX_WIDTH,
    checkboxColor: ResonanceColors.textProperty,
    checkboxColorBackground: ResonanceColors.panelFillProperty,
    spacing: CHECKBOX_SPACING,
    accessibleName: panelA11yStrings.graphCheckboxLabelStringProperty,
    accessibleHelpText: panelA11yStrings.graphCheckboxDescriptionStringProperty,
  });

  return { graph, checkbox, comboBoxListParent };
}
