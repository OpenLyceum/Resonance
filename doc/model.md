# Resonance — Model

This document describes the physics behind the simulation for educators. Developers should read
[implementation-notes.md](./implementation-notes.md) for the architecture.

## Overview

Resonance explores **driven, damped harmonic oscillators** and **Chladni plate patterns** across
four screens:

| Screen | Focus |
|---|---|
| **Single Oscillator** | One mass–spring–damper; resonance, damping regimes, presets, force vectors |
| **Multiple Oscillators** | 1–10 mass–spring systems on one shared driver plate |
| **Phase Analysis** | Phase lag, phase-space and time-series graphs |
| **Chladni Patterns** | A vibrating square or rectangular plate; grains collect on nodal lines |

Students change mass, spring constant, damping and the drive, watch the amplitude grow near the
natural frequency, sweep the drive frequency through resonance, and read energies, phase and
quality factor. The first three screens share one oscillator model; Chladni uses a separate
modal-superposition model with a particle walk.

## Coordinate convention

Displacement x is measured **upward** from the position where the spring is at its natural
length (20 cm above the driver plate). With gravity off this is also the equilibrium position;
with gravity on, the equilibrium sags to x = −mg/k.

## Driven oscillator (screens 1–3)

### Setup

A motor moves a **driver plate** vertically; a spring connects the plate to a mass above it.
Driving is **displacement-based**: the plate moves as y_plate = A·sin(ωt), and the spring pulls on
the mass through its extension x − y_plate. There is no separate force amplitude.

### Equation of motion

m·a = −k·(x − y_plate) − b·v − m·g = −k·x − b·v − m·g + k·A·sin(ωt)

| Force | Expression |
|---|---|
| Spring | −k·(x − y_plate) |
| Damping | −b·v |
| Gravity | −m·g (off by default; the checkbox turns on lunar g = 1.62 m/s²) |
| Effective drive | k·A·sin(ωt) |

The drive is integrated through its **phase** (dφ/dt = ω) rather than through t, so changing the
frequency mid-run does not make the plate jump.

### Key quantities

| Quantity | Formula |
|---|---|
| Natural angular frequency | ω₀ = √(k/m) |
| Natural frequency | f₀ = ω₀/(2π) |
| Damping ratio | ζ = b / (2√(mk)) |
| Quality factor | Q = √(mk) / b |

**Resonance:** the steady-state amplitude peaks near f₀; for a damped system the displacement peak
sits at f_peak = f₀·√(1 − 2ζ²) when ζ < 1/√2.

**Phase lag φ** of the mass behind the plate: ≈ 0 well below resonance, π/2 at f₀, ≈ π well above.

### Energy

- KE = ½·m·v²
- Spring PE = ½·k·x²
- Gravitational PE = m·g·x (added to the total when gravity is on)
- Driver work ∫F_drive·v dt and thermal energy ∫b·v² dt are integrated alongside the motion, so a
  driven run shows input power balancing dissipation in steady state.

The spring energy and spring force use the displacement x, not the spring's full extension x − y_plate.
The plate's share appears separately as the applied force k·y_plate and the driver's work, so the
books balance, but while the driver is on ½·k·x² is not the energy actually stored in the spring.

Panels also show closed-form steady-state amplitude and phase, RMS displacement and velocity, and
bandwidth/Q, computed from the formulas above rather than from the trajectory.

### Parameter ranges

| Parameter | Range | Default |
|---|---|---|
| Mass m | 0.1 – 5.0 kg | 1 kg |
| Spring constant k | 10 – 1200 N/m | 4π² ≈ 39.5 N/m |
| Damping b | 0 – 5 N·s/m | 1.0 N·s/m |
| Driving amplitude A | 0 – 2 cm | 0.5 cm |
| Driving frequency f | 0 – 6 Hz | 1.0 Hz |
| Gravity | off / 1.62 m/s² | off |

The driver starts switched off. Single Oscillator opens (and resets) with the "Light and Bouncy" preset.
The other two oscillator screens open in "Same mass" mode, which sets m = 1 kg and k = 4π² N/m so that
f₀ = 1.0 Hz; with the default b this gives ζ ≈ 0.08. (`ResonanceModel` on its own defaults to
m = 2.53 kg, k = 100 N/m, also f₀ ≈ 1.0 Hz; the unit tests use those values.)

### Multiple oscillators

All oscillators share the driver (amplitude, frequency, on/off), the damping b and gravity; each
has its own m and k. Oscillator 1 uses the m and k set on the panel. The configuration mode decides
the rest, spreading oscillators 2…N evenly:

| Mode | Oscillator 1 when the mode is chosen | Others |
|---|---|---|
| Same mass | m = 1 kg, k = (2π·1 Hz)² ≈ 39.5 N/m | same m; k rises so that f₀ runs from 1 Hz up to 5.5 Hz |
| Same spring constant | m = 5 kg, k ≈ 197 N/m (f₀ = 1 Hz) | same k; m falls so that f₀ runs up to 5.5 Hz |
| Mixed | keeps the current m, k | m falls and k rises by the same ratio, so f₀ rises by it too, up to 5.5 Hz |
| Same frequency | keeps the current m, k | m and k rise together, up to N times oscillator 1's: identical f₀ |
| Custom | keeps the current m, k | each oscillator edited individually |

