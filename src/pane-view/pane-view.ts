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
  private _preferredSize: number | string | undefined;

  get preferredSize(): number | undefined {
    return this.layoutStrategy.getPreferredSize();
  }

  set preferredSize(preferredSize: number | string | undefined) {
    if (preferredSize === this._preferredSize) {
      return;
    }

    this._preferredSize = preferredSize;
    this.layoutStrategy = this.createLayout(preferredSize);
  }

  private createLayout(preferredSize: number | string | undefined): Layout {
    let size = preferredSize;
    let isPercent = false;

    if (typeof size === "string") {
      const value = size.trim();
      isPercent = endsWith(value, "%");
      const amount = value.replace(/(px|%)$/, "");

      if (!amount) {
        return new NullLayout();
      }

      size = Number(amount);
    }

    if (size === undefined || !Number.isFinite(size)) {
      return new NullLayout();
    }

    return isPercent
      ? new ProportionLayout(size / 100, this.layoutService)
      : new PixelLayout(size);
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

    this._preferredSize = options.preferredSize;
    this.layoutStrategy = this.createLayout(options.preferredSize);

    this.priority = options.priority ?? LayoutPriority.Normal;

    this.snap = typeof options.snap === "boolean" ? options.snap : false;
  }

  layout(_size: number): void {}
}
