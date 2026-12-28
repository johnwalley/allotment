import EventEmitter from "eventemitter3";
import debounce from "lodash.debounce";

import { Disposable } from "../helpers/disposable";
import { isIOS, isMacintosh } from "../helpers/platform";
import styles from "./sash.module.css";

export interface SashOptions {
  /** Whether a sash is horizontal or vertical. */
  readonly orientation: Orientation;

  /** The width or height of a vertical or horizontal sash, respectively. */
  readonly size?: number;
}

export interface SashEvent {
  startX: number;
  currentX: number;
  startY: number;
  currentY: number;
}

export enum Orientation {
  Vertical = "VERTICAL",
  Horizontal = "HORIZONTAL",
}

export enum SashState {
  /** Disable any UI interaction. */
  Disabled = "DISABLED",

  /**
   * Allow dragging down or to the right, depending on the sash orientation.
   *
   * Some OSs allow customizing the mouse cursor differently whenever
   * some resizable component can't be any smaller, but can be larger.
   */
  Minimum = "MINIMUM",

  /**
   * Allow dragging up or to the left, depending on the sash orientation.
   *
   * Some OSs allow customizing the mouse cursor differently whenever
   * some resizable component can't be any larger, but can be smaller.
   */
  Maximum = "MAXIMUM",

  /** Enable dragging. */
  Enabled = "ENABLED",
}

let globalSize = isIOS ? 20 : 8;

const onDidChangeGlobalSize = new EventEmitter();

export function setGlobalSashSize(size: number): void {
  globalSize = size;
  onDidChangeGlobalSize.emit("onDidChangeGlobalSize", size);
}

export interface SashLayoutProvider {}

/** A vertical sash layout provider provides position and height for a sash. */
export interface VerticalSashLayoutProvider extends SashLayoutProvider {
  getVerticalSashLeft(sash: Sash): number;
  getVerticalSashTop?(sash: Sash): number;
  getVerticalSashHeight?(sash: Sash): number;
}

/** A horizontal sash layout provider provides position and width for a sash. */
export interface HorizontalSashLayoutProvider extends SashLayoutProvider {
  getHorizontalSashTop(sash: Sash): number;
  getHorizontalSashLeft?(sash: Sash): number;
  getHorizontalSashWidth?(sash: Sash): number;
}

/** How long after a wheel event scrolling still counts as the user's, in ms. */
const WHEEL_SCROLL_DURATION = 500;

/**
 * The {@link Sash} is the UI component which allows the user to resize other
 * components. It's usually an invisible horizontal or vertical line which, when
 * hovered, becomes highlighted and can be dragged along the perpendicular dimension
 * to its direction.
 */
export class Sash extends EventEmitter implements Disposable {
  private el: HTMLElement;
  private layoutProvider: SashLayoutProvider;
  private orientation!: Orientation;
  private size: number;
  private hoverDelay = 300;
  private hoverDelayer = debounce(
    (el) => el.classList.add("sash-hover", styles.hover),
    this.hoverDelay,
  );
  private finishDrag: (() => void) | undefined;
  private dragPointerId: number | undefined;

  private _state: SashState = SashState.Enabled;
  get state(): SashState {
    return this._state;
  }

  /**
   * The state of a sash defines whether it can be interacted with by the user
   * as well as what mouse cursor to use, when hovered.
   */
  set state(state: SashState) {
    if (this._state === state) {
      return;
    }

    this.el.classList.toggle(styles.disabled, state === SashState.Disabled);
    this.el.classList.toggle("sash-disabled", state === SashState.Disabled);
    this.el.classList.toggle(styles.minimum, state === SashState.Minimum);
    this.el.classList.toggle("sash-minimum", state === SashState.Minimum);
    this.el.classList.toggle(styles.maximum, state === SashState.Maximum);
    this.el.classList.toggle("sash-maximum", state === SashState.Maximum);

    this._state = state;

    this.emit("enablementChange", state);
  }

