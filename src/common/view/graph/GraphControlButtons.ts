/**
 * The row of small square buttons in the top-left corner of a ConfigurableGraph: rescale to fit
 * the data, zoom in and out, and pan in four directions.
 *
 * The buttons link to global color Properties; release them with disposeSubtree() when the
 * graph goes away.
 */

import { FireListener, HBox, Node, Rectangle, Text } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import ResonanceColors from "../../../ResonanceColors.js";
import type { PanDirection } from "./PanGestureHandler.js";

const BUTTON_SIZE = 24;
const BUTTON_PADDING = 4;
const BUTTON_SPACING = 2;
const BUTTON_CORNER_RADIUS = 3;
const BUTTON_FONT = new PhetFont({ size: 14, weight: "bold" });
const BUTTON_HOVER_OPACITY = 0.8;

// Icon glyphs drawn on the buttons (symbols, not words, so they are not localized)
const RESCALE_GLYPH = "↻";
const ZOOM_IN_GLYPH = "+";
const ZOOM_OUT_GLYPH = "−";
const PAN_DIRECTIONS = ["left", "right", "up", "down"] as const;
const PAN_GLYPHS: Record<PanDirection, string> = { left: "←", right: "→", up: "↑", down: "↓" };

/** What each button does when pressed. */
export type GraphControlButtonActions = {
  rescale: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  pan: (direction: PanDirection) => void;
};

export class GraphControlButtons extends HBox {
  public constructor(actions: GraphControlButtonActions) {
    super({
      children: [
        createButton(RESCALE_GLYPH, actions.rescale),
        createButton(ZOOM_IN_GLYPH, actions.zoomIn),
        createButton(ZOOM_OUT_GLYPH, actions.zoomOut),
        ...PAN_DIRECTIONS.map((direction) => createButton(PAN_GLYPHS[direction], () => actions.pan(direction))),
      ],
      spacing: BUTTON_SPACING,
      left: BUTTON_PADDING,
      top: BUTTON_PADDING,
    });
  }
}

/** One square glyph button with a hover highlight. */
function createButton(glyph: string, onPress: () => void): Node {
  const buttonText = new Text(glyph, {
    font: BUTTON_FONT,
    fill: ResonanceColors.controlPanelStrokeProperty,
  });

  const buttonBackground = new Rectangle(0, 0, BUTTON_SIZE, BUTTON_SIZE, BUTTON_CORNER_RADIUS, BUTTON_CORNER_RADIUS, {
    fill: ResonanceColors.controlPanelFillProperty,
    stroke: ResonanceColors.controlPanelStrokeProperty,
    cursor: "pointer",
  });
  buttonText.center = buttonBackground.center;

  const button = new Node({ children: [buttonBackground, buttonText] });

  button.addInputListener({
    enter: () => {
      buttonBackground.opacity = BUTTON_HOVER_OPACITY;
    },
    exit: () => {
      buttonBackground.opacity = 1;
    },
  });
  button.addInputListener(new FireListener({ fire: onPress }));

  return button;
}
