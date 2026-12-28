/**
 * ResonanceCurveCalculator.ts
 *
 * Handles the calculation and caching of resonance curve data for the Chladni plate.
 * Extracted from ChladniModel for separation of concerns.
 *
 * The resonance curve shows the amplitude response vs frequency, with peaks at
 * resonant frequencies where modes are strongly excited.
 *
 * Performance: Supports progressive computation that spreads work across multiple
 * frames to avoid blocking the UI thread. Falls back to synchronous computation
 * when needed for immediate results.
 */

import { Range, roundSymmetric, Vector2 } from "scenerystack/dot";
import {
  CURVE_SAMPLES_PER_HZ,
  FREQUENCY_MAX,
  FREQUENCY_MIN,
  GRAPH_WINDOW_WIDTH,
  TOTAL_CURVE_SAMPLES,
} from "./ChladniConstants.js";
import type { ModalCalculator } from "./ModalCalculator.js";

/**
 * Options for creating a ResonanceCurveCalculator
 */
export interface ResonanceCurveCalculatorOptions {
  modalCalculator: ModalCalculator;
}

/**
 * Number of samples to compute per chunk in progressive mode.
 * Tuned to complete in ~2-3ms per chunk (16ms frame budget allows for other work).
 */
const PROGRESSIVE_CHUNK_SIZE = 500;

/**
 * ResonanceCurveCalculator handles precomputation and retrieval of resonance curve data.
 * It maintains a cache of strength values across the full frequency range for efficient
 * graph rendering.
 *
 * Supports two computation modes:
 * - Synchronous: Blocks until complete (use for initial load or when immediate results needed)
 * - Progressive: Spreads work across frames (use for real-time updates)
 */
export class ResonanceCurveCalculator {
  private readonly modalCalculator: ModalCalculator;

  // Precomputed resonance curve data
  private readonly precomputedStrengths: Float32Array;
  private precomputedMaxStrength: number;

  private progressiveAnimationId: number | null = null;
  private computationVersion: number = 0;

  // Cached data points for getData() to avoid allocations
  private cachedDataPoints: Vector2[] = [];
  private cachedDataSampleCount: number = 0;

  public constructor(options: ResonanceCurveCalculatorOptions) {
    this.modalCalculator = options.modalCalculator;

    // Initialize precomputed resonance curve storage
    this.precomputedStrengths = new Float32Array(TOTAL_CURVE_SAMPLES);
    this.precomputedMaxStrength = 0;
  }

  /**
   * Recompute the full resonance curve synchronously.
   * Blocks until complete. Use for initial load or when immediate results needed.
   */
  public recompute(): void {
    // Cancel any in-progress progressive computation
    this.cancelProgressiveComputation();

    this.precomputedMaxStrength = this.computeSamples(0, TOTAL_CURVE_SAMPLES);
    this.computationVersion++;
  }

  /**
   * Recomputes the curve without stalling the page: the visible window around `visibleFrequency` at
   * once, then the rest in chunks over the next frames. `onUpdate` runs when the whole curve, and so
   * the maximum it is scaled by, is current again. A newer call replaces one still in progress.
   */
  public recomputeProgressive(visibleFrequency: number, onUpdate: () => void): void {
    this.cancelProgressiveComputation();
    const version = ++this.computationVersion;

    const window = this.getGraphWindowRange(visibleFrequency);
    const toIndex = (frequency: number) => roundSymmetric((frequency - FREQUENCY_MIN) * CURVE_SAMPLES_PER_HZ);
    this.computeSamples(toIndex(window.min), Math.min(toIndex(window.max) + 1, TOTAL_CURVE_SAMPLES));

    let index = 0;
    let maxStrength = 0;
    const processChunk = () => {
      if (version !== this.computationVersion) {
        return;
      }
      const end = Math.min(index + PROGRESSIVE_CHUNK_SIZE, TOTAL_CURVE_SAMPLES);
      maxStrength = Math.max(maxStrength, this.computeSamples(index, end));
      index = end;
      if (index < TOTAL_CURVE_SAMPLES) {
        this.progressiveAnimationId = requestAnimationFrame(processChunk);
      } else {
        this.progressiveAnimationId = null;
        this.precomputedMaxStrength = maxStrength;
        onUpdate();
      }
    };
    this.progressiveAnimationId = requestAnimationFrame(processChunk);
  }

