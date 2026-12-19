/**
 * OscillatorControlPanel is the green panel on the right side of oscillator screens.
 * It contains controls for:
 * - Number of resonators
 * - Resonator configuration mode (combo box)
 * - Selected resonator spinner
 * - Mass and spring constant controls
 * - Natural frequency readout
 * - Damping control
 * - Gravity toggle
 * - Ruler visibility checkbox
 *
 * The controls themselves are built in OscillatorParameterControls.ts and
 * OscillatorDisplayControls.ts; this class lays them out and keeps them in sync.
 *
 * This is a shared control panel used by all oscillator-based screens:
 * - Single Oscillator
 * - Multiple Oscillators
 * - Phase Analysis
 */

import { type NumberProperty, Property } from "scenerystack/axon";
import { type Bounds2, toFixed } from "scenerystack/dot";
import { optionize } from "scenerystack/phet-core";
import { StringUtils } from "scenerystack/phetcommon";
import { type HBox, Line, type Node, type Text, VBox, VStrut } from "scenerystack/scenery";
import type { NumberControl } from "scenerystack/scenery-phet";
import { Panel, type PanelOptions } from "scenerystack/sun";
import { StringManager } from "../../i18n/StringManager.js";
import ResonanceColors from "../../ResonanceColors.js";
import ResonanceConstants from "../../ResonanceConstants.js";
import type { BaseOscillatorScreenModel } from "../model/BaseOscillatorScreenModel.js";
import { ResonatorConfigMode } from "../model/ResonatorConfigMode.js";
import { ListenerTracker } from "../util/ListenerTracker.js";
import {
  createGravityToggle,
  createGridCheckbox,
  createRulerCheckbox,
  createTraceCheckbox,
} from "./OscillatorDisplayControls.js";
import {
  createConfigurationControls,
  createDampingControl,
  createMassSpringControls,
  createNaturalFrequencyReadout,
  createPresetControls,
  createResonatorCountControl,
  createResonatorSelectionControls,
} from "./OscillatorParameterControls.js";

const controlStrings = StringManager.getInstance().getControlStrings();
const unitStrings = StringManager.getInstance().getUnitStrings();
const a11yStrings = StringManager.getInstance().getA11yStrings().common;

type OscillatorControlPanelSelfOptions = {
  /**
   * When true, hides multi-oscillator controls (resonator count slider,
   * configuration combo box, and resonator selection spinner).
   */
  singleOscillatorMode?: boolean;

  /**
   * If false, the trace checkbox is hidden. Default is true.
   */
  showTrace?: boolean;
};

export type OscillatorControlPanelOptions = OscillatorControlPanelSelfOptions & PanelOptions;

export class OscillatorControlPanel extends Panel {
  /**
   * The combo box list parent node. Must be added to the scene graph above the panel
   * so the popup list renders on top.
   */
  public readonly comboBoxListParent: Node;

  /**
   * The combo box list parent for the preset combo box (single oscillator mode).
   * Must be added to the scene graph above the panel so the popup list renders on top.
   */
  public readonly presetComboBoxListParent: Node;

  public readonly gravityEnabledProperty: Property<boolean>;
  public readonly rulerVisibleProperty: Property<boolean>;
  public readonly gridVisibleProperty: Property<boolean>;
  public readonly traceEnabledProperty: Property<boolean>;

  private readonly model: BaseOscillatorScreenModel;
  // Links to Properties the panel does not own, including those made by the static builders.
  private readonly listenerTracker: ListenerTracker;
  // Every node the panel builds, including those left out of the tree in the current mode
  // and the combo-box list parents, so dispose() releases their string and a11y links.
  private readonly ownedNodes: readonly Node[];
  private readonly displayMassProperty: NumberProperty;
  private readonly displaySpringConstantProperty: NumberProperty;

  // Controls that need enabled state updates
  private readonly massControl: NumberControl;
  private readonly springConstantControl: NumberControl;

  // UI containers that toggle visibility
  private readonly configBox: VBox;
  private readonly configBoxStrut: VStrut;
  private readonly resonatorSelectionBox: HBox;

  // Natural frequency text element
  private readonly naturalFrequencyText: Text;

  // Whether to hide multi-oscillator controls
  private readonly singleOscillatorMode: boolean;

