import classNames from "classnames";
import equal from "fast-deep-equal/es6";
import clamp from "lodash.clamp";
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useResizeObserver } from "usehooks-ts";

import styles from "./allotment.module.css";
import { warnIfUnstyled } from "./helpers/check-styles";
import { isIOS } from "./helpers/platform";
import useIsomorphicLayoutEffect from "./helpers/use-isomorphic-layout-effect";
import { LayoutService } from "./layout-service";
import { PaneView } from "./pane-view";
import { Orientation, setGlobalSashSize } from "./sash";
import {
  LayoutPriority,
  Sizing,
  SplitView,
  SplitViewDescriptor,
  SplitViewOptions,
} from "./split-view";

function isPane(item: React.ReactNode | typeof Pane): item is typeof Pane {
  return (item as any).type.displayName === "Allotment.Pane";
}

// `0` is a valid preferred size, so a truthiness check would drop it. An empty
// string still means "no preferred size".
function hasPreferredSize(
  props: PaneProps | undefined,
): props is PaneProps & { preferredSize: number | string } {
  return props?.preferredSize !== undefined && props.preferredSize !== "";
}

function isPaneProps(props: AllotmentProps | PaneProps): props is PaneProps {
  return (
    (props as PaneProps).minSize !== undefined ||
    (props as PaneProps).maxSize !== undefined ||
    (props as PaneProps).preferredSize !== undefined ||
    (props as PaneProps).priority !== undefined ||
    (props as PaneProps).visible !== undefined
  );
}

export interface CommonProps {
  /** Sets a className attribute on the outer component */
  className?: string;
  /** Maximum size of each element */
  maxSize?: number;
  /** Minimum size of each element */
  minSize?: number;
  /** Enable snap to zero size */
  snap?: boolean;
}

export type PaneProps = {
  children: React.ReactNode;
  /**
   * Preferred size of this pane. Allotment will attempt to use this size when adding this pane (including on initial mount) as well as when a user double clicks a sash, or the `reset` method is called on the Allotment instance.
   * @remarks The size can either be a number or a string. If it is a number it will be interpreted as a number of pixels. If it is a string it should end in either "px" or "%". If it ends in "px" it will be interpreted as a number of pixels, e.g. "120px". If it ends in "%" it will be interpreted as a percentage of the size of the Allotment component, e.g. "50%".
   */
  preferredSize?: number | string;
  /**
   * The priority of the pane when the layout algorithm runs. Panes with higher priority will be resized first.
   * @remarks Only used when `proportionalLayout` is false.
   */
  priority?: LayoutPriority;
  /** Whether the pane should be visible */
  visible?: boolean;
} & CommonProps;

/**
 * Pane component.
 */
export const Pane = forwardRef<HTMLDivElement, PaneProps>(
  ({ className, children }: PaneProps, ref) => {
    return (
      <div
        ref={ref}
        className={classNames(
          "split-view-view",
          styles.splitViewView,
          className,
        )}
      >
        {children}
      </div>
    );
  },
);

Pane.displayName = "Allotment.Pane";

export type AllotmentHandle = {
  reset: () => void;
  resize: (sizes: number[]) => void;
};

export type AllotmentProps = {
  children: React.ReactNode;
  /** Initial size of each element */
  defaultSizes?: number[];
  /** The id to set on the SplitView component. */
  id?: string;
  /** Resize each view proportionally when resizing container */
  proportionalLayout?: boolean;
  /** Whether to render a separator between panes */
  separator?: boolean;
  /**
   * Initial size of each element
   * @deprecated Use {@link AllotmentProps.defaultSizes defaultSizes} instead
   */
  sizes?: number[];
  /** Direction to split */
  vertical?: boolean;
  /** Callback on drag */
  onChange?: (sizes: number[]) => void;
  /** Callback on reset */
  onReset?: () => void;
  /** Callback on visibility change */
  onVisibleChange?: (index: number, visible: boolean) => void;
  /** Callback on drag start */
  onDragStart?: (sizes: number[]) => void;
  /** Callback on drag end */
  onDragEnd?: (sizes: number[]) => void;
} & CommonProps;

/**
 * React split-pane component.
 */
