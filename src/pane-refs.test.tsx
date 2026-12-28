import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";

import { Allotment } from "./index";

describe("Allotment.Pane refs", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    (globalThis as any).ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.restoreAllMocks();
  });

  const render = (ref: React.Ref<HTMLDivElement> | null) =>
    act(() => {
      root.render(
        <Allotment>
          <Allotment.Pane ref={ref}>pane</Allotment.Pane>
        </Allotment>,
      );
    });

  const clear = () => act(() => root.render(<></>));

  test("callback refs receive the pane element on mount and null on unmount", () => {
    const ref = jest.fn();

    render(ref);
    const pane = container.querySelector(".split-view-view");
    expect(pane).not.toBeNull();
    expect(ref).toHaveBeenLastCalledWith(pane);
    expect(ref).not.toHaveProperty("current");

    clear();
    expect(ref).toHaveBeenLastCalledWith(null);
  });

  test("object refs receive the pane element on mount and null on unmount", () => {
    const ref = React.createRef<HTMLDivElement>();

    render(ref);
    expect(ref.current).toBe(container.querySelector(".split-view-view"));
    expect(ref.current).not.toBeNull();

    clear();
    expect(ref.current).toBeNull();
  });

  test("switching between callback and object refs detaches the previous ref", () => {
    const callbackRef = jest.fn();
    const objectRef = React.createRef<HTMLDivElement>();

    render(callbackRef);
    const pane = container.querySelector(".split-view-view");
    expect(callbackRef).toHaveBeenLastCalledWith(pane);

    render(objectRef);
    expect(callbackRef).toHaveBeenLastCalledWith(null);
    expect(objectRef.current).toBe(pane);

    render(callbackRef);
    expect(objectRef.current).toBeNull();
    expect(callbackRef).toHaveBeenLastCalledWith(pane);
  });

  test("runs React 19 ref cleanup functions when the pane unmounts", () => {
    const cleanup = jest.fn();
    const ref = jest.fn(() => cleanup);

    render(ref);
    expect(ref).toHaveBeenCalledTimes(1);

    clear();

    if (parseInt(React.version, 10) >= 19) {
      expect(cleanup).toHaveBeenCalledTimes(1);
      expect(ref).toHaveBeenCalledTimes(1);
    } else {
      // React 17 and 18 ignore values returned by callback refs.
      expect(cleanup).not.toHaveBeenCalled();
      expect(ref).toHaveBeenLastCalledWith(null);
    }
  });
});
