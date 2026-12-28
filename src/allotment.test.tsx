import React, { act } from "react";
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

  test("reset() uses an equal share after preferredSize is removed", () => {
    const ref = React.createRef<AllotmentHandle>();

    const render = (preferredSize?: number | string) =>
      act(() => {
        root.render(
          <Allotment ref={ref} defaultSizes={[300, 300]}>
            <Allotment.Pane key="a" preferredSize={preferredSize}>
              <div />
            </Allotment.Pane>
            <Allotment.Pane key="b">
              <div />
            </Allotment.Pane>
          </Allotment>,
        );
      });

    render(125);
    resize(600, 400);

    render(undefined);

    act(() => {
      ref.current!.reset();
    });

    const panes = container.querySelectorAll<HTMLElement>(".split-view-view");
    expect(panes[0].style.width).toBe("300px");
    expect(panes[1].style.width).toBe("300px");
  });

  test("reset() reflects preferredSize unit changes between percentage and pixels", () => {
    const ref = React.createRef<AllotmentHandle>();

    const render = (preferredSize: number | string) =>
      act(() => {
        root.render(
          <Allotment ref={ref} defaultSizes={[200, 200]}>
            <Allotment.Pane key="a" preferredSize={preferredSize}>
              <div />
            </Allotment.Pane>
            <Allotment.Pane key="b">
              <div />
            </Allotment.Pane>
          </Allotment>,
        );
      });

    // Percentage -> equivalent pixels in 400px container, then grow to 600px
    render("50%");
    resize(400, 400);

    render(200);
    resize(600, 400);

    act(() => {
      ref.current!.reset();
    });

    let panes = container.querySelectorAll<HTMLElement>(".split-view-view");
    expect(panes[0].style.width).toBe("200px");
    expect(panes[1].style.width).toBe("400px");

    // Pixels -> equivalent percentage in 400px container, then grow to 600px
    resize(400, 400);
    render("50%");
    resize(600, 400);

    act(() => {
      ref.current!.reset();
    });

    panes = container.querySelectorAll<HTMLElement>(".split-view-view");
    expect(panes[0].style.width).toBe("300px");
    expect(panes[1].style.width).toBe("300px");
  });
});
