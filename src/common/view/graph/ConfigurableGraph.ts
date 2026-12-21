/**
 * Configurable graph that allows users to select which properties to plot on each axis.
 * This provides a flexible way to explore relationships between any two quantities.
 *
 * The graph composes several helpers:
 * - createGraphGridAndTicks: grid lines, tick marks and tick labels
 * - GraphAxisLabels: axis titles that follow the axis selections
 * - GraphControlsPanel: the "(Y vs X)" title with axis combo boxes, and the draggable header bar
 * - GraphControlButtons: rescale, zoom and pan buttons
 * - GraphDataManager: data points, auto-scaling and the recent-point trail
 * - GraphInteractionHandler: drag, resize, zoom, pan and axis gestures
 */

import { BooleanProperty, Property } from "scenerystack/axon";
import { ChartRectangle, ChartTransform, LinePlot } from "scenerystack/bamboo";
import { Range } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { Color, Node, Rectangle, Voicing } from "scenerystack/scenery";
import { StringManager } from "../../../i18n/StringManager.js";
import ResonanceColors from "../../../ResonanceColors.js";
import ResonanceConstants from "../../../ResonanceConstants.js";
import ResonanceNamespace from "../../../ResonanceNamespace.js";
import type { SubStepDataPoint } from "../../model/BaseModel.js";
import { GraphAxisLabels } from "./GraphAxisLabels.js";
import { GraphControlButtons } from "./GraphControlButtons.js";
import { GraphControlsPanel } from "./GraphControlsPanel.js";
import { GraphDataManager } from "./GraphDataManager.js";
import { GraphInteractionHandler } from "./GraphInteractionHandler.js";
import { createGraphGridAndTicks } from "./graphGridAndTicks.js";
import type { PlottableProperty } from "./PlottableProperty.js";

const VoicingChartRectangle = Voicing(ChartRectangle);
const PLOT_LINE_WIDTH = 2;

/** Model range of both axes before any data arrives. */
const INITIAL_AXIS_RANGE = new Range(-10, 10);

// Invisible regions over the tick labels that take axis-scaling gestures (view px)
const Y_AXIS_INTERACTION_WIDTH = 60;
const X_AXIS_INTERACTION_HEIGHT = 30;

/** Gap between the bottom of the "(Y vs X)" title and the top of the chart (view px). */
const TITLE_BOTTOM_OFFSET = -5;

/** Whole-graph opacity while it is being dragged or resized. */
const ACTIVE_GESTURE_OPACITY = 0.8;

export class ConfigurableGraph extends Node {
  private readonly xPropertyProperty: Property<PlottableProperty>;
  private readonly yPropertyProperty: Property<PlottableProperty>;
  private readonly chartRectangle: ChartRectangle;
  private readonly chartTransform: ChartTransform;
  private graphWidth: number;
  private graphHeight: number;
  private readonly initialWidth: number;
  private readonly initialHeight: number;

  // Drag and resize UI components
  private readonly headerBar: Rectangle;
  private readonly isDraggingProperty: BooleanProperty;
  private readonly isResizingProperty: BooleanProperty;

  // Clipped data container for line plot and trail
  private readonly clippedDataContainer: Node;

  // Visibility control
  private readonly graphVisibleProperty: BooleanProperty;
  private readonly graphContentNode: Node;

  private readonly axisLabels: GraphAxisLabels;
  private readonly titlePanel: Node;

  // Invisible interaction regions for axis controls
  private readonly xAxisInteractionRegion: Rectangle;
  private readonly yAxisInteractionRegion: Rectangle;

  // Module instances
  private readonly dataManager: GraphDataManager;
  private readonly interactionHandler: GraphInteractionHandler;
  private readonly controlsPanel: GraphControlsPanel;
  private readonly controlButtons: GraphControlButtons;

  // Sub-step decimation counter for high-resolution data
  private decimationCounter = 0;

