import { Page } from "@playwright/test";

import type { PaneConfig } from "./fixture";
import {
  dragSash,
  expect,
  expectSizes,
  grabSash,
  render,
  takeEvents,
  test,
} from "./helpers";

const snapPane = (id: string): PaneConfig => ({
  id,
  minSize: 100,
  snap: true,
  visible: true,
});

/** The onVisibleChange and onDragEnd calls since events were last taken. */
async function takeDragEndEvents(page: Page) {
  return (await takeEvents(page)).filter(
    ({ type }) => type === "visibleChange" || type === "dragEnd",
  );
}

test("a drag ends normally after a pane is removed", async ({ page }) => {
  const allotment = { defaultSizes: [200, 200, 200] };

  await render(page, {
    allotment,
    panes: [snapPane("a"), snapPane("b"), snapPane("c")],
  });
  await expectSizes(page, { a: 200, b: 200, c: 200 });
  await render(page, { allotment, panes: [snapPane("a"), snapPane("b")] });
  await expectSizes(page, { a: 200, b: 400 });
  await takeEvents(page);

  await dragSash(page, 50);
  await expectSizes(page, { a: 250, b: 350 });
  expect(await takeDragEndEvents(page)).toEqual([
    { type: "dragEnd", sizes: [250, 350] },
  ]);
});

test("snapping reports the right pane after one is added", async ({ page }) => {
  const allotment = { defaultSizes: [300, 300] };

  await render(page, { allotment, panes: [{ id: "a" }, snapPane("b")] });
  await expectSizes(page, { a: 300, b: 300 });
  await render(page, {
    allotment,
    panes: [{ id: "a" }, { id: "c" }, snapPane("b")],
  });
  await expectSizes(page, { a: 200, c: 200, b: 200 });
  await takeEvents(page);

  // Sashes are in the order they were added, so this is the one between c and b
  await dragSash(page, 190, "horizontal", 0);
  await expectSizes(page, { a: 200, c: 400, b: 0 });
  expect(await takeDragEndEvents(page)).toEqual([
    { type: "visibleChange", index: 2, visible: false, pane: "b" },
    { type: "dragEnd", sizes: [200, 400, 0] },
  ]);
});

test("snapping reports the right pane after a reorder", async ({ page }) => {
  const allotment = { defaultSizes: [300, 300] };

  await render(page, { allotment, panes: [snapPane("a"), { id: "b" }] });
  await expectSizes(page, { a: 300, b: 300 });
  await render(page, { allotment, panes: [{ id: "b" }, snapPane("a")] });
  await takeEvents(page);

  await dragSash(page, 290);
  await expectSizes(page, { b: 600, a: 0 });
  expect(await takeDragEndEvents(page)).toEqual([
    { type: "visibleChange", index: 1, visible: false, pane: "a" },
    { type: "dragEnd", sizes: [600, 0] },
  ]);
});

for (const [description, initialHandler] of [
  ["replaced", "first"],
  ["added", null],
] as const) {
  test(`an onVisibleChange ${description} after mount is called`, async ({
    page,
  }) => {
    const config = {
      allotment: { defaultSizes: [200, 400] },
      panes: [snapPane("a"), { id: "b" }],
    };

    await render(page, { ...config, visibleChangeHandler: initialHandler });
    await expectSizes(page, { a: 200, b: 400 });
    await render(page, { ...config, visibleChangeHandler: "second" });
    await takeEvents(page);

    await dragSash(page, -190);
    await expectSizes(page, { a: 0, b: 600 });
    expect(await takeDragEndEvents(page)).toEqual([
      {
        type: "visibleChange",
        index: 0,
        visible: false,
        pane: "a",
        handler: "second",
      },
      { type: "dragEnd", sizes: [0, 600] },
    ]);
  });
}

test("a pane can be removed while onVisibleChange is called", async ({
  page,
}) => {
  await render(page, {
    allotment: { defaultSizes: [200, 200, 200] },
    panes: [snapPane("a"), snapPane("b"), snapPane("c")],
    removeHiddenPanes: true,
  });
  await expectSizes(page, { a: 200, b: 200, c: 200 });
  await takeEvents(page);

  await dragSash(page, -190);
  await expectSizes(page, { b: 400, c: 200 });
  expect(await takeDragEndEvents(page)).toEqual([
    { type: "visibleChange", index: 0, visible: false, pane: "a" },
    { type: "dragEnd", sizes: [400, 200] },
  ]);
});