No oscillator leaves the slider ranges (0.1–5 kg, 10–1200 N/m). When oscillator 1 is heavy or stiff the
others therefore reach a lower top frequency or a smaller multiple.

### Presets (Single Oscillator)

Six presets in `ResonancePresets.ts` set m, k, b and the drive's amplitude and frequency, and release the
mass 15 cm above its rest position. The driver stays as it was. Changing m, k or b afterwards turns the
menu to "Custom".

| Preset | m | k | b (N·s/m) | Drive | Notes |
|---|---|---|---|---|---|
| Light and Bouncy | 0.5 kg | 50 N/m | 0.1 | 1 cm, 1.6 Hz | f₀ ≈ 1.59 Hz |
| Heavy and Slow | 5.0 kg | 10 N/m | 0.5 | 1.5 cm, 0.2 Hz | f₀ ≈ 0.23 Hz |
| Underdamped | 0.1 kg | 16 N/m | 0.5 | 1 cm, 2.0 Hz | ζ ≈ 0.2, f₀ ≈ 2.0 Hz |
| Critically Damped | 0.1 kg | 16 N/m | 2.5 | 1 cm, 2.0 Hz | ζ ≈ 0.99 |
| Overdamped | 0.1 kg | 16 N/m | 4.0 | 1 cm, 2.0 Hz | ζ ≈ 1.6 |
| Resonance Demo | 1.0 kg | 10 N/m | 0.3 | 1 cm, 0.503 Hz | drive = f₀ |

### Frequency sweep

The sweep resets f to 0 Hz and raises it to 6 Hz at 0.2/3 ≈ 0.067 Hz/s (about 90 s), scaled by
the playback speed (Normal 1×, Slow 0.1×). It pauses with the sim; on reaching 6 Hz it switches
the driver off and pauses.

### Numerical method

The default integrator is classical **RK4 with a fixed 1 ms step**; each frame (capped at 100 ms)
is split into 1 ms sub-steps. Preferences (or `?solverType=`) offer an **adaptive RK45** and an
**analytical** solver that evaluates the closed-form under-, critically- and overdamped solutions
and restarts the initial-value problem whenever a parameter changes.

## Chladni patterns (screen 4)

### Phenomenon

Sand on a vibrating plate is thrown off the antinodes and collects on the **nodal lines**,
revealing the plate's standing-wave patterns at resonant frequencies.

### Model

- Rectangular plate, default 32 cm × 32 cm; each side can be dragged down to 16 cm.
- The plate is driven at a user-placed excitation point (default the centre). Displacement is a
  damped modal sum over modes (m, n) = 0…16 with free-edge (cosine) shapes:

  ψ(x, y) ∝ | Σ cos(mπx′/a)·cos(nπy′/b)·cos(mπx/a)·cos(nπy/b) / (k² − k²ₘₙ + 2iγk) |

  where (x′, y′) is the excitation point, k_{m,n} = π√((m/a)² + (n/b)²) and γ = 0.02/√(ab).
- The drive frequency sets the wave number through a material dispersion constant C:
  k = √(f/C). Materials: copper 0.178, aluminium 0.246 (default), zinc 0.166, stainless steel
  0.238.
- Frequency range **50 – 4000 Hz** (default 500 Hz); the sweep runs at 66 Hz/s at Normal speed
  (6.6 Hz/s at Slow).
- **Grains:** 1000, 5000, 10 000 (default) or 25 000. Each step a grain takes a random step whose
  length is proportional to |ψ| at its position and to the square root of the time step, so grains wander out of moving regions and come to
  rest where ψ ≈ 0. Grains that leave the plate are clamped to the edge (default) or removed.
- **Resonance curve:** strength versus frequency is precomputed at 4 samples per Hz across the
  full range, filled in progressively in the background; optional sonification plays it.

## Simplifications and assumptions

- Linear spring, linear (viscous) damping, point masses, vertical 1D motion.
- Massless springs; the mass and the driver plate never collide.
- The drive is a prescribed plate displacement, so stiffer springs feel a stronger effective drive
  at the same A (as in a base-excited demonstration).
- Gravity is lunar (1.62 m/s²) rather than terrestrial, so the sag stays on screen.
- Chladni: a schematic modal model of a free-edged plate with an empirical dispersion constant, not
  a full Kirchhoff-plate or finite-element solution; the mode sum is truncated at m, n ≤ 16.
- Grain motion is a visualization algorithm (a biased random walk), not granular physics.

## References

- A. P. French, *Vibrations and Waves* (MIT Introductory Physics Series) — driven damped
  oscillators, resonance, Q.
- F. S. Crawford, *Waves* (Berkeley Physics Course, Vol. 3) — impedance and phase relations.
- E. F. F. Chladni, *Entdeckungen über die Theorie des Klanges* (1787) — the original nodal-line
  demonstrations.
