/**
 * Base model for oscillator-based screens (Single Oscillator, Multiple Oscillators, Phase Analysis).
 *
 * Manages multiple independent ResonanceModel instances (one per resonator).
 * The resonator configuration mode determines how masses and spring constants
 * are distributed across resonators.
 *
 * Frequencies are evenly distributed from 1.0 Hz (resonator 1) to 5.5 Hz (resonator 10):
 * f_i = 1.0 + (i-1) / (count-1) × (5.5 - 1.0) Hz
 *
 * - SAME_MASS: All resonators have mass = 1 kg; spring constants calculated to match target frequencies
 * - SAME_SPRING_CONSTANT: All resonators have k = 200 N/m; masses calculated to match target frequencies
 * - MIXED: Both mass and spring constant scale proportionally (m_i = i×m₁, k_i = i×k₁)
 *   → All frequencies equal (resonance at same frequency)
 * - SAME_FREQUENCY: Same as MIXED (both scale proportionally to maintain constant f)
 * - CUSTOM: User sets all parameters manually
 */

import { Multilink, NumberProperty, Property } from "scenerystack/axon";
import type { ResonancePreferencesModel } from "../../preferences/ResonancePreferencesModel.js";
import ResonanceConstants from "../../ResonanceConstants.js";
import { CircularUpdateGuard } from "../util/CircularUpdateGuard.js";
import { FrequencySweepController } from "./FrequencySweepController.js";
import { ResonanceModel } from "./ResonanceModel.js";
import { DEFAULT_PRESET, type ResonancePreset } from "./ResonancePresets.js";
import { ResonatorConfigMode, type ResonatorConfigModeType } from "./ResonatorConfigMode.js";

export type BaseOscillatorScreenModelOptions = {
  /**
   * When true, the model only supports a single oscillator.
   * This affects the UI to hide multi-oscillator controls.
   */
  singleOscillatorMode?: boolean;
};

const { MASS_RANGE, SPRING_CONSTANT_RANGE } = ResonanceConstants;

/** Natural frequencies (Hz) that several oscillators are spread between, when the ranges allow. */
const LOWEST_TARGET_FREQUENCY = 1.0;
const HIGHEST_TARGET_FREQUENCY = 5.5;

/** Natural frequency (Hz) of mass m (kg) on a spring of constant k (N/m). */
function toFrequency(k: number, m: number): number {
  return Math.sqrt(k / m) / (2 * Math.PI);
}

export class BaseOscillatorScreenModel {
  // The first resonance model acts as the "reference" model that controls
  // drive parameters, damping, gravity, etc. shared across all resonators.
  public readonly resonanceModel: ResonanceModel;

  // All resonator models (index 0 is the same as resonanceModel)
  public readonly resonatorModels: ResonanceModel[];

  // The resonator configuration mode
  public readonly resonatorConfigProperty: Property<ResonatorConfigModeType>;

  // Number of active resonators
  public readonly resonatorCountProperty: NumberProperty;

  // Index of the currently selected resonator for editing (0-indexed)
  public readonly selectedResonatorIndexProperty: NumberProperty;

  /**
   * The preset whose mass, spring and damping are in force on a single-oscillator screen, or null once
   * a control has moved away from it ("Custom"). Unused on screens with several oscillators.
   */
  public readonly presetProperty: Property<ResonancePreset | null>;

  // Frequency sweep controller for automatic frequency sweeping
  public readonly sweepController: FrequencySweepController;

  protected readonly preferencesModel: ResonancePreferencesModel;

  // Guard to prevent circular updates when parameters change
  private readonly parameterGuard = new CircularUpdateGuard();

  // Maximum number of resonators supported
  public static readonly MAX_RESONATORS = 10;

  /**
   * When true, the model only supports a single oscillator.
   * This is used by the view to hide multi-oscillator controls.
   */
  public readonly singleOscillatorMode: boolean;

  /**
   * Property controlling whether the simulation is playing.
   * Delegates to the reference resonance model.
   */
  public get isPlayingProperty() {
    return this.resonanceModel.timer.isPlayingProperty;
  }

