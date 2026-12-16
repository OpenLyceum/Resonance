/** Keyboard shortcuts for the oscillator screens. Only multi-resonator panels have a spinner. */

import {
  BasicActionsKeyboardHelpSection,
  ComboBoxKeyboardHelpSection,
  MoveDraggableItemsKeyboardHelpSection,
  SliderControlsKeyboardHelpSection,
  SpinnerControlsKeyboardHelpSection,
  TimeControlsKeyboardHelpSection,
  TwoColumnKeyboardHelpContent,
} from "scenerystack/scenery-phet";
import ResonanceNamespace from "../../ResonanceNamespace.js";

export const COLUMN_SPACING = 20;
export const SECTION_SPACING = 15;

export class ResonanceKeyboardHelpContent extends TwoColumnKeyboardHelpContent {
  public constructor(options?: { singleOscillatorMode?: boolean }) {
    const left = [new SliderControlsKeyboardHelpSection(), new MoveDraggableItemsKeyboardHelpSection()];
    const right = [
      new BasicActionsKeyboardHelpSection({ withCheckboxContent: true }),
      new ComboBoxKeyboardHelpSection(),
    ];
    if (!options?.singleOscillatorMode) {
      left.push(new SpinnerControlsKeyboardHelpSection());
    }
    const timeColumn = options?.singleOscillatorMode ? left : right;
    timeColumn.push(new TimeControlsKeyboardHelpSection());
    super(left, right, {
      columnSpacing: COLUMN_SPACING,
      sectionSpacing: SECTION_SPACING,
    });
  }
}

ResonanceNamespace.register("ResonanceKeyboardHelpContent", ResonanceKeyboardHelpContent);
