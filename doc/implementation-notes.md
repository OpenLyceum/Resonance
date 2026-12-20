# Implementation Notes - Resonance

Developer-facing notes on the architecture. The physics itself is documented for educators in
[model.md](./model.md).

## Architecture Overview

Resonance is a four-screen SceneryStack simulation. The first three screens share oscillator
infrastructure; Chladni is a separate model/view stack.

```
src/ResonanceConstants.ts         physics ranges, layout, sweep rate
src/ResonanceColors.ts            ProfileColorProperty palette
src/preferences/                  ResonancePreferencesModel (validated localStorage + query params),
                                  ResonancePreferencesNode, resonanceQueryParameters, RendererType

main.ts
  ├─ src/single-oscillator/       SingleOscillatorScreen, SingleOscillatorModel, SingleOscillatorScreenView (+ vector controls/overlay)
  ├─ src/multiple-oscillators/    MultipleOscillatorsScreen, MultipleOscillatorsModel, MultipleOscillatorsScreenView
  ├─ src/phase-analysis/          PhaseAnalysisScreen, PhaseAnalysisModel, PhaseAnalysisScreenView
  └─ src/chladni-patterns/        ChladniScreen, ChladniModel, ChladniScreenView (independent stack)

src/common/model/
  ├─ BaseModel.ts                 composes TimeModel; dt capping, solver strategy
  ├─ ResonanceModel.ts            single driven damped oscillator (state, forces, energies)
  ├─ ResonanceAnalysis.ts         closed-form steady state, impedance, Q/bandwidth (`model.analysis`)
  ├─ resonanceFormulas.ts         pure closed-form formulas behind ResonanceAnalysis
  ├─ ResonancePresets.ts          named mass/spring/damping presets
  ├─ BaseOscillatorScreenModel.ts 1–10 ResonanceModel instances, sweep, shared driver params
  ├─ RungeKuttaSolver.ts, AdaptiveRK45Solver.ts, AnalyticalSolver.ts
  └─ FrequencySweepController.ts, TraceDataModel.ts, MeasurementLineModel.ts

src/common/view/
  ├─ BaseOscillatorScreenView.ts  lays out the oscillator screen; composes the pieces below
  ├─ OscillatorDriverLinkage.ts   connection rod, rod marker and driver plate
  ├─ OscillatorResonatorsNode.ts  spring and mass nodes, positioned from the model
  ├─ OscillatorRulerNode.ts       draggable vertical ruler
  ├─ addOscillatorContextResponses.ts, createOscillatorGraph.ts
  ├─ OscillatorControlPanel.ts    presets combo, parameter controls, sweep button (full dispose)
  ├─ OscillatorScreenSummaryContent.ts, ResonanceKeyboardHelpContent.ts
  └─ graph/ConfigurableGraph.ts, GraphAxisLabels.ts, GraphControlButtons.ts, graphGridAndTicks.ts,
         GraphControlsPanel.ts, GraphInteractionHandler.ts, PlottableProperty.ts

src/chladni-patterns/
  ├─ model/ChladniModel.ts        coordinates ModalCalculator, ParticleManager, sweep, curve cache
  └─ view/ChladniScreenView.ts    composes ChladniResizeHandle, createChladniPlaybackControls,
                                  addChladniKeyboardControls, addChladniContextResponses; the rest of
                                  view/ holds Canvas/WebGL renderers, ExcitationMarkerNode,
                                  sonification and the control panel
```

Data flows Model → View through AXON `Property` objects. Model +y is up; views subtract through
`ModelViewTransform2`.

## Key design decisions

- **Displacement-driven forcing.** `ResonanceModel.getDerivatives` uses F_drive = k·A·sin(phase),
  not an independent force amplitude — stiffer springs drive harder at the same plate displacement.
- **CircularUpdateGuard.** Syncing related UI properties (e.g. cm display ↔ meters storage) uses the
  guard to prevent feedback loops.
- **Shared driver, per-resonator m/k.** `BaseOscillatorScreenModel` distributes natural frequencies
  1.0–5.5 Hz across N oscillators per configuration mode.
- **Chladni exception (documented in AGENTS.md).** `ResonanceCurveCalculator.ts`: progressive
  precompute via `requestAnimationFrame` with version guard — background cache only, never partial
  reads in physics.
- **Chladni keyboard shortcuts.** Bindings live in `ChladniHotkeyData.ts`, shared by
  the global `KeyboardListener` in `addChladniKeyboardControls.ts` (scenery enables it only while
  the Chladni screen is displayed) and `ChladniKeyboardHelpContent`. Space and the arrow keys are skipped while a PDOM
  control has focus, since the focused control owns them. The oscillator screens have no
  screen-level hotkeys; `ResonanceKeyboardHelpContent` documents only drag and slider input.
