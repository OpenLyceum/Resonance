/**
 * FrequencySweepController.ts
 *
 * Raises a frequency Property steadily from the bottom of its range to the top. The owner's step()
 * drives it, so a sweep advances only while its screen is showing and playing, at the chosen speed.
 */

import { BooleanProperty, Emitter, type NumberProperty } from "scenerystack/axon";
import type { Range } from "scenerystack/dot";

/**
 * Options for creating a FrequencySweepController
 */
export interface FrequencySweepControllerOptions {
  frequencyProperty: NumberProperty;
  frequencyRange: Range;
  /**
   * Sweep rate in Hz per second.
   */
  sweepRate: number;
}

export class FrequencySweepController {
  private readonly frequencyProperty: NumberProperty;
  private readonly frequencyRange: Range;

  /** Hz per second of model time. */
  private readonly sweepRate: number;

  /** True from the start of a sweep until it finishes or is stopped, including while paused. */
  public readonly isSweepingProperty = new BooleanProperty(false);

  /** Emits when a sweep reaches the top of the range, not when it is stopped. */
  public readonly sweepCompletedEmitter = new Emitter();

  public constructor(options: FrequencySweepControllerOptions) {
    this.frequencyProperty = options.frequencyProperty;
    this.frequencyRange = options.frequencyRange;
    this.sweepRate = options.sweepRate;
  }

  public get isSweeping(): boolean {
    return this.isSweepingProperty.value;
  }

  /** Starts over from the bottom of the range. */
  public startSweep(): void {
    this.frequencyProperty.value = this.frequencyRange.min;
    this.isSweepingProperty.value = true;
  }

  public stopSweep(): void {
    this.isSweepingProperty.value = false;
  }

  /** Advances an active sweep by dt seconds of model time. */
  public step(dt: number): void {
    if (!this.isSweeping) {
      return;
    }
    this.frequencyProperty.value = Math.min(
      this.frequencyProperty.value + this.sweepRate * dt,
      this.frequencyRange.max,
    );
    if (this.frequencyProperty.value >= this.frequencyRange.max) {
      this.isSweepingProperty.value = false;
      this.sweepCompletedEmitter.emit();
    }
  }

  public reset(): void {
    this.isSweepingProperty.reset();
  }
}
