/** State vector shared by the oscillator model and the analytical solver. */

export type ResonanceState = [
  position: number,
  velocity: number,
  drivingPhase: number,
  driverEnergy: number,
  thermalEnergy: number,
  sumSquaredDisplacement: number,
  sumSquaredVelocity: number,
];

export function assertResonanceState(state: number[]): asserts state is ResonanceState {
  // A generic solver array can have empty slots even when its length is correct.
  const checkedSlots: readonly (number | undefined)[] = state;
  if (checkedSlots.length !== 7 || checkedSlots.includes(undefined)) {
    throw new RangeError("Expected seven oscillator state values");
  }
}
