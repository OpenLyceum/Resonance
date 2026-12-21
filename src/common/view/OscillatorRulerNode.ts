/**
 * The vertical centimetre ruler on the oscillator screens. It is sized from model lengths, follows
 * a model-coordinate position Property, and can be dragged with a pointer or moved with the
 * keyboard. Its drag bounds keep part of it on screen so it can always be grabbed again.
 */

import { Property } from "scenerystack/axon";
import { Bounds2, type Vector2 } from "scenerystack/dot";
import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import { RichDragListener, Voicing } from "scenerystack/scenery";
import { RulerNode } from "scenerystack/scenery-phet";
import { StringManager } from "../../i18n/StringManager.js";
import ResonanceConstants from "../../ResonanceConstants.js";
import { formatPosition } from "./formatPosition.js";

const unitStrings = StringManager.getInstance().getUnitStrings();
const a11yStrings = StringManager.getInstance().getA11yStrings().common;

/** Centimetres between labelled major ticks. */
const MAJOR_TICK_SPACING_CM = 5;

/** Pixels of the ruler that stay visible at each edge of the layout bounds while dragging. */
const DRAG_MARGIN = 20;
const KEYBOARD_DRAG_SPEED = 150; // view px per second
const KEYBOARD_SHIFT_DRAG_SPEED = 50; // slower with Shift

export class OscillatorRulerNode extends Voicing(RulerNode) {
  /**
   * @param positionProperty - center of the ruler (model m)
   * @param modelViewTransform - the oscillator screens' transform
   * @param layoutBounds - the screen view's layout bounds, which bound dragging
   */
  public constructor(
    positionProperty: Property<Vector2>,
    modelViewTransform: ModelViewTransform2,
    layoutBounds: Bounds2,
  ) {
    // Labels 0, 5, 10, …, 50 (cm)
    const rulerLabels = Array.from({ length: ResonanceConstants.RULER_NUM_MAJOR_TICKS }, (_, i) =>
      String(i * MAJOR_TICK_SPACING_CM),
    );

    const rulerLengthView = Math.abs(modelViewTransform.modelToViewDeltaY(ResonanceConstants.RULER_LENGTH_MODEL));
    const majorTickWidth = rulerLengthView / (ResonanceConstants.RULER_NUM_MAJOR_TICKS - 1);

    super(
      rulerLengthView,
      ResonanceConstants.RULER_THICKNESS_VIEW,
      majorTickWidth,
      rulerLabels,
      unitStrings.cmStringProperty,
      {
        minorTicksPerMajorTick: ResonanceConstants.RULER_MINOR_TICKS_PER_MAJOR,
        insetsWidth: ResonanceConstants.RULER_INSETS_WIDTH,
        rotation: -Math.PI / 2,
        visible: false,
        cursor: "move",
        tagName: "div",
        focusable: true,
        accessibleNameBehavior: Voicing.BASIC_ACCESSIBLE_NAME_BEHAVIOR,
        accessibleHelpTextBehavior: Voicing.BASIC_HELP_TEXT_BEHAVIOR,
        accessibleHelpText: a11yStrings.rulerHelpTextStringProperty,
        accessibleName: a11yStrings.controls.rulerAccessibleNameStringProperty,
      },
    );

    positionProperty.link((modelPosition: Vector2) => {
      this.centerX = modelViewTransform.modelToViewX(modelPosition.x);
      this.centerY = modelViewTransform.modelToViewY(modelPosition.y);
    });

    // Rotated, the ruler's view width is its thickness and its view height is its length.
    const dragBounds = new Bounds2(
      layoutBounds.minX + DRAG_MARGIN,
      layoutBounds.minY + rulerLengthView / 2 + DRAG_MARGIN,
      layoutBounds.maxX - ResonanceConstants.RULER_THICKNESS_VIEW - DRAG_MARGIN,
      layoutBounds.maxY - rulerLengthView / 2 - DRAG_MARGIN,
    );
    this.addInputListener(
      new RichDragListener({
        positionProperty: positionProperty,
        end: () => this.voicingSpeakObjectResponse({ objectResponse: formatPosition(positionProperty.value) }),
        transform: modelViewTransform,
        dragBoundsProperty: new Property(modelViewTransform.viewToModelBounds(dragBounds)),
        dragListenerOptions: {
          targetNode: this,
          useParentOffset: true,
        },
        keyboardDragListenerOptions: {
          dragSpeed: KEYBOARD_DRAG_SPEED,
          shiftDragSpeed: KEYBOARD_SHIFT_DRAG_SPEED,
        },
      }),
    );
  }
}
