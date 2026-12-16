/**
 * MaterialSection.ts
 *
 * Control panel section for material selection in the Chladni plate visualization.
 */

import { type Node, Text, VBox } from "scenerystack/scenery";
import type { ComboBoxItem } from "scenerystack/sun";
import { ComboBox } from "scenerystack/sun";
import { StringManager } from "../../../i18n/StringManager.js";
import ResonanceColors from "../../../ResonanceColors.js";
import ResonanceConstants from "../../../ResonanceConstants.js";
import type { ChladniModel } from "../../model/ChladniModel.js";
import { MATERIALS, type MaterialType } from "../../model/Material.js";
import { getMaterialStringProperty } from "../MaterialStrings.js";

const resonanceStrings = StringManager.getInstance().getAllStringProperties().resonance;
const a11yStrings = StringManager.getInstance().getA11yStrings();

export class MaterialSection extends VBox {
  public constructor(model: ChladniModel, comboBoxListParent: Node) {
    // Create label
    const materialLabel = new Text(resonanceStrings.chladni.materialStringProperty, {
      font: ResonanceConstants.LABEL_FONT,
      fill: ResonanceColors.textProperty,
    });

    // Create combo box items
    const materialComboBoxItems: ComboBoxItem<MaterialType>[] = MATERIALS.map((material) => ({
      value: material,
      createNode: () => {
        return new Text(getMaterialStringProperty(material), {
          font: ResonanceConstants.CONTROL_FONT,
        });
      },
    }));

    // Create combo box
    const materialComboBox = new ComboBox(model.materialProperty, materialComboBoxItems, comboBoxListParent, {
      xMargin: ResonanceConstants.COMBO_BOX_X_MARGIN,
      yMargin: ResonanceConstants.COMBO_BOX_Y_MARGIN,
      cornerRadius: ResonanceConstants.COMBO_BOX_CORNER_RADIUS,
      // Accessibility
      accessibleName: a11yStrings.chladni.controls.materialLabelStringProperty,
      accessibleHelpText: a11yStrings.chladni.controls.materialDescriptionStringProperty,
    });

    super({
      children: [materialLabel, materialComboBox],
      spacing: ResonanceConstants.COMBO_BOX_SPACING,
      align: "left",
    });
  }
}