  /**
   * @param availableProperties - List of properties that can be plotted
   * @param initialXProperty - Initial property for x-axis
   * @param initialYProperty - Initial property for y-axis
   * @param width - Graph width in pixels
   * @param height - Graph height in pixels
   * @param listParent - Parent node for combo box lists
   * @param maxDataPoints - Maximum number of points to store
   */
  public constructor(
    availableProperties: PlottableProperty[],
    initialXProperty: PlottableProperty,
    initialYProperty: PlottableProperty,
    width: number,
    height: number,
    listParent: Node,
    maxDataPoints: number = ResonanceConstants.GRAPH_MAX_DATA_POINTS,
  ) {
    super();

    this.graphWidth = width;
    this.graphHeight = height;
    this.initialWidth = width;
    this.initialHeight = height;

    // Properties to track current axis selections
    this.xPropertyProperty = new Property(initialXProperty);
    this.yPropertyProperty = new Property(initialYProperty);

    // Property to control graph visibility
    this.graphVisibleProperty = new BooleanProperty(false);

    // Properties for drag and resize states
    this.isDraggingProperty = new BooleanProperty(false);
    this.isResizingProperty = new BooleanProperty(false);

    // Create a container for all graph content
    this.graphContentNode = new Node();

    this.chartTransform = new ChartTransform({
      viewWidth: width,
      viewHeight: height,
      modelXRange: INITIAL_AXIS_RANGE,
      modelYRange: INITIAL_AXIS_RANGE,
    });

    const controls = StringManager.getInstance().getA11yStrings().common.controls;
    this.chartRectangle = new VoicingChartRectangle(this.chartTransform, {
      tagName: "div",
      focusable: true,
      accessibleNameBehavior: Voicing.BASIC_ACCESSIBLE_NAME_BEHAVIOR,
      accessibleName: controls.resonatorPanel.graphCheckboxLabelStringProperty,
      accessibleHelpTextBehavior: Voicing.BASIC_HELP_TEXT_BEHAVIOR,
      accessibleHelpText: controls.graphButtons.panHelpTextStringProperty,
      fill: ResonanceColors.graphBackgroundProperty,
      stroke: ResonanceColors.controlPanelStrokeProperty,
    });
    this.graphContentNode.addChild(this.chartRectangle);

    const gridAndTicks = createGraphGridAndTicks(
      this.chartTransform,
      GraphDataManager.calculateTickSpacing(INITIAL_AXIS_RANGE.getLength()),
    );
    this.graphContentNode.children = [
      ...this.graphContentNode.children,
      gridAndTicks.verticalGridLineSet,
      gridAndTicks.horizontalGridLineSet,
      gridAndTicks.xTickMarkSet,
      gridAndTicks.yTickMarkSet,
      gridAndTicks.xTickLabelSet,
      gridAndTicks.yTickLabelSet,
    ];

    // These regions capture mouse/touch events across the entire tick label area,
    // not just on the text labels themselves.
    this.yAxisInteractionRegion = new Rectangle(-Y_AXIS_INTERACTION_WIDTH, 0, Y_AXIS_INTERACTION_WIDTH, height, {
      fill: Color.TRANSPARENT,
      pickable: true,
    });
    this.graphContentNode.addChild(this.yAxisInteractionRegion);

    this.xAxisInteractionRegion = new Rectangle(0, height, width, X_AXIS_INTERACTION_HEIGHT, {
      fill: Color.TRANSPARENT,
      pickable: true,
    });
    this.graphContentNode.addChild(this.xAxisInteractionRegion);

    const linePlot = new LinePlot(this.chartTransform, [], {
      stroke: ResonanceColors.plot1Property,
      lineWidth: PLOT_LINE_WIDTH,
    });

    // Recent points, drawn as dots on top of the line
    const trailNode = new Node();

    // Wrap line plot and trail in a clipped container to prevent overflow beyond the grid
    this.clippedDataContainer = new Node({
      children: [linePlot, trailNode],
      clipArea: Shape.rect(0, 0, width, height),
    });
    this.graphContentNode.addChild(this.clippedDataContainer);

    this.axisLabels = new GraphAxisLabels(this.xPropertyProperty, this.yPropertyProperty, width, height);
    this.graphContentNode.addChild(this.axisLabels);

    this.dataManager = new GraphDataManager(this.chartTransform, linePlot, trailNode, maxDataPoints, gridAndTicks);

    this.controlsPanel = new GraphControlsPanel(
      availableProperties,
      this.xPropertyProperty,
      this.yPropertyProperty,
      this.graphWidth,
    );

    // Title panel with combo boxes for axis selection
    this.titlePanel = this.controlsPanel.createTitlePanel(listParent);
    this.titlePanel.centerX = this.graphWidth / 2;
    this.titlePanel.bottom = TITLE_BOTTOM_OFFSET;
    this.graphContentNode.addChild(this.titlePanel);

    // The interaction handler is created further down; the buttons only call it once pressed.
    this.controlButtons = new GraphControlButtons({
      rescale: () => {
        // Leave manual zoom and rescale to fit the data
        this.dataManager.setManuallyZoomed(false);
        this.dataManager.updateAxisRanges();
      },
      zoomIn: () => this.interactionHandler.zoomIn(),
      zoomOut: () => this.interactionHandler.zoomOut(),
      pan: (direction) => this.interactionHandler.pan(direction),
    });
    this.graphContentNode.addChild(this.controlButtons);

    // Changing either axis starts a fresh plot
    this.xPropertyProperty.lazyLink(() => this.clearData());
    this.yPropertyProperty.lazyLink(() => this.clearData());

    this.headerBar = this.controlsPanel.createHeaderBar();

    // Add header bar first (so it's behind the combo boxes in z-order)
    this.addChild(this.headerBar);

    // Add the graph content container (so combo boxes appear in front of header bar)
    this.addChild(this.graphContentNode);

    this.interactionHandler = new GraphInteractionHandler(
      {
        chartTransform: this.chartTransform,
        chartRectangle: this.chartRectangle,
        dataManager: this.dataManager,
      },
      {
        isDraggingProperty: this.isDraggingProperty,
        isResizingProperty: this.isResizingProperty,
      },
      {
        headerBar: this.headerBar,
        graphNode: this,
        xTickLabelSet: gridAndTicks.xTickLabelSet,
        yTickLabelSet: gridAndTicks.yTickLabelSet,
        xAxisInteractionRegion: this.xAxisInteractionRegion,
        yAxisInteractionRegion: this.yAxisInteractionRegion,
      },
      {
        width: this.graphWidth,
        height: this.graphHeight,
      },
      this.resizeGraph.bind(this),
    );

    // Setup all interactions
    this.interactionHandler.initialize();

    // Create and add resize handles
    const resizeHandles = this.interactionHandler.createResizeHandles();
    for (const handle of resizeHandles) {
      this.addChild(handle);
    }

    // Link visibility property to the content node, header bar, and resize handles
    this.graphVisibleProperty.link((visible) => {
      this.graphContentNode.visible = visible;
      this.headerBar.visible = visible;
      for (const handle of resizeHandles) {
        handle.visible = visible;
      }
    });

    // Add visual feedback for drag and resize operations
    this.isDraggingProperty.link((isDragging) => {
      this.opacity = isDragging ? ACTIVE_GESTURE_OPACITY : 1;
      this.headerBar.cursor = isDragging ? "grabbing" : "grab";
    });

    this.isResizingProperty.link((isResizing) => {
      this.opacity = isResizing ? ACTIVE_GESTURE_OPACITY : 1;
    });
  }

