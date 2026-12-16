/**
 * ResonanceModel - Spring-mass system with damping and displacement-driven base
 *
 * This model simulates a mass attached to a vertical spring with a moving base:
 * - Driver base position: y_driver = A*sin(ω*t)
 * - Spring restoring force (Hooke's Law): F_spring = -k*(x - y_driver)
 * - Damping force (linear): F_damping = -b*v
 * - Gravitational force: F_gravity = m*g
 *
 * Equation of motion:
 * m*a = -k*x - b*v + m*g + k*A*sin(ω*t)
 *
 * The effective driving force is k*A*sin(ω*t) where A is the driver amplitude.
 * This model is designed to explore resonance phenomena by varying
 * the driving frequency relative to the natural frequency.
 */

import {
  BooleanProperty,
  DerivedProperty,
  NumberProperty,
  Property,
  type ReadOnlyProperty,
  type TReadOnlyProperty,
} from "scenerystack/axon";
import { StringManager } from "../../i18n/StringManager.js";
import { BaseModel, type SubStepDataPoint } from "./BaseModel.js";
import { ResonanceAnalysis } from "./ResonanceAnalysis.js";
import { assertResonanceState, type ResonanceState } from "./ResonanceState.js";
import type { SolverType } from "./SolverType.js";

const resonanceStrings = StringManager.getInstance().getAllStringProperties().resonance;

export class ResonanceModel extends BaseModel {
  // State variables
  public readonly positionProperty: NumberProperty; // displacement from equilibrium (m, positive = upward)
  public readonly velocityProperty: NumberProperty; // velocity (m/s, positive = upward)

  // Drag state - when true, this resonator is being dragged by the user
  // and should not be updated by the physics simulation
  public readonly isDraggingProperty: BooleanProperty;

  // Physical parameters
  public readonly massProperty: NumberProperty; // mass (kg)
  public readonly springConstantProperty: NumberProperty; // spring constant (N/m)
  public readonly dampingProperty: NumberProperty; // damping coefficient (N·s/m)
  public readonly gravityProperty: NumberProperty; // gravitational acceleration (m/s²)
  public readonly naturalLengthProperty: NumberProperty; // natural length of spring (m)

  // Driving force parameters
  public readonly drivingAmplitudeProperty: NumberProperty; // driving displacement amplitude (m)
  public readonly drivingFrequencyProperty: NumberProperty; // driving frequency (Hz)
  public readonly drivingEnabledProperty: Property<boolean>; // whether driving force is enabled
  public readonly drivingPhaseProperty: NumberProperty; // accumulated phase (radians) for phase-continuous frequency changes

  // Derived properties
  /** Closed-form steady-state response, impedance and damping figures. */
  public readonly analysis: ResonanceAnalysis;

  public readonly naturalFrequencyProperty: TReadOnlyProperty<number>; // ω₀ = √(k/m) (rad/s)
  public readonly dampingRatioProperty: TReadOnlyProperty<number>; // ζ = b/(2√(mk))
  public readonly naturalFrequencyHzProperty: TReadOnlyProperty<number>; // f₀ = ω₀/(2π) (Hz)

  // Energy properties
  public readonly kineticEnergyProperty: TReadOnlyProperty<number>; // KE = ½mv²
  public readonly potentialEnergyProperty: TReadOnlyProperty<number>; // PE = ½kx² - mgx
  public readonly totalEnergyProperty: TReadOnlyProperty<number>; // E = KE + PE

  // Instantaneous dynamic quantities
  public readonly accelerationProperty: TReadOnlyProperty<number>; // m/s² (instantaneous)
  public readonly appliedForceProperty: TReadOnlyProperty<number>; // N (instantaneous driving force)
  public readonly springPotentialEnergyProperty: TReadOnlyProperty<number>; // J (½kx², without gravity)

  // Instantaneous individual forces
  public readonly springForceProperty: TReadOnlyProperty<number>; // N (-k*x)
  public readonly dampingForceProperty: TReadOnlyProperty<number>; // N (-b*v)
  public readonly netForceProperty: TReadOnlyProperty<number>; // N (m*a)

