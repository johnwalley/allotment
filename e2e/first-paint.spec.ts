import { Page } from "@playwright/test";

import type { FixtureConfig } from "./fixture";
import { expect, expectSizes, render, takeEvents, test } from "./helpers";

/** Checks the size of each pane, by id, when it was first painted. */
async function expectFirstPaint(
  page: Page,
  sizes: Record<string, number>,
  dimension: "width" | "height" = "width",
) {
  const ids = Object.keys(sizes);

  await page.waitForFunction(
    (ids) => ids.every((id) => id in window.firstPaint),
    ids,
  );

  const painted = await page.evaluate(() => window.firstPaint);

  expect(
    Object.fromEntries(ids.map((id) => [id, painted[id][dimension]])),
  ).toEqual(sizes);
}

const panes: FixtureConfig["panes"] = [{ id: "a" }, { id: "b" }];

for (const concurrent of [false, true]) {
  for (const strict of [false, true]) {
    test.describe(`${concurrent ? "concurrent" : "synchronous"} render${
      strict ? " in StrictMode" : ""
    }`, () => {
      const mode = { concurrent, strict };

      test("equal panes", async ({ page }) => {
        await render(page, { ...mode, panes });
        await expectFirstPaint(page, { a: 300, b: 300 });
        await expectSizes(page, { a: 300, b: 300 });
      });

      test("vertical panes", async ({ page }) => {
        await render(page, { ...mode, allotment: { vertical: true }, panes });
        await expectFirstPaint(page, { a: 300, b: 300 }, "height");
      });

      test("defaultSizes that don't match the container", async ({ page }) => {
        await render(page, {
          ...mode,
          allotment: { defaultSizes: [100, 200] },
          panes,
        });
        await expectFirstPaint(page, { a: 200, b: 400 });
      });

      test("preferredSize", async ({ page }) => {
        await render(page, {
          ...mode,
          panes: [{ id: "a", preferredSize: 150 }, { id: "b" }],
        });
        await expectFirstPaint(page, { a: 150, b: 450 });
      });

      test("a hidden pane", async ({ page }) => {
        await render(page, {
          ...mode,
          allotment: { defaultSizes: [300, 300] },
          panes: [{ id: "a", visible: false }, { id: "b" }],
        });
        await expectFirstPaint(page, { a: 0, b: 600 });
      });

      test("a nested split view", async ({ page }) => {
        await render(page, {
          ...mode,
          panes: [{ id: "a", preferredSize: 200 }, { id: "b" }],
          nested: { panes: [{ id: "c", preferredSize: 100 }, { id: "d" }] },
        });
        await expectFirstPaint(page, { a: 200, b: 400, c: 200, d: 200 });
        await expectFirstPaint(page, { c: 100, d: 500 }, "height");
      });
    });
  }
}

test("a container that starts without a size", async ({ page }) => {
  await render(page, { panes, width: 0 });
  await expectFirstPaint(page, { a: 0, b: 0 });
  expect(await takeEvents(page)).toEqual([]);

  await render(page, { panes });
  await expectSizes(page, { a: 300, b: 300 });
});

test("onChange isn't called again after the first paint", async ({ page }) => {
  await render(page, { panes });
  await expectFirstPaint(page, { a: 300, b: 300 });
  const events = await takeEvents(page);
  expect(events[events.length - 1]).toEqual({
    type: "change",
    sizes: [300, 300],
  });

  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  expect(await takeEvents(page)).toEqual([]);
});

test("setting state in onChange", async ({ page }) => {
  // Renders the split view again, with new elements for the panes
  await render(page, {
    panes: [{ id: "a", preferredSize: 150 }, { id: "b" }, { id: "c" }],
    spaceAfter: "first-pane",
  });
  await expectFirstPaint(page, { a: 150, b: 200, c: 250 });
  await expect(page.locator(".sash")).toHaveCount(2);
});

for (const defaultSizes of [undefined, [300, 300]]) {
  test(`removing a pane in the first onChange ${
    defaultSizes ? "with" : "without"
  } defaultSizes`, async ({ page }) => {
    await render(page, {
      allotment: { defaultSizes },
      panes,
      removeOnChange: "b",
    });
    await expectSizes(page, { a: 600 });
    await expect(page.locator(".sash")).toHaveCount(0);

    // The calls for the first layout come before the one for the removal
    expect(await takeEvents(page)).toEqual(
      (defaultSizes
        ? [[300, 300], [600]]
        : [[], [600], [600], [570, 30], [300, 300], [600]]
      ).map((sizes) => ({ type: "change", sizes })),
    );
  });
}