  /**
   * Create a new vertical sash.
   *
   * @param container A DOM node to append the sash to.
   * @param verticalLayoutProvider A vertical layout provider.
   * @param options The options.
   */
  constructor(
    container: HTMLElement,
    layoutProvider: VerticalSashLayoutProvider,
    options: SashOptions,
  );

  /**
   * Create a new horizontal sash.
   *
   * @param container A DOM node to append the sash to.
   * @param horizontalLayoutProvider A horizontal layout provider.
   * @param options The options.
   */
  constructor(
    container: HTMLElement,
    layoutProvider: HorizontalSashLayoutProvider,
    options: SashOptions,
  );
  constructor(
    container: HTMLElement,
    layoutProvider: SashLayoutProvider,
    options: SashOptions,
  ) {
    super();

    this.el = document.createElement("div");
    this.el.classList.add("sash", styles.sash);
    this.el.dataset.testid = "sash";
    container.append(this.el);

    if (isMacintosh) {
      this.el.classList.add("sash-mac", styles.mac);
    }

    this.el.addEventListener("pointerdown", this.onPointerStart);
    this.el.addEventListener("dblclick", this.onPointerDoublePress);
    this.el.addEventListener("mouseenter", this.onMouseEnter);
    this.el.addEventListener("mouseleave", this.onMouseLeave);

    if (typeof options.size === "number") {
      this.size = options.size;

      if (options.orientation === Orientation.Vertical) {
        this.el.style.width = `${this.size}px`;
      } else {
        this.el.style.height = `${this.size}px`;
      }
    } else {
      this.size = globalSize;

      onDidChangeGlobalSize.on(
        "onDidChangeGlobalSize",
        this.onDidChangeGlobalSize,
      );
    }

    this.layoutProvider = layoutProvider;

    this.orientation = options.orientation ?? Orientation.Vertical;

    if (this.orientation === Orientation.Horizontal) {
      this.el.classList.add("sash-horizontal", styles.horizontal);
      this.el.classList.remove("sash-vertical", styles.vertical);
    } else {
      this.el.classList.remove("sash-horizontal", styles.horizontal);
      this.el.classList.add("sash-vertical", styles.vertical);
    }

    this.layout();
  }

  private onDidChangeGlobalSize = (size: number): void => {
    this.size = size;
    this.layout();
  };

  private onPointerStart = (event: PointerEvent) => {
    if (this.finishDrag && event.pointerId !== this.dragPointerId) {
      return;
    }

    this.endDrag();

    const startX = event.clientX;
    const startY = event.clientY;

    const startEvent: SashEvent = {
      startX,
      currentX: startX,
      startY,
      currentY: startY,
    };

    this.el.classList.add("sash-active", styles.active);

    this.emit("start", startEvent);

    const pointerId = event.pointerId;
    this.el.setPointerCapture(pointerId);

    // Client coordinates don't include document scrolling. Add back scrolling
    // done with the wheel or trackpad, so that the sash stays on the pointer.
    // Leave out scrolling caused by the resize itself, which would feed back
    // into the drag.
    const userScroll = { x: 0, y: 0 };
    let lastScrollX = window.scrollX;
    let lastScrollY = window.scrollY;
    let lastWheelTime = -Infinity;

    const trackScroll = () => {
      const { scrollX, scrollY } = window;

      if (performance.now() - lastWheelTime < WHEEL_SCROLL_DURATION) {
        const root = document.documentElement;

        // A page that got shorter forces the scroll position back. Measure
        // from the forced position, so that only the user's part is counted.
        userScroll.x +=
          scrollX - Math.min(lastScrollX, root.scrollWidth - root.clientWidth);
        userScroll.y +=
          scrollY -
          Math.min(lastScrollY, root.scrollHeight - root.clientHeight);
      }

      lastScrollX = scrollX;
      lastScrollY = scrollY;
    };

    const onWheel = () => {
      // Set this first: the page may have scrolled before the event arrives
      lastWheelTime = performance.now();
      trackScroll();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) {
        return;
      }

      event.preventDefault();
      trackScroll();

      const moveEvent: SashEvent = {
        startX,
        currentX: event.clientX + userScroll.x,
        startY,
        currentY: event.clientY + userScroll.y,
      };

      this.emit("change", moveEvent);
    };