- **Localized material names.** `Material.name` is an English identifier; user-visible text goes
  through `MaterialStrings.ts`.
- **Constants.** Shared physics/layout values live in root `src/ResonanceConstants.ts`;
  domain-specific plate values live in `src/chladni-patterns/model/ChladniConstants.ts`.
- **Validated preferences and render state.** `ResonancePreferencesModel.ts` validates values read
  from `localStorage` against the allowed `SolverType` / `RendererType` / boolean domains before
  overriding `?solverType`, `?rendererType`, or `?showModalControls` defaults. Chladni renderers
  require initialized render state, and `ResonanceModel.ts` checks oscillator state vectors at model
  boundaries.
- **Chladni interaction details.** `ChladniResizeHandle.ts` uses `Color.TRANSPARENT` for the plate
  resize-handle hit area (no hardcoded color carve-out), and `ExcitationMarkerNode.ts` derives its
  keyboard drag bounds directly from the current plate dimensions.
- **Disposal and touch safety.** `OscillatorControlPanel.ts` tracks links built by its static
  helpers through its `ListenerTracker` and disposes all controls and combo-box list parents on
  `dispose()`. `ConfigurableGraph.ts`, `GraphControlsPanel.ts`, and `GraphInteractionHandler.ts`
  follow an `attach()`/`dispose()` lifecycle so global color/string links are released, and
  `GraphAxisLabels.ts` unlinks the localized axis-title pattern and quantity names on `dispose()`;
  `GraphInteractionHandler.ts` also clamps the pinch-zoom finger distance divisor to at least 1 px
  so two touching fingers cannot divide by zero.

## Numerical integration

| Solver | Key | Default |
|---|---|---|
| RK4 | `rk4` | **yes** — 1 ms fixed step |
| Adaptive RK45 | `adaptiveRK45` | optional |
| Analytical | `analytical` | closed-form check |

`BaseModel` composes the template-owned `src/common/TimeModel.ts` as `timer` (play/pause, Normal
1× and Slow 0.1×, elapsed time); `ChladniModel` composes one too and hands its
`isPlayingProperty` to `PlaybackStateMachine`. `BaseModel` caps frame dt at 100 ms and sub-steps large deltas. Sub-step callbacks (decimation 4)
feed smooth phase-space graphs on the Phase Analysis screen.

## Common components

- `ResonanceColors.ts` — `ProfileColorProperty` palette.
- `OscillatorControlPanel` — presets combo (`ResonancePresets`), parameter controls, sweep button.
- Accessibility — all a11y strings live under the top-level `a11y` group in
  `src/i18n/strings_{en,es,fr}.json`. Each screen reads its summary via `get<Screen>A11yStrings()`.
  The oscillator screens share `OscillatorScreenSummaryContent` and read shared control labels
  and alerts from `getA11yStrings().common`. Chladni uses `ChladniScreenSummaryContent`.
  Controls and graphics set explicit `accessibleName` properties.

## Testing

Requires Node 26 (`engines.node` and `devEngines.runtime`).

```bash
npm test                  # Vitest unit & leak tests (ResonanceModel, BaseModel, memory-leak, …)
npm run test:coverage     # Vitest with v8 coverage
npm run test:fuzz         # Playwright pointer + keyboard fuzz (test:fuzz:quick for 10s)
npm run test:soak         # Headless + browser memory-leak soaks (tests/soak/)
npm run test:architecture # dependency-cruiser + Biome plugin tests (tests/*.node-test.ts)
npm run check:architecture && npm run check:unused
```

`tests/memory-leak.test.ts` covers `ListenerTracker`, `OscillatorControlPanel`, `ConfigurableGraph`,
`GraphControlsPanel`, `GraphInteractionHandler`, `GraphAxisLabels`, `ChladniModel`, `ChladniVisualizationNode`,
`CanvasParticleRenderer`, `OscillatorVectorNode`, and the oscillator screen models. Key physics
invariants tested: f₀ = (1/2π)√(k/m), critical damping b = 2√(mk), solver agreement, state-vector
boundary checks, and energy behavior without drive/damping.

## Multi-screen pattern

Oscillator screens extend base model/view; Chladni does not. Register new screens in `main.ts`;
add locale keys and summary content. See [SceneryStackTemplate `doc/multi-screen.md`](https://github.com/OpenLyceum/SceneryStackTemplate/blob/main/doc/multi-screen.md).

## Related docs

- [model.md](./model.md) — educator physics guide
- [AGENTS.md](../AGENTS.md) — sim-specific AI context and pitfall list
