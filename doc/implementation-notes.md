# Resonance — Implementation Notes

Notes for maintainers. The physics is documented for educators in [model.md](./model.md).

## Architecture

Four screens. Single Oscillator, Multiple Oscillators and Phase Analysis are thin subclasses of a
shared oscillator stack; Chladni Patterns is a separate model/view stack.

```
src/ResonanceConstants.ts         oscillator ranges, layout, sweep rate, sub-step decimation
src/preferences/                  ResonancePreferencesModel, resonanceQueryParameters, RendererType
src/single-oscillator/            SingleOscillatorModel (singleOscillatorMode: true) + vector overlay
src/multiple-oscillators/         MultipleOscillatorsModel / ScreenView
src/phase-analysis/               PhaseAnalysisModel / ScreenView
src/common/model/
  ├─ BaseModel.ts                 owns a TimeModel (`timer`), dt cap, solver selection
  ├─ ResonanceModel.ts            one driven damped oscillator: state vector, forces, energies
  ├─ ResonanceAnalysis.ts         closed-form steady state, impedance, Q, bandwidth (`model.analysis`)
  ├─ resonanceFormulas.ts         the pure formulas behind ResonanceAnalysis
  ├─ BaseOscillatorScreenModel.ts 10 pre-built ResonanceModels, config modes, shared driver, sweep
  ├─ RungeKuttaSolver.ts, AdaptiveRK45Solver.ts, AnalyticalSolver.ts (all ODESolver)
  └─ FrequencySweepController.ts, ResonancePresets.ts, TraceDataModel.ts, MeasurementLineModel.ts
src/common/view/
  ├─ BaseOscillatorScreenView.ts  composes OscillatorDriverLinkage, OscillatorResonatorsNode,
  │                               OscillatorRulerNode, createOscillatorGraph,
  │                               addOscillatorContextResponses
  ├─ OscillatorControlPanel.ts    presets, parameter controls, config mode, sweep button
  └─ graph/                       ConfigurableGraph + PlottableProperty, axis labels, toolbar
src/chladni-patterns/
  ├─ model/ChladniModel.ts        owns PlateGeometry, ModalCalculator, ParticleManager,
  │                               PlaybackStateMachine, sweep, ResonanceCurveCalculator
  └─ view/ChladniScreenView.ts    composes ChladniResizeHandle, createChladniPlaybackControls,
                                  addChladniKeyboardControls, addChladniContextResponses;
                                  renderers/ holds the Canvas and WebGL particle renderers
```

`BaseOscillatorScreenModel.resonanceModel` (index 0) is the reference oscillator: the driver,
damping and gravity Properties of models 1–9 are linked one-way from it in
`syncSharedParameters()`. All ten models are created up front; `resonatorCountProperty` only
decides how many are stepped and drawn. Inactive models are not stepped but copy the driver phase
each frame so a newly shown mass joins in phase.

## Key design decisions

- **Displacement-driven forcing.** `ResonanceModel.getDerivatives` uses F_drive = k·A·sin(phase),
  not an independent force amplitude. Stiffer springs drive harder at the same plate displacement;
  the view's plate motion and the physics agree because both use `driverPositionProperty`.
- **Phase in the state vector.** The state is `[x, v, phase, driverEnergy, thermalEnergy, ∫x², ∫v²]`
  (`ResonanceState.ts` asserts its shape). Integrating phase rather than evaluating sin(ωt) keeps
  the plate continuous when the frequency slider moves, and lets the solvers integrate the energy
  and RMS accumulators with the same accuracy as x and v.
- **Screen defaults come from the config mode, not `ResonanceModel`.** The constructor and
  `reset()` of `BaseOscillatorScreenModel` call `updateResonatorParameters(true)`, which overwrites
  the model's 2.53 kg / 100 N/m with the mode's base values (1 kg and 4π² N/m for Same mass). Tests
  that construct a bare `ResonanceModel` see the former.
- **Config-mode updates are guarded.** Editing the reference m or k re-runs the distribution inside
  a `CircularUpdateGuard`, so writing the other models' m/k cannot re-enter the listener. The same
  guard pattern keeps cm displays and metre storage in sync.
- **Progressive Chladni curve.** `ResonanceCurveCalculator.ts` fills the 15 800-sample resonance
  curve in `requestAnimationFrame` chunks with a `computationVersion` guard, so a plate resize or
  material change abandons stale work. This is a background cache (an allowed exception recorded in
  AGENTS.md), never read by the particle step.
