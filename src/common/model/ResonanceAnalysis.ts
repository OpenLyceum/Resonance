/**
 * Closed-form (analytical) properties of the driven, damped oscillator in ResonanceModel:
 * steady-state phase and amplitudes, mechanical impedance, damping figures (Q, decrement,
 * bandwidth) and steady-state time averages of energy and power. They depend only on the
 * oscillator parameters, never on the integrated state. The formulas themselves live in
 * resonanceFormulas.ts; this class wires them to the model Properties.
 */

import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import ResonanceNamespace from "../../ResonanceNamespace.js";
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
} from "./resonanceFormulas.js";

/** The ResonanceModel parameters the analysis is derived from. */
export type ResonanceAnalysisInputs = {
  readonly massProperty: TReadOnlyProperty<number>;
  readonly springConstantProperty: TReadOnlyProperty<number>;
  readonly dampingProperty: TReadOnlyProperty<number>;
  readonly drivingAmplitudeProperty: TReadOnlyProperty<number>;
  readonly drivingFrequencyProperty: TReadOnlyProperty<number>;
  readonly drivingEnabledProperty: TReadOnlyProperty<boolean>;
  readonly naturalFrequencyProperty: TReadOnlyProperty<number>;
  readonly dampingRatioProperty: TReadOnlyProperty<number>;
  readonly naturalFrequencyHzProperty: TReadOnlyProperty<number>;
};

export class ResonanceAnalysis {
  public readonly phaseAngleProperty: TReadOnlyProperty<number>; // radians
  public readonly displacementAmplitudeProperty: TReadOnlyProperty<number>; // meters — internal dependency for amplitudeRatioProperty
  public readonly velocityAmplitudeProperty: TReadOnlyProperty<number>; // m/s
  public readonly accelerationAmplitudeProperty: TReadOnlyProperty<number>; // m/s²
  public readonly forceAmplitudeProperty: TReadOnlyProperty<number>; // N (driving force amplitude)
  public readonly amplitudeRatioProperty: TReadOnlyProperty<number>; // X₀/(F₀/k) magnification factor
  public readonly displacementPhaseProperty: TReadOnlyProperty<number>; // same as phaseAngleProperty
  public readonly velocityPhaseProperty: TReadOnlyProperty<number>; // displacement phase - π/2
  public readonly accelerationPhaseProperty: TReadOnlyProperty<number>; // displacement phase - π
  public readonly appliedForcePhaseProperty: TReadOnlyProperty<number>; // always 0 (reference)
  public readonly springForcePhaseProperty: TReadOnlyProperty<number>; // displacement phase ± π (anti-phase to x)
  public readonly dampingForcePhaseProperty: TReadOnlyProperty<number>; // velocity phase ± π (anti-phase to v)
  public readonly impedanceMagnitudeProperty: TReadOnlyProperty<number>; // |Z| = √(b² + (mω - k/ω)²) (N·s/m)
  public readonly impedancePhaseProperty: TReadOnlyProperty<number>; // ∠Z = φ - π/2 (radians)
  public readonly mechanicalReactanceProperty: TReadOnlyProperty<number>; // X = mω - k/ω (N·s/m)
  public readonly powerFactorProperty: TReadOnlyProperty<number>; // sin(φ) = b/|Z| (dimensionless, [0,1])
  public readonly qualityFactorProperty: TReadOnlyProperty<number>; // Q = √(mk)/b (dimensionless)
  public readonly dampedAngularFrequencyProperty: TReadOnlyProperty<number>; // ω_d = ω₀√(1-ζ²) (rad/s)
  public readonly dampedFrequencyHzProperty: TReadOnlyProperty<number>; // f_d = ω_d/(2π) (Hz)
  public readonly logarithmicDecrementProperty: TReadOnlyProperty<number>; // δ = 2πζ/√(1-ζ²)
  public readonly decayTimeConstantProperty: TReadOnlyProperty<number>; // τ = 2m/b (s)
  public readonly bandwidthProperty: TReadOnlyProperty<number>; // Δf = f₀/Q (Hz)
  public readonly steadyStateAveragePowerProperty: TReadOnlyProperty<number>; // P_avg = ½bω²X₀² (W)
  public readonly steadyStateAverageEnergyProperty: TReadOnlyProperty<number>; // E_avg = ½kX₀² (J)
  public readonly peakResponseFrequencyProperty: TReadOnlyProperty<number>; // f_peak = f₀√(1-2ζ²) (Hz)
  public readonly peakDisplacementAmplitudeProperty: TReadOnlyProperty<number>; // X₀ at f_peak (m)
  public readonly steadyStateRmsDisplacementProperty: TReadOnlyProperty<number>; // X₀/√2 (m)
  public readonly steadyStateRmsVelocityProperty: TReadOnlyProperty<number>; // ωX₀/√2 (m/s)
  public readonly steadyStateRmsAccelerationProperty: TReadOnlyProperty<number>; // ω²X₀/√2 (m/s²)
  public readonly steadyStateKineticEnergyProperty: TReadOnlyProperty<number>; // <KE> = ¼mω²X₀² (J)
  public readonly steadyStatePotentialEnergyProperty: TReadOnlyProperty<number>; // <PE_spring> = ¼kX₀² (J)
  public readonly steadyStateDrivingPowerProperty: TReadOnlyProperty<number>; // <P_drive> = ½F₀ωX₀sin(φ) (W)
  public readonly steadyStateDampingPowerProperty: TReadOnlyProperty<number>; // <P_damp> = -½bω²X₀² (W, non-positive)

