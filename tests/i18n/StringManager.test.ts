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

  describe("getAllStringProperties", () => {
    it("should return the full nested string properties object", () => {
      const all = stringManager.getAllStringProperties();
      expect(all).toBeDefined();
      expect(all.resonance).toBeDefined();
    });

    it("should contain all major sections", () => {
      const all = stringManager.getAllStringProperties();
      expect(all.resonance.titleStringProperty).toBeDefined();
      expect(all.resonance.screens).toBeDefined();
      expect(all.resonance.controls).toBeDefined();
      expect(all.resonance.preferences).toBeDefined();
      expect(all.resonance.presets).toBeDefined();
      expect(all.resonance.units).toBeDefined();
      expect(all.resonance.common).toBeDefined();
    });
  });
});

describe("getAllStringProperties", () => {
  it("should return the string properties object", () => {
    const strings = StringManager.getInstance().getAllStringProperties();
    expect(strings).toBeDefined();
    expect(strings.resonance).toBeDefined();
  });

  it("should return the same object on multiple calls (cached)", () => {
    const strings1 = StringManager.getInstance().getAllStringProperties();
    const strings2 = StringManager.getInstance().getAllStringProperties();
    expect(strings1).toBe(strings2);
  });

  describe("title", () => {
    it("should have a valid title string property", () => {
      const strings = StringManager.getInstance().getAllStringProperties();
      expect(strings.resonance.titleStringProperty).toBeDefined();
      expect(typeof strings.resonance.titleStringProperty.value).toBe("string");
      expect(strings.resonance.titleStringProperty.value.length).toBeGreaterThan(0);
    });
  });

  describe("screens", () => {
    it("should have screen name string properties", () => {
      const strings = StringManager.getInstance().getAllStringProperties();
      expect(strings.resonance.screens.singleOscillatorStringProperty).toBeDefined();
      expect(strings.resonance.screens.singleOscillatorStringProperty.value.length).toBeGreaterThan(0);
    });
  });

  describe("controls", () => {
    it("should expose accessible control names and help", () => {
      const panel = StringManager.getInstance().getAllStringProperties().a11y.controls.resonatorPanel;
      expect(panel.massControlLabelStringProperty).toBeDefined();
      expect(panel.springConstantControlLabelStringProperty).toBeDefined();
      expect(panel.dampingControlLabelStringProperty).toBeDefined();
      expect(panel.configDescriptionStringProperty).toBeDefined();
      expect(panel.presetLabelStringProperty).toBeDefined();
    });

    it("should have resonator config labels", () => {
      const controls = StringManager.getInstance().getAllStringProperties().resonance.controls;
      expect(controls.resonatorConfigStringProperty).toBeDefined();
      expect(controls.sameMassStringProperty).toBeDefined();
      expect(controls.sameSpringConstantStringProperty).toBeDefined();
      expect(controls.mixedStringProperty).toBeDefined();
      expect(controls.sameFrequencyStringProperty).toBeDefined();
      expect(controls.customStringProperty).toBeDefined();
    });

    it("should have frequency and amplitude labels", () => {
      const controls = StringManager.getInstance().getAllStringProperties().resonance.controls;
      expect(controls.frequencyStringProperty).toBeDefined();
      expect(controls.amplitudeStringProperty).toBeDefined();
    });

    it("should have resonator labels", () => {
      const controls = StringManager.getInstance().getAllStringProperties().resonance.controls;
      expect(controls.resonatorsStringProperty).toBeDefined();
      expect(controls.resonatorStringProperty).toBeDefined();
    });

    it("should have simple labels for mass and spring constant", () => {
      const controls = StringManager.getInstance().getAllStringProperties().resonance.controls;
      expect(controls.massSimpleStringProperty).toBeDefined();
      expect(controls.springConstantSimpleStringProperty).toBeDefined();
    });

    it("should have damping, gravity, and ruler labels", () => {
      const controls = StringManager.getInstance().getAllStringProperties().resonance.controls;
      expect(controls.dampingStringProperty).toBeDefined();
      expect(controls.gravityStringProperty).toBeDefined();
      expect(controls.rulerStringProperty).toBeDefined();
    });

    it("should have speed control and other labels", () => {
      const controls = StringManager.getInstance().getAllStringProperties().resonance.controls;
      expect(controls.slowStringProperty).toBeDefined();
      expect(controls.normalStringProperty).toBeDefined();
      expect(controls.frequencyEqualsStringProperty).toBeDefined();
    });
  });

  describe("preferences", () => {
    it("should have renderer and modal control labels", () => {
      const sim = StringManager.getInstance().getAllStringProperties().resonance.preferences.simulation;
      expect(sim.rendererStringProperty).toBeDefined();
      expect(sim.rendererCanvasStringProperty).toBeDefined();
      expect(sim.rendererWebGLStringProperty).toBeDefined();
      expect(sim.showModalControlsStringProperty).toBeDefined();
    });

    it("should have solver method labels", () => {
      const sim = StringManager.getInstance().getAllStringProperties().resonance.preferences.simulation;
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
      const presets = StringManager.getInstance().getAllStringProperties().resonance.presets;
      expect(presets.lightAndBouncyStringProperty).toBeDefined();
      expect(presets.heavyAndSlowStringProperty).toBeDefined();
      expect(presets.underdampedStringProperty).toBeDefined();
      expect(presets.criticallyDampedStringProperty).toBeDefined();
      expect(presets.overdampedStringProperty).toBeDefined();
      expect(presets.resonanceDemoStringProperty).toBeDefined();
    });

    it("should have non-empty preset names", () => {
      const presets = StringManager.getInstance().getAllStringProperties().resonance.presets;
      expect(presets.lightAndBouncyStringProperty.value.length).toBeGreaterThan(0);
      expect(presets.resonanceDemoStringProperty.value.length).toBeGreaterThan(0);
    });
  });

  describe("common", () => {
    it("should have common solver name string properties", () => {
      const common = StringManager.getInstance().getAllStringProperties().resonance.common;
      expect(common.solverRK4StringProperty).toBeDefined();
      expect(common.solverAdaptiveRK45StringProperty).toBeDefined();
    });
  });

  describe("units", () => {
    it("should have all unit label string properties", () => {
      const units = StringManager.getInstance().getAllStringProperties().resonance.units;
      expect(units.hertzPatternStringProperty).toBeDefined();
      expect(units.cmPatternStringProperty).toBeDefined();
      expect(units.kgPatternStringProperty).toBeDefined();
      expect(units.newtonPerMeterPatternStringProperty).toBeDefined();
      expect(units.dampingUnitsPatternStringProperty).toBeDefined();
      expect(units.cmStringProperty).toBeDefined();
    });

    it("should have pattern strings containing placeholder", () => {
      const units = StringManager.getInstance().getAllStringProperties().resonance.units;
      expect(units.hertzPatternStringProperty.value).toContain("{{value}}");
      expect(units.cmPatternStringProperty.value).toContain("{{value}}");
      expect(units.kgPatternStringProperty.value).toContain("{{value}}");
    });
  });

  describe("graph controls", () => {
    it("distinguishes the two graph axis selectors", () => {
      const controls = StringManager.getInstance().getAllStringProperties().a11y.controls;
      expect(controls.horizontalAxisStringProperty.value).not.toBe(controls.verticalAxisStringProperty.value);
    });
  });
});
