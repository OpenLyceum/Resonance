/**
 * Tests for resonanceFormulas — closed-form steady-state formulas behind ResonanceAnalysis.
 */

import { describe, expect, it } from "vitest";
import {
  amplitudeRatio,
  dampedAngularFrequency,
  decayTimeConstant,
  halfPowerBandwidth,
  logarithmicDecrement,
  mechanicalReactance,
  peakDisplacementAmplitude,
  peakResponseFrequency,
  qualityFactor,
  steadyStateAmplitude,
  steadyStatePhaseLag,
  toAngularFrequency,
  wrapAngle,
} from "../../../src/common/model/resonanceFormulas.js";

// m = 1 kg, k = 4π² N/m → f₀ = 1 Hz
const M = 1;
const K = 4 * Math.PI * Math.PI;
const B = 0.5;

describe("resonanceFormulas", () => {
  it("converts hertz to rad/s", () => {
    expect(toAngularFrequency(1)).toBeCloseTo(2 * Math.PI, 12);
  });

  it("wraps angles into [-π, π]", () => {
    expect(wrapAngle(0)).toBe(0);
    expect(wrapAngle(Math.PI)).toBe(Math.PI);
    expect(wrapAngle(1.5 * Math.PI)).toBeCloseTo(-0.5 * Math.PI, 12);
    expect(wrapAngle(-1.5 * Math.PI)).toBeCloseTo(0.5 * Math.PI, 12);
    expect(wrapAngle(5 * Math.PI)).toBeCloseTo(Math.PI, 12);
  });

  it("phase lag is a quarter cycle at resonance and spans (0, π)", () => {
    expect(steadyStatePhaseLag(1, K, M, B)).toBe(Math.PI / 2);
    expect(steadyStatePhaseLag(0.5, K, M, B)).toBeLessThan(Math.PI / 2);
    expect(steadyStatePhaseLag(2, K, M, B)).toBeGreaterThan(Math.PI / 2);
    expect(steadyStatePhaseLag(2, K, M, B)).toBeLessThan(Math.PI);
  });

  it("amplitude at resonance is kA / (bω₀) and finite without damping", () => {
    const A = 0.01;
    expect(steadyStateAmplitude(A, 1, K, M, B)).toBeCloseTo((K * A) / (B * 2 * Math.PI), 10);
    expect(Number.isFinite(steadyStateAmplitude(A, 1, K, M, 0))).toBe(true);
    expect(steadyStateAmplitude(A, 0, K, M, B)).toBeCloseTo(A, 12);
  });

  it("guards vanishing parameters", () => {
    expect(amplitudeRatio(1, 0)).toBe(0);
    expect(mechanicalReactance(M, K, 0)).toBe(0);
    expect(mechanicalReactance(M, K, 1)).toBeCloseTo(0, 10);
    expect(qualityFactor(M, K, 0)).toBe(Infinity);
    expect(decayTimeConstant(M, 0)).toBe(Infinity);
    expect(halfPowerBandwidth(1, Infinity)).toBe(0);
    expect(halfPowerBandwidth(1, 0)).toBe(Infinity);
    expect(halfPowerBandwidth(0, 0)).toBe(0);
  });

  it("damped quantities vanish or diverge past critical damping", () => {
    expect(dampedAngularFrequency(2, 0)).toBe(2);
    expect(dampedAngularFrequency(2, 1)).toBe(0);
    expect(logarithmicDecrement(1)).toBe(Infinity);
    expect(peakResponseFrequency(1, 0.8)).toBe(0);
    expect(peakDisplacementAmplitude(0.01, K, 0.8)).toBe(0.01);
  });
});
