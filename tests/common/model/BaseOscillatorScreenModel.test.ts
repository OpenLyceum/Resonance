import { TimeSpeed } from "scenerystack/scenery-phet";
import { describe, expect, it } from "vitest";
import { BaseOscillatorScreenModel } from "../../../src/common/model/BaseOscillatorScreenModel.js";
import { ResonancePresets } from "../../../src/common/model/ResonancePresets.js";
import { ResonatorConfigMode } from "../../../src/common/model/ResonatorConfigMode.js";
import { SolverType } from "../../../src/common/model/SolverType.js";
import { ResonancePreferencesModel } from "../../../src/preferences/ResonancePreferencesModel.js";
import ResonanceConstants from "../../../src/ResonanceConstants.js";

describe("shared oscillator driver", () => {
  it.each(Object.values(SolverType))("keeps dragged and inactive oscillators aligned with %s", (solverType) => {
    const preferences = new ResonancePreferencesModel();
    preferences.solverTypeProperty.value = solverType;
    const screen = new BaseOscillatorScreenModel(preferences);
    const reference = screen.resonanceModel;
    reference.drivingEnabledProperty.value = true;
    reference.drivingFrequencyProperty.value = 2;
    screen.resonatorCountProperty.value = 2;
    screen.step(0.02);
    const second = screen.getResonatorModel(1);
    const position = second.positionProperty.value;
    const velocity = second.velocityProperty.value;
    second.isDraggingProperty.value = true;
    screen.step(0.02);
    expect(second.positionProperty.value).toBe(position);
    expect(second.velocityProperty.value).toBe(velocity);
    expect(second.drivingPhaseProperty.value).toBeCloseTo(reference.drivingPhaseProperty.value, 12);
    second.isDraggingProperty.value = false;
    screen.step(0.02);
    expect(second.drivingPhaseProperty.value).toBeCloseTo(reference.drivingPhaseProperty.value, 12);
    reference.isDraggingProperty.value = true;
    const phase = reference.drivingPhaseProperty.value;
    screen.step(0.02);
    expect(reference.drivingPhaseProperty.value).toBeGreaterThan(phase);
    expect(second.drivingPhaseProperty.value).toBeCloseTo(reference.drivingPhaseProperty.value, 12);
    reference.isDraggingProperty.value = false;
    screen.resonatorCountProperty.value = 1;
    reference.timer.isPlayingProperty.value = false;
    screen.step(0.016, true);
    expect(second.drivingPhaseProperty.value).toBeCloseTo(reference.drivingPhaseProperty.value, 12);
    screen.resonatorCountProperty.value = 3;
    reference.timer.isPlayingProperty.value = true;
    screen.step(0.02);
    for (const model of screen.resonatorModels) {
      expect(model.drivingPhaseProperty.value).toBeCloseTo(reference.drivingPhaseProperty.value, 12);
    }
  });

  it("sweeps on the model's clock: at the chosen speed, and not while paused", () => {
    const screen = new BaseOscillatorScreenModel(new ResonancePreferencesModel());
    const frequency = screen.resonanceModel.drivingFrequencyProperty;
    screen.startSweep();
    screen.step(0.1);
    const normal = frequency.value;
    expect(normal).toBeCloseTo(0.1 * ResonanceConstants.OSCILLATOR_SWEEP_RATE, 10);
    screen.isPlayingProperty.value = false;
    screen.step(0.1);
    expect(frequency.value).toBe(normal);
    screen.isPlayingProperty.value = true;
    screen.resonanceModel.timer.timeSpeedProperty.value = TimeSpeed.SLOW;
    screen.step(0.1);
    expect(frequency.value - normal).toBeCloseTo(normal / 10, 10);
  });

  it("does not disable driving or playback when sweep speed changes", () => {
    const screen = new BaseOscillatorScreenModel(new ResonancePreferencesModel());
    try {
      screen.startSweep();
      screen.resonanceModel.timer.timeSpeedProperty.value = TimeSpeed.SLOW;
      expect(screen.isPlayingProperty.value).toBe(true);
      expect(screen.resonanceModel.drivingEnabledProperty.value).toBe(true);
      screen.isPlayingProperty.value = false;
      expect(screen.sweepController.isSweeping).toBe(true);
      expect(screen.resonanceModel.drivingEnabledProperty.value).toBe(true);
      screen.isPlayingProperty.value = true;
      expect(screen.sweepController.isSweeping).toBe(true);
    } finally {
      screen.stopSweep();
    }
  });
});

