/**
 * The springs and masses of the oscillator screens. All BaseOscillatorScreenModel.MAX_RESONATORS
 * resonators are built once (by OscillatorResonatorNodeBuilder); the resonator count only changes
 * which are visible. Each frame, update() spaces the visible resonators evenly across the driver
 * plate and stretches each spring from the plate to its mass.
 */

import type { NumberProperty } from "scenerystack/axon";
import type { Bounds2 } from "scenerystack/dot";
import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import { Node } from "scenerystack/scenery";
import type { ParametricSpringNode } from "scenerystack/scenery-phet";
import ResonanceConstants from "../../ResonanceConstants.js";
import type { ResonanceModel } from "../model/ResonanceModel.js";
import { OscillatorResonatorNodeBuilder } from "./OscillatorResonatorNodeBuilder.js";

export class OscillatorResonatorsNode extends Node {
  public readonly springNodes: readonly ParametricSpringNode[];

  /** Mass nodes, whose local origin is the bottom center of the mass box. */
  public readonly massNodes: readonly Node[];

  private readonly resonatorModels: readonly ResonanceModel[];
  private readonly modelViewTransform: ModelViewTransform2;

  /** Total length of a spring's two straight end stems (view px). */
  private readonly springEndLengthsView: number;

  public constructor(
    resonatorModels: ResonanceModel[],
    modelViewTransform: ModelViewTransform2,
    layoutBounds: Bounds2,
    selectedResonatorIndexProperty: NumberProperty,
  ) {
    const { springNodes, massNodes } = OscillatorResonatorNodeBuilder.buildResonators(resonatorModels, {
      modelViewTransform: modelViewTransform,
      layoutBounds: layoutBounds,
      selectedResonatorIndexProperty: selectedResonatorIndexProperty,
    });

    // Springs behind masses
    super({ children: [...springNodes, ...massNodes] });

    this.springNodes = springNodes;
    this.massNodes = massNodes;
    this.resonatorModels = resonatorModels;
    this.modelViewTransform = modelViewTransform;
    this.springEndLengthsView =
      Math.abs(modelViewTransform.modelToViewDeltaY(ResonanceConstants.SPRING_LEFT_END_LENGTH_MODEL)) +
      Math.abs(modelViewTransform.modelToViewDeltaY(ResonanceConstants.SPRING_RIGHT_END_LENGTH_MODEL));
  }

  /** Show the first `count` resonators and hide the rest. */
  public setVisibleCount(count: number): void {
    this.springNodes.forEach((springNode, i) => {
      springNode.visible = i < count;
    });
    this.massNodes.forEach((massNode, i) => {
      massNode.visible = i < count;
    });
  }

  /**
   * Position the first `count` masses at their model displacements and stretch their springs
   * from the driver plate.
   *
   * Model coordinates: y = 0 at equilibrium, +y upward; a mass's positionProperty is its
   * displacement from equilibrium. With the isometric transform, modelToViewY gives view
   * positions directly.
   *
   * @param count - number of visible resonators
   * @param driverTopModelY - top of the driver plate (model m)
   * @param driverCenterX - horizontal center of the driver plate (view px)
   */
  public update(count: number, driverTopModelY: number, driverCenterX: number): void {
    const transform = this.modelViewTransform;
    const driverTopViewY = transform.modelToViewY(driverTopModelY);
    const spacing = ResonanceConstants.DRIVER_BOX_WIDTH / (count + 1);
    const loopsTimesRadius = ResonanceConstants.SPRING_LOOPS * ResonanceConstants.SPRING_RADIUS;

    for (let i = 0; i < count; i++) {
      const resonatorModel = this.resonatorModels[i];
      const massNode = this.massNodes[i];
      const springNode = this.springNodes[i];
      if (resonatorModel === undefined || massNode === undefined || springNode === undefined) {
        continue;
      }

      const xCenter = driverCenterX - ResonanceConstants.DRIVER_BOX_WIDTH / 2 + spacing * (i + 1);
      const massModelY = resonatorModel.positionProperty.value;

      // Spring length = distance from driver top to mass bottom (both in model coordinates)
      const springLengthModel = massModelY - driverTopModelY;

      massNode.x = xCenter;
      massNode.y = transform.modelToViewY(massModelY);

      // ParametricSpringNode length (with phase = π) is
      //   leftEndLength + xScale × loops × radius + rightEndLength,
      // so solve for the xScale that makes the coils span the gap.
      const springLengthView = Math.abs(springLengthModel) * ResonanceConstants.MODEL_VIEW_SCALE;
      springNode.xScaleProperty.value = Math.max(
        ResonanceConstants.MIN_SPRING_XSCALE,
        (springLengthView - this.springEndLengthsView) / loopsTimesRadius,
      );

      // The spring's origin (its "left center") sits on the driver plate. Rotated −90° it extends
      // up to a mass above the plate; rotated +90° it extends down to a mass below it.
      springNode.rotation = springLengthModel > 0 ? -Math.PI / 2 : Math.PI / 2;
      springNode.x = xCenter;
      springNode.y = driverTopViewY;
    }
  }
}
