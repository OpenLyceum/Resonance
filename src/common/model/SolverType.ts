import type { ReadOnlyProperty } from "scenerystack/axon";
import { StringManager } from "../../i18n/StringManager.js";

const resonanceStrings = StringManager.getInstance().getAllStringProperties().resonance;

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
  [SolverType.RUNGE_KUTTA_4]: resonanceStrings.common.solverRK4StringProperty,
  [SolverType.ADAPTIVE_RK45]: resonanceStrings.common.solverAdaptiveRK45StringProperty,
  [SolverType.ANALYTICAL]: resonanceStrings.common.solverAnalyticalStringProperty,
};

/**
 * Human-readable descriptions for solver types (localized)
 * @unused Not referenced in production code; only used in tests.
 * @internal Exported for unit tests; not part of the application API.
 */
export const SolverTypeDescription: Record<SolverType, ReadOnlyProperty<string>> = {
  [SolverType.RUNGE_KUTTA_4]: resonanceStrings.preferences.simulation.solverRK4DescriptionStringProperty,
  [SolverType.ADAPTIVE_RK45]: resonanceStrings.preferences.simulation.solverAdaptiveRK45DescriptionStringProperty,
  [SolverType.ANALYTICAL]: resonanceStrings.preferences.simulation.solverAnalyticalDescriptionStringProperty,
};