  public constructor(inputs: ResonanceAnalysisInputs) {
    const {
      massProperty,
      springConstantProperty,
      dampingProperty,
      drivingAmplitudeProperty,
      drivingFrequencyProperty,
      drivingEnabledProperty,
      naturalFrequencyProperty,
      dampingRatioProperty,
      naturalFrequencyHzProperty,
    } = inputs;

    // ============================================
    // Steady-state response
    // ============================================

    // Phase lag of displacement behind the driving force, φ ∈ [0, π]
    this.phaseAngleProperty = new DerivedProperty(
      [drivingFrequencyProperty, springConstantProperty, massProperty, dampingProperty, drivingEnabledProperty],
      (freqHz: number, k: number, m: number, b: number, enabled: boolean) =>
        enabled ? steadyStatePhaseLag(freqHz, k, m, b) : 0,
    );

    // Displacement phase is the same as phase angle (for compatibility)
    this.displacementPhaseProperty = this.phaseAngleProperty;

    // Steady-state displacement amplitude X₀ = kA / √((k − mω²)² + (bω)²)
    this.displacementAmplitudeProperty = new DerivedProperty(
      [
        drivingAmplitudeProperty,
        drivingFrequencyProperty,
        springConstantProperty,
        massProperty,
        dampingProperty,
        drivingEnabledProperty,
      ],
      (A: number, freqHz: number, k: number, m: number, b: number, enabled: boolean) =>
        enabled ? steadyStateAmplitude(A, freqHz, k, m, b) : 0,
    );

    // Velocity amplitude: A_v = ω × X₀
    this.velocityAmplitudeProperty = new DerivedProperty(
      [this.displacementAmplitudeProperty, drivingFrequencyProperty],
      (X0: number, freqHz: number) => toAngularFrequency(freqHz) * X0,
    );

    // Acceleration amplitude: A_a = ω² × X₀
    this.accelerationAmplitudeProperty = new DerivedProperty(
      [this.displacementAmplitudeProperty, drivingFrequencyProperty],
      (X0: number, freqHz: number) => {
        const omega = toAngularFrequency(freqHz);
        return omega * omega * X0;
      },
    );

    // Driving force amplitude: F₀ = k × A (spring constant × driver amplitude)
    this.forceAmplitudeProperty = new DerivedProperty(
      [springConstantProperty, drivingAmplitudeProperty, drivingEnabledProperty],
      (k: number, A: number, enabled: boolean) => (enabled ? k * A : 0),
    );

    // Amplitude ratio (magnification factor): X₀ / A
    this.amplitudeRatioProperty = new DerivedProperty(
      [this.displacementAmplitudeProperty, drivingAmplitudeProperty, drivingEnabledProperty],
      (X0: number, A: number, enabled: boolean) => (enabled ? amplitudeRatio(X0, A) : 0),
    );

    // ============================================
    // Phases relative to the driving force, wrapped to [-π, π]
    // ============================================

    // Velocity leads displacement by π/2: v(t) = ωX₀ cos(ωt − φ + π/2)
    this.velocityPhaseProperty = new DerivedProperty([this.displacementPhaseProperty], (displacementPhase: number) =>
      wrapAngle(displacementPhase - Math.PI / 2),
    );

    // Acceleration leads displacement by π: a(t) = ω²X₀ cos(ωt − φ + π)
    this.accelerationPhaseProperty = new DerivedProperty(
      [this.displacementPhaseProperty],
      (displacementPhase: number) => wrapAngle(displacementPhase - Math.PI),
    );

    // The driving force is the phase reference
    this.appliedForcePhaseProperty = new DerivedProperty([drivingEnabledProperty], (_enabled: boolean) => 0);

    // Spring force F = −kx is anti-phase to displacement
    this.springForcePhaseProperty = new DerivedProperty([this.displacementPhaseProperty], (displacementPhase: number) =>
      wrapAngle(displacementPhase + Math.PI),
    );

    // Damping force F = −bv is anti-phase to velocity
    this.dampingForcePhaseProperty = new DerivedProperty([this.velocityPhaseProperty], (velocityPhase: number) =>
      wrapAngle(velocityPhase + Math.PI),
    );

    // ============================================
    // Mechanical impedance Z = F/v (complex)
    // Analogy: force↔voltage, velocity↔current, damping↔resistance,
    //          mass↔inductance, 1/k↔capacitance
    // ============================================

    // Mechanical reactance: X = mω − k/ω (N·s/m)
    this.mechanicalReactanceProperty = new DerivedProperty(
      [massProperty, springConstantProperty, drivingFrequencyProperty, drivingEnabledProperty],
      (m: number, k: number, freqHz: number, enabled: boolean) => (enabled ? mechanicalReactance(m, k, freqHz) : 0),
    );

    // Impedance magnitude: |Z| = √(b² + X²), minimum (= b, purely resistive) at resonance
    this.impedanceMagnitudeProperty = new DerivedProperty(
      [dampingProperty, this.mechanicalReactanceProperty, drivingEnabledProperty],
      (b: number, X: number, enabled: boolean) => (enabled ? Math.sqrt(b * b + X * X) : 0),
    );

    // Impedance phase: ∠Z = φ − π/2; zero at resonance (force and velocity in phase),
    // negative below resonance (velocity leads force), positive above it
    this.impedancePhaseProperty = new DerivedProperty(
      [this.displacementPhaseProperty, drivingEnabledProperty],
      (phi: number, enabled: boolean) => (enabled ? wrapAngle(phi - Math.PI / 2) : 0),
    );

    // Power factor: sin(φ) = cos(∠Z) = b/|Z| ∈ [0, 1], the fraction of apparent power absorbed
    // by damping; 1 at resonance
    this.powerFactorProperty = new DerivedProperty(
      [this.phaseAngleProperty, drivingEnabledProperty],
      (phi: number, enabled: boolean) => (enabled ? Math.sin(phi) : 0),
    );

    // ============================================
    // Damping figures
    // ============================================

    // Quality factor: Q = √(mk)/b (Q > 0.5 underdamped, Q = 0.5 critical, Q < 0.5 overdamped)
    this.qualityFactorProperty = new DerivedProperty(
      [massProperty, springConstantProperty, dampingProperty],
      (m: number, k: number, b: number) => qualityFactor(m, k, b),
    );

    // Damped angular frequency: ω_d = ω₀√(1 − ζ²)
    this.dampedAngularFrequencyProperty = new DerivedProperty(
      [naturalFrequencyProperty, dampingRatioProperty],
      (omega0: number, zeta: number) => dampedAngularFrequency(omega0, zeta),
    );

    // Damped frequency in Hz: f_d = ω_d / (2π)
    this.dampedFrequencyHzProperty = new DerivedProperty(
      [this.dampedAngularFrequencyProperty],
      (omegaD: number) => omegaD / (2 * Math.PI),
    );

    // Logarithmic decrement: δ = 2πζ/√(1 − ζ²)
    this.logarithmicDecrementProperty = new DerivedProperty([dampingRatioProperty], (zeta: number) =>
      logarithmicDecrement(zeta),
    );

    // Decay time constant: τ = 2m/b
    this.decayTimeConstantProperty = new DerivedProperty([massProperty, dampingProperty], (m: number, b: number) =>
      decayTimeConstant(m, b),
    );

    // Half-power bandwidth: Δf = f₀/Q
    this.bandwidthProperty = new DerivedProperty(
      [naturalFrequencyHzProperty, this.qualityFactorProperty],
      (f0: number, Q: number) => halfPowerBandwidth(f0, Q),
    );

    // Peak response frequency: f_peak = f₀√(1 − 2ζ²)
    this.peakResponseFrequencyProperty = new DerivedProperty(
      [naturalFrequencyHzProperty, dampingRatioProperty, drivingEnabledProperty],
      (f0: number, zeta: number, enabled: boolean) => (enabled ? peakResponseFrequency(f0, zeta) : 0),
    );

    // Peak displacement amplitude: X₀ evaluated at f_peak
    this.peakDisplacementAmplitudeProperty = new DerivedProperty(
      [drivingAmplitudeProperty, springConstantProperty, dampingRatioProperty, drivingEnabledProperty],
      (A: number, k: number, zeta: number, enabled: boolean) => (enabled ? peakDisplacementAmplitude(A, k, zeta) : 0),
    );

    // ============================================
    // Steady-state time averages (analytical counterparts to the instantaneous
    // quantities on ResonanceModel). For x(t) = X₀ sin(ωt − φ): <x²> = X₀²/2, <v²> = ω²X₀²/2.
    // ============================================

    // Average power dissipated: P_avg = ½bω²X₀² (equals the power absorbed from the driver)
    this.steadyStateAveragePowerProperty = new DerivedProperty(
      [dampingProperty, drivingFrequencyProperty, this.displacementAmplitudeProperty, drivingEnabledProperty],
      (b: number, freqHz: number, X0: number, enabled: boolean) => {
        if (!enabled) {
          return 0;
        }
        const omega = toAngularFrequency(freqHz);
        return 0.5 * b * omega * omega * X0 * X0;
      },
    );

    // Average stored energy: E_avg = ¼(mω² + k)X₀². <KE> = <PE> only at resonance.
    this.steadyStateAverageEnergyProperty = new DerivedProperty(
      [
        massProperty,
        springConstantProperty,
        drivingFrequencyProperty,
        this.displacementAmplitudeProperty,
        drivingEnabledProperty,
      ],
      (m: number, k: number, freqHz: number, X0: number, enabled: boolean) => {
        if (!enabled) {
          return 0;
        }
        const omega = toAngularFrequency(freqHz);
        return 0.25 * (m * omega * omega + k) * X0 * X0;
      },
    );

    // RMS displacement, velocity and acceleration of the sinusoidal steady state (no transient)
    this.steadyStateRmsDisplacementProperty = new DerivedProperty(
      [this.displacementAmplitudeProperty],
      (X0: number) => X0 / Math.SQRT2,
    );
    this.steadyStateRmsVelocityProperty = new DerivedProperty(
      [this.velocityAmplitudeProperty],
      (V0: number) => V0 / Math.SQRT2,
    );
    this.steadyStateRmsAccelerationProperty = new DerivedProperty(
      [this.accelerationAmplitudeProperty],
      (A0: number) => A0 / Math.SQRT2,
    );

    // Average kinetic energy: <KE> = ¼mω²X₀²
    this.steadyStateKineticEnergyProperty = new DerivedProperty(
      [massProperty, drivingFrequencyProperty, this.displacementAmplitudeProperty, drivingEnabledProperty],
      (m: number, freqHz: number, X0: number, enabled: boolean) => {
        if (!enabled) {
          return 0;
        }
        const omega = toAngularFrequency(freqHz);
        return 0.25 * m * omega * omega * X0 * X0;
      },
    );

    // Average spring potential energy: <PE_spring> = ¼kX₀²
    this.steadyStatePotentialEnergyProperty = new DerivedProperty(
      [springConstantProperty, this.displacementAmplitudeProperty, drivingEnabledProperty],
      (k: number, X0: number, enabled: boolean) => (enabled ? 0.25 * k * X0 * X0 : 0),
    );

    // Average driving power: <P_drive> = ½F₀ωX₀sin(φ); in steady state it equals the damping
    // dissipation ½bω²X₀²
    this.steadyStateDrivingPowerProperty = new DerivedProperty(
      [
        this.forceAmplitudeProperty,
        drivingFrequencyProperty,
        this.displacementAmplitudeProperty,
        this.phaseAngleProperty,
        drivingEnabledProperty,
      ],
      (F0: number, freqHz: number, X0: number, phi: number, enabled: boolean) => {
        if (!enabled) {
          return 0;
        }
        const omega = toAngularFrequency(freqHz);
        return 0.5 * F0 * omega * X0 * Math.sin(phi);
      },
    );

    // Average damping power: <P_damp> = −½bω²X₀² (non-positive)
    this.steadyStateDampingPowerProperty = new DerivedProperty(
      [dampingProperty, drivingFrequencyProperty, this.displacementAmplitudeProperty, drivingEnabledProperty],
      (b: number, freqHz: number, X0: number, enabled: boolean) => {
        if (!enabled) {
          return 0;
        }
        const omega = toAngularFrequency(freqHz);
        return -0.5 * b * omega * omega * X0 * X0;
      },
    );
  }
}

ResonanceNamespace.register("ResonanceAnalysis", ResonanceAnalysis);