  // Additional energy
  public readonly gravitationalPotentialEnergyProperty: TReadOnlyProperty<number>; // J (m*g*x)
  /** @unused Not referenced outside this class; not in any plottable properties list. */
  public readonly dampingPowerProperty: TReadOnlyProperty<number>; // W (-b*v², power dissipated)
  /** @unused Not referenced outside this class; not in any plottable properties list. */
  public readonly drivingPowerProperty: TReadOnlyProperty<number>; // W (F_drive*v, power input from driver)
  /** @unused Not referenced outside this class; not in any plottable properties list. */
  public readonly springPowerProperty: TReadOnlyProperty<number>; // W (-kxv, spring energy exchange rate)
  /** @unused Not referenced outside this class; not in any plottable properties list. */
  public readonly gravitationalPowerProperty: TReadOnlyProperty<number>; // W (-mgv, gravitational energy exchange rate)

  // Cumulative energy quantities (integrated via ODE solver)
  public readonly driverEnergyProperty: NumberProperty; // J (∫ F_drive · v dt, total work done by driver)
  public readonly thermalEnergyProperty: NumberProperty; // J (∫ b·v² dt, total energy dissipated as heat)

  // Cumulative squared integrals for RMS calculations (integrated via ODE solver)
  public readonly sumSquaredDisplacementProperty: NumberProperty; // m²·s (∫ x² dt)
  public readonly sumSquaredVelocityProperty: NumberProperty; // m²/s (∫ v² dt)

  // RMS quantities (derived from cumulative integrals and time)
  public readonly rmsDisplacementProperty: TReadOnlyProperty<number>; // m, √(∫x²dt / t)
  public readonly rmsVelocityProperty: TReadOnlyProperty<number>; // m/s, √(∫v²dt / t)

  // Driver and dimensionless ratios
  public readonly driverPositionProperty: TReadOnlyProperty<number>; // m (A*sin(phase))
  public readonly frequencyRatioProperty: TReadOnlyProperty<number>; // ω/ω₀ (dimensionless)

  // Sub-step data collection for high-resolution graph plotting
  private subStepDataBuffer: SubStepDataPoint[] = [];
  public subStepCollectionEnabled: boolean = false;