test("removing a pane during a drag reports the panes being dragged", async ({
  page,
}) => {
  const allotment = { defaultSizes: [200, 200, 200] };

  await render(page, {
    allotment,
    panes: [{ id: "a", minSize: 200 }, snapPane("b"), { id: "c" }],
    visibleChangeHandler: "before",
  });
  await expectSizes(page, { a: 200, b: 200, c: 200 });
  await takeEvents(page);

  const drag = await grabSash(page, "horizontal", 1);
  await drag.move(-160);
  await expectSizes(page, { a: 300, b: 0, c: 300 });
  await render(page, {
    allotment,
    panes: [snapPane("b"), { id: "c" }],
    visibleChangeHandler: "after",
  });
  await drag.release();

  // The drag ends before the pane is removed, when b is still the second pane
  const events = await takeDragEndEvents(page);
  expect(events.filter(({ type }) => type === "visibleChange")).toEqual([
    {
      type: "visibleChange",
      index: 1,
      visible: false,
      pane: "b",
      handler: "before",
    },
  ]);
  expect(events.filter(({ type }) => type === "dragEnd")).toHaveLength(1);
  await expectSizes(page, { b: 0, c: 600 });
});

test("a drag that changes two panes reports both from the same render", async ({
  page,
}) => {
  await render(page, {
    allotment: { defaultSizes: [300, 300] },
    panes: [snapPane("a"), { ...snapPane("b"), visible: false }],
    removeHiddenPanes: true,
  });
  await expectSizes(page, { a: 600, b: 0 });
  await takeEvents(page);

  // Opens b, then closes a. a is removed before the change to b is reported
  await dragSash(page, -580);
  expect(
    (await takeEvents(page)).filter(({ type }) => type === "visibleChange"),
  ).toEqual([
    { type: "visibleChange", index: 0, visible: false, pane: "a" },
    { type: "visibleChange", index: 1, visible: true, pane: "b" },
  ]);
  await expectSizes(page, { b: 600 });
});

test("hiding a pane while removing another during a drag isn't reported", async ({
  page,
}) => {
  const allotment = { defaultSizes: [200, 200, 200] };

  await render(page, {
    allotment,
    panes: [{ id: "a" }, snapPane("b"), { id: "c" }],
  });
  await expectSizes(page, { a: 200, b: 200, c: 200 });
  await takeEvents(page);

  const drag = await grabSash(page);
  await drag.move(20);
  await render(page, {
    allotment,
    panes: [{ id: "a" }, { ...snapPane("b"), visible: false }],
  });
  await drag.release();

  await expectSizes(page, { a: 600, b: 0 });
  expect(
    (await takeEvents(page)).filter(({ type }) => type === "visibleChange"),
  ).toEqual([]);
});

test("a pane that snaps closed stays closed when rendered during the drag", async ({
  page,
}) => {
  const config = {
    allotment: { defaultSizes: [200, 400] },
    panes: [snapPane("a"), { id: "b" }],
  };

  await render(page, config);
  await expectSizes(page, { a: 200, b: 400 });
  await takeEvents(page);

  const drag = await grabSash(page);
  await drag.move(-180);
  await expectSizes(page, { a: 0, b: 600 });
  await render(page, config);
  await expectSizes(page, { a: 0, b: 600 });

  await drag.release();
  await expectSizes(page, { a: 0, b: 600 });
  expect(await takeDragEndEvents(page)).toEqual([
    { type: "visibleChange", index: 0, visible: false, pane: "a" },
    { type: "dragEnd", sizes: [0, 600] },
  ]);
});

test("visible is only applied again when it changes", async ({ page }) => {
  const config = (visible: boolean) => ({
    allotment: { defaultSizes: [200, 400] },
    panes: [{ ...snapPane("a"), visible }, { id: "b" }],
    visibleChangeHandler: null,
  });

  await render(page, config(true));
  await expectSizes(page, { a: 200, b: 400 });
  await dragSash(page, -180);
  await expectSizes(page, { a: 0, b: 600 });

  await render(page, config(true));
  await expectSizes(page, { a: 0, b: 600 });

  await render(page, config(false));
  await expectSizes(page, { a: 0, b: 600 });
  await render(page, config(true));
  await expectSizes(page, { a: 200, b: 400 });
});

test("a change to visible is applied when panes are also reordered", async ({
  page,
}) => {
  const allotment = { defaultSizes: [300, 300] };

  await render(page, {
    allotment,
    panes: [snapPane("a"), { ...snapPane("b"), visible: false }],
  });
  await expectSizes(page, { a: 600, b: 0 });

  // The values of visible are the same by position, but not by pane
  await render(page, {
    allotment,
    panes: [snapPane("b"), { ...snapPane("a"), visible: false }],
  });
  await expectSizes(page, { b: 600, a: 0 });
});
