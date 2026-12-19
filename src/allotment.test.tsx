import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";

import { Allotment } from "./index";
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
});
