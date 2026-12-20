/**
 * The moving parts between the driver box and the springs on the oscillator screens: the driver
 * plate the springs stand on, the connection rod that pushes it, and a marker line on the rod
 * that makes the rod's motion visible. Everything is placed through the model-view transform so
 * the plate, rod and driver box stay connected.
 *
 * The rod belongs behind the driver box and the plate and marker in front of it, so the screen
 * view adds the three nodes to its scene graph itself.
 */

import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import { Line, Rectangle } from "scenerystack/scenery";
import ResonanceColors from "../../ResonanceColors.js";
import ResonanceConstants from "../../ResonanceConstants.js";

/** How far the rod reaches into the driver box, which hides its bottom end (model m). */
const CONNECTION_ROD_OVERLAP = 0.02;
const CONNECTION_ROD_MARKER_LINE_WIDTH = 3;

/** Resting position of the marker as a fraction of the rod's length from its top. */
const CONNECTION_ROD_MARKER_REST_FRACTION = 0.35;

/** Shortest the rod is ever drawn (view px). */
const MIN_ROD_HEIGHT_VIEW = 10;

/** Bottom of the rod, inside the driver box (model m). */
const ROD_BOTTOM_MODEL_Y = ResonanceConstants.DRIVER_BOX_TOP_MODEL_Y - CONNECTION_ROD_OVERLAP;

export class OscillatorDriverLinkage {
  public readonly connectionRod: Rectangle;
  public readonly connectionRodMarker: Line;
  public readonly driverPlate: Rectangle;

  private readonly modelViewTransform: ModelViewTransform2;

  /**
   * @param modelViewTransform - the oscillator screens' transform
   * @param centerX - horizontal center of the driver box (view px)
   */
  public constructor(modelViewTransform: ModelViewTransform2, centerX: number) {
    this.modelViewTransform = modelViewTransform;
    const rodWidth = ResonanceConstants.CONNECTION_ROD_WIDTH;

    // At rest the rod runs from the bottom of the plate down into the driver box.
    const rodTopViewY = modelViewTransform.modelToViewY(
      ResonanceConstants.DRIVER_PLATE_REST_MODEL_Y - ResonanceConstants.DRIVER_PLATE_HEIGHT_MODEL,
    );
    const rodBottomViewY = modelViewTransform.modelToViewY(ROD_BOTTOM_MODEL_Y);
    this.connectionRod = new Rectangle(0, 0, rodWidth, rodBottomViewY - rodTopViewY, {
      fill: ResonanceColors.driverFillProperty,
      stroke: ResonanceColors.driverStrokeProperty,
      lineWidth: ResonanceConstants.DRIVER_BOX_LINE_WIDTH,
      centerX: centerX,
      top: rodTopViewY,
    });

    // Contrasting line across the rod that moves with the plate
    this.connectionRodMarker = new Line(-rodWidth / 2, 0, rodWidth / 2, 0, {
      stroke: ResonanceColors.connectionRodMarkerProperty,
      lineWidth: CONNECTION_ROD_MARKER_LINE_WIDTH,
      lineCap: "round",
      x: centerX,
    });

    const plateHeightView = Math.abs(
      modelViewTransform.modelToViewDeltaY(ResonanceConstants.DRIVER_PLATE_HEIGHT_MODEL),
    );
    this.driverPlate = new Rectangle(0, 0, ResonanceConstants.DRIVER_BOX_WIDTH, plateHeightView, {
      fill: ResonanceColors.driverFillProperty,
      stroke: ResonanceColors.driverStrokeProperty,
      lineWidth: ResonanceConstants.DRIVER_BOX_LINE_WIDTH,
      cornerRadius: ResonanceConstants.DRIVER_PLATE_CORNER_RADIUS,
      centerX: centerX,
      y: modelViewTransform.modelToViewY(ResonanceConstants.DRIVER_PLATE_REST_MODEL_Y),
    });
  }

  /**
   * Move the plate to its current height and stretch the rod and marker to follow it.
   * @param driverTopModelY - top of the driver plate (model m)
   * @param naturalLength - spring natural length, which sets the plate's rest height (model m)
   */
  public update(driverTopModelY: number, naturalLength: number): void {
    const transform = this.modelViewTransform;
    const plateHeightModel = ResonanceConstants.DRIVER_PLATE_HEIGHT_MODEL;

    // The plate's y is its top edge
    this.driverPlate.y = transform.modelToViewY(driverTopModelY);

    // The rod connects the plate bottom to the driver box top
    const plateBottomViewY = transform.modelToViewY(driverTopModelY - plateHeightModel);
    const rodBottomViewY = transform.modelToViewY(ROD_BOTTOM_MODEL_Y);
    const rodHeight = Math.max(MIN_ROD_HEIGHT_VIEW, rodBottomViewY - plateBottomViewY);
    this.connectionRod.setRect(0, 0, ResonanceConstants.CONNECTION_ROD_WIDTH, rodHeight);
    this.connectionRod.top = plateBottomViewY;

    // The marker sits part-way down the resting rod and moves with the plate
    const restPlateBottomViewY = transform.modelToViewY(-naturalLength - plateHeightModel);
    const restRodHeight = rodBottomViewY - restPlateBottomViewY;
    const markerRestY = restPlateBottomViewY + restRodHeight * CONNECTION_ROD_MARKER_REST_FRACTION;
    this.connectionRodMarker.y = markerRestY + (plateBottomViewY - restPlateBottomViewY);
  }
}