  /**
   * Resize the graph to new dimensions
   */
  private resizeGraph(newWidth: number, newHeight: number): void {
    this.graphWidth = newWidth;
    this.graphHeight = newHeight;

    GraphControlsPanel.updateHeaderBarWidth(this.headerBar, newWidth);

    // Update clipping area BEFORE updating chart transform to prevent temporary clipping during resize
    this.clippedDataContainer.clipArea = Shape.rect(0, 0, newWidth, newHeight);

    this.chartTransform.setViewWidth(newWidth);
    this.chartTransform.setViewHeight(newHeight);

    this.yAxisInteractionRegion.setRect(-Y_AXIS_INTERACTION_WIDTH, 0, Y_AXIS_INTERACTION_WIDTH, newHeight);
    this.xAxisInteractionRegion.setRect(0, newHeight, newWidth, X_AXIS_INTERACTION_HEIGHT);

    this.axisLabels.layout(newWidth, newHeight);
    this.titlePanel.centerX = newWidth / 2;

    this.interactionHandler.updateDimensions(newWidth, newHeight);
    this.interactionHandler.updateResizeHandlePositions();

    // Update trail with new transform
    this.dataManager.updateTrail();
  }

  /**
   * Add a new data point based on current property values
   */
  public addDataPoint(): void {
    const xValue = this.xPropertyProperty.value.property.value;
    const yValue = this.yPropertyProperty.value.property.value;

    this.dataManager.addDataPoint(xValue, yValue);
  }

