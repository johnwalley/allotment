import { Orientation, Sash, setGlobalSashSize } from "./sash";

jest.mock("./sash.module.css", () => ({
  sash: "sash-module",
  active: "active-module",
  hover: "hover-module",
  vertical: "vertical-module",
  horizontal: "horizontal-module",
}));

describe("Sash", () => {
  let container: HTMLElement;

  const { setPointerCapture, releasePointerCapture, hasPointerCapture } =
    HTMLElement.prototype;

  beforeAll(() => {
    HTMLElement.prototype.setPointerCapture = jest.fn();
    HTMLElement.prototype.releasePointerCapture = jest.fn();
    HTMLElement.prototype.hasPointerCapture = jest.fn(() => true);
  });

  afterAll(() => {
    HTMLElement.prototype.setPointerCapture = setPointerCapture;
    HTMLElement.prototype.releasePointerCapture = releasePointerCapture;
    HTMLElement.prototype.hasPointerCapture = hasPointerCapture;
  });

  beforeEach(() => {
    container = document.createElement("div");
    document.body.append(container);
  });

  afterEach(() => {
    container.remove();
    jest.useRealTimers();
  });

  function createSash(size?: number) {
    const layoutProvider = { getVerticalSashLeft: jest.fn(() => 0) };
    const sash = new Sash(container, layoutProvider, {
      orientation: Orientation.Vertical,
      size,
    });
    const el = container.lastElementChild as HTMLElement;

    return { sash, el, layoutProvider };
  }

  function pointerEvent(
    type: string,
    pointerId: number,
    clientX = 0,
    clientY = 0,
  ) {
    const event = new MouseEvent(type, {
      bubbles: true,
      clientX,
      clientY,
    });

    Object.defineProperty(event, "pointerId", { value: pointerId });

    return event;
  }

  test("dispose ends an in-progress drag", () => {
    const { sash, el } = createSash();
    const onChange = jest.fn();
    const onEnd = jest.fn();
    sash.on("change", onChange);
    sash.on("end", onEnd);

    el.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    expect(el.classList.contains("sash-active")).toBe(true);

    sash.dispose();

    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(el.classList.contains("sash-active")).toBe(false);

    window.dispatchEvent(new MouseEvent("pointermove"));
    window.dispatchEvent(new MouseEvent("pointerup"));

    expect(onChange).not.toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  test("pointercancel ends the drag", () => {
    const { sash, el } = createSash();
    const onChange = jest.fn();
    const onEnd = jest.fn();
    sash.on("change", onChange);
    sash.on("end", onEnd);

    el.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    window.dispatchEvent(new MouseEvent("pointercancel"));

    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(el.classList.contains("sash-active")).toBe(false);

    window.dispatchEvent(new MouseEvent("pointermove"));
    window.dispatchEvent(new MouseEvent("pointerup"));

    expect(onChange).not.toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledTimes(1);

    sash.dispose();
  });

  test("starting a second drag ends the first", () => {
    const { sash, el } = createSash();
    const onStart = jest.fn();
    const onEnd = jest.fn();
    sash.on("start", onStart);
    sash.on("end", onEnd);

    el.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    el.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    window.dispatchEvent(new MouseEvent("pointerup"));

    expect(onStart).toHaveBeenCalledTimes(2);
    expect(onEnd).toHaveBeenCalledTimes(2);

    sash.dispose();
  });

  test("ignores pointerdown from a second pointer during a drag", () => {
    const { sash, el } = createSash();
    const onStart = jest.fn();
    const onEnd = jest.fn();
    sash.on("start", onStart);
    sash.on("end", onEnd);

    el.dispatchEvent(pointerEvent("pointerdown", 1, 200, 200));
    el.dispatchEvent(pointerEvent("pointerdown", 2, 200, 200));

    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onEnd).not.toHaveBeenCalled();
    expect(el.classList.contains("sash-active")).toBe(true);

    window.dispatchEvent(pointerEvent("pointerup", 1, 200, 200));
    expect(onEnd).toHaveBeenCalledTimes(1);

    sash.dispose();
  });

  test("ignores move, up and cancel events from another pointer", () => {
    const { sash, el } = createSash();
    const onChange = jest.fn();
    const onEnd = jest.fn();
    sash.on("change", onChange);
    sash.on("end", onEnd);

    el.dispatchEvent(pointerEvent("pointerdown", 1, 200, 200));
    window.dispatchEvent(pointerEvent("pointermove", 2, 300, 200));
    window.dispatchEvent(pointerEvent("pointerup", 2, 300, 200));
    window.dispatchEvent(pointerEvent("pointercancel", 2));

    expect(onChange).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
    expect(el.classList.contains("sash-active")).toBe(true);

    window.dispatchEvent(pointerEvent("pointermove", 1, 250, 200));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.lastCall![0]).toMatchObject({
      startX: 200,
      currentX: 250,
      startY: 200,
      currentY: 200,
    });

    window.dispatchEvent(pointerEvent("pointerup", 1, 250, 200));
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(el.classList.contains("sash-active")).toBe(false);

    sash.dispose();
  });

  test("a throwing end listener doesn't leave the drag attached", () => {
    const { sash, el } = createSash();
    const onChange = jest.fn();
    sash.on("change", onChange);
    sash.on("end", () => {
      throw new Error("end listener failed");
    });

    el.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));

    expect(() => sash.endDrag()).toThrow("end listener failed");

    window.dispatchEvent(new MouseEvent("pointermove"));

    expect(onChange).not.toHaveBeenCalled();
    expect(el.classList.contains("sash-active")).toBe(false);

    sash.removeAllListeners();
    sash.dispose();
  });

  describe("when the document scrolls during a drag", () => {
    const viewportSize = 600;
    const root = document.documentElement;
    let page: { size: number; scroll: number };

    const mocked: [object, string, () => number][] = [
      [window, "scrollX", () => page.scroll],
      [window, "scrollY", () => page.scroll],
      [root, "scrollWidth", () => page.size],
      [root, "scrollHeight", () => page.size],
      [root, "clientWidth", () => viewportSize],
      [root, "clientHeight", () => viewportSize],
    ];
    const originals = mocked.map(([target, property]) =>
      Object.getOwnPropertyDescriptor(target, property),
    );

    beforeEach(() => {
      page = { size: 2000, scroll: 100 };

      mocked.forEach(([target, property, get]) =>
        Object.defineProperty(target, property, { configurable: true, get }),
      );
    });

    afterEach(() => {
      mocked.forEach(([target, property], index) => {
        const original = originals[index];

        if (original) {
          Object.defineProperty(target, property, original);
        } else {
          Reflect.deleteProperty(target, property);
        }
      });
    });

    function pointerEvent(type: string, position: number) {
      const event = new MouseEvent(type, {
        clientX: position,
        clientY: position,
        bubbles: true,
      });

      // jsdom doesn't include the scroll offset in page coordinates
      Object.defineProperties(event, {
        pageX: { value: position + page.scroll },
        pageY: { value: position + page.scroll },
      });

      return event;
    }

    function startDrag() {
      const { sash, el } = createSash();
      const onChange = jest.fn();
      sash.on("change", onChange);
      el.dispatchEvent(pointerEvent("pointerdown", 200));

      const moveTo = (position: number) => {
        window.dispatchEvent(pointerEvent("pointermove", position));
        const { startX, currentX, startY, currentY } =
          onChange.mock.lastCall![0];

        return { x: currentX - startX, y: currentY - startY };
      };

      return { sash, moveTo };
    }

    test("ignores scrolling caused by the resize", () => {
      page = { size: 1000, scroll: 400 };
      const { sash, moveTo } = startDrag();

      page = { size: 970, scroll: 370 };
      window.dispatchEvent(new Event("scroll"));

      expect(moveTo(199)).toEqual({ x: -1, y: -1 });

      sash.dispose();
    });

    test("follows scrolling done with the wheel", () => {
      const { sash, moveTo } = startDrag();

      window.dispatchEvent(new WheelEvent("wheel"));
      page.scroll += 40;
      window.dispatchEvent(new Event("scroll"));

      expect(moveTo(201)).toEqual({ x: 41, y: 41 });

      sash.dispose();
    });

    test("follows wheel scrolling that happens before the wheel event", () => {
      const { sash, moveTo } = startDrag();

      page.scroll += 40;
      window.dispatchEvent(new WheelEvent("wheel"));

      expect(moveTo(201)).toEqual({ x: 41, y: 41 });

      sash.dispose();
    });

    test("ignores the page getting shorter just after wheel scrolling", () => {
      page = { size: 1000, scroll: 360 };
      const { sash, moveTo } = startDrag();

      window.dispatchEvent(new WheelEvent("wheel"));
      page.scroll = 400;
      window.dispatchEvent(new Event("scroll"));
      page = { size: 970, scroll: 370 };
      window.dispatchEvent(new Event("scroll"));

      expect(moveTo(199)).toEqual({ x: 39, y: 39 });

      sash.dispose();
    });
  });

  test("dispose unsubscribes from global sash size changes", () => {
    const sashes = Array.from({ length: 5 }, () => createSash());

    // The sash is centred on getVerticalSashLeft, which returns 0, so its
    // left offset is minus half the current global size.
    const originalSize = -2 * parseFloat(sashes[0].el.style.left);

    sashes.forEach(({ sash }) => sash.dispose());
    sashes.forEach(({ layoutProvider }) =>
      layoutProvider.getVerticalSashLeft.mockClear(),
    );

    try {
      setGlobalSashSize(originalSize + 2);

      sashes.forEach(({ layoutProvider }) =>
        expect(layoutProvider.getVerticalSashLeft).not.toHaveBeenCalled(),
      );
    } finally {
      setGlobalSashSize(originalSize);
    }
  });

  test("dispose cancels the pending hover delay", () => {
    jest.useFakeTimers();

    const { sash, el } = createSash();

    el.dispatchEvent(new MouseEvent("mouseenter"));
    sash.dispose();
    jest.advanceTimersByTime(500);

    expect(el.classList.contains("sash-hover")).toBe(false);
  });
});
