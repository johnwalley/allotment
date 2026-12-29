import {
  Direction,
  dragSash,
  expect,
  expectSizes,
  grabSash,
  render,
  sashPosition,
  takeEvents,
  test,
} from "./helpers";

for (const direction of ["horizontal", "vertical"] satisfies Direction[]) {
  const vertical = direction === "vertical";

  test.describe(`${direction} split`, () => {
    test("dragging resizes both panes", async ({ page }) => {
      await render(page, {
        allotment: { vertical, defaultSizes: [200, 400] },
        panes: [{ id: "a" }, { id: "b" }],
      });
      await expectSizes(page, { a: 200, b: 400 }, direction);

      const drag = await grabSash(page, direction);
      await drag.move(100);
      await expectSizes(page, { a: 300, b: 300 }, direction);
      expect(await sashPosition(page, direction)).toBe(drag.start + 100);

      await drag.move(-50);
      await expectSizes(page, { a: 150, b: 450 }, direction);

      await drag.release();
      await expectSizes(page, { a: 150, b: 450 }, direction);
    });

    test("dragging respects minSize", async ({ page }) => {
      await render(page, {
        allotment: { vertical, defaultSizes: [200, 400] },
        panes: [
          { id: "a", minSize: 120 },
          { id: "b", minSize: 180 },
        ],
      });
      await expectSizes(page, { a: 200, b: 400 }, direction);

      const drag = await grabSash(page, direction);
      await drag.move(-190);
      await expectSizes(page, { a: 120, b: 480 }, direction);

      await drag.move(390);
      await expectSizes(page, { a: 420, b: 180 }, direction);
      await drag.release();
    });

    test("dragging respects maxSize", async ({ page }) => {
      await render(page, {
        allotment: { vertical, defaultSizes: [200, 400] },
        panes: [
          { id: "a", maxSize: 350 },
          { id: "b", maxSize: 450 },
        ],
      });
      await expectSizes(page, { a: 200, b: 400 }, direction);

      const drag = await grabSash(page, direction);
      await drag.move(300);
      await expectSizes(page, { a: 350, b: 250 }, direction);

      await drag.move(-150);
      await expectSizes(page, { a: 150, b: 450 }, direction);
      await drag.release();
    });
  });
}

test("a drag calls onDragStart, onChange and onDragEnd", async ({ page }) => {
  await render(page, {
    allotment: { defaultSizes: [200, 400] },
    panes: [{ id: "a" }, { id: "b" }],
  });
  await expectSizes(page, { a: 200, b: 400 });
  await takeEvents(page);

  const drag = await grabSash(page);
  expect(await takeEvents(page)).toEqual([
    { type: "dragStart", sizes: [200, 400] },
  ]);

  await drag.move(100);
  await expectSizes(page, { a: 300, b: 300 });
  const changes = await takeEvents(page);
  expect(new Set(changes.map((event) => event.type))).toEqual(
    new Set(["change"]),
  );
  expect(changes.at(-1)).toEqual({ type: "change", sizes: [300, 300] });

  await drag.release();
  expect(await takeEvents(page)).toEqual([
    { type: "dragEnd", sizes: [300, 300] },
  ]);
});

