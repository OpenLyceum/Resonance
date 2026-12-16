/**
 * ChladniKeyboardHelpContent.ts
 *
 * Keyboard shortcuts help content for the Chladni Patterns screen. The screen
 * shortcuts come from ChladniHotkeyData, the same bindings ChladniScreenView's
 * KeyboardListener uses.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import {
  BasicActionsKeyboardHelpSection,
  ComboBoxKeyboardHelpSection,
  KeyboardHelpIconFactory,
  KeyboardHelpSection,
  KeyboardHelpSectionRow,
  MoveDraggableItemsKeyboardHelpSection,
  SliderControlsKeyboardHelpSection,
  SpinnerControlsKeyboardHelpSection,
  TimeControlsKeyboardHelpSection,
  TwoColumnKeyboardHelpContent,
} from "scenerystack/scenery-phet";
import { COLUMN_SPACING, SECTION_SPACING } from "../../common/view/ResonanceKeyboardHelpContent.js";
import { StringManager } from "../../i18n/StringManager.js";
import ResonanceNamespace from "../../ResonanceNamespace.js";
import { ChladniHotkeyData } from "./ChladniHotkeyData.js";

const resonanceStrings = StringManager.getInstance().getAllStringProperties().resonance;

/**
 * Screen-level shortcuts: play/pause, frequency stepping, reset, stop sweep.
 */
class ChladniShortcutsKeyboardHelpSection extends KeyboardHelpSection {
  public constructor() {
    super(resonanceStrings.keyboardHelp.simulationControlsStringProperty, [
      KeyboardHelpSectionRow.fromHotkeyData(ChladniHotkeyData.PLAY_PAUSE),

      // The arrow bindings list eight strokes; summarize them with compact icons.
      KeyboardHelpSectionRow.fromHotkeyData(ChladniHotkeyData.ADJUST_FREQUENCY, {
        icon: KeyboardHelpIconFactory.arrowKeysRowIcon(),
      }),
      KeyboardHelpSectionRow.fromHotkeyData(ChladniHotkeyData.ADJUST_FREQUENCY_LARGE, {
        icon: KeyboardHelpIconFactory.shiftPlusIcon(KeyboardHelpIconFactory.arrowKeysRowIcon()),
      }),
      KeyboardHelpSectionRow.fromHotkeyData(ChladniHotkeyData.RESET),
      KeyboardHelpSectionRow.fromHotkeyData(ChladniHotkeyData.STOP_SWEEP),
    ]);
  }
}

export class ChladniKeyboardHelpContent extends TwoColumnKeyboardHelpContent {
  public constructor(showModalControlsProperty: TReadOnlyProperty<boolean>) {
    super(
      [
        new ChladniShortcutsKeyboardHelpSection(),
        new MoveDraggableItemsKeyboardHelpSection(),
        new SliderControlsKeyboardHelpSection(),
        new TimeControlsKeyboardHelpSection(),
      ],
      [
        new BasicActionsKeyboardHelpSection({ withCheckboxContent: true }),
        new ComboBoxKeyboardHelpSection(),
        new SpinnerControlsKeyboardHelpSection({ visibleProperty: showModalControlsProperty }),
      ],
      {
        columnSpacing: COLUMN_SPACING,
        sectionSpacing: SECTION_SPACING,
      },
    );
  }
}

ResonanceNamespace.register("ChladniKeyboardHelpContent", ChladniKeyboardHelpContent);