  public constructor(preferencesModel: {
    solverTypeProperty: Property<SolverType>;
  }) {
    super(preferencesModel.solverTypeProperty);

    // Initialize state variables
    this.positionProperty = new NumberProperty(0.0); // Start at equilibrium (natural length)
    this.velocityProperty = new NumberProperty(0.0); // Start at rest
    this.isDraggingProperty = new BooleanProperty(false); // Not being dragged initially

    // Initialize physical parameters with reasonable defaults
    this.massProperty = new NumberProperty(2.53); // 2.53 kg
    this.springConstantProperty = new NumberProperty(100.0); // 100 N/m
    this.dampingProperty = new NumberProperty(1.0); // 1.0 N/(m/s)
    this.gravityProperty = new NumberProperty(0); // Start with no gravity
    this.naturalLengthProperty = new NumberProperty(0.2); // 20 cm natural length

    // Initialize driving force parameters
    this.drivingAmplitudeProperty = new NumberProperty(0.005); // 0.5 cm (in meters)
    this.drivingFrequencyProperty = new NumberProperty(1.0); // Start at 1.0 Hz
    this.drivingEnabledProperty = new Property<boolean>(false); // Disabled by default
    this.drivingPhaseProperty = new NumberProperty(0.0); // Start at zero phase

    // Initialize cumulative energy accumulators (integrated by the ODE solver)
    this.driverEnergyProperty = new NumberProperty(0.0); // Cumulative work done by driver
    this.thermalEnergyProperty = new NumberProperty(0.0); // Cumulative energy dissipated as heat

    // Initialize cumulative squared integrals for RMS (integrated by the ODE solver)
    this.sumSquaredDisplacementProperty = new NumberProperty(0.0); // ∫ x² dt
    this.sumSquaredVelocityProperty = new NumberProperty(0.0); // ∫ v² dt

    // RMS displacement = √(∫x²dt / t)
    this.rmsDisplacementProperty = new DerivedProperty(
      [this.sumSquaredDisplacementProperty, this.timer.timeProperty],
      (sumX2: number, t: number) => (t > 1e-10 ? Math.sqrt(sumX2 / t) : 0),
    );

    // RMS velocity = √(∫v²dt / t)
    this.rmsVelocityProperty = new DerivedProperty(
      [this.sumSquaredVelocityProperty, this.timer.timeProperty],
      (sumV2: number, t: number) => (t > 1e-10 ? Math.sqrt(sumV2 / t) : 0),
    );

    // Compute natural frequency: ω₀ = √(k/m)
    this.naturalFrequencyProperty = new DerivedProperty(
      [this.springConstantProperty, this.massProperty],
      (k: number, m: number) => Math.sqrt(k / m),
    );

    // Compute natural frequency in Hz: f₀ = ω₀/(2π)
    this.naturalFrequencyHzProperty = new DerivedProperty(
      [this.naturalFrequencyProperty],
      (omega0: number) => omega0 / (2 * Math.PI),
    );

    // Compute damping ratio: ζ = b/(2√(mk))
    this.dampingRatioProperty = new DerivedProperty(
      [this.dampingProperty, this.massProperty, this.springConstantProperty],
      (b: number, m: number, k: number) => b / (2 * Math.sqrt(m * k)),
    );

    // Compute kinetic energy: KE = ½mv²
    this.kineticEnergyProperty = new DerivedProperty(
      [this.massProperty, this.velocityProperty],
      (m: number, v: number) => 0.5 * m * v * v,
    );

    // Compute potential energy: PE = ½kx² + mgx
    // (Spring potential + gravitational potential with reference at equilibrium)
    // With positive x = upward, gravitational PE increases with height: U_g = mgx
    this.potentialEnergyProperty = new DerivedProperty(
      [this.springConstantProperty, this.positionProperty, this.massProperty, this.gravityProperty],
      (k: number, x: number, m: number, g: number) => 0.5 * k * x * x + m * g * x,
    );

    // Compute total energy: E = KE + PE
    this.totalEnergyProperty = new DerivedProperty(
      [this.kineticEnergyProperty, this.potentialEnergyProperty],
      (ke: number, pe: number) => ke + pe,
    );

    // Compute instantaneous acceleration: a = (-k*x - b*v - m*g + F_drive) / m
    this.accelerationProperty = new DerivedProperty(
      [
        this.springConstantProperty,
        this.positionProperty,
        this.dampingProperty,
        this.velocityProperty,
        this.massProperty,
        this.gravityProperty,
        this.drivingAmplitudeProperty,
        this.drivingPhaseProperty,
        this.drivingEnabledProperty,
      ],
      (
        k: number,
        x: number,
        b: number,
        v: number,
        m: number,
        g: number,
        A: number,
        phase: number,
        enabled: boolean,
      ) => {
        const FDrive = enabled ? k * A * Math.sin(phase) : 0;
        return (-k * x - b * v - m * g + FDrive) / m;
      },
    );

    // Compute instantaneous applied (driving) force: F = k * A * sin(phase)
    this.appliedForceProperty = new DerivedProperty(
      [
        this.springConstantProperty,
        this.drivingAmplitudeProperty,
        this.drivingPhaseProperty,
        this.drivingEnabledProperty,
      ],
      (k: number, A: number, phase: number, enabled: boolean) => {
        if (!enabled) {
          return 0;
        }
        return k * A * Math.sin(phase);
      },
    );

    // Compute spring potential energy only (without gravity): PE_spring = ½kx²
    this.springPotentialEnergyProperty = new DerivedProperty(
      [this.springConstantProperty, this.positionProperty],
      (k: number, x: number) => 0.5 * k * x * x,
    );

    // Compute instantaneous spring force: F_spring = -k * x
    this.springForceProperty = new DerivedProperty(
      [this.springConstantProperty, this.positionProperty],
      (k: number, x: number) => -k * x,
    );

    // Compute instantaneous damping force: F_damping = -b * v
    this.dampingForceProperty = new DerivedProperty(
      [this.dampingProperty, this.velocityProperty],
      (b: number, v: number) => -b * v,
    );

    // Compute instantaneous net force: F_net = m * a
    this.netForceProperty = new DerivedProperty(
      [this.massProperty, this.accelerationProperty],
      (m: number, a: number) => m * a,
    );

    // Compute gravitational potential energy: U_grav = m * g * x
    this.gravitationalPotentialEnergyProperty = new DerivedProperty(
      [this.massProperty, this.gravityProperty, this.positionProperty],
      (m: number, g: number, x: number) => m * g * x,
    );

    // Compute power dissipated by damping: P = -b * v² (always non-positive)
    this.dampingPowerProperty = new DerivedProperty(
      [this.dampingProperty, this.velocityProperty],
      (b: number, v: number) => -b * v * v,
    );

    // Compute power injected by the driving force: P_drive = F_drive * v
    this.drivingPowerProperty = new DerivedProperty(
      [this.appliedForceProperty, this.velocityProperty],
      (F: number, v: number) => F * v,
    );

    // Compute spring power: P_spring = F_spring * v = -k * x * v
    // Positive when spring releases energy (restoring toward equilibrium), negative when storing
    this.springPowerProperty = new DerivedProperty(
      [this.springForceProperty, this.velocityProperty],
      (F: number, v: number) => F * v,
    );

    // Compute gravitational power: P_grav = F_grav * v = -m * g * v
    // Rate of energy exchange with gravitational field (zero when gravity is off)
    this.gravitationalPowerProperty = new DerivedProperty(
      [this.massProperty, this.gravityProperty, this.velocityProperty],
      (m: number, g: number, v: number) => -m * g * v,
    );

    // Compute driver plate position: x_driver = A * sin(phase)
    this.driverPositionProperty = new DerivedProperty(
      [this.drivingAmplitudeProperty, this.drivingPhaseProperty, this.drivingEnabledProperty],
      (A: number, phase: number, enabled: boolean) => {
        if (!enabled) {
          return 0;
        }
        return A * Math.sin(phase);
      },
    );

    // Compute frequency ratio: ω / ω₀ (driving frequency / natural frequency)
    this.frequencyRatioProperty = new DerivedProperty(
      [this.drivingFrequencyProperty, this.naturalFrequencyHzProperty],
      (fDrive: number, fNatural: number) => {
        if (fNatural < 1e-10) {
          return 0;
        }
        return fDrive / fNatural;
      },
    );

    // Closed-form steady-state response, impedance and damping figures
    this.analysis = new ResonanceAnalysis(this);
  }