  /** Fills samples [start, end) and returns the largest of them. */
  private computeSamples(start: number, end: number): number {
    let maxStrength = 0;
    for (let i = start; i < end; i++) {
      const strength = this.modalCalculator.strength(FREQUENCY_MIN + i / CURVE_SAMPLES_PER_HZ);
      this.precomputedStrengths[i] = strength;
      maxStrength = Math.max(maxStrength, strength);
    }
    return maxStrength;
  }

  /**
   * Cancel any in-progress progressive computation.
   */
  public cancelProgressiveComputation(): void {
    if (this.progressiveAnimationId !== null) {
      cancelAnimationFrame(this.progressiveAnimationId);
      this.progressiveAnimationId = null;
    }
  }

  /**
   * Get the precomputed resonance curve data for a given frequency window.
   * Returns an array of {frequency, normalizedStrength} points ready for plotting.
   *
   * Performance: Reuses a cached array of Vector2 objects to avoid allocations.
   *
   * @param currentFrequency - The current frequency to center the window on
   * @param sampleCount - The number of data points to return
   * @returns Array of Vector2 points with (frequency, normalizedStrength)
   */
  public getData(currentFrequency: number, sampleCount: number): Vector2[] {
    const range = this.getGraphWindowRange(currentFrequency);
    const freqMin = range.min;
    const freqMax = range.max;

    // Ensure cached array has correct size (only reallocate if size changes)
    if (this.cachedDataSampleCount !== sampleCount) {
      this.cachedDataPoints = new Array<Vector2>(sampleCount);
      for (let i = 0; i < sampleCount; i++) {
        this.cachedDataPoints[i] = new Vector2(0, 0);
      }
      this.cachedDataSampleCount = sampleCount;
    }

    const freqStep = sampleCount > 1 ? (freqMax - freqMin) / (sampleCount - 1) : 0;

    if (this.precomputedMaxStrength <= 0) {
      // No resonance data, return flat line
      for (let i = 0; i < sampleCount; i++) {
        const freq = freqMin + i * freqStep;
        this.cachedDataPoints[i]?.setXY(freq, 0);
      }
      return this.cachedDataPoints;
    }

    const invMaxStrength = 1 / this.precomputedMaxStrength;

    for (let i = 0; i < sampleCount; i++) {
      const freq = freqMin + i * freqStep;

      // Map frequency to precomputed array index
      const index = roundSymmetric((freq - FREQUENCY_MIN) * CURVE_SAMPLES_PER_HZ);
      const strength = this.getStrengthAtIndex(index);
      const normalized = Math.min(strength * invMaxStrength, 1);

      this.cachedDataPoints[i]?.setXY(freq, normalized);
    }

    return this.cachedDataPoints;
  }

  /**
   * Get the visible frequency range for the resonance curve graph.
   * Returns a window centered on the given frequency.
   *
   * @param currentFrequency - The frequency to center the window on
   * @returns Range representing the visible frequency window
   */
  public getGraphWindowRange(currentFrequency: number): Range {
    const halfWindow = GRAPH_WINDOW_WIDTH / 2;

    let min = currentFrequency - halfWindow;
    let max = currentFrequency + halfWindow;

    // Clamp to valid frequency range
    if (min < FREQUENCY_MIN) {
      min = FREQUENCY_MIN;
      max = Math.min(FREQUENCY_MIN + GRAPH_WINDOW_WIDTH, FREQUENCY_MAX);
    }
    if (max > FREQUENCY_MAX) {
      max = FREQUENCY_MAX;
      min = Math.max(FREQUENCY_MAX - GRAPH_WINDOW_WIDTH, FREQUENCY_MIN);
    }

    return new Range(min, max);
  }

  /**
   * Get the raw strength value at a specific index.
   * @param index - The index into the precomputed array
   */
  public getStrengthAtIndex(index: number): number {
    const clampedIndex = Math.max(0, Math.min(TOTAL_CURVE_SAMPLES - 1, index));
    const strength = this.precomputedStrengths[clampedIndex];
    if (strength === undefined) {
      throw new RangeError(`Invalid resonance sample index ${index}`);
    }
    return strength;
  }
}
