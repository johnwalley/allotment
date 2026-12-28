import {
  ComponentType,
  Fragment,
  lazy,
  PointerEvent,
  StrictMode,
  Suspense,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

import { Allotment, AllotmentProps } from "../../src";
import type { PaneProps } from "../../src/allotment";

export interface PaneConfig extends Omit<PaneProps, "children"> {
  id: string;
  /** Stop pointer events in the pane from reaching the window. */
  stopPointerEvents?: boolean;
}

/** What to render. It has to be serializable, as it's sent from the test. */
export interface FixtureConfig {
  panes: PaneConfig[];
  allotment?: Pick<
    AllotmentProps,
    "defaultSizes" | "maxSize" | "minSize" | "separator" | "snap" | "vertical"
  >;
  /**
   * Name of the `onVisibleChange` handler, included in its events. `null` leaves
   * the handler out.
   */
  visibleChangeHandler?: string | null;
  /** Remove a pane as soon as it's hidden, before `onVisibleChange` returns. */
  removeHiddenPanes?: boolean;
  /** Height of the content above the split view. */
  spaceBefore?: number;
  /**
   * Height of the content below the split view. `"first-pane"` makes it the
   * same size as the first pane, so that a drag changes the height of the page.
   */
  spaceAfter?: number | "first-pane";
  /** Width of the container of the split view. */
  width?: number;
  /** Render in `StrictMode`. This can't change after the first render. */
  strict?: boolean;
  /** Suspend inside the last pane. The boundary is around the fixture. */
  suspended?: boolean;
  /** Render a component in the last pane that loads the first time it's used. */
  lazyContent?: boolean;
}

export type FixtureEvent =
  | { type: "dragStart" | "change" | "dragEnd"; sizes: number[] }
  | {
      type: "visibleChange";
      index: number;
      visible: boolean;
      /** Id of the pane at this index in the render the handler is from. */
      pane: string;
      handler?: string;
    };

declare global {
  interface Window {
    /** Renders the fixture, or updates it if it's already rendered. */
    renderFixture: (config: FixtureConfig) => void;
    /** Callbacks called by the split view, in order. */
    fixtureEvents: FixtureEvent[];
  }
}

const log = (event: FixtureEvent) => window.fixtureEvents.push(event);

const stopPropagation = (event: PointerEvent) => event.stopPropagation();

const never = new Promise<never>(() => {});

function Suspend(): null {
  throw never;
}

const LazyContent = lazy(
  () =>
    new Promise<{ default: ComponentType }>((resolve) =>
      setTimeout(() => resolve({ default: () => <p>Lazy content</p> }), 100),
    ),
);

function Fixture({ config }: { config: FixtureConfig }) {
  const {
    allotment,
    lazyContent,
    panes: allPanes,
    removeHiddenPanes = false,
    spaceBefore = 0,
    spaceAfter = 0,
    suspended,
    visibleChangeHandler,
    width = 600,
  } = config;

  const [firstPaneSize, setFirstPaneSize] = useState(0);
  const [visibility, setVisibility] = useState<Record<string, boolean>>({});

  const panes = removeHiddenPanes
    ? allPanes.filter(({ id }) => visibility[id] !== false)
    : allPanes;
  const lastPane = panes[panes.length - 1]?.id;

  const onVisibleChange = (index: number, visible: boolean) => {
    log({
      type: "visibleChange",
      index,
      visible,
      pane: panes[index].id,
      handler: visibleChangeHandler ?? undefined,
    });

    const update = () =>
      setVisibility((prev) => ({ ...prev, [panes[index].id]: visible }));

    if (removeHiddenPanes) {
      flushSync(update);
    } else {
      update();
    }
  };

  return (
    <>
      <div style={{ height: spaceBefore }} />
      <div
        data-testid="container"
        style={{ width, height: 600, margin: "0 50px" }}
      >
        <Allotment
          {...allotment}
          onDragStart={(sizes) => log({ type: "dragStart", sizes })}
          onChange={(sizes) => {
            log({ type: "change", sizes });
            // Only when needed: rendering during a drag passes `visible` again,
            // which reopens a pane that has just snapped closed
            if (spaceAfter === "first-pane") {
              setFirstPaneSize(sizes[0]);
            }
          }}
          onDragEnd={(sizes) => log({ type: "dragEnd", sizes })}
          onVisibleChange={
            visibleChangeHandler === null ? undefined : onVisibleChange
          }
        >
          {panes.map(({ id, stopPointerEvents, visible, ...props }) => (
            <Allotment.Pane
              key={id}
              {...props}
              visible={
                visible === undefined ? visible : (visibility[id] ?? visible)
              }
            >
              <div
                data-pane={id}
                style={{ height: "100%" }}
                onPointerMove={stopPointerEvents ? stopPropagation : undefined}
                onPointerUp={stopPointerEvents ? stopPropagation : undefined}
              >
                {id === lastPane && suspended && <Suspend />}
                {id === lastPane && lazyContent && <LazyContent />}
              </div>
            </Allotment.Pane>
          ))}
        </Allotment>
      </div>
      <div
        style={{
          height: spaceAfter === "first-pane" ? firstPaneSize : spaceAfter,
        }}
      />
    </>
  );
}

const root = createRoot(document.getElementById("root")!);

window.fixtureEvents = [];
window.renderFixture = (config) => {
  const Mode = config.strict ? StrictMode : Fragment;

  flushSync(() =>
    root.render(
      <Mode>
        <Suspense fallback="Loading">
          <Fixture config={config} />
        </Suspense>
      </Mode>,
    ),
  );
};