  /** Keep the driver clock running while the user holds the mass. */
  protected override advanceState(dt: number): void {
    if (this.isDraggingProperty.value) {
      if (this.drivingEnabledProperty.value) {
        this.drivingPhaseProperty.value += dt * this.drivingFrequencyProperty.value * 2 * Math.PI;
      }
    } else {
      super.advanceState(dt);
    }
  }

  /**
   * Get the current state vector [position, velocity, drivingPhase, driverEnergy, thermalEnergy, sumX², sumV²]
   */
  public override getState(): ResonanceState {
    return [
      this.positionProperty.value,
      this.velocityProperty.value,
      this.drivingPhaseProperty.value,
      this.driverEnergyProperty.value,
      this.thermalEnergyProperty.value,
      this.sumSquaredDisplacementProperty.value,
      this.sumSquaredVelocityProperty.value,
    ];
  }

  /**
   * Set the state vector [position, velocity, drivingPhase, driverEnergy, thermalEnergy, sumX², sumV²]
   */
  public override setState(state: number[]): void {
    assertResonanceState(state);
    const [position, velocity, drivingPhase, driverEnergy, thermalEnergy, sumSquaredDisplacement, sumSquaredVelocity] =
      state;
    this.positionProperty.value = position;
    this.velocityProperty.value = velocity;
    this.drivingPhaseProperty.value = drivingPhase;
    this.driverEnergyProperty.value = driverEnergy;
    this.thermalEnergyProperty.value = thermalEnergy;
    this.sumSquaredDisplacementProperty.value = sumSquaredDisplacement;
    this.sumSquaredVelocityProperty.value = sumSquaredVelocity;
  }

