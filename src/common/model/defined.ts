/**
 * A value that is present.
 *
 * Indexing under `noUncheckedIndexedAccess` is `T | undefined`. The solver work arrays are
 * sized to the state dimension before each stage, so a missing element is a programming
 * error, not a case to handle at the call site. Throws instead of a silent `!`.
 */

export function defined<T>(value: T | null | undefined): T {
  if (value === undefined || value === null) {
    throw new Error("Expected a value.");
  }
  return value;
}