  public constructor(
    model: BaseOscillatorScreenModel,
    layoutBounds: Bounds2,
    rulerVisibleProperty: Property<boolean>,
    gridVisibleProperty: Property<boolean>,
    traceEnabledProperty: Property<boolean>,
    providedOptions?: OscillatorControlPanelOptions,
  ) {
    const options = optionize<OscillatorControlPanelOptions, OscillatorControlPanelSelfOptions, PanelOptions>()(
      {
        singleOscillatorMode: false,
        showTrace: true,
        fill: ResonanceColors.controlPanelFillProperty,
        stroke: ResonanceColors.controlPanelStrokeProperty,
        lineWidth: ResonanceConstants.CONTROL_PANEL_LINE_WIDTH,
        cornerRadius: ResonanceConstants.CONTROL_PANEL_CORNER_RADIUS,
        xMargin: ResonanceConstants.CONTROL_PANEL_X_MARGIN,
        yMargin: ResonanceConstants.CONTROL_PANEL_Y_MARGIN,
        right: layoutBounds.maxX - ResonanceConstants.CONTROL_PANEL_RIGHT_MARGIN,
        top: layoutBounds.minY + ResonanceConstants.CONTROL_PANEL_TOP_MARGIN,
        tagName: "div",
        labelTagName: "h2",
        labelContent: a11yStrings.controls.resonatorPanel.labelStringProperty,
        descriptionContent: a11yStrings.controls.resonatorPanel.descriptionStringProperty,
      },
      providedOptions,
    );

    const { singleOscillatorMode, showTrace, ...panelOptions } = options;

    // Store model reference for use in methods
    const tempModel = model;
    const listenerTracker = new ListenerTracker();

    // --- Create all controls using extracted methods ---

    // Preset combo box (only shown and applied in single oscillator mode)
    const {
      presetBox,
      presetComboBoxListParent,
      presetProperty: _presetProperty,
    } = createPresetControls(tempModel, singleOscillatorMode);

    const gravityEnabledProperty = OscillatorControlPanel.createGravityProperty(tempModel);

    const resonatorCountControl = createResonatorCountControl(tempModel);

    const { configBox, comboBoxListParent } = createConfigurationControls(tempModel);

    // Measure configBox size to create matching strut for layout preservation
    // Add to temporary container to force layout calculation
    const tempContainer = new VBox({ children: [configBox] });
    // Reading localBounds forces the VBox to compute layout for its children
    const configBoxHeight = tempContainer.localBounds.height || configBox.height || configBox.localBounds.height;
    const configBoxStrut = new VStrut(configBoxHeight);
    tempContainer.removeChild(configBox); // Remove from temp container

    // Container that holds both configBox and strut, swapping visibility
    // Use VBox so both participate in layout, but only one is visible at a time
    // The container will size to whichever child is visible
    const configBoxContainer = new VBox({
      children: [configBox, configBoxStrut],
    });
    // Initially show configBox if count > 1, otherwise show strut
    configBox.visible = tempModel.resonatorCountProperty.value > 1;
    configBoxStrut.visible = !configBox.visible;

    const { resonatorSelectionBox } = createResonatorSelectionControls(tempModel, listenerTracker);

    const { massControl, springConstantControl, displayMassProperty, displaySpringConstantProperty } =
      createMassSpringControls(tempModel);

    const { naturalFrequencyText, naturalFrequencyBox } = createNaturalFrequencyReadout(tempModel);

    const dampingControl = createDampingControl(tempModel);

    const gravityBox = createGravityToggle(gravityEnabledProperty);

    const rulerCheckbox = createRulerCheckbox(rulerVisibleProperty, listenerTracker);

    const gridCheckbox = createGridCheckbox(gridVisibleProperty, listenerTracker);

    const traceCheckbox = createTraceCheckbox(traceEnabledProperty, gridVisibleProperty, listenerTracker);

    // --- Create sub-panel for mass/spring/resonator/frequency controls ---
    // Use a light blue color to contrast with the green main panel
    // In single oscillator mode, hide the resonator selection box
    const subPanelChildren = singleOscillatorMode
      ? [massControl, springConstantControl, naturalFrequencyBox]
      : [resonatorSelectionBox, massControl, springConstantControl, naturalFrequencyBox];

    const massSpringResonatorSubPanel = new Panel(
      new VBox({
        children: subPanelChildren,
        spacing: ResonanceConstants.CONTROL_PANEL_SPACING,
        align: "left",
      }),
      {
        fill: ResonanceColors.subPanelFillProperty,
        stroke: ResonanceColors.subPanelStrokeProperty,
        lineWidth: ResonanceConstants.CONTROL_PANEL_LINE_WIDTH,
        cornerRadius: ResonanceConstants.CONTROL_PANEL_CORNER_RADIUS,
        xMargin: ResonanceConstants.CONTROL_PANEL_X_MARGIN,
        yMargin: ResonanceConstants.CONTROL_PANEL_Y_MARGIN,
      },
    );

    // --- Assemble panel content ---
    // In single oscillator mode, hide the resonator count slider and config box
    const topSeparator = new Line(0, 0, ResonanceConstants.SEPARATOR_WIDTH, 0, {
      stroke: ResonanceColors.textProperty,
      lineWidth: ResonanceConstants.SEPARATOR_LINE_WIDTH,
    });
    const bottomSeparator = new Line(0, 0, ResonanceConstants.SEPARATOR_WIDTH, 0, {
      stroke: ResonanceColors.textProperty,
      lineWidth: ResonanceConstants.SEPARATOR_LINE_WIDTH,
    });

    const panelChildren: Node[] = singleOscillatorMode
      ? [
          // Single oscillator mode: preset combo box first, then controls
          presetBox,
          massSpringResonatorSubPanel,
          dampingControl,
          bottomSeparator,
          gravityBox,
          rulerCheckbox,
          gridCheckbox,
          ...(showTrace ? [traceCheckbox] : []),
        ]
      : [
          // Multiple oscillators mode: full controls
          resonatorCountControl,
          configBoxContainer, // Container that swaps between configBox and strut
          topSeparator,
          massSpringResonatorSubPanel,
          dampingControl,
          bottomSeparator,
          gravityBox,
          rulerCheckbox,
          gridCheckbox,
          ...(showTrace ? [traceCheckbox] : []),
        ];

    const controlPanelContent = new VBox({
      children: panelChildren,
      spacing: ResonanceConstants.CONTROL_PANEL_SPACING,
      align: "left",
    });

    super(controlPanelContent, panelOptions);

    // Store references for instance methods
    this.model = model;
    this.listenerTracker = listenerTracker;
    this.ownedNodes = [
      controlPanelContent,
      presetBox,
      resonatorCountControl,
      configBoxContainer,
      resonatorSelectionBox,
      traceCheckbox,
      comboBoxListParent,
      presetComboBoxListParent,
    ];
    this.comboBoxListParent = comboBoxListParent;
    this.presetComboBoxListParent = presetComboBoxListParent;
    this.gravityEnabledProperty = gravityEnabledProperty;
    this.rulerVisibleProperty = rulerVisibleProperty;
    this.gridVisibleProperty = gridVisibleProperty;
    this.traceEnabledProperty = traceEnabledProperty;
    this.displayMassProperty = displayMassProperty;
    this.displaySpringConstantProperty = displaySpringConstantProperty;
    this.massControl = massControl;
    this.springConstantControl = springConstantControl;
    this.configBox = configBox;
    this.configBoxStrut = configBoxStrut;
    this.resonatorSelectionBox = resonatorSelectionBox;
    this.naturalFrequencyText = naturalFrequencyText;
    this.singleOscillatorMode = singleOscillatorMode;

    // Setup listeners that need to be tracked for cleanup
    this.setupVisibilityListeners();
    this.setupMassSpringSync();
    this.setupNaturalFrequencySync();
  }