describe("BaseOscillatorScreenModel reset", () => {
  it.each([ResonatorConfigMode.SAME_MASS, ResonatorConfigMode.CUSTOM])(
    "restores constructor defaults after editing in %s mode",
    (mode) => {
      const model = new BaseOscillatorScreenModel(new ResonancePreferencesModel());
      const initialMass = model.getMass(0);
      const initialSpringConstant = model.getSpringConstant(0);
      model.resonatorConfigProperty.value = mode;
      model.resonatorCountProperty.value = 3;
      model.selectedResonatorIndexProperty.value = 2;
      model.resonanceModel.massProperty.value = 4;
      model.resonanceModel.springConstantProperty.value = 150;
      model.step(0.016);

      model.reset();

      expect(model.resonatorConfigProperty.value).toBe(ResonatorConfigMode.SAME_MASS);
      expect(model.resonatorCountProperty.value).toBe(1);
      expect(model.selectedResonatorIndexProperty.value).toBe(0);
      expect(model.getMass(0)).toBe(initialMass);
      expect(model.getSpringConstant(0)).toBe(initialSpringConstant);
      expect(model.resonanceModel.timer.timeProperty.value).toBe(0);

      model.resonatorCountProperty.value = 3;
      for (let i = 0; i < 3; i++) {
        expect(model.getMass(i)).toBe(initialMass);
        expect(model.getNaturalFrequencyHz(i)).toBeCloseTo(1 + (i / 2) * 4.5, 12);
      }
    },
  );
});

describe("presets on a single-oscillator screen", () => {
  const create = () => new BaseOscillatorScreenModel(new ResonancePreferencesModel(), { singleOscillatorMode: true });
  const describeState = ({ resonanceModel: r, presetProperty }: BaseOscillatorScreenModel) => ({
    preset: presetProperty.value?.nameKey,
    values: [r.massProperty, r.springConstantProperty, r.dampingProperty, r.positionProperty, r.velocityProperty].map(
      (property) => property.value,
    ),
    drive: [r.drivingAmplitudeProperty.value, r.drivingFrequencyProperty.value, r.drivingEnabledProperty.value],
  });

  it("applies the drive and releases the mass from a height that stays on screen", () => {
    const screen = create();
    for (const preset of ResonancePresets) {
      screen.presetProperty.value = preset;
      const r = screen.resonanceModel;
      expect(r.massProperty.value).toBe(preset.mass);
      expect(r.drivingFrequencyProperty.value).toBe(preset.drivingFrequency);
      expect(r.drivingAmplitudeProperty.value).toBe(preset.drivingAmplitude);
      expect(r.positionProperty.value).toBeGreaterThan(0.05);
      expect(r.positionProperty.value).toBeLessThan(0.3);
    }
  });

  it("becomes Custom once a control moves away from the preset", () => {
    const screen = create();
    screen.resonanceModel.drivingFrequencyProperty.value = 3;
    expect(screen.presetProperty.value).not.toBeNull();
    screen.resonanceModel.massProperty.value = 2;
    expect(screen.presetProperty.value).toBeNull();
    expect(screen.resonanceModel.massProperty.value).toBe(2);
  });

  it("returns to its opening state on reset, from another preset or the same one", () => {
    const screen = create();
    const opening = describeState(screen);
    screen.step(0.05);
    screen.reset();
    expect(describeState(screen)).toEqual(opening);
    screen.presetProperty.value = ResonancePresets[1] ?? null;
    screen.resonanceModel.drivingEnabledProperty.value = true;
    screen.reset();
    expect(describeState(screen)).toEqual(opening);
  });
});

describe("linked oscillators", () => {
  it.each(Object.values(ResonatorConfigMode))("stay inside the mass and spring ranges in %s mode", (mode) => {
    const { MASS_RANGE, SPRING_CONSTANT_RANGE } = ResonanceConstants;
    const screen = new BaseOscillatorScreenModel(new ResonancePreferencesModel());
    screen.resonatorConfigProperty.value = mode;
    screen.resonatorCountProperty.value = 10;
    for (const mass of [0.1, 1, 5]) {
      for (const springConstant of [10, 200, 1200]) {
        screen.resonanceModel.massProperty.value = mass;
        screen.resonanceModel.springConstantProperty.value = springConstant;
        for (let i = 0; i < 10; i++) {
          expect(screen.getMass(i)).toBeGreaterThanOrEqual(MASS_RANGE.min - 1e-9);
          expect(screen.getMass(i)).toBeLessThanOrEqual(MASS_RANGE.max + 1e-9);
          expect(screen.getSpringConstant(i)).toBeGreaterThanOrEqual(SPRING_CONSTANT_RANGE.min - 1e-9);
          expect(screen.getSpringConstant(i)).toBeLessThanOrEqual(SPRING_CONSTANT_RANGE.max + 1e-9);
        }
      }
    }
  });

  it("differ in frequency when mixed and share one in Same Frequency", () => {
    const screen = new BaseOscillatorScreenModel(new ResonancePreferencesModel());
    screen.resonatorCountProperty.value = 4;
    screen.resonatorConfigProperty.value = ResonatorConfigMode.MIXED;
    const mixed = [0, 1, 2, 3].map((i) => screen.getNaturalFrequencyHz(i));
    expect(mixed[3]).toBeGreaterThan(3 * (mixed[0] ?? 0));
    screen.resonatorConfigProperty.value = ResonatorConfigMode.SAME_FREQUENCY;
    const base = screen.getNaturalFrequencyHz(0);
    for (const i of [1, 2, 3]) {
      expect(screen.getNaturalFrequencyHz(i)).toBeCloseTo(base, 10);
      expect(screen.getMass(i)).toBeGreaterThan(screen.getMass(i - 1));
    }
  });
});