  public constructor(preferencesModel: ResonancePreferencesModel, options?: BaseOscillatorScreenModelOptions) {
    this.preferencesModel = preferencesModel;
    this.singleOscillatorMode = options?.singleOscillatorMode ?? false;
    this.resonanceModel = new ResonanceModel(preferencesModel);
    this.resonatorModels = [this.resonanceModel];

    this.presetProperty = new Property<ResonancePreset | null>(this.singleOscillatorMode ? DEFAULT_PRESET : null);

    this.resonatorConfigProperty = new Property<ResonatorConfigModeType>(ResonatorConfigMode.SAME_MASS);

    this.resonatorCountProperty = new NumberProperty(1);
    this.selectedResonatorIndexProperty = new NumberProperty(0); // Start with first resonator selected

    // Initialize frequency sweep controller
    this.sweepController = new FrequencySweepController({
      frequencyProperty: this.resonanceModel.drivingFrequencyProperty,
      frequencyRange: ResonanceConstants.FREQUENCY_RANGE,
      sweepRate: ResonanceConstants.OSCILLATOR_SWEEP_RATE,
    });

    // When sweep completes, turn off driving (power off) and stop playback
    this.sweepController.sweepCompletedEmitter.addListener(() => {
      this.resonanceModel.drivingEnabledProperty.value = false;
      this.resonanceModel.timer.isPlayingProperty.value = false;
    });

    // Pre-create all resonator models
    for (let i = 1; i < BaseOscillatorScreenModel.MAX_RESONATORS; i++) {
      const model = new ResonanceModel(preferencesModel);
      this.resonatorModels.push(model);
    }

    // Sync shared parameters from the reference model to all others
    this.syncSharedParameters();

    // When config mode changes, recalculate per-resonator parameters
    // Reset base resonator to default values for the mode
    this.resonatorConfigProperty.link(() => {
      this.updateResonatorParameters(true);
    });

    // When resonator count changes, recalculate parameters and clamp selected index
    this.resonatorCountProperty.link((count: number) => {
      this.updateResonatorParameters(false);
      // Clamp selected resonator index to valid range [0, count-1]
      if (this.selectedResonatorIndexProperty.value >= count) {
        this.selectedResonatorIndexProperty.value = count - 1;
      }
    });

    // When base mass or spring constant changes, recalculate other resonators
    // But only if we're in a preset mode (not CUSTOM)
    this.resonanceModel.massProperty.link(() => {
      if (!this.parameterGuard.isUpdating) {
        const mode = this.resonatorConfigProperty.value;
        // In SAME_MASS or SAME_FREQUENCY/MIXED modes, update when mass changes
        if (
          mode === ResonatorConfigMode.SAME_MASS ||
          mode === ResonatorConfigMode.MIXED ||
          mode === ResonatorConfigMode.SAME_FREQUENCY
        ) {
          this.updateResonatorParameters(false);
        }
      }
    });

    this.resonanceModel.springConstantProperty.link(() => {
      if (!this.parameterGuard.isUpdating) {
        const mode = this.resonatorConfigProperty.value;
        // In SAME_SPRING_CONSTANT or SAME_FREQUENCY/MIXED modes, update when k changes
        if (
          mode === ResonatorConfigMode.SAME_SPRING_CONSTANT ||
          mode === ResonatorConfigMode.MIXED ||
          mode === ResonatorConfigMode.SAME_FREQUENCY
        ) {
          this.updateResonatorParameters(false);
        }
      }
    });

    if (this.singleOscillatorMode) {
      this.presetProperty.link((preset) => {
        if (preset) {
          this.applyPreset(preset);
        }
      });
      const { massProperty, springConstantProperty, dampingProperty } = this.resonanceModel;
      Multilink.lazyMultilink(
        [massProperty, springConstantProperty, dampingProperty],
        (mass, springConstant, damping) => {
          const preset = this.presetProperty.value;
          if (
            preset &&
            !this.parameterGuard.isUpdating &&
            (mass !== preset.mass || springConstant !== preset.springConstant || damping !== preset.damping)
          ) {
            this.presetProperty.value = null;
          }
        },
      );
    }
  }

  /** Sets the oscillator and drive up as the preset describes and releases the mass from where it says. */
  private applyPreset(preset: ResonancePreset): void {
    this.stopSweep();
    this.parameterGuard.run(() => this.resonanceModel.setPreset(preset));
  }

