/** Keyboard shortcuts for the oscillator screens. Only multi-resonator panels have a spinner. */

import { optionize } from "scenerystack/phet-core";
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

type SelfOptions = {
  /** Single-resonator screens have no resonator spinner, so the spinner section is left out. */
  singleOscillatorMode?: boolean;
};

export type ResonanceKeyboardHelpContentOptions = SelfOptions;

export class ResonanceKeyboardHelpContent extends TwoColumnKeyboardHelpContent {
  public constructor(providedOptions?: ResonanceKeyboardHelpContentOptions) {
    const { singleOscillatorMode } = optionize<ResonanceKeyboardHelpContentOptions, SelfOptions>()(
      { singleOscillatorMode: false },
      providedOptions,
    );
    const left = [new SliderControlsKeyboardHelpSection(), new MoveDraggableItemsKeyboardHelpSection()];
    const right = [
      new BasicActionsKeyboardHelpSection({ withCheckboxContent: true }),
      new ComboBoxKeyboardHelpSection(),
    ];
    if (!singleOscillatorMode) {
      left.push(new SpinnerControlsKeyboardHelpSection());
    }
    const timeColumn = singleOscillatorMode ? left : right;
    timeColumn.push(new TimeControlsKeyboardHelpSection());
    super(left, right, {
      columnSpacing: COLUMN_SPACING,
      sectionSpacing: SECTION_SPACING,
    });
  }
}

ResonanceNamespace.register("ResonanceKeyboardHelpContent", ResonanceKeyboardHelpContent);
