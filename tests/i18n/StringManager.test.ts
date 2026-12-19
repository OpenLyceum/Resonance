/**
 * Tests for StringManager - Internationalization string management
 *
 * Tests singleton pattern and string properties access.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { StringManager } from "../../src/i18n/StringManager.js";

describe("StringManager", () => {
  let stringManager: StringManager;

  beforeEach(() => {
    stringManager = StringManager.getInstance();
  });

  describe("singleton pattern", () => {
    it("should return the same instance on multiple getInstance calls", () => {
      const instance1 = StringManager.getInstance();
      const instance2 = StringManager.getInstance();
      expect(instance1).toBe(instance2);
    });

    it("should return the same instance stored from beforeEach", () => {
      const newInstance = StringManager.getInstance();
      expect(newInstance).toBe(stringManager);
    });
  });

  it("returns the same reactive properties on repeated calls", () => {
    expect(stringManager.getTitleStringProperty()).toBe(stringManager.getTitleStringProperty());
    expect(stringManager.getControlStrings()).toBe(stringManager.getControlStrings());
    expect(stringManager.getA11yStrings()).toBe(stringManager.getA11yStrings());
  });

  it("provides the title and all four screen names", () => {
    expect(stringManager.getTitleStringProperty().value.length).toBeGreaterThan(0);
    const names = stringManager.getScreenNames();
    expect(names.singleOscillatorStringProperty.value.length).toBeGreaterThan(0);
    expect(names.multipleOscillatorsStringProperty.value.length).toBeGreaterThan(0);
    expect(names.phaseAnalysisStringProperty.value.length).toBeGreaterThan(0);
    expect(names.chladniPatternsStringProperty.value.length).toBeGreaterThan(0);
  });

  it("exposes each screen's summary and current details through its own getter", () => {
    const a11y = stringManager.getA11yStrings();
    const screens = {
      singleOscillator: stringManager.getSingleOscillatorA11yStrings(),
      multipleOscillators: stringManager.getMultipleOscillatorsA11yStrings(),
      phaseAnalysis: stringManager.getPhaseAnalysisA11yStrings(),
      chladniPatterns: stringManager.getChladniPatternsA11yStrings(),
    };
    for (const key of Object.keys(screens) as (keyof typeof screens)[]) {
      const screen = screens[key];
      expect(screen).toBe(a11y[key]);
      expect(screen.screenSummary.playAreaStringProperty.value.length).toBeGreaterThan(0);
      expect(screen.screenSummary.controlAreaStringProperty.value.length).toBeGreaterThan(0);
      expect(screen.screenSummary.interactionHintStringProperty.value.length).toBeGreaterThan(0);
      expect(screen.currentDetailsStringProperty.value).toContain("{{frequency}}");
    }
  });

  it("provides Chladni material, keyboard help and accessible control labels", () => {
    expect(stringManager.getChladniStrings().copperStringProperty.value.length).toBeGreaterThan(0);
    expect(stringManager.getKeyboardHelpStrings().adjustFrequencyStringProperty.value.length).toBeGreaterThan(0);
    expect(
      stringManager.getChladniPatternsA11yStrings().controls.materialLabelStringProperty.value.length,
    ).toBeGreaterThan(0);
  });

  describe("controls", () => {
    it("should expose accessible control names and help", () => {
      const panel = stringManager.getA11yStrings().common.controls.resonatorPanel;
      expect(panel.massControlLabelStringProperty).toBeDefined();
      expect(panel.springConstantControlLabelStringProperty).toBeDefined();
      expect(panel.dampingControlLabelStringProperty).toBeDefined();
      expect(panel.configDescriptionStringProperty).toBeDefined();
      expect(panel.presetLabelStringProperty).toBeDefined();
    });

    it("should have resonator config labels", () => {
      const controls = stringManager.getControlStrings();
      expect(controls.resonatorConfigStringProperty).toBeDefined();
      expect(controls.sameMassStringProperty).toBeDefined();
      expect(controls.sameSpringConstantStringProperty).toBeDefined();
      expect(controls.mixedStringProperty).toBeDefined();
      expect(controls.sameFrequencyStringProperty).toBeDefined();
      expect(controls.customStringProperty).toBeDefined();
    });

    it("should have frequency and amplitude labels", () => {
      const controls = stringManager.getControlStrings();
      expect(controls.frequencyStringProperty).toBeDefined();
      expect(controls.amplitudeStringProperty).toBeDefined();
    });

    it("should have resonator labels", () => {
      const controls = stringManager.getControlStrings();
      expect(controls.resonatorsStringProperty).toBeDefined();
      expect(controls.resonatorStringProperty).toBeDefined();
    });

    it("should have simple labels for mass and spring constant", () => {
      const controls = stringManager.getControlStrings();
      expect(controls.massSimpleStringProperty).toBeDefined();
      expect(controls.springConstantSimpleStringProperty).toBeDefined();
    });

    it("should have damping, gravity, and ruler labels", () => {
      const controls = stringManager.getControlStrings();
      expect(controls.dampingStringProperty).toBeDefined();
      expect(controls.gravityStringProperty).toBeDefined();
      expect(controls.rulerStringProperty).toBeDefined();
    });

    it("should have speed control and other labels", () => {
      const controls = stringManager.getControlStrings();
      expect(controls.slowStringProperty).toBeDefined();
      expect(controls.normalStringProperty).toBeDefined();
      expect(controls.frequencyEqualsStringProperty).toBeDefined();
    });
  });

  describe("preferences", () => {
    it("should have renderer and modal control labels", () => {
      const sim = stringManager.getPreferences().simulation;
      expect(sim.rendererStringProperty).toBeDefined();
      expect(sim.rendererCanvasStringProperty).toBeDefined();
      expect(sim.rendererWebGLStringProperty).toBeDefined();
      expect(sim.showModalControlsStringProperty).toBeDefined();
    });

    it("should have solver method labels", () => {
      const sim = stringManager.getPreferences().simulation;
      expect(sim.solverMethodStringProperty).toBeDefined();
      expect(sim.solverDescriptionStringProperty).toBeDefined();
      expect(sim.solverRK4StringProperty).toBeDefined();
      expect(sim.solverRK4DescriptionStringProperty).toBeDefined();
      expect(sim.solverAdaptiveRK45StringProperty).toBeDefined();
      expect(sim.solverAdaptiveRK45DescriptionStringProperty).toBeDefined();
    });
  });

  describe("presets", () => {
    it("should have all preset name string properties", () => {
      const presets = stringManager.getPresetStrings();
      expect(presets.lightAndBouncyStringProperty).toBeDefined();
      expect(presets.heavyAndSlowStringProperty).toBeDefined();
      expect(presets.underdampedStringProperty).toBeDefined();
      expect(presets.criticallyDampedStringProperty).toBeDefined();
      expect(presets.overdampedStringProperty).toBeDefined();
      expect(presets.resonanceDemoStringProperty).toBeDefined();
    });

    it("should have non-empty preset names", () => {
      const presets = stringManager.getPresetStrings();
      expect(presets.lightAndBouncyStringProperty.value.length).toBeGreaterThan(0);
      expect(presets.resonanceDemoStringProperty.value.length).toBeGreaterThan(0);
    });
  });

  describe("common", () => {
    it("should have common solver name string properties", () => {
      const common = stringManager.getCommonStrings();
      expect(common.solverRK4StringProperty).toBeDefined();
      expect(common.solverAdaptiveRK45StringProperty).toBeDefined();
    });
  });

  describe("units", () => {
    it("should have all unit label string properties", () => {
      const units = stringManager.getUnitStrings();
      expect(units.hertzPatternStringProperty).toBeDefined();
      expect(units.cmPatternStringProperty).toBeDefined();
      expect(units.kgPatternStringProperty).toBeDefined();
      expect(units.newtonPerMeterPatternStringProperty).toBeDefined();
      expect(units.dampingUnitsPatternStringProperty).toBeDefined();
      expect(units.cmStringProperty).toBeDefined();
    });

    it("should have pattern strings containing placeholder", () => {
      const units = stringManager.getUnitStrings();
      expect(units.hertzPatternStringProperty.value).toContain("{{value}}");
      expect(units.cmPatternStringProperty.value).toContain("{{value}}");
      expect(units.kgPatternStringProperty.value).toContain("{{value}}");
    });
  });

  describe("graph controls", () => {
    it("distinguishes the two graph axis selectors", () => {
      const controls = stringManager.getA11yStrings().common.controls;
      expect(controls.horizontalAxisStringProperty.value).not.toBe(controls.verticalAxisStringProperty.value);
    });
  });
});