  /**
   * Get the derivatives for the ODE solver.
   * State vector: [x, v, phase, driverEnergy, thermalEnergy, sumX², sumV²]
   *
   * For a displacement-driven oscillator where the driver base moves sinusoidally:
   * - Driver position: y_driver = A * sin(phase)
   * - Spring extension: (x - y_driver)
   * - Spring force: F_spring = -k * (x - y_driver) = -k*x + k*A*sin(phase)
   *
   * Derivatives:
   * dx/dt = v
   * dv/dt = (-k*x - b*v + m*g + k*A*sin(phase)) / m
   * dphase/dt = ω
   * dDriverEnergy/dt = F_drive * v
   * dThermalEnergy/dt = b * v²
   * d(sumX²)/dt = x²
   * d(sumV²)/dt = v²
   *
   * Using phase instead of time ensures smooth frequency changes
   */
  public override getDerivatives(_t: number, state: number[]): number[] {
    assertResonanceState(state);
    const [x, v, phase] = state;

    const m = this.massProperty.value;
    const k = this.springConstantProperty.value;
    const b = this.dampingProperty.value;
    const g = this.gravityProperty.value;

    // Calculate driving force using phase for smooth frequency changes
    // For displacement-driven oscillator: F_drive = k * A * sin(phase)
    // where A is the driver amplitude (displacement in meters)
    let FDrive = 0;
    let phaseDerivative = 0;
    if (this.drivingEnabledProperty.value) {
      const A = this.drivingAmplitudeProperty.value; // Driver amplitude in meters
      const omega = this.drivingFrequencyProperty.value * 2 * Math.PI; // Convert Hz to rad/s
      FDrive = k * A * Math.sin(phase); // Effective force from moving base
      phaseDerivative = omega; // dphase/dt = ω
    }

    // Calculate acceleration: a = F_total / m
    // F_total = -k*x (spring) - b*v (damping) - m*g (gravity, downward in upward-positive coords) + F_drive
    const acceleration = (-k * x - b * v - m * g + FDrive) / m;

    // Cumulative energy derivatives
    const dDriverEnergy = FDrive * v; // Power input from driver (can be negative)
    const dThermalEnergy = b * v * v; // Power dissipated as heat (always non-negative)

    return [
      v, // dx/dt = v
      acceleration, // dv/dt = a
      phaseDerivative, // dphase/dt = ω
      dDriverEnergy, // dDriverEnergy/dt = F_drive * v
      dThermalEnergy, // dThermalEnergy/dt = b * v²
      x * x, // d(sumX²)/dt = x²
      v * v, // d(sumV²)/dt = v²
    ];
  }

  /**
   * Reset the model to initial conditions
   */
  public override reset(): void {
    // Reset state
    this.positionProperty.reset();
    this.velocityProperty.reset();
    this.isDraggingProperty.reset();

    // Reset physical parameters
    this.massProperty.reset();
    this.springConstantProperty.reset();
    this.dampingProperty.reset();
    this.gravityProperty.reset();
    this.naturalLengthProperty.reset();

    // Reset driving force parameters
    this.drivingAmplitudeProperty.reset();
    this.drivingFrequencyProperty.reset();
    this.drivingEnabledProperty.reset();
    this.drivingPhaseProperty.reset();

    // Reset cumulative accumulators
    this.driverEnergyProperty.reset();
    this.thermalEnergyProperty.reset();
    this.sumSquaredDisplacementProperty.reset();
    this.sumSquaredVelocityProperty.reset();

    // Reset time and playback state
    this.resetCommon();

    // Clear sub-step buffer
    this.subStepDataBuffer = [];
  }

  /**
   * Override of BaseModel.onSubStep to collect sub-step data.
   * Called at each sub-step during ODE integration.
   */
  protected override onSubStep(state: number[], elapsedTime: number): void {
    this.collectSubStepData(state, elapsedTime);
  }

  /**
   * Collect a sub-step data point from the solver callback.
   * Called by BaseModel when sub-step collection is enabled.
   * @param state - The state vector [position, velocity, phase, ...]
   * @param elapsedTime - Time elapsed since the start of the current step
   */
  public collectSubStepData(state: number[], elapsedTime: number = 0): void {
    if (!this.subStepCollectionEnabled) {
      return;
    }

    assertResonanceState(state);
    const [position, velocity, phase] = state;

    // Compute derived quantities from state
    const m = this.massProperty.value;
    const k = this.springConstantProperty.value;
    const A = this.drivingAmplitudeProperty.value;

    // Compute acceleration and applied force at this state
    const appliedForce = this.drivingEnabledProperty.value ? k * A * Math.sin(phase) : 0;
    const acceleration =
      (-k * position - this.dampingProperty.value * velocity - m * this.gravityProperty.value + appliedForce) / m;

    this.subStepDataBuffer.push({
      time: this.timer.timeProperty.value + elapsedTime,
      position,
      velocity,
      acceleration,
      appliedForce,
    });
  }