  /**
   * Keep shared parameters (driving force, damping, gravity) in sync
   * across all resonator models.
   */
  private syncSharedParameters(): void {
    const ref = this.resonanceModel;

    for (let i = 1; i < this.resonatorModels.length; i++) {
      const model = this.getResonatorModel(i);

      // Sync driving parameters
      ref.drivingEnabledProperty.link((enabled: boolean) => {
        model.drivingEnabledProperty.value = enabled;
      });
      ref.drivingFrequencyProperty.link((freq: number) => {
        model.drivingFrequencyProperty.value = freq;
      });
      ref.drivingAmplitudeProperty.link((amp: number) => {
        model.drivingAmplitudeProperty.value = amp;
      });

      // Sync damping
      ref.dampingProperty.link((damping: number) => {
        model.dampingProperty.value = damping;
      });

      // Sync gravity
      ref.gravityProperty.link((gravity: number) => {
        model.gravityProperty.value = gravity;
      });

      // Sync time management
      ref.timer.isPlayingProperty.link((playing: boolean) => {
        model.timer.isPlayingProperty.value = playing;
      });
      ref.timer.timeSpeedProperty.link((speed) => {
        model.timer.timeSpeedProperty.value = speed;
      });
    }
  }

  /**
   * Update per-resonator mass and spring constant based on the current
   * configuration mode and the reference model's base values.
   *
   * Frequencies are distributed evenly from f_min (resonator 1) to f_max (last resonator).
   * Default: 1 Hz to 5.5 Hz for 10 resonators.
   *
   * @param resetBaseValues - If true, reset the base resonator to mode-specific defaults
   *                          (1 kg for SAME_MASS, 200 N/m for SAME_SPRING_CONSTANT)
   *                          If false, use current user-set values
   */
  private updateResonatorParameters(resetBaseValues: boolean = false): void {
    this.parameterGuard.run(() => {
      const mode = this.resonatorConfigProperty.value;
      const count = this.resonatorCountProperty.value;

      // Set base resonator values when mode changes
      if (resetBaseValues) {
        const omegaMin = 2 * Math.PI * LOWEST_TARGET_FREQUENCY;
        if (mode === ResonatorConfigMode.SAME_MASS) {
          this.resonanceModel.massProperty.value = 1.0;
          this.resonanceModel.springConstantProperty.value = omegaMin * omegaMin * 1.0;
        } else if (mode === ResonatorConfigMode.SAME_SPRING_CONSTANT) {
          // The heaviest mass allowed, on the spring that gives it the lowest target frequency
          this.resonanceModel.massProperty.value = MASS_RANGE.max;
          this.resonanceModel.springConstantProperty.value = omegaMin * omegaMin * MASS_RANGE.max;
        }
      }

      // Use the base resonator's current mass and spring constant as reference
      // The user can adjust these via the control panel, and we calculate others from these values
      const baseMass = this.resonanceModel.massProperty.value;
      const baseK = this.resonanceModel.springConstantProperty.value;

      // How low and high the others can go before a mass or spring constant leaves its range
      const sameMass = mode === ResonatorConfigMode.SAME_MASS;
      const lowest = sameMass ? toFrequency(SPRING_CONSTANT_RANGE.min, baseMass) : toFrequency(baseK, MASS_RANGE.max);
      const highest = sameMass ? toFrequency(SPRING_CONSTANT_RANGE.max, baseMass) : toFrequency(baseK, MASS_RANGE.min);
      const fMin = Math.max(LOWEST_TARGET_FREQUENCY, lowest);
      const fMax = Math.max(fMin, Math.min(HIGHEST_TARGET_FREQUENCY, highest));
      const largestMultiple = Math.max(
        1,
        Math.min(count, MASS_RANGE.max / baseMass, SPRING_CONSTANT_RANGE.max / baseK),
      );
      const largestRatio = Math.max(
        1,
        Math.min(
          HIGHEST_TARGET_FREQUENCY / toFrequency(baseK, baseMass),
          baseMass / MASS_RANGE.min,
          SPRING_CONSTANT_RANGE.max / baseK,
        ),
      );

      for (let i = 1; i < count; i++) {
        const model = this.getResonatorModel(i);
        const fraction = i / (count - 1);
        const omega = 2 * Math.PI * (fMin + fraction * (fMax - fMin));

        switch (mode) {
          case ResonatorConfigMode.SAME_MASS:
            // Same mass, stiffer springs: k = (2πf)² × m
            model.massProperty.value = baseMass;
            model.springConstantProperty.value = omega * omega * baseMass;
            break;

          case ResonatorConfigMode.SAME_SPRING_CONSTANT:
            // Same spring, lighter masses: m = k / (2πf)²
            model.springConstantProperty.value = baseK;
            model.massProperty.value = baseK / (omega * omega);
            break;

          case ResonatorConfigMode.MIXED: {
            // Lighter masses on stiffer springs: the natural frequency rises by the same ratio
            const ratio = 1 + fraction * (largestRatio - 1);
            model.massProperty.value = baseMass / ratio;
            model.springConstantProperty.value = baseK * ratio;
            break;
          }

          case ResonatorConfigMode.SAME_FREQUENCY: {
            // Heavier masses on proportionally stiffer springs: k/m, and so the frequency, is unchanged
            const multiple = 1 + fraction * (largestMultiple - 1);
            model.massProperty.value = baseMass * multiple;
            model.springConstantProperty.value = baseK * multiple;
            break;
          }

          case ResonatorConfigMode.CUSTOM:
            // The user sets each one
            break;
        }
      }
    });
  }

