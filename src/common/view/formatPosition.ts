/** Format drag-end model positions in the same centimetres as the rulers. */
import { toFixed, type Vector2 } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { StringManager } from "../../i18n/StringManager.js";

const strings = StringManager.getInstance();

export function formatCentimeters(meters: number): string {
  return StringUtils.fillIn(strings.getUnitStrings().cmPatternStringProperty, { value: toFixed(meters * 100, 1) });
}

export function formatPosition(position: Vector2): string {
  return StringUtils.fillIn(strings.getA11yStrings().common.positionPatternStringProperty, {
    x: formatCentimeters(position.x),
    y: formatCentimeters(position.y),
  });
}
