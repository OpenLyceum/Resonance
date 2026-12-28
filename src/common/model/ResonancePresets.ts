/**
 * Parameter presets for a single resonator, demonstrating the damping regimes and resonance.
 * Applied with ResonanceModel.setPreset(); the Single Oscillator control panel lists them.
 */

import type { ReadOnlyProperty } from "scenerystack/axon";
import { StringManager } from "../../i18n/StringManager.js";

const presetStrings = StringManager.getInstance().getPresetStrings();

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
  return presetStrings[`${preset.nameKey}StringProperty`];
}

/** Where every preset releases the mass, m above its rest position: a clear swing that stays on screen. */
const RELEASE_HEIGHT = 0.15;

/**
 * Predefined presets demonstrating different damping regimes and resonance
 */
export const ResonancePresets: readonly ResonancePreset[] = [
  {
    nameKey: "lightAndBouncy",
    mass: 0.5,
    springConstant: 50,
    damping: 0.1,
    initialPosition: RELEASE_HEIGHT,
    drivingAmplitude: 0.01, // 1 cm displacement
    drivingFrequency: 1.6, // Near natural frequency ~1.59 Hz
  },
  {
    nameKey: "heavyAndSlow",
    mass: 5.0,
    springConstant: 10, // Minimum k for slow natural frequency
    damping: 0.5,
    initialPosition: RELEASE_HEIGHT,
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
    initialPosition: RELEASE_HEIGHT,
    drivingAmplitude: 0.01, // 1 cm displacement
    drivingFrequency: 2.0, // At natural frequency
  },
  {
    nameKey: "criticallyDamped",
    mass: 0.1,
    springConstant: 16,
    damping: 2.5, // ζ = 2.5/2.53 ≈ 1.0 (critical damping)
    initialPosition: RELEASE_HEIGHT,
    drivingAmplitude: 0.01, // 1 cm displacement
    drivingFrequency: 2.0, // At natural frequency
  },
  {
    nameKey: "overdamped",
    mass: 0.1,
    springConstant: 16,
    damping: 4.0, // ζ = 4.0/2.53 ≈ 1.6 (overdamped)
    initialPosition: RELEASE_HEIGHT,
    drivingAmplitude: 0.01, // 1 cm displacement
    drivingFrequency: 2.0, // At natural frequency
  },
  {
    nameKey: "resonanceDemo",
    mass: 1.0,
    springConstant: 10.0,
    damping: 0.3, // Light damping for clear resonance
    initialPosition: RELEASE_HEIGHT,
    drivingAmplitude: 0.01, // 1 cm displacement
    drivingFrequency: 0.503, // Exactly at natural frequency √(10/1)/(2π) ≈ 0.503 Hz
  },
];

/** The preset the single-oscillator screen opens with. */
export const DEFAULT_PRESET: ResonancePreset = getPreset("lightAndBouncy");

function getPreset(nameKey: ResonancePreset["nameKey"]): ResonancePreset {
  const preset = ResonancePresets.find((candidate) => candidate.nameKey === nameKey);
  if (!preset) {
    throw new Error(`No preset ${nameKey}`);
  }
  return preset;
}