  /**
   * Creates the gravity enabled property that syncs with the model.
   */
  private static createGravityProperty(model: BaseOscillatorScreenModel): Property<boolean> {
    const gravityEnabledProperty = new Property<boolean>(model.resonanceModel.gravityProperty.value > 0);
    gravityEnabledProperty.link((enabled: boolean) => {
      model.resonanceModel.gravityProperty.value = enabled ? ResonanceConstants.GRAVITY_ACCELERATION : 0;
    });
    return gravityEnabledProperty;
  }

  /**
   * Sets up listeners that control visibility of UI elements based on resonator count.
   */
  private setupVisibilityListeners(): void {
    // Skip visibility management for multi-oscillator controls when in single oscillator mode
    if (this.singleOscillatorMode) {
      return;
    }

    // Ensure resonator selector is always visible
    this.resonatorSelectionBox.visible = true;

    // Swap visibility between configBox and strut based on resonator count
    // This preserves panel size regardless of combo box visibility
    this.listenerTracker.link(this.model.resonatorCountProperty, (count: number) => {
      const shouldShowComboBox = count > 1;
      this.configBox.visible = shouldShowComboBox;
      this.configBoxStrut.visible = !shouldShowComboBox;
    });
  }

  /**
   * Sets up bidirectional sync between display properties and model, with enabled state updates.
   */
  private setupMassSpringSync(): void {
    const updateControlsEnabledState = () => {
      // In single oscillator mode, controls are always enabled
      if (this.singleOscillatorMode) {
        this.massControl.enabled = true;
        this.springConstantControl.enabled = true;
        return;
      }
      const index = this.model.selectedResonatorIndexProperty.value;
      const isCustomMode = this.model.resonatorConfigProperty.value === ResonatorConfigMode.CUSTOM;
      this.massControl.enabled = index === 0 || isCustomMode;
      this.springConstantControl.enabled = index === 0 || isCustomMode;
    };

    // Update display properties when selected resonator changes
    this.listenerTracker.link(this.model.selectedResonatorIndexProperty, (index: number) => {
      const selectedResonator = this.model.getResonatorModel(index);
      this.displayMassProperty.value = selectedResonator.massProperty.value;
      this.displaySpringConstantProperty.value = selectedResonator.springConstantProperty.value;
      updateControlsEnabledState();
    });

    // Update enabled state when config mode changes
    this.listenerTracker.link(this.model.resonatorConfigProperty, () => {
      updateControlsEnabledState();
    });

    // Flag to prevent circular updates
    let updatingFromModel = false;

    // Display -> Model sync
    this.listenerTracker.link(this.displayMassProperty, (mass: number) => {
      if (!updatingFromModel) {
        const index = this.model.selectedResonatorIndexProperty.value;
        const isCustomMode = this.model.resonatorConfigProperty.value === ResonatorConfigMode.CUSTOM;
        if (index === 0 || isCustomMode) {
          this.model.getResonatorModel(index).massProperty.value = mass;
        }
      }
    });

    this.listenerTracker.link(this.displaySpringConstantProperty, (springConstant: number) => {
      if (!updatingFromModel) {
        const index = this.model.selectedResonatorIndexProperty.value;
        const isCustomMode = this.model.resonatorConfigProperty.value === ResonatorConfigMode.CUSTOM;
        if (index === 0 || isCustomMode) {
          this.model.getResonatorModel(index).springConstantProperty.value = springConstant;
        }
      }
    });

    // Model -> Display sync (for each resonator)
    this.model.resonatorModels.forEach((resonator, index) => {
      this.listenerTracker.link(resonator.massProperty, (mass: number) => {
        if (this.model.selectedResonatorIndexProperty.value === index) {
          updatingFromModel = true;
          this.displayMassProperty.value = mass;
          updatingFromModel = false;
        }
      });
      this.listenerTracker.link(resonator.springConstantProperty, (springConstant: number) => {
        if (this.model.selectedResonatorIndexProperty.value === index) {
          updatingFromModel = true;
          this.displaySpringConstantProperty.value = springConstant;
          updatingFromModel = false;
        }
      });
    });
  }

