/**
 * Screen-wide keyboard shortcuts for the Chladni screen. Bindings live in ChladniHotkeyData
 * (shared with the keyboard-help dialog):
 * - Space: toggle play/pause
 * - Left/Right arrows: adjust frequency by 10 Hz (Shift: 100 Hz)
 * - Up/Down arrows: adjust frequency by 100 Hz (Shift: 500 Hz)
 * - R: reset all
 * - Escape: stop a running sweep
 *
 * The listener is global but targets the screen view, so scenery only enables it while that
 * screen is displayed. Space and the arrow keys are skipped while a PDOM control has focus,
 * because the focused control (button, slider, draggable) owns those keys.
 */

import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { getPDOMFocusedNode, HotkeyData, KeyboardListener, type OneKeyStroke } from "scenerystack/scenery";
import type { ScreenView } from "scenerystack/sim";
import type { ScreenResponseNode } from "../../common/view/ScreenResponseNode.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { ChladniModel } from "../model/ChladniModel.js";
import { ChladniHotkeyData } from "./ChladniHotkeyData.js";

const a11yStrings = StringManager.getInstance().getChladniPatternsA11yStrings();

// Keyboard frequency adjustment increments (Hz)
const FREQUENCY_STEP_SMALL = 10;
const FREQUENCY_STEP_MEDIUM = 100;
const FREQUENCY_STEP_LARGE = 500;

const SHIFT_PREFIX = "shift+";

/**
 * @param view - the screen view that scopes the listener
 * @param model - the Chladni model the shortcuts act on
 * @param resetAll - the same action as the Reset All button
 * @param responses - announces keyboard frequency changes
 */
export function addChladniKeyboardControls(
  view: ScreenView,
  model: ChladniModel,
  resetAll: () => void,
  responses: ScreenResponseNode,
): void {
  const announceFrequency = responses.createResponse("object");

  // Clamp the frequency change to the valid range, and announce keyboard adjustments
  // without reading every step of an automatic sweep.
  const adjustFrequency = (delta: number): void => {
    const currentFrequency = model.frequencyProperty.value;
    model.frequencyProperty.value = model.frequencyRange.constrainValue(currentFrequency + delta);

    if (model.frequencyProperty.value !== currentFrequency) {
      announceFrequency(
        StringUtils.fillIn(a11yStrings.frequencyChangedAlertStringProperty, {
          frequency: toFixed(model.frequencyProperty.value, 0),
        }),
      );
    }
  };

  const handleArrowKey = (keysPressed: OneKeyStroke): void => {
    if (model.isSweepActiveProperty.value) {
      return;
    }
    const shiftPressed = keysPressed.startsWith(SHIFT_PREFIX);
    const key = shiftPressed ? keysPressed.slice(SHIFT_PREFIX.length) : keysPressed;
    const horizontalStep = shiftPressed ? FREQUENCY_STEP_MEDIUM : FREQUENCY_STEP_SMALL;
    const verticalStep = shiftPressed ? FREQUENCY_STEP_LARGE : FREQUENCY_STEP_MEDIUM;

    if (key === "arrowLeft") {
      adjustFrequency(-horizontalStep);
    } else if (key === "arrowRight") {
      adjustFrequency(horizontalStep);
    } else if (key === "arrowDown") {
      adjustFrequency(-verticalStep);
    } else if (key === "arrowUp") {
      adjustFrequency(verticalStep);
    }
  };

  KeyboardListener.createGlobal(view, {
    keyStringProperties: HotkeyData.combineKeyStringProperties([
      ChladniHotkeyData.PLAY_PAUSE,
      ChladniHotkeyData.ADJUST_FREQUENCY,
      ChladniHotkeyData.ADJUST_FREQUENCY_LARGE,
      ChladniHotkeyData.RESET,
      ChladniHotkeyData.STOP_SWEEP,
    ]),
    fireOnHold: true,
    fire: (_event, keysPressed) => {
      const focusOwnsKey = getPDOMFocusedNode() !== null;

      if (ChladniHotkeyData.PLAY_PAUSE.hasKeyStroke(keysPressed)) {
        if (!focusOwnsKey) {
          model.isPlayingProperty.value = !model.isPlayingProperty.value;
        }
      } else if (
        ChladniHotkeyData.ADJUST_FREQUENCY.hasKeyStroke(keysPressed) ||
        ChladniHotkeyData.ADJUST_FREQUENCY_LARGE.hasKeyStroke(keysPressed)
      ) {
        if (!focusOwnsKey) {
          handleArrowKey(keysPressed);
        }
      } else if (ChladniHotkeyData.RESET.hasKeyStroke(keysPressed)) {
        resetAll();
      } else if (ChladniHotkeyData.STOP_SWEEP.hasKeyStroke(keysPressed) && model.isSweepingProperty.value) {
        model.stopSweep();
      }
    },
  });
}
