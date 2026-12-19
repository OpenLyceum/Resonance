/**
 * MultipleOscillatorsScreenView is the view for the Multiple Oscillators screen.
 * It extends BaseOscillatorScreenView and hides the trace functionality
 * (trace is not useful with multiple resonators).
 */

import {
  BaseOscillatorScreenView,
  type BaseOscillatorScreenViewOptions,
} from "../../common/view/BaseOscillatorScreenView.js";
import type { OscillatorControlPanelOptions } from "../../common/view/OscillatorControlPanel.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { MultipleOscillatorsModel } from "../model/MultipleOscillatorsModel.js";

export class MultipleOscillatorsScreenView extends BaseOscillatorScreenView {
  public constructor(model: MultipleOscillatorsModel, providedOptions?: BaseOscillatorScreenViewOptions) {
    super(model, StringManager.getInstance().getMultipleOscillatorsA11yStrings(), providedOptions);
  }

  protected override getControlPanelOptions(): Partial<OscillatorControlPanelOptions> {
    return { showTrace: false };
  }
}