  /**
   * Sets up the natural frequency readout sync.
   */
  private setupNaturalFrequencySync(): void {
    const updateNaturalFrequency = () => {
      const index = this.model.selectedResonatorIndexProperty.value;
      const freq = this.model.getResonatorModel(index).naturalFrequencyHzProperty.value;
      const valueWithUnit = StringUtils.fillIn(unitStrings.hertzPatternStringProperty, { value: toFixed(freq, 3) });
      this.naturalFrequencyText.string = `${controlStrings.frequencyEqualsStringProperty.value} ${valueWithUnit}`;
    };

    this.listenerTracker.link(this.model.selectedResonatorIndexProperty, updateNaturalFrequency);
    for (const resonator of this.model.resonatorModels) {
      this.listenerTracker.link(resonator.naturalFrequencyHzProperty, updateNaturalFrequency);
    }

    // Also update when locale changes (string properties update)
    this.listenerTracker.link(unitStrings.hertzPatternStringProperty, updateNaturalFrequency);
    this.listenerTracker.link(controlStrings.frequencyEqualsStringProperty, updateNaturalFrequency);
  }

  public reset(): void {
    this.gravityEnabledProperty.reset();
    this.traceEnabledProperty.reset();
  }

  public override dispose(): void {
    this.listenerTracker.dispose();
    super.dispose();
    // Panel.dispose() does not dispose its content. The controls link to sim-lifetime
    // string, accessible-name and model Properties.
    for (const node of this.ownedNodes) {
      if (!node.isDisposed) {
        node.disposeSubtree();
      }
    }
  }
}
