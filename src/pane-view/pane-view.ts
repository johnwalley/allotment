import { endsWith } from "../helpers/string";
import { LayoutService } from "../layout-service";
import { LayoutPriority, View } from "../split-view";

export interface Layout {
  getPreferredSize: () => number | undefined;
}

export class PixelLayout implements Layout {
  private size: number;

  constructor(size: number) {
    this.size = size;
  }

  public getPreferredSize() {
    return this.size;
  }
}

export class ProportionLayout implements Layout {
  private proportion: number;
  private layoutService: LayoutService;

  constructor(proportion: number, layoutService: LayoutService) {
    this.proportion = proportion;
    this.layoutService = layoutService;
  }

  public getPreferredSize() {
    return this.proportion * this.layoutService.getSize();
  }
}

export class NullLayout implements Layout {
  public getPreferredSize() {
    return undefined;
  }
}

export interface PaneViewOptions {
  element: HTMLElement;
  minimumSize?: number;
  maximumSize?: number;
  priority?: LayoutPriority;
  preferredSize?: number | string;
  snap?: boolean;
}

export class PaneView implements View {
  public minimumSize: number = 0;
  public maximumSize: number = Number.POSITIVE_INFINITY;

  readonly element: HTMLElement;
  readonly priority?: LayoutPriority | undefined;
  readonly snap: boolean;

  private layoutService: LayoutService;
  private layoutStrategy: Layout;

  get preferredSize(): number | undefined {
    return this.layoutStrategy.getPreferredSize();
  }

  set preferredSize(preferredSize: number | string | undefined) {
    this.layoutStrategy = createLayout(preferredSize, this.layoutService);
  }

  constructor(layoutService: LayoutService, options: PaneViewOptions) {
    this.layoutService = layoutService;
    this.element = options.element;

    this.minimumSize =
      typeof options.minimumSize === "number" ? options.minimumSize : 30;

    this.maximumSize =
      typeof options.maximumSize === "number"
        ? options.maximumSize
        : Number.POSITIVE_INFINITY;

    this.layoutStrategy = createLayout(
      options.preferredSize,
      this.layoutService,
    );

    this.priority = options.priority ?? LayoutPriority.Normal;

    this.snap = typeof options.snap === "boolean" ? options.snap : false;
  }

  layout(_size: number): void {}
}

// Parses a `preferredSize` option into a layout strategy. Shared by the
// constructor and the `preferredSize` setter so the two cannot drift apart
// (the setter once divided "px" values by 100, #908).
function createLayout(
  preferredSize: number | string | undefined,
  layoutService: LayoutService,
): Layout {
  if (typeof preferredSize === "number") {
    return new PixelLayout(preferredSize);
  }

  if (typeof preferredSize === "string") {
    const trimmed = preferredSize.trim();

    if (endsWith(trimmed, "%")) {
      const proportion = Number(trimmed.slice(0, -1)) / 100;

      return new ProportionLayout(proportion, layoutService);
    }

    if (endsWith(trimmed, "px")) {
      const pixels = Number(trimmed.slice(0, -2));

      if (!Number.isNaN(pixels)) {
        return new PixelLayout(pixels);
      }
    }

    const number = Number.parseFloat(trimmed);

    if (!Number.isNaN(number)) {
      return new PixelLayout(number);
    }
  }

  return new NullLayout();
}