test.describe("after the panes change", () => {
  test("dragging resizes an added pane", async ({ page }) => {
    await render(page, { panes: [{ id: "a" }, { id: "b" }] });
    await expectSizes(page, { a: 300, b: 300 });

    await render(page, { panes: [{ id: "a" }, { id: "b" }, { id: "c" }] });
    await expectSizes(page, { a: 200, b: 200, c: 200 });

    await dragSash(page, 50, "horizontal", 1);
    await expectSizes(page, { a: 200, b: 250, c: 150 });
  });

  test("dragging resizes the panes left after a removal", async ({ page }) => {
    await render(page, {
      allotment: { defaultSizes: [100, 200, 300] },
      panes: [{ id: "a" }, { id: "b" }, { id: "c" }],
    });
    await expectSizes(page, { a: 100, b: 200, c: 300 });

    await render(page, {
      allotment: { defaultSizes: [100, 200, 300] },
      panes: [{ id: "a" }, { id: "c" }],
    });
    await expect(page.locator(".sash")).toHaveCount(1);
    await expectSizes(page, { a: 100, c: 500 });

    await dragSash(page, 50);
    await expectSizes(page, { a: 150, c: 450 });
  });

  test("dragging resizes reordered panes", async ({ page }) => {
    await render(page, {
      allotment: { defaultSizes: [200, 400] },
      panes: [{ id: "a", minSize: 150 }, { id: "b" }],
    });
    await expectSizes(page, { a: 200, b: 400 });

    await render(page, {
      allotment: { defaultSizes: [200, 400] },
      panes: [{ id: "b" }, { id: "a", minSize: 150 }],
    });
    await expectSizes(page, { a: 200, b: 400 });

    // The sash is now after b, and a keeps its minimum size
    const drag = await grabSash(page);
    await drag.move(-100);
    await expectSizes(page, { b: 300, a: 300 });

    await drag.move(150);
    await expectSizes(page, { b: 450, a: 150 });
    await drag.release();
  });
});

test.describe("pointer capture", () => {
  test("a drag continues over a pane that stops pointer events", async ({
    page,
  }) => {
    await render(page, {
      allotment: { defaultSizes: [200, 400] },
      panes: [{ id: "a" }, { id: "b", stopPointerEvents: true }],
    });
    await expectSizes(page, { a: 200, b: 400 });
    await takeEvents(page);

    // Move in one go, so that the pointer is over the pane straight away
    const drag = await grabSash(page);
    await page.mouse.move(drag.start + 100, 300);
    await expectSizes(page, { a: 300, b: 300 });

    await page.mouse.move(drag.start + 200, 300);
    await drag.release();
    expect((await takeEvents(page)).at(-1)).toEqual({
      type: "dragEnd",
      sizes: [400, 200],
    });
  });

  test("a drag ends when released outside the window", async ({ page }) => {
    await render(page, {
      allotment: { defaultSizes: [200, 400] },
      panes: [{ id: "a" }, { id: "b" }],
    });
    await expectSizes(page, { a: 200, b: 400 });
    await takeEvents(page);

    const drag = await grabSash(page);
    await page.mouse.move(-100, 300);
    await expectSizes(page, { a: 30, b: 570 });
    await drag.release();
    expect((await takeEvents(page)).at(-1)).toEqual({
      type: "dragEnd",
      sizes: [30, 570],
    });

    // Coming back without the button pressed doesn't resize
    await drag.move(100);
    expect(await takeEvents(page)).toEqual([]);
    await expectSizes(page, { a: 30, b: 570 });
  });

  test("a second pointer cannot move or end a drag", async ({ page }) => {
    await render(page, {
      allotment: { defaultSizes: [200, 400] },
      panes: [{ id: "a" }, { id: "b" }],
    });
    await expectSizes(page, { a: 200, b: 400 });

    const drag = await grabSash(page);
    await drag.move(50);
    await expectSizes(page, { a: 250, b: 350 });
    await takeEvents(page);

    await page.evaluate(() => {
      const sash = document.querySelector(".sash")!;
      const dispatch = (
        target: EventTarget,
        type: string,
        pointerId: number,
        clientX = 300,
      ) =>
        target.dispatchEvent(
          new PointerEvent(type, {
            pointerId,
            clientX,
            clientY: 300,
            bubbles: true,
            cancelable: true,
          }),
        );

      dispatch(sash, "pointerdown", 98765, 250);
      dispatch(window, "pointermove", 98765, 400);
      dispatch(window, "pointerup", 98765, 400);
      dispatch(window, "pointercancel", 98765);
    });

    await expectSizes(page, { a: 250, b: 350 });
    expect(await takeEvents(page)).toEqual([]);

    await drag.move(100);
    await expectSizes(page, { a: 300, b: 300 });
    await drag.release();
    expect((await takeEvents(page)).at(-1)).toEqual({
      type: "dragEnd",
      sizes: [300, 300],
    });
  });
});