const Allotment = forwardRef<AllotmentHandle, AllotmentProps>(
  (
    {
      children,
      className,
      id,
      maxSize = Infinity,
      minSize = 30,
      proportionalLayout = true,
      separator = true,
      sizes,
      defaultSizes = sizes,
      snap = false,
      vertical = false,
      onChange,
      onReset,
      onVisibleChange,
      onDragStart,
      onDragEnd,
    },
    ref,
  ) => {
    const containerRef = useRef<HTMLDivElement>(null!);
    const previousKeys = useRef<string[]>([]);
    /** The `visible` prop last applied to each view in the split view */
    const previousVisible = useRef<(boolean | undefined)[]>([]);
    const splitViewPropsRef = useRef(new Map<React.Key, PaneProps>());
    const splitViewRef = useRef<SplitView | null>(null);
    const splitViewViewRef = useRef(new Map<React.Key, HTMLElement>());
    const layoutService = useRef<LayoutService>(new LayoutService());
    const views = useRef<PaneView[]>([]);
    const onResetRef = useRef(onReset);
    const onVisibleChangeRef = useRef(onVisibleChange);

    const [dimensionsInitialized, setDimensionsInitialized] = useState(false);

    if (process.env.NODE_ENV !== "production" && sizes) {
      console.warn(
        `Prop sizes is deprecated. Please use defaultSizes instead.`,
      );
    }

    const childrenArray = useMemo(
      () => React.Children.toArray(children).filter(React.isValidElement),
      [children],
    );

    const resizeToPreferredSize = useCallback((index: number): boolean => {
      const view = views.current?.[index];

      if (typeof view?.preferredSize !== "number") {
        return false;
      }

      splitViewRef.current?.resizeView(index, Math.round(view.preferredSize));

      return true;
    }, []);

    useImperativeHandle(ref, () => ({
      reset: () => {
        if (onReset) {
          onReset();
        } else {
          splitViewRef.current?.distributeViewSizes();

          for (let index = 0; index < views.current.length; index++) {
            resizeToPreferredSize(index);
          }
        }
      },
      resize: (sizes) => {
        splitViewRef.current?.resizeViews(sizes);
      },
    }));

    useIsomorphicLayoutEffect(() => {
      // React also runs this effect again without a new mount: when the tree
      // reappears after suspending, and in StrictMode. The cleanup has disposed
      // the split view by then, but the refs keep their values. If it had been
      // laid out, recreate it as it was, and let the effect below apply any
      // changes to the panes since.
      const previousSplitView = dimensionsInitialized
        ? splitViewRef.current
        : null;

      let initialSizes: SplitViewDescriptor["views"][number]["size"][] = [];

      if (previousSplitView) {
        initialSizes = previousKeys.current.map((_key, index) =>
          previousSplitView.getViewSizing(index),
        );
      } else {
        previousKeys.current = [];
        previousVisible.current = [];

        if (defaultSizes) {
          if (splitViewViewRef.current.size === defaultSizes.length) {
            initialSizes = defaultSizes;
            previousKeys.current = childrenArray.map(
              (child) => child.key as string,
            );
            previousVisible.current = previousKeys.current.map(
              (key) => splitViewPropsRef.current.get(key)?.visible,
            );
          } else {
            console.warn(
              `Expected ${defaultSizes.length} children based on defaultSizes but found ${splitViewViewRef.current.size}`,
            );
          }
        }
      }

      // Drop the views of the disposed split view
      views.current = previousKeys.current.map((key) => {
        const props = splitViewPropsRef.current.get(key);

        return new PaneView(layoutService.current, {
          element: document.createElement("div"),
          minimumSize: props?.minSize ?? minSize,
          maximumSize: props?.maxSize ?? maxSize,
          priority: props?.priority ?? LayoutPriority.Normal,
          ...(hasPreferredSize(props) && {
            preferredSize: props.preferredSize,
          }),
          snap: props?.snap ?? snap,
        });
      });

      const options: SplitViewOptions = {
        orientation: vertical ? Orientation.Vertical : Orientation.Horizontal,
        proportionalLayout,
        ...((previousSplitView || initialSizes.length > 0) && {
          descriptor: {
            size: previousSplitView
              ? layoutService.current.getSize()
              : defaultSizes!.reduce((a, b) => a + b, 0),
            views: views.current.map((view, index) => ({
              // A pane that was removed while suspended has no element. The
              // effect below removes its view.
              container:
                splitViewViewRef.current.get(previousKeys.current[index]) ??
                document.createElement("div"),
              size: initialSizes[index],
              view,
            })),
          },
        }),
      };

      splitViewRef.current = new SplitView(
        containerRef.current,
        options,
        onChange,
        onDragStart,
        onDragEnd,
      );

      splitViewRef.current.on("sashDragStart", () => {
        containerRef.current?.classList.add("split-view-sash-dragging");
      });
      splitViewRef.current.on("sashDragEnd", () => {
        containerRef.current?.classList.remove("split-view-sash-dragging");
      });

      splitViewRef.current.on("sashchange", (_index: number) => {
        const changes: { index: number; visible: boolean }[] = [];

        // Compare with what was last applied to the split view. The latest props
        // may be from a render that is still being applied, as removing a pane
        // ends any drag in progress
        previousVisible.current.forEach((previous, index) => {
          if (previous !== undefined && splitViewRef.current) {
            const visible = splitViewRef.current.isViewVisible(index);

            if (previous !== visible) {
              changes.push({ index, visible });
            }
          }
        });

        // The callback may synchronously add or remove panes, so work out all
        // the changes first, and report them to the handler from the same render
        const handler = onVisibleChangeRef.current;

        for (const { index, visible } of changes) {
          handler?.(index, visible);
        }
      });

      splitViewRef.current.on("sashreset", (index: number) => {
        if (onResetRef.current) {
          onResetRef.current();
        } else {
          if (resizeToPreferredSize(index)) {
            return;
          }

          if (resizeToPreferredSize(index + 1)) {
            return;
          }

          splitViewRef.current?.distributeViewSizes();
        }
      });

      if (previousSplitView) {
        // Position the new sashes. The resize observer only does this if the
        // size of the container changes.
        splitViewRef.current.layout();
      }

      const that = splitViewRef.current;

      return () => {
        that.dispose();
      };
    }, []);

    /**
     * Add, remove or update views as children change
     */
    useIsomorphicLayoutEffect(() => {
      if (dimensionsInitialized) {
        const keys = childrenArray.map((child) => child.key as string);
        const panes = [...previousKeys.current];

        const enter = keys.filter((key) => !previousKeys.current.includes(key));
        const update = keys.filter((key) => previousKeys.current.includes(key));
        const exit = previousKeys.current.map((key) => !keys.includes(key));

        for (let index = exit.length - 1; index >= 0; index--) {
          if (exit[index]) {
            splitViewRef.current?.removeView(index);
            panes.splice(index, 1);
            views.current.splice(index, 1);
          }
        }

        for (const enterKey of enter) {
          const props = splitViewPropsRef.current.get(enterKey);

          const view = new PaneView(layoutService.current, {
            element: document.createElement("div"),
            minimumSize: props?.minSize ?? minSize,
            maximumSize: props?.maxSize ?? maxSize,
            priority: props?.priority ?? LayoutPriority.Normal,
            ...(hasPreferredSize(props) && {
              preferredSize: props.preferredSize,
            }),
            snap: props?.snap ?? snap,
          });

          splitViewRef.current?.addView(
            splitViewViewRef.current.get(enterKey)!,
            view,
            Sizing.Distribute,
            keys.findIndex((key) => key === enterKey),
          );

          panes.splice(
            keys.findIndex((key) => key === enterKey),
            0,
            enterKey,
          );

          views.current.splice(
            keys.findIndex((key) => key === enterKey),
            0,
            view,
          );
        }

        // Move panes if order has changed
        while (!equal(keys, panes)) {
          for (const [i, key] of keys.entries()) {
            const index = panes.findIndex((pane) => pane === key);

            if (index !== i) {
              splitViewRef.current?.moveView(
                splitViewViewRef.current.get(key) as HTMLElement,
                index,
                i,
              );

              const tempKey = panes[index];
              panes.splice(index, 1);
              panes.splice(i, 0, tempKey);

              break;
            }
          }
        }

        for (const enterKey of enter) {
          const index = keys.findIndex((key) => key === enterKey);

          const preferredSize = views.current[index].preferredSize;

          if (preferredSize !== undefined) {
            splitViewRef.current?.resizeView(index, preferredSize);
          }
        }

        for (const updateKey of [...enter, ...update]) {
          const props = splitViewPropsRef.current.get(updateKey);
          const index = keys.findIndex((key) => key === updateKey);

          if (props && isPaneProps(props)) {
            if (props.visible !== undefined) {
              if (
                splitViewRef.current?.isViewVisible(index) !== props.visible
              ) {
                splitViewRef.current?.setViewVisible(index, props.visible);
              }
            }
          }
        }

        for (const updateKey of update) {
          const props = splitViewPropsRef.current.get(updateKey);
          const index = keys.findIndex((key) => key === updateKey);

          if (props && isPaneProps(props)) {
            if (
              props.preferredSize !== undefined &&
              views.current[index].preferredSize !== props.preferredSize
            ) {
              views.current[index].preferredSize = props.preferredSize;
            }

            let sizeChanged = false;

            if (
              props.minSize !== undefined &&
              views.current[index].minimumSize !== props.minSize
            ) {
              views.current[index].minimumSize = props.minSize;
              sizeChanged = true;
            }

            if (
              props.maxSize !== undefined &&
              views.current[index].maximumSize !== props.maxSize
            ) {
              views.current[index].maximumSize = props.maxSize;
              sizeChanged = true;
            }

            if (sizeChanged) {
              splitViewRef.current?.layout();
            }
          }
        }

        // The split view now matches keys, including after a pure reorder
        previousKeys.current = keys;
        previousVisible.current = keys.map(
          (key) => splitViewPropsRef.current.get(key)?.visible,
        );
      }
    }, [childrenArray, dimensionsInitialized, maxSize, minSize, snap]);

    // Keep the callbacks up to date. This has to come after the effect above:
    // removing a pane ends any drag in progress, which should call the callbacks
    // from the render that the panes being dragged belong to.
    useIsomorphicLayoutEffect(() => {
      onResetRef.current = onReset;
      onVisibleChangeRef.current = onVisibleChange;

      if (splitViewRef.current) {
        splitViewRef.current.onDidChange = onChange;
        splitViewRef.current.onDidDragStart = onDragStart;
        splitViewRef.current.onDidDragEnd = onDragEnd;
      }
    }, [onChange, onDragEnd, onDragStart, onReset, onVisibleChange]);

    useResizeObserver({
      ref: containerRef,
      onResize: ({ width, height }) => {
        if (width && height) {
          splitViewRef.current?.layout(vertical ? height : width);
          layoutService.current.setSize(vertical ? height : width);
          setDimensionsInitialized(true);
        }
      },
    });

    useEffect(() => {
      if (isIOS) {
        setSashSize(20);
      }
    }, []);

    useEffect(() => {
      // Not in tests, which often leave out stylesheets on purpose
      if (process.env.NODE_ENV === "development") {
        return warnIfUnstyled(containerRef.current);
      }
    }, []);

    return (
      <div
        ref={containerRef}
        className={classNames(
          "split-view",
          vertical ? "split-view-vertical" : "split-view-horizontal",
          { "split-view-separator-border": separator },
          styles.splitView,
          vertical ? styles.vertical : styles.horizontal,
          { [styles.separatorBorder]: separator },
          className,
        )}
        id={id}
      >
        <div
          className={classNames(
            "split-view-container",
            styles.splitViewContainer,
          )}
        >
          {React.Children.toArray(children).map((child) => {
            if (!React.isValidElement(child)) {
              return null;
            }

            // toArray flattens and converts nulls to non-null keys
            const key = child.key!;

            if (isPane(child)) {
              splitViewPropsRef.current.set(key, child.props);

              return React.cloneElement(child as React.ReactElement, {
                key: key,
                ref: (el: HTMLElement | null) => {
                  // React 19 passes refs as props; reading element.ref warns.
                  const isReact19 = parseInt(React.version, 10) >= 19;
                  const ref: React.Ref<HTMLElement> | undefined = isReact19
                    ? (child.props as { ref?: React.Ref<HTMLElement> }).ref
                    : (child as any).ref;

                  let cleanup: unknown;
                  if (typeof ref === "function") {
                    cleanup = ref(el);
                  } else if (ref) {
                    (
                      ref as React.MutableRefObject<HTMLElement | null>
                    ).current = el;
                  }

                  if (el) {
                    splitViewViewRef.current.set(key, el);
                  } else {
                    splitViewViewRef.current.delete(key);
                  }

                  if (isReact19 && el && typeof cleanup === "function") {
                    return () => {
                      cleanup();
                      splitViewViewRef.current.delete(key);
                    };
                  }
                },
              });
            } else {
              return (
                <Pane
                  key={key}
                  ref={(el: HTMLElement | null) => {
                    if (el) {
                      splitViewViewRef.current.set(key, el);
                    } else {
                      splitViewViewRef.current.delete(key);
                    }
                  }}
                >
                  {child}
                </Pane>
              );
            }
          })}
        </div>
      </div>
    );
  },
);

Allotment.displayName = "Allotment";

/**
 * Set sash size. This is set in both css and js and this function keeps the two in sync.
 *
 * @param sashSize Sash size in pixels
 */
export function setSashSize(sashSize: number) {
  const size = clamp(sashSize, 4, 20);
  const hoverSize = clamp(sashSize, 1, 8);

  document.documentElement.style.setProperty("--sash-size", size + "px");
  document.documentElement.style.setProperty(
    "--sash-hover-size",
    hoverSize + "px",
  );

  setGlobalSashSize(size);
}

export default Object.assign(Allotment, { Pane: Pane });