- **Mode-coefficient cache.** `ModalCalculator` precomputes the per-mode source terms and complex
  denominators once per wave number and skips modes whose source term is below
  `SOURCE_THRESHOLD`; `psi()` is then a cheap sum per grain. Keep this cache when touching the
  formula: 25 000 grains × up to 289 modes per frame is otherwise too slow.
- **Material names.** `Material.name` is an English identifier only; display text goes through
  `MaterialStrings.ts`.
- **Validated preferences.** `ResonancePreferencesModel.ts` validates values restored from
  `localStorage` against the `SolverType` / `RendererType` / boolean domains before they override
  the query-parameter defaults.
- **Constants split.** Oscillator values live in `src/ResonanceConstants.ts`; plate values in
  `src/chladni-patterns/model/ChladniConstants.ts`.

## Timing and solvers

| Solver | `?solverType=` | Notes |
|---|---|---|
| RK4 | `rk4` (default) | fixed 1 ms step, frame split into sub-steps |
| Adaptive RK45 | `adaptiveRK45` | embedded error estimate, safety factor 0.9 |
| Analytical | `analytical` | closed form per damping regime; restarts on parameter change |

`BaseModel` and `ChladniModel` each own a template `TimeModel` with Normal (1×) and Slow (0.1×)
speeds; `ChladniModel` hands its `isPlayingProperty` to `PlaybackStateMachine`. `BaseModel` caps a
frame at 100 ms. RK4 sub-step callbacks, decimated by `SUB_STEP_DECIMATION` = 4 (one sample per
4 ms), feed the Phase Analysis graphs so orbits stay smooth at any frame rate.

## Query parameters

| Parameter | Values | Default |
|---|---|---|
| `solverType` | `rk4`, `adaptiveRK45`, `analytical` | `rk4` |
| `rendererType` | `canvas`, `webgl` (Chladni grains) | `canvas` |
| `showModalControls` | boolean | `false` |

All three are public and also settable in Preferences, which persists them.

## Accessibility

- The oscillator screens share `OscillatorScreenSummaryContent`; Chladni uses
  `ChladniScreenSummaryContent`. Both set an explicit `pdomOrder` and derive live details from the
  model. Strings sit under `a11y.<screenKey>` in each locale; oscillator controls read shared text
  from `getA11yStrings().common`.
- **Chladni hotkeys** live in `ChladniHotkeyData.ts`, shared by the screen-level
  `KeyboardListener` in `addChladniKeyboardControls.ts` and `ChladniKeyboardHelpContent`: Space
  play/pause, arrows adjust frequency (Shift for large steps), R reset, Escape stop the sweep.
  Space and arrows are ignored while a PDOM control has focus, since that control owns them.
- The oscillator screens have no screen-level hotkeys; `ResonanceKeyboardHelpContent` documents
  drag and slider input only.
- `ExcitationMarkerNode` derives its keyboard-drag bounds from the current plate size, so the
  marker stays on a resized plate.

## Testing

- `tests/common/model/` — `ResonanceModel` (f₀, ζ, energies, state-vector checks),
  `resonanceFormulas`, `ODESolvers` (RK4 / RK45 agreement), `AnalyticalSolver`,
  `BaseOscillatorScreenModel` (config-mode distribution), `FrequencySweepController`,
  `ResonatorConfigMode`, `SolverType`.
- `tests/transport-regressions.test.ts` — paused Chladni Step moves grains without starting
  playback; zero damping gives zero bandwidth.
- `tests/memory-leak.test.ts` — disposal of `OscillatorControlPanel` (single and multiple),
  `ConfigurableGraph`, `GraphControlsPanel`, `GraphInteractionHandler`, `GraphAxisLabels`,
  `ChladniVisualizationNode`, `CanvasParticleRenderer`, `OscillatorVectorNode`.
- `tests/browser/webgl-renderer.spec.ts` — runs the WebGL grain renderer in Chromium and bounds
  buffer swaps and heap growth; it needs a GPU-capable browser, so it is not in `npm test`.
- `npm run test:coverage` is a sim-specific script (Vitest + v8 coverage).

## Known gaps

- "Mixed" and "Same frequency" configuration modes compute identical distributions.
- Same spring constant mode sets oscillator 1 to ≈ 5.07 kg, slightly above `MASS_RANGE` (5 kg).
