import { Vector2 } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { ChladniModel } from "../../../src/chladni-patterns/model/ChladniModel.js";

/** Mean squared distance the grains travel in `frames` frames of `dt` seconds. */
function spread(dt: number, frames: number): number {
  const model = new ChladniModel();
  model.frequencyProperty.value = 1000;
  const start = model.particlePositions.map((position) => position.copy());
  for (let n = 0; n < frames; n++) {
    model.step(dt, true);
  }
  return (
    model.particlePositions.reduce((sum, position, i) => sum + position.distanceSquared(start[i] ?? position), 0) /
    start.length
  );
}

describe("Chladni grains", () => {
  it("spread at a rate that does not depend on the frame rate", () => {
    const ratio = spread(1 / 60, 6) / spread(1 / 120, 12);
    expect(ratio).toBeGreaterThan(0.85);
    expect(ratio).toBeLessThan(1.15);
  });
});

describe("Chladni resonance curve", () => {
  it("shows the new curve around the current frequency as soon as the driver moves", () => {
    const model = new ChladniModel();
    const before = model.getResonanceCurveData(100).map((point) => point.y);
    model.excitationPositionProperty.value = new Vector2(0.05, 0.03);
    const after = model.getResonanceCurveData(100).map((point) => point.y);
    expect(after).not.toEqual(before);
  });
});

describe("Chladni sweep", () => {
  it("advances with the model and stops at the top", () => {
    const model = new ChladniModel();
    model.startSweep();
    const start = model.frequencyProperty.value;
    model.step(0.1);
    expect(model.frequencyProperty.value).toBeCloseTo(start + 6.6, 6);
    model.isPlayingProperty.value = false;
    model.step(0.1);
    expect(model.frequencyProperty.value).toBeCloseTo(start + 6.6, 6);
    expect(model.isSweepActiveProperty.value).toBe(true);
  });
});