  /**
   * Clear all data points
   */
  public clearData(): void {
    this.dataManager.clearData();
    this.decimationCounter = 0;
  }

  /**
   * Add data points from sub-step data collected during ODE integration.
   * Maps the sub-step data to the currently selected x and y axes.
   * Uses decimation to prevent memory overflow while maintaining smooth curves.
   * @param subStepData - Array of sub-step data points from the model
   */
  public addDataPointsFromSubSteps(subStepData: SubStepDataPoint[]): void {
    if (subStepData.length === 0) {
      return;
    }

    const xProperty = this.xPropertyProperty.value;
    const yProperty = this.yPropertyProperty.value;

    // Map sub-step data to x/y values with decimation
    const mappedPoints: Array<{ x: number; y: number }> = [];
    const decimation = ResonanceConstants.SUB_STEP_DECIMATION;

    for (const point of subStepData) {
      this.decimationCounter++;

      // Only keep every Nth point
      if (this.decimationCounter >= decimation) {
        this.decimationCounter = 0;
        mappedPoints.push({ x: getValueForAxis(xProperty, point), y: getValueForAxis(yProperty, point) });
      }
    }

    if (mappedPoints.length > 0) {
      this.dataManager.addDataPoints(mappedPoints);
    }
  }

  /**
   * Get the graph visibility property
   */
  public getGraphVisibleProperty(): BooleanProperty {
    return this.graphVisibleProperty;
  }

  /**
   * Reset the graph to its initial state
   */
  public reset(): void {
    this.graphVisibleProperty.reset();

    // Reset graph size to initial dimensions if it has been resized
    if (this.graphWidth !== this.initialWidth || this.graphHeight !== this.initialHeight) {
      this.resizeGraph(this.initialWidth, this.initialHeight);
    }

    this.clearData();
  }

  public override dispose(): void {
    this.interactionHandler.dispose();
    this.chartRectangle.dispose();
    this.controlsPanel.dispose();
    this.headerBar.dispose();
    // The buttons and axis titles link to sim-lifetime color Properties.
    this.controlButtons.disposeSubtree();
    this.axisLabels.disposeSubtree();
    this.graphVisibleProperty.dispose();
    this.isDraggingProperty.dispose();
    this.isResizingProperty.dispose();
    // Last: the combo boxes and axis titles above were listening to these.
    this.xPropertyProperty.dispose();
    this.yPropertyProperty.dispose();
    super.dispose();
  }
}

/**
 * The value for one axis at a sub-step. Quantities the solver samples come from the sub-step
 * itself; derived ones (energy, RMS, …) fall back to the Property's current value.
 */
function getValueForAxis(axisProperty: PlottableProperty, point: SubStepDataPoint): number {
  return axisProperty.subStepAccessor ? axisProperty.subStepAccessor(point) : axisProperty.property.value;
}

// Register with namespace for debugging accessibility
ResonanceNamespace.register("ConfigurableGraph", ConfigurableGraph);
