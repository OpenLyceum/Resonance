import type { ReadOnlyProperty } from "scenerystack/axon";
import { StringManager } from "../../i18n/StringManager.js";

const commonStrings = StringManager.getInstance().getCommonStrings();
const preferenceStrings = StringManager.getInstance().getPreferences().simulation;

/**
 * Available ODE solver types
 */
export const SolverType = {
  RUNGE_KUTTA_4: "rk4",
  ADAPTIVE_RK45: "adaptiveRK45",
  ANALYTICAL: "analytical",
} as const;

export type SolverType = (typeof SolverType)[keyof typeof SolverType];

/**
 * Human-readable names for solver types (localized)
 * @unused Not referenced in production code; only used in tests.
 * @internal Exported for unit tests; not part of the application API.
 */
export const SolverTypeName: Record<SolverType, ReadOnlyProperty<string>> = {
  [SolverType.RUNGE_KUTTA_4]: commonStrings.solverRK4StringProperty,
  [SolverType.ADAPTIVE_RK45]: commonStrings.solverAdaptiveRK45StringProperty,
  [SolverType.ANALYTICAL]: commonStrings.solverAnalyticalStringProperty,
};

/**
 * Human-readable descriptions for solver types (localized)
 * @unused Not referenced in production code; only used in tests.
 * @internal Exported for unit tests; not part of the application API.
 */
export const SolverTypeDescription: Record<SolverType, ReadOnlyProperty<string>> = {
  [SolverType.RUNGE_KUTTA_4]: preferenceStrings.solverRK4DescriptionStringProperty,
  [SolverType.ADAPTIVE_RK45]: preferenceStrings.solverAdaptiveRK45DescriptionStringProperty,
  [SolverType.ANALYTICAL]: preferenceStrings.solverAnalyticalDescriptionStringProperty,
};
