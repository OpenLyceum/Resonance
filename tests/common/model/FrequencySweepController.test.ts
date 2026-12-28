import { NumberProperty, stepTimer } from "scenerystack/axon";
import { Range } from "scenerystack/dot";
import { describe, expect, it, vi } from "vitest";
import { FrequencySweepController } from "../../../src/common/model/FrequencySweepController.js";

describe("FrequencySweepController", () => {
  it("advances only when stepped, and only reports natural completion", () => {
    const frequency = new NumberProperty(2);
    const controller = new FrequencySweepController({
      frequencyProperty: frequency,
      frequencyRange: new Range(1, 3),
      sweepRate: 1,
    });
    const completed = vi.fn();
    controller.sweepCompletedEmitter.addListener(completed);

    controller.step(1);
    expect(frequency.value).toBe(2);
    controller.startSweep();
    expect(frequency.value).toBe(1);
    controller.step(0.5);
    expect(frequency.value).toBeCloseTo(1.5);
    // Wall-clock time alone must not move it: the screen may be hidden or paused.
    stepTimer.emit(1);
    expect(frequency.value).toBeCloseTo(1.5);
    expect(controller.isSweeping).toBe(true);
    expect(completed).not.toHaveBeenCalled();
    controller.step(5);
    expect(frequency.value).toBe(3);
    expect(controller.isSweeping).toBe(false);
    expect(completed).toHaveBeenCalledTimes(1);

    controller.startSweep();
    controller.stopSweep();
    controller.startSweep();
    controller.reset();
    expect(completed).toHaveBeenCalledTimes(1);
  });
});
