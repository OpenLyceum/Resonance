/**
 * The grip at the bottom-right corner of the Chladni plate. Dragging it resizes the plate while
 * the plate center stays fixed, so the corner moves by half of each size change.
 */

import type { Vector2 } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { StringUtils } from "scenerystack/phetcommon";
import { Color, Path, Rectangle, RichDragListener, Voicing, VoicingNode } from "scenerystack/scenery";
import { formatCentimeters } from "../../common/view/formatPosition.js";
import { StringManager } from "../../i18n/StringManager.js";
import ResonanceColors from "../../ResonanceColors.js";
import type { ChladniModel } from "../model/ChladniModel.js";

const a11yStrings = StringManager.getInstance().getChladniPatternsA11yStrings();

/** Size of the drawn grip (view px). */
const HANDLE_SIZE = 24;

/** Size of the invisible square that catches the pointer, larger than the grip for easier grabbing (view px). */
const HANDLE_HIT_AREA_SIZE = 36;

const GRIP_LINE_COUNT = 4;
const GRIP_LINE_SPACING = 5;
const GRIP_LINE_WIDTH = 2.5;

/** With the center fixed, moving the corner by d changes the plate size by 2d. */
const SIZE_CHANGE_PER_CORNER_MOVE = 2;

export class ChladniResizeHandle extends VoicingNode {
  /**
   * @param model - the plate whose width and height the handle drags
   * @param pixelsPerMeter - the plate's view scale, used to turn pointer motion into plate size
   */
  public constructor(model: ChladniModel, pixelsPerMeter: number) {
    const hitArea = new Rectangle(0, 0, HANDLE_HIT_AREA_SIZE, HANDLE_HIT_AREA_SIZE, {
      fill: Color.TRANSPARENT,
      cursor: "nwse-resize",
    });

    // Diagonal grip lines in the corner of the hit area
    const gripShape = new Shape();
    for (let i = 0; i < GRIP_LINE_COUNT; i++) {
      const offset = i * GRIP_LINE_SPACING;
      gripShape.moveTo(HANDLE_SIZE - offset, HANDLE_SIZE);
      gripShape.lineTo(HANDLE_SIZE, HANDLE_SIZE - offset);
    }
    const gripLines = new Path(gripShape, {
      stroke: ResonanceColors.textProperty,
      lineWidth: GRIP_LINE_WIDTH,
      lineCap: "round",
      right: HANDLE_HIT_AREA_SIZE,
      bottom: HANDLE_HIT_AREA_SIZE,
    });

    super({
      children: [hitArea, gripLines],
      cursor: "nwse-resize",
      tagName: "div",
      focusable: true,
      accessibleNameBehavior: Voicing.BASIC_ACCESSIBLE_NAME_BEHAVIOR,
      accessibleHelpTextBehavior: Voicing.BASIC_HELP_TEXT_BEHAVIOR,
      accessibleHelpText: a11yStrings.resizeHandleHelpTextStringProperty,
      accessibleName: a11yStrings.resizeHandleLabelStringProperty,
    });

    let dragStartPoint: Vector2 | null = null;
    let startWidth = 0;
    let startHeight = 0;

    const resize = (width: number, height: number): void => {
      model.plateWidthProperty.value = model.plateWidthProperty.range.constrainValue(width);
      model.plateHeightProperty.value = model.plateHeightProperty.range.constrainValue(height);
    };

    this.addInputListener(
      new RichDragListener({
        dragListenerOptions: {
          start: (event) => {
            dragStartPoint = event.pointer.point.copy();
            startWidth = model.plateWidthProperty.value;
            startHeight = model.plateHeightProperty.value;
          },
          drag: (event) => {
            if (!dragStartPoint) {
              return;
            }
            const delta = event.pointer.point.minus(dragStartPoint);
            const widthDelta = (delta.x * SIZE_CHANGE_PER_CORNER_MOVE) / pixelsPerMeter;
            const heightDelta = (delta.y * SIZE_CHANGE_PER_CORNER_MOVE) / pixelsPerMeter;

            resize(startWidth + widthDelta, startHeight + heightDelta);
          },
        },
        keyboardDragListenerOptions: {
          // Arrow keys change the full plate dimensions by 1 cm, or 1 mm with Shift.
          dragDelta: 0.01,
          shiftDragDelta: 0.001,
          drag: (_event, listener) => {
            resize(model.plateWidth + listener.modelDelta.x, model.plateHeight + listener.modelDelta.y);
          },
        },
        end: () => {
          dragStartPoint = null;
          this.voicingSpeakObjectResponse({
            objectResponse: StringUtils.fillIn(a11yStrings.plateSizePatternStringProperty, {
              width: formatCentimeters(model.plateWidth),
              height: formatCentimeters(model.plateHeight),
            }),
          });
        },
      }),
    );
  }
}
