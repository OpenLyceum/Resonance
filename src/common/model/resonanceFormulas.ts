/**
 * Closed-form formulas for the steady state of the displacement-driven, damped oscillator in
 * ResonanceModel, m·ẍ + b·ẋ + k·x = k·A·sin(ωt). These are pure functions of the oscillator
 * parameters; ResonanceAnalysis wraps them in DerivedProperties.
 *
 * Symbols: m mass (kg), k spring constant (N/m), b damping coefficient (N·s/m), A driver
 * amplitude (m), f driving frequency (Hz), ω = 2πf, ω₀ = √(k/m), ζ = b / (2√(mk)).
 */

/** Below this magnitude a phase or amplitude denominator counts as zero (exact resonance). */
const RESONANCE_DENOMINATOR_EPSILON = 1e-10;

/** Below this magnitude a parameter (frequency, damping, amplitude) counts as zero. */
const PARAMETER_EPSILON = 1e-15;

/** Convert a frequency in hertz to an angular frequency in rad/s. */
export function toAngularFrequency(frequencyHz: number): number {
  return frequencyHz * 2 * Math.PI;
}

/** Wrap an angle (radians) into [-π, π]. */
export function wrapAngle(angle: number): number {
  let wrapped = angle;
  while (wrapped < -Math.PI) {
    wrapped += 2 * Math.PI;
  }
  while (wrapped > Math.PI) {
    wrapped -= 2 * Math.PI;
  }
  return wrapped;
}

/**
 * Phase lag of the displacement behind the driving force, φ = arctan(bω / (k − mω²)), in [0, π].
 * Small below resonance, π/2 at resonance, approaching π far above it.
 */
export function steadyStatePhaseLag(frequencyHz: number, k: number, m: number, b: number): number {
  const omega = toAngularFrequency(frequencyHz);
  const numerator = b * omega;
  const denominator = k - m * omega * omega;

  // At resonance the denominator vanishes and the lag is exactly a quarter cycle.
  if (Math.abs(denominator) < RESONANCE_DENOMINATOR_EPSILON) {
    return Math.PI / 2;
  }

  // Above resonance (negative denominator) shift arctan's (−π/2, 0) result into (π/2, π).
  const phase = Math.atan(numerator / denominator);
  return denominator < 0 ? phase + Math.PI : phase;
}

/**
 * Steady-state displacement amplitude, X₀ = kA / √((k − mω²)² + (bω)²). At undamped exact
 * resonance the amplitude is infinite, so a large but finite value is returned instead.
 */
export function steadyStateAmplitude(A: number, frequencyHz: number, k: number, m: number, b: number): number {
  const omega = toAngularFrequency(frequencyHz);
  const F0 = k * A;
  const term1 = k - m * omega * omega;
  const term2 = b * omega;
  const denominator = Math.sqrt(term1 * term1 + term2 * term2);
  if (denominator < RESONANCE_DENOMINATOR_EPSILON) {
    return F0 / RESONANCE_DENOMINATOR_EPSILON;
  }
  return F0 / denominator;
}

/**
 * Amplitude ratio (magnification factor) X₀ / A, where A = F₀/k is the static deflection.
 * Zero for a vanishing driver amplitude.
 */
export function amplitudeRatio(X0: number, A: number): number {
  return A < PARAMETER_EPSILON ? 0 : X0 / A;
}

/**
 * Mechanical reactance X = mω − k/ω (N·s/m): positive above resonance (inertia-dominated),
 * negative below it (stiffness-dominated), zero at resonance. Zero for a vanishing frequency.
 */
export function mechanicalReactance(m: number, k: number, frequencyHz: number): number {
  if (frequencyHz < PARAMETER_EPSILON) {
    return 0;
  }
  const omega = toAngularFrequency(frequencyHz);
  return m * omega - k / omega;
}

/** Quality factor Q = √(mk) / b; infinite without damping. */
export function qualityFactor(m: number, k: number, b: number): number {
  return b < PARAMETER_EPSILON ? Infinity : Math.sqrt(m * k) / b;
}

/** Damped angular frequency ω_d = ω₀√(1 − ζ²); zero when critically damped or overdamped. */
export function dampedAngularFrequency(omega0: number, zeta: number): number {
  const zetaSquared = zeta * zeta;
  return zetaSquared >= 1 ? 0 : omega0 * Math.sqrt(1 - zetaSquared);
}

/**
 * Logarithmic decrement δ = 2πζ / √(1 − ζ²), the log of successive free-decay peak ratios;
 * infinite when critically damped or overdamped.
 */
export function logarithmicDecrement(zeta: number): number {
  const zetaSquared = zeta * zeta;
  return zetaSquared >= 1 ? Infinity : (2 * Math.PI * zeta) / Math.sqrt(1 - zetaSquared);
}

/** Envelope decay time constant τ = 2m / b; infinite without damping. */
export function decayTimeConstant(m: number, b: number): number {
  return b < PARAMETER_EPSILON ? Infinity : (2 * m) / b;
}

/** Half-power bandwidth Δf = f₀ / Q (Hz): zero for infinite Q, infinite for vanishing Q. */
export function halfPowerBandwidth(f0: number, Q: number): number {
  if (Q === Infinity) {
    return 0;
  }
  if (!Number.isFinite(Q) || Q < PARAMETER_EPSILON) {
    return f0 > 0 ? Infinity : 0;
  }
  return f0 / Q;
}

/**
 * Driving frequency of maximum displacement, f_peak = f₀√(1 − 2ζ²). There is no peak for
 * ζ ≥ 1/√2 (the amplitude is largest at f = 0), in which case zero is returned.
 */
export function peakResponseFrequency(f0: number, zeta: number): number {
  const term = 1 - 2 * zeta * zeta;
  return term <= 0 ? 0 : f0 * Math.sqrt(term);
}

/**
 * Displacement amplitude at f_peak, X_peak = F₀ / (2kζ√(1 − ζ²)) = A / (2ζ√(1 − ζ²)). Without a
 * resonance peak (ζ² ≥ ½) the maximum is the static deflection F₀/k = A.
 */
export function peakDisplacementAmplitude(A: number, k: number, zeta: number): number {
  const term = 1 - zeta * zeta;
  if (zeta * zeta >= 0.5 || term <= 0) {
    return A;
  }
  const F0 = k * A;
  return F0 / (2 * k * zeta * Math.sqrt(term));
}
