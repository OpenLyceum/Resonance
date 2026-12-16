/**
 * SingleOscillatorScreen is the first screen of the simulation.
 * It demonstrates a single driven, damped harmonic oscillator.
 */

import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { Screen, type ScreenOptions } from "scenerystack/sim";
import { createSingleOscillatorIcon } from "../common/ResonanceScreenIcons.js";
import { ResonanceKeyboardHelpContent } from "../common/view/ResonanceKeyboardHelpContent.js";
import { StringManager } from "../i18n/StringManager.js";
import type { ResonancePreferencesModel } from "../preferences/ResonancePreferencesModel.js";
import ResonanceColors from "../ResonanceColors.js";
import { SingleOscillatorModel } from "./model/SingleOscillatorModel.js";
import { SingleOscillatorScreenView } from "./view/SingleOscillatorScreenView.js";

const resonanceStrings = StringManager.getInstance().getAllStringProperties().resonance;

export class SingleOscillatorScreen extends Screen<SingleOscillatorModel, SingleOscillatorScreenView> {
  public constructor(preferencesModel: ResonancePreferencesModel, options: ScreenOptions) {
    super(
      () => new SingleOscillatorModel(preferencesModel),
      (model: SingleOscillatorModel) => new SingleOscillatorScreenView(model),
      optionize<ScreenOptions, EmptySelfOptions, ScreenOptions>()(
        {
          name: resonanceStrings.screens.singleOscillatorStringProperty,
          backgroundColorProperty: ResonanceColors.backgroundProperty,
          createKeyboardHelpNode: () => new ResonanceKeyboardHelpContent({ singleOscillatorMode: true }),
          homeScreenIcon: createSingleOscillatorIcon(),
          navigationBarIcon: createSingleOscillatorIcon(),
        },
        options,
      ),
    );
  }
}