    const onPointerUp = (event: PointerEvent): void => {
      if (event.pointerId !== pointerId) {
        return;
      }

      event.preventDefault();
      finish();
    };

    const onPointerCancel = (event: PointerEvent): void => {
      if (event.pointerId === pointerId) {
        finish();
      }
    };

    // Detaches the drag before emitting "end", so the drag is torn down even
    // if an "end" listener throws.
    const finish = (): void => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", trackScroll);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);

      if (this.el.hasPointerCapture?.(pointerId)) {
        this.el.releasePointerCapture(pointerId);
      }

      this.el.classList.remove("sash-active", styles.active);
      this.hoverDelayer.cancel();

      this.finishDrag = undefined;
      this.dragPointerId = undefined;

      this.emit("end");
    };

    this.finishDrag = finish;
    this.dragPointerId = pointerId;

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("scroll", trackScroll);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
  };

  /**
   * Ends the drag in progress, if any, emitting "end" as if the pointer had
   * been released.
   */
  public endDrag(): void {
    this.finishDrag?.();
  }

  private onPointerDoublePress = (): void => {
    this.emit("reset");
  };

  private onMouseEnter = (): void => {
    if (this.el.classList.contains(styles.active)) {
      this.hoverDelayer.cancel();
      this.el.classList.add("sash-hover", styles.hover);
    } else {
      this.hoverDelayer(this.el);
    }
  };

  private onMouseLeave = (): void => {
    this.hoverDelayer.cancel();
    this.el.classList.remove("sash-hover", styles.hover);
  };

  /**
   * Layout the sash. The sash will size and position itself
   * based on its provided {@link SashLayoutProvider layout provider}.
   */
  public layout(): void {
    if (this.orientation === Orientation.Vertical) {
      const verticalProvider = this
        .layoutProvider as VerticalSashLayoutProvider;

      this.el.style.left =
        verticalProvider.getVerticalSashLeft(this) - this.size / 2 + "px";

      if (verticalProvider.getVerticalSashTop) {
        this.el.style.top = verticalProvider.getVerticalSashTop(this) + "px";
      }

      if (verticalProvider.getVerticalSashHeight) {
        this.el.style.height =
          verticalProvider.getVerticalSashHeight(this) + "px";
      }
    } else {
      const horizontalProvider = this
        .layoutProvider as HorizontalSashLayoutProvider;

      this.el.style.top =
        horizontalProvider.getHorizontalSashTop(this) - this.size / 2 + "px";

      if (horizontalProvider.getHorizontalSashLeft) {
        this.el.style.left =
          horizontalProvider.getHorizontalSashLeft(this) + "px";
      }

      if (horizontalProvider.getHorizontalSashWidth) {
        this.el.style.width =
          horizontalProvider.getHorizontalSashWidth(this) + "px";
      }
    }
  }

  public dispose(): void {
    this.endDrag();

    this.el.removeEventListener("pointerdown", this.onPointerStart);
    this.el.removeEventListener("dblclick", this.onPointerDoublePress);
    this.el.removeEventListener("mouseenter", this.onMouseEnter);
    this.el.removeEventListener("mouseleave", this.onMouseLeave);

    onDidChangeGlobalSize.off(
      "onDidChangeGlobalSize",
      this.onDidChangeGlobalSize,
    );

    this.hoverDelayer.cancel();
    this.removeAllListeners();

    this.el.remove();
  }
}
