import type { FixtureConfig } from "./fixture";
import {
  dragSash,
  expect,
  expectSizes,
  render,
  takeEvents,
  test,
} from "./helpers";

const allotment = { defaultSizes: [300, 300] };

/** The sizes passed to `onChange` since events were last taken. */
async function takeChanges(page: Parameters<typeof takeEvents>[0]) {
  return (await takeEvents(page)).flatMap((event) =>
    event.type === "change" ? [event.sizes] : [],
  );
}

for (const [description, before, after] of [
  [
    "removed from a pane",
    { allotment, panes: [{ id: "a", minSize: 250 }, { id: "b" }] },
    { allotment, panes: [{ id: "a" }, { id: "b" }] },
  ],
  [
    "lowered on Allotment",
    {
      allotment: { ...allotment, minSize: 250 },
      panes: [{ id: "a" }, { id: "b" }],
    },
    { allotment, panes: [{ id: "a" }, { id: "b" }] },
  ],
] satisfies [string, FixtureConfig, FixtureConfig][]) {
  test(`a pane can be made smaller after minSize is ${description}`, async ({
    page,
  }) => {
    await render(page, before);
    await expectSizes(page, { a: 300, b: 300 });
    await dragSash(page, -200);
    await expectSizes(page, { a: 250, b: 350 });

    await render(page, after);
    await expectSizes(page, { a: 250, b: 350 });
    await dragSash(page, -150);
    await expectSizes(page, { a: 100, b: 500 });
  });
}

test("a pane can be made larger after maxSize is removed", async ({ page }) => {
  await render(page, {
    allotment,
    panes: [{ id: "a", maxSize: 350 }, { id: "b" }],
  });
  await expectSizes(page, { a: 300, b: 300 });
  await dragSash(page, 200);
  await expectSizes(page, { a: 350, b: 250 });

  await render(page, { allotment, panes: [{ id: "a" }, { id: "b" }] });
  await dragSash(page, 150);
  await expectSizes(page, { a: 500, b: 100 });
});

test("removing a pane's limits falls back to those on Allotment", async ({
  page,
}) => {
  const limits = { ...allotment, minSize: 200, maxSize: 400 };

  await render(page, {
    allotment: limits,
    panes: [
      { id: "a", minSize: 50, maxSize: 550 },
      { id: "b", minSize: 50 },
    ],
  });
  await expectSizes(page, { a: 300, b: 300 });
  await render(page, { allotment: limits, panes: [{ id: "a" }, { id: "b" }] });

  await dragSash(page, -250);
  await expectSizes(page, { a: 200, b: 400 });
  await dragSash(page, 350);
  await expectSizes(page, { a: 400, b: 200 });
});

test("limits changed on Allotment don't replace those on a pane", async ({
  page,
}) => {
  const panes = [{ id: "a", minSize: 100 }, { id: "b" }];

  await render(page, { allotment, panes });
  await expectSizes(page, { a: 300, b: 300 });
  await render(page, { allotment: { ...allotment, minSize: 200 }, panes });

  await dragSash(page, -250);
  await expectSizes(page, { a: 100, b: 500 });
  await dragSash(page, 450);
  await expectSizes(page, { a: 400, b: 200 });
});

test("changing the limits of several panes is one change", async ({ page }) => {
  await render(page, {
    allotment,
    panes: [
      { id: "a", maxSize: 300 },
      { id: "b", minSize: 300 },
    ],
  });
  await expectSizes(page, { a: 300, b: 300 });
  await takeEvents(page);

  await render(page, {
    allotment,
    panes: [
      { id: "a", minSize: 400 },
      { id: "b", maxSize: 200 },
    ],
  });
  await expectSizes(page, { a: 400, b: 200 });
  expect(await takeChanges(page)).toEqual([[400, 200]]);
});

test("limits stay with their panes after a reorder", async ({ page }) => {
  await render(page, {
    allotment,
    panes: [{ id: "a", minSize: 250 }, { id: "b" }],
  });
  await expectSizes(page, { a: 300, b: 300 });

  // Reordering on its own, then with a change to the limits
  await render(page, {
    allotment,
    panes: [{ id: "b" }, { id: "a", minSize: 250 }],
  });
  await dragSash(page, -200);
  await expectSizes(page, { b: 100, a: 500 });
  await dragSash(page, 350);
  await expectSizes(page, { b: 350, a: 250 });

  await render(page, {
    allotment,
    panes: [{ id: "a", minSize: 200 }, { id: "b" }],
  });
  await dragSash(page, -200);
  await expectSizes(page, { a: 200, b: 400 });
  await dragSash(page, 300);
  await expectSizes(page, { a: 500, b: 100 });
});
