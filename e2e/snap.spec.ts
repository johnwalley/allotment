import {
  dragSash,
  expect,
  expectSizes,
  grabSash,
  render,
  takeEvents,
  test,
} from "./helpers";

test("the first pane snaps closed and open again", async ({ page }) => {
  await render(page, {
    allotment: { defaultSizes: [200, 400] },
    panes: [{ id: "a", minSize: 100, snap: true, visible: true }, { id: "b" }],
  });
  await expectSizes(page, { a: 200, b: 400 });
  await takeEvents(page);

  // It stays at its minimum size until less than half of that is left
  const drag = await grabSash(page);
  await drag.move(-150);
  await expectSizes(page, { a: 100, b: 500 });
  await drag.move(-151);
  await expectSizes(page, { a: 0, b: 600 });

  // onVisibleChange waits for the end of the drag
  const isVisibleChange = (event: { type: string }) =>
    event.type === "visibleChange";
  expect((await takeEvents(page)).filter(isVisibleChange)).toEqual([]);
  await drag.release();
  expect((await takeEvents(page)).filter(isVisibleChange)).toEqual([
    { type: "visibleChange", index: 0, visible: false, pane: "a" },
  ]);
  await expectSizes(page, { a: 0, b: 600 });

  // It opens at its minimum size once dragged past half of that
  const reopen = await grabSash(page);
  await reopen.move(49);
  await expectSizes(page, { a: 0, b: 600 });
  await reopen.move(50);
  await expectSizes(page, { a: 100, b: 500 });
  await reopen.move(180);
  await expectSizes(page, { a: 180, b: 420 });
  await reopen.release();
  expect((await takeEvents(page)).filter(isVisibleChange)).toEqual([
    { type: "visibleChange", index: 0, visible: true, pane: "a" },
  ]);
  await expectSizes(page, { a: 180, b: 420 });
});

test("the last pane snaps closed and open again", async ({ page }) => {
  await render(page, {
    allotment: { defaultSizes: [400, 200], vertical: true },
    panes: [{ id: "a" }, { id: "b", minSize: 100, snap: true, visible: true }],
  });
  await expectSizes(page, { a: 400, b: 200 }, "vertical");

  await dragSash(page, 190, "vertical");
  await expectSizes(page, { a: 600, b: 0 }, "vertical");

  await dragSash(page, -150, "vertical");
  await expectSizes(page, { a: 450, b: 150 }, "vertical");
});

test("a pane without snap stays at its minimum size", async ({ page }) => {
  await render(page, {
    allotment: { defaultSizes: [200, 400] },
    panes: [{ id: "a", minSize: 100, visible: true }, { id: "b" }],
  });
  await expectSizes(page, { a: 200, b: 400 });
  await takeEvents(page);

  await dragSash(page, -200);
  await expectSizes(page, { a: 100, b: 500 });
  expect((await takeEvents(page)).map((event) => event.type)).not.toContain(
    "visibleChange",
  );
});
