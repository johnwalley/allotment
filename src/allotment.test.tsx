import React, { act } from "react";
import { flushSync } from "react-dom";
import { createRoot, Root } from "react-dom/client";

import { Allotment, AllotmentHandle } from "./index";
import { SplitView } from "./split-view";

class ResizeObserverMock {
  static instances: ResizeObserverMock[] = [];

  constructor(private callback: ResizeObserverCallback) {
    ResizeObserverMock.instances.push(this);
  }

  observe() {}
  unobserve() {}

  disconnect() {
    ResizeObserverMock.instances = ResizeObserverMock.instances.filter(
      (instance) => instance !== this,
    );
  }

  trigger(width: number, height: number) {
    this.callback(
      [
        {
          contentRect: { width, height },
          contentBoxSize: [{ inlineSize: width, blockSize: height }],
        } as unknown as ResizeObserverEntry,
      ],
      this as unknown as ResizeObserver,
    );
  }
}

describe("Allotment", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    (globalThis as any).ResizeObserver ??= ResizeObserverMock;
  });

  beforeEach(() => {
    ResizeObserverMock.instances = [];
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.restoreAllMocks();
  });

  test("double-clicking a sash calls the latest onReset", () => {
    const firstOnReset = jest.fn();
    const secondOnReset = jest.fn();

    const render = (onReset: () => void) =>
      act(() => {
        root.render(
          <Allotment defaultSizes={[100, 100]} onReset={onReset}>
            <div key="a" />
            <div key="b" />
          </Allotment>,
        );
      });

    render(firstOnReset);
    render(secondOnReset);

    const sash = container.querySelector(".sash");
    expect(sash).not.toBeNull();

    act(() => {
      sash!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    });

    expect(firstOnReset).not.toHaveBeenCalled();
    expect(secondOnReset).toHaveBeenCalledTimes(1);
  });

  const resize = (width: number, height: number) =>
    act(() => {
      ResizeObserverMock.instances.forEach((observer) =>
        observer.trigger(width, height),
      );
    });

  const renderPanes = (keys: string[]) =>
    act(() => {
      root.render(
        <Allotment defaultSizes={[100, 200, 300]}>
          {keys.map((key) => (
            <Allotment.Pane key={key} className={`pane-${key}`}>
              {key}
            </Allotment.Pane>
          ))}
        </Allotment>,
      );
    });

  const layoutOf = (key: string) => {
    const pane = container.querySelector<HTMLElement>(`.pane-${key}`);

    return { left: pane!.style.left, width: pane!.style.width };
  };

  test("reordering panes keeps the split view in sync on later renders", () => {
    renderPanes(["A", "B", "C"]);
    resize(600, 400);

    expect(layoutOf("A")).toEqual({ left: "0px", width: "100px" });
    expect(layoutOf("B")).toEqual({ left: "100px", width: "200px" });
    expect(layoutOf("C")).toEqual({ left: "300px", width: "300px" });

    const moveView = jest.spyOn(SplitView.prototype, "moveView");

    renderPanes(["C", "A", "B"]);

    expect(moveView).toHaveBeenCalledTimes(1);
    expect(moveView).toHaveBeenCalledWith(
      container.querySelector(".pane-C"),
      2,
      0,
    );
    expect(layoutOf("C")).toEqual({ left: "0px", width: "300px" });
    expect(layoutOf("A")).toEqual({ left: "300px", width: "100px" });
    expect(layoutOf("B")).toEqual({ left: "400px", width: "200px" });

    moveView.mockClear();

    // Same order again: the split view already matches, so nothing may move
    renderPanes(["C", "A", "B"]);

    expect(moveView).not.toHaveBeenCalled();
    expect(layoutOf("C")).toEqual({ left: "0px", width: "300px" });
    expect(layoutOf("A")).toEqual({ left: "300px", width: "100px" });
    expect(layoutOf("B")).toEqual({ left: "400px", width: "200px" });
  });

  test("reset() resizes a pane with preferredSize={0} to zero", () => {
    const ref = React.createRef<AllotmentHandle>();

    act(() => {
      root.render(
        <Allotment ref={ref} defaultSizes={[100, 100]}>
          <Allotment.Pane key="a" minSize={0} preferredSize={0}>
            <div />
          </Allotment.Pane>
          <Allotment.Pane key="b" minSize={0}>
            <div />
          </Allotment.Pane>
        </Allotment>,
      );
    });

    act(() => {
      ref.current!.reset();
    });

    const panes = container.querySelectorAll<HTMLElement>(".split-view-view");

    expect(panes).toHaveLength(2);
    expect(panes[0].style.width).toBe("0px");
    expect(panes[1].style.width).toBe("200px");
  });

  test.each([
    [0, "0px"],
    [50, "50px"],
    ["50px", "50px"],
    ["", "100px"],
    [undefined, "100px"],
  ])("reset() with preferredSize=%p sizes the pane to %s", (size, width) => {
    const ref = React.createRef<AllotmentHandle>();
    const onChange = jest.fn();

    act(() => {
      root.render(
        <Allotment ref={ref} defaultSizes={[100, 100]} onChange={onChange}>
          <Allotment.Pane key="a" minSize={0} preferredSize={size}>
            <div />
          </Allotment.Pane>
          <Allotment.Pane key="b" minSize={0}>
            <div />
          </Allotment.Pane>
        </Allotment>,
      );
    });

    act(() => {
      ref.current!.reset();
    });

    const panes = container.querySelectorAll<HTMLElement>(".split-view-view");

    expect(panes[0].style.width).toBe(width);
    expect(onChange.mock.calls.flat(2).every(Number.isFinite)).toBe(true);
  });

  test("a pane added with preferredSize={0} starts at zero", () => {
    const originalResizeObserver = globalThis.ResizeObserver;

    // Report a 300x100 container so that Allotment adds new panes.
    class SizedResizeObserver {
      constructor(private callback: ResizeObserverCallback) {}
      observe(target: Element) {
        this.callback(
          [
            {
              target,
              contentRect: { width: 300, height: 100 },
            } as unknown as ResizeObserverEntry,
          ],
          this as unknown as ResizeObserver,
        );
      }
      unobserve() {}
      disconnect() {}
    }

    globalThis.ResizeObserver =
      SizedResizeObserver as unknown as typeof ResizeObserver;

    const render = (withC: boolean) =>
      act(() => {
        root.render(
          <Allotment defaultSizes={[150, 150]}>
            <Allotment.Pane key="a" minSize={0}>
              <div />
            </Allotment.Pane>
            <Allotment.Pane key="b" minSize={0}>
              <div />
            </Allotment.Pane>
            {withC && (
              <Allotment.Pane key="c" minSize={0} preferredSize={0}>
                <div />
              </Allotment.Pane>
            )}
          </Allotment>,
        );
      });

    try {
      render(false);
      render(true);
    } finally {
      globalThis.ResizeObserver = originalResizeObserver;
    }

    const panes = container.querySelectorAll<HTMLElement>(".split-view-view");

    expect(panes).toHaveLength(3);
    expect(panes[2].style.width).toBe("0px");
  });

  test("changing minSize on Allotment resizes children without a Pane", () => {
    const render = (minSize?: number) =>
      act(() => {
        root.render(
          <Allotment defaultSizes={[100, 500]} minSize={minSize}>
            <div key="a" />
            <div key="b" />
          </Allotment>,
        );
      });

    const widths = () =>
      [...container.querySelectorAll<HTMLElement>(".split-view-view")].map(
        (pane) => pane.style.width,
      );

    render();
    resize(600, 400);
    expect(widths()).toEqual(["100px", "500px"]);

    render(250);
    expect(widths()).toEqual(["250px", "350px"]);
  });

  test("onChange can remove a pane when changing limits resizes it", () => {
    const sizes: number[][] = [];

    function App({ minSize }: { minSize: number }) {
      const [keys, setKeys] = React.useState(["a", "b", "c"]);

      return (
        <Allotment
          defaultSizes={[100, 100, 400]}
          minSize={minSize}
          onChange={(next) => {
            sizes.push(next);

            if (next[0] === 150) {
              flushSync(() => setKeys(["b", "c"]));
            }
          }}
        >
          {keys.map((key) => (
            <Allotment.Pane key={key} className={`pane-${key}`}>
              {key}
            </Allotment.Pane>
          ))}
        </Allotment>
      );
    }

    // React defers flushSync inside an effect, and warns about it
    jest.spyOn(console, "error").mockImplementation(() => {});

    act(() => root.render(<App minSize={50} />));
    resize(600, 400);
    sizes.length = 0;
    act(() => root.render(<App minSize={150} />));

    expect(sizes).toEqual([
      [150, 150, 300],
      [150, 450],
    ]);
    expect(layoutOf("b")).toEqual({ left: "0px", width: "150px" });
    expect(layoutOf("c")).toEqual({ left: "150px", width: "450px" });
  });

  test("reset() uses the preferredSize of each pane after a reorder", () => {
    const ref = React.createRef<AllotmentHandle>();

    const render = (keys: string[]) =>
      act(() => {
        root.render(
          <Allotment ref={ref} defaultSizes={[300, 300]}>
            {keys.map((key) => (
              <Allotment.Pane
                key={key}
                className={`pane-${key}`}
                preferredSize={key === "a" ? 125 : undefined}
              >
                {key}
              </Allotment.Pane>
            ))}
          </Allotment>,
        );
      });

    render(["b", "a"]);
    resize(600, 400);
    render(["a", "b"]);
    act(() => ref.current!.reset());

    expect(layoutOf("b").width).toBe("475px");
    expect(layoutOf("a").width).toBe("125px");
  });
});