  /**
   * Get and clear the sub-step data buffer.
   * @returns Array of sub-step data points collected since last flush
   */
  public flushSubStepData(): SubStepDataPoint[] {
    const data = this.subStepDataBuffer;
    this.subStepDataBuffer = [];
    return data;
  }

  /**
   * Check if there is sub-step data available.
   */
  public hasSubStepData(): boolean {
    return this.subStepDataBuffer.length > 0;
  }

  /**
   * Set to a preset configuration
   */
  public setPreset(preset: ResonancePreset): void {
    this.massProperty.value = preset.mass;
    this.springConstantProperty.value = preset.springConstant;
    this.dampingProperty.value = preset.damping;
    this.positionProperty.value = preset.initialPosition;
    this.velocityProperty.value = preset.initialVelocity ?? 0;
    this.drivingAmplitudeProperty.value = preset.drivingAmplitude ?? 0.01; // Default 1 cm
    this.drivingFrequencyProperty.value = preset.drivingFrequency ?? 0.5;
  }
}

/**
 * Configuration preset for the resonance model
 */
export type ResonancePreset = {
  nameKey: "lightAndBouncy" | "heavyAndSlow" | "underdamped" | "criticallyDamped" | "overdamped" | "resonanceDemo"; // Key for localized name
  mass: number; // kg
  springConstant: number; // N/m
  damping: number; // N·s/m
  initialPosition: number; // m
  initialVelocity?: number; // m/s
  drivingAmplitude?: number; // m (displacement amplitude)
  drivingFrequency?: number; // Hz
};

/**
 * Get the localized name for a preset
 */
export function getPresetName(preset: ResonancePreset): ReadOnlyProperty<string> {
  return resonanceStrings.presets[`${preset.nameKey}StringProperty`];
}

/**
 * Predefined presets demonstrating different damping regimes and resonance
 */
export const ResonancePresets: ResonancePreset[] = [
  {
    nameKey: "lightAndBouncy",
    mass: 0.5,
    springConstant: 50,
    damping: 0.1,
    initialPosition: 1.0,
    drivingAmplitude: 0.01, // 1 cm displacement
    drivingFrequency: 1.6, // Near natural frequency ~1.59 Hz
  },
  {
    nameKey: "heavyAndSlow",
    mass: 5.0,
    springConstant: 10, // Minimum k for slow natural frequency
    damping: 0.5,
    initialPosition: 1.0,
    drivingAmplitude: 0.015, // 1.5 cm displacement
    drivingFrequency: 0.2, // Near natural frequency √(10/5)/(2π) ≈ 0.225 Hz
  },
  {
    // All three damping presets share the same natural frequency (2 Hz)
    // m = 0.1 kg, k = 16 N/m → f₀ = √(16/0.1)/(2π) ≈ 2.01 Hz
    // Critical damping: b_crit = 2√(mk) = 2√1.6 ≈ 2.53 N·s/m
    nameKey: "underdamped",
    mass: 0.1,
    springConstant: 16,
    damping: 0.5, // ζ = 0.5/2.53 ≈ 0.2 (underdamped)
    initialPosition: 1.0,
    drivingAmplitude: 0.01, // 1 cm displacement
    drivingFrequency: 2.0, // At natural frequency
  },
  {
    nameKey: "criticallyDamped",
    mass: 0.1,
    springConstant: 16,
    damping: 2.5, // ζ = 2.5/2.53 ≈ 1.0 (critical damping)
    initialPosition: 1.0,
    drivingAmplitude: 0.01, // 1 cm displacement
    drivingFrequency: 2.0, // At natural frequency
  },
  {
    nameKey: "overdamped",
    mass: 0.1,
    springConstant: 16,
    damping: 4.0, // ζ = 4.0/2.53 ≈ 1.6 (overdamped)
    initialPosition: 1.0,
    drivingAmplitude: 0.01, // 1 cm displacement
    drivingFrequency: 2.0, // At natural frequency
  },
  {
    nameKey: "resonanceDemo",
    mass: 1.0,
    springConstant: 10.0,
    damping: 0.3, // Light damping for clear resonance
    initialPosition: 0.5,
    drivingAmplitude: 0.01, // 1 cm displacement
    drivingFrequency: 0.503, // Exactly at natural frequency √(10/1)/(2π) ≈ 0.503 Hz
  },
];