  /**
   * Get the resonator model at the given index.
   * Use this instead of resonatorModels[index] for type-safe access with noUncheckedIndexedAccess.
   */
  public getResonatorModel(index: number): ResonanceModel {
    const model = this.resonatorModels[index];
    if (model === undefined) {
      throw new Error(`Resonator index ${index} out of range (0-${this.resonatorModels.length - 1})`);
    }
    return model;
  }

  /**
   * Get the mass for a given resonator index.
   */
  public getMass(index: number): number {
    return this.getResonatorModel(index).massProperty.value;
  }

  /**
   * Get the spring constant for a given resonator index.
   */
  public getSpringConstant(index: number): number {
    return this.getResonatorModel(index).springConstantProperty.value;
  }

  /**
   * Get the natural frequency (Hz) for a given resonator index.
   */
  public getNaturalFrequencyHz(index: number): number {
    return this.getResonatorModel(index).naturalFrequencyHzProperty.value;
  }

  /**
   * Start a frequency sweep from minimum to maximum frequency.
   * Enables driving and starts playback if not already playing.
   */
  public startSweep(): void {
    this.resonanceModel.drivingEnabledProperty.value = true;
    this.resonanceModel.timer.isPlayingProperty.value = true;
    this.sweepController.startSweep();
  }

  /**
   * Stop an active frequency sweep.
   * The current frequency is preserved.
   */
  public stopSweep(): void {
    this.sweepController.stopSweep();
  }

  /**
   * Toggle the frequency sweep: start if not sweeping, stop if sweeping.
   */
  public toggleSweep(): void {
    if (this.sweepController.isSweeping) {
      this.stopSweep();
    } else {
      this.startSweep();
    }
  }

  public reset(): void {
    this.sweepController.reset();
    this.resonatorConfigProperty.reset();
    this.resonatorCountProperty.reset();
    this.selectedResonatorIndexProperty.reset();
    for (const model of this.resonatorModels) {
      model.reset();
    }
    // Restore screen defaults after the individual models reset their parameters.
    this.updateResonatorParameters(true);
    this.presetProperty.reset();
    if (this.presetProperty.value) {
      // The Property's link has nothing to do when the preset was already the default one.
      this.applyPreset(this.presetProperty.value);
    }
  }

  public step(dt: number, forceStep: boolean = false): void {
    if (this.isPlayingProperty.value || forceStep) {
      this.sweepController.step(this.resonanceModel.getModelTimeStep(dt, forceStep));
    }

    const count = this.resonatorCountProperty.value;
    // Step all active resonators; dragged masses still advance the driver clock.
    // Since isPlayingProperty and timeSpeedProperty are synced,
    // they will all advance the same amount.
    for (let i = 0; i < count; i++) {
      const model = this.getResonatorModel(i);
      model.step(dt, forceStep);
    }
    // Inactive masses keep their state, but share the current driver phase.
    for (let i = count; i < this.resonatorModels.length; i++) {
      this.getResonatorModel(i).drivingPhaseProperty.value = this.resonanceModel.drivingPhaseProperty.value;
    }
  }
}
