/**
 * MultipleOscillatorsScreenView is the view for the Multiple Oscillators screen.
 * It extends BaseOscillatorScreenView and hides the trace functionality
 * (trace is not useful with multiple resonators).
 */

import { type EmptySelfOptions, optionize, type StrictOmit } from "scenerystack/phet-core";
import {
  BaseOscillatorScreenView,
  type BaseOscillatorScreenViewOptions,
} from "../../common/view/BaseOscillatorScreenView.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { MultipleOscillatorsModel } from "../model/MultipleOscillatorsModel.js";

export type MultipleOscillatorsScreenViewOptions = StrictOmit<BaseOscillatorScreenViewOptions, "showTrace">;

export class MultipleOscillatorsScreenView extends BaseOscillatorScreenView {
  public constructor(model: MultipleOscillatorsModel, providedOptions?: MultipleOscillatorsScreenViewOptions) {
    const options = optionize<
      MultipleOscillatorsScreenViewOptions,
      EmptySelfOptions,
      BaseOscillatorScreenViewOptions
    >()({ showTrace: false }, providedOptions);
    super(model, StringManager.getInstance().getMultipleOscillatorsA11yStrings(), options);
  }
}
