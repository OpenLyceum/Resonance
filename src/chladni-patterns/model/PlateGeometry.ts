/**
 * PlateGeometry.ts
 *
 * Manages the geometry and dimensions of the Chladni plate.
 * Extracted from ChladniModel for separation of concerns.
 *
 * The plate uses centered coordinates where (0,0) is at the center,
 * x ranges from -width/2 to width/2, and y ranges from -height/2 to height/2.
 */

import { NumberProperty, type Property } from "scenerystack/axon";
import { Range, Vector2 } from "scenerystack/dot";
import { DEFAULT_PLATE_HEIGHT, DEFAULT_PLATE_WIDTH, MIN_PLATE_HEIGHT, MIN_PLATE_WIDTH } from "./ChladniConstants.js";

/**
 * Options for creating a PlateGeometry
 */
export interface PlateGeometryOptions {
  initialWidth?: number;
  initialHeight?: number;
  minWidth?: number;
  minHeight?: number;
}

/**
 * PlateGeometry manages plate dimensions, bounds calculations,
 * and coordinate validation for the Chladni plate simulation.
 */
export class PlateGeometry {
  /**
   * Plate width in meters.
   */
  public readonly widthProperty: NumberProperty;

  /**
   * Plate height in meters.
   */
  public readonly heightProperty: NumberProperty;

  /**
   * Default plate width (used for reset).
   */
  public readonly defaultWidth: number;

  /**
   * Default plate height (used for reset).
   */
  public readonly defaultHeight: number;

  public constructor(options?: PlateGeometryOptions) {
    this.defaultWidth = options?.initialWidth ?? DEFAULT_PLATE_WIDTH;
    this.defaultHeight = options?.initialHeight ?? DEFAULT_PLATE_HEIGHT;

    const minWidth = options?.minWidth ?? MIN_PLATE_WIDTH;
    const minHeight = options?.minHeight ?? MIN_PLATE_HEIGHT;

    this.widthProperty = new NumberProperty(this.defaultWidth, {
      range: new Range(minWidth, this.defaultWidth),
    });

    this.heightProperty = new NumberProperty(this.defaultHeight, {
      range: new Range(minHeight, this.defaultHeight),
    });
  }

  /**
   * Get the current plate width.
   */
  public get width(): number {
    return this.widthProperty.value;
  }

  /**
   * Get the current plate height.
   */
  public get height(): number {
    return this.heightProperty.value;
  }

  /**
   * Get half the plate width.
   */
  public get halfWidth(): number {
    return this.widthProperty.value / 2;
  }

  /**
   * Get half the plate height.
   */
  public get halfHeight(): number {
    return this.heightProperty.value / 2;
  }

  /**
   * Check if a point is within the plate bounds.
   *
   * @param x - X coordinate in model space
   * @param y - Y coordinate in model space
   * @returns true if the point is within the plate bounds
   */
  public containsPoint(x: number, y: number): boolean {
    const hw = this.halfWidth;
    const hh = this.halfHeight;
    return x >= -hw && x <= hw && y >= -hh && y <= hh;
  }

  /**
   * Clamp a point to the plate bounds.
   *
   * @param x - X coordinate in model space
   * @param y - Y coordinate in model space
   * @returns Clamped coordinates as [x, y]
   */
  public clampPoint(x: number, y: number): [number, number] {
    const hw = this.halfWidth;
    const hh = this.halfHeight;
    const clampedX = Math.max(-hw, Math.min(hw, x));
    const clampedY = Math.max(-hh, Math.min(hh, y));
    return [clampedX, clampedY];
  }

  /**
   * Clamp a Vector2 point to the plate bounds.
   *
   * @param point - Point in model space
   * @returns New Vector2 clamped to plate bounds
   */
  public clampVector(point: Vector2): Vector2 {
    const [clampedX, clampedY] = this.clampPoint(point.x, point.y);
    return new Vector2(clampedX, clampedY);
  }

  /**
   * Clamp the excitation position property to current plate bounds.
   * Only updates if the position actually changed to avoid unnecessary notifications.
   *
   * @param excitationPositionProperty - The property to clamp
   */
  public clampExcitationPosition(excitationPositionProperty: Property<Vector2>): void {
    const pos = excitationPositionProperty.value;
    const clamped = this.clampVector(pos);

    // Only update if actually changed to avoid unnecessary notifications
    if (clamped.x !== pos.x || clamped.y !== pos.y) {
      excitationPositionProperty.value = clamped;
    }
  }

  /**
   * Reset the plate geometry to default dimensions.
   */
  public reset(): void {
    this.widthProperty.reset();
    this.heightProperty.reset();
  }
}
