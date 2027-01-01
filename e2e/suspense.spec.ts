import { Page } from "@playwright/test";

import type { FixtureConfig } from "./fixture";
import {
  dragSash,
  expect,
  expectSizes,
  grabSash,
  render,
  takeEvents,
  test,
} from "./helpers";

/**
 * Hides the split view, by suspending inside one of its panes, then shows it
 * again. `resumed` is what to render when it's shown.
 */
async function suspendAndResume(
  page: Page,
  config: FixtureConfig,
  resumed: FixtureConfig = config,
) {
  await render(page, { ...config, suspended: true });
  await expect(page.getByText("Loading")).toBeVisible();
  await expect(page.locator(".split-view")).toBeHidden();

  await render(page, resumed);
  await expect(page.locator(".split-view")).toBeVisible();
}

const threePanes: FixtureConfig = {
  panes: [{ id: "a" }, { id: "b" }, { id: "c" }],
};

for (const [name, allotment] of [
  ["without defaultSizes", undefined],
  ["with defaultSizes", { defaultSizes: [200, 200, 200] }],
] as const) {
  test.describe(name, () => {
    const config: FixtureConfig = {
      ...threePanes,
      allotment: allotment && { defaultSizes: [...allotment.defaultSizes] },
    };

    test("keeps the dragged sizes, and can still be dragged", async ({
      page,
    }) => {
      await render(page, config);
      await expectSizes(page, { a: 200, b: 200, c: 200 });
      await dragSash(page, 50);
      await expectSizes(page, { a: 250, b: 150, c: 200 });

      await suspendAndResume(page, config);
      await expectSizes(page, { a: 250, b: 150, c: 200 });
      await expect(page.locator(".sash")).toHaveCount(2);

      await dragSash(page, 60, "horizontal", 1);
      await expectSizes(page, { a: 250, b: 210, c: 140 });
    });

    test("a pane can be removed after resuming", async ({ page }) => {
      await render(page, config);
      await expectSizes(page, { a: 200, b: 200, c: 200 });
      await suspendAndResume(page, config);

      await render(page, { panes: [{ id: "a" }, { id: "c" }] });
      await expectSizes(page, { a: 200, c: 400 });
      await expect(page.locator(".sash")).toHaveCount(1);
    });

    test("panes can change while suspended", async ({ page }) => {
      await render(page, config);
      await expectSizes(page, { a: 200, b: 200, c: 200 });

      await suspendAndResume(page, config, {
        ...config,
        panes: [{ id: "c" }, { id: "d" }, { id: "a" }],
      });
      await expect(page.locator(".sash")).toHaveCount(2);
      await expectSizes(page, { c: 200, d: 200, a: 200 });

      // The sash between the last two panes
      await dragSash(page, 50);
      await expectSizes(page, { c: 200, d: 250, a: 150 });
    });
  });
}

test("keeps the sizes when it resumes before the next frame", async ({
  page,
}) => {
  await render(page, threePanes);
  await expectSizes(page, { a: 200, b: 200, c: 200 });
  await dragSash(page, 50);

  // The resize observer doesn't see the size change, so it isn't called
  await page.evaluate((config) => {
    window.renderFixture({ ...config, suspended: true });
    window.renderFixture(config);
  }, threePanes);

  await expectSizes(page, { a: 250, b: 150, c: 200 });
  await dragSash(page, 50);
  await expectSizes(page, { a: 300, b: 100, c: 200 });
});

test("a snapped pane stays closed", async ({ page }) => {
  const config: FixtureConfig = {
    allotment: { defaultSizes: [200, 400] },
    panes: [{ id: "a", minSize: 100, snap: true }, { id: "b" }],
  };
  await render(page, config);
  await expectSizes(page, { a: 200, b: 400 });
  await dragSash(page, -180);
  await expectSizes(page, { a: 0, b: 600 });

  await suspendAndResume(page, config);
  await expectSizes(page, { a: 0, b: 600 });

  await dragSash(page, 150);
  await expectSizes(page, { a: 150, b: 450 });
});

test("a hidden pane reopens at the size it had before", async ({ page }) => {
  const panes = (visible: boolean): FixtureConfig => ({
    panes: [{ id: "a", visible }, { id: "b" }],
  });
  await render(page, panes(true));
  await expectSizes(page, { a: 300, b: 300 });
  await dragSash(page, -100);
  await render(page, panes(false));
  await expectSizes(page, { a: 0, b: 600 });

  await suspendAndResume(page, panes(false));
  await expectSizes(page, { a: 0, b: 600 });

  await render(page, panes(true));
  await expectSizes(page, { a: 200, b: 400 });
});

test("applies pane props that change while suspended", async ({ page }) => {
  const config: FixtureConfig = {
    allotment: { defaultSizes: [300, 300] },
    panes: [{ id: "a", minSize: 50 }, { id: "b" }],
  };
  await render(page, config);
  await expectSizes(page, { a: 300, b: 300 });

  await suspendAndResume(page, config, {
    ...config,
    panes: [{ id: "a", minSize: 400 }, { id: "b" }],
  });
  await expectSizes(page, { a: 400, b: 200 });
});

test("fits a container that was resized while suspended", async ({ page }) => {
  await render(page, threePanes);
  await expectSizes(page, { a: 200, b: 200, c: 200 });
  await dragSash(page, 100);
  await expectSizes(page, { a: 300, b: 100, c: 200 });

  await suspendAndResume(page, threePanes, { ...threePanes, width: 300 });
  await expectSizes(page, { a: 150, b: 50, c: 100 });
});

// The first pane stops at its minimum size when the container shrinks. It gets
// its share back when the container grows, unless the panes have changed.
for (const [name, defaultSizes, after, squeezed, grown] of [
  [
    "the same panes",
    [200, 400],
    ["a", "b"],
    { a: 150, b: 150 },
    { a: 200, b: 400 },
  ],
  [
    "a pane added",
    [200, 400],
    ["a", "b", "c"],
    { a: 150, b: 100, c: 50 },
    { a: 300, b: 200, c: 100 },
  ],
  [
    "a pane removed",
    [200, 300, 100],
    ["a", "b"],
    { a: 150, b: 150 },
    { a: 300, b: 300 },
  ],
] as const) {
  for (const suspends of [false, true]) {
    test(`a squeezed container can grow back with ${name} ${
      suspends ? "while suspended" : "without suspending"
    }`, async ({ page }) => {
      const config = (
        ids: readonly string[],
        width: number,
      ): FixtureConfig => ({
        allotment: { defaultSizes: [...defaultSizes] },
        panes: ids.map((id) => (id === "a" ? { id, minSize: 150 } : { id })),
        width,
      });
      const before = ["a", "b", "c"].slice(0, defaultSizes.length);

      await render(page, config(before, 600));
      await expectSizes(
        page,
        Object.fromEntries(
          before.map((id, index) => [id, defaultSizes[index]]),
        ),
      );
      await render(page, config(before, 300));
      await expect
        .poll(() => page.locator(".split-view-view").first().boundingBox())
        .toMatchObject({ width: 150 });

      if (suspends) {
        await suspendAndResume(page, config(before, 300), config(after, 300));
      } else {
        await render(page, config(after, 300));
      }
      await expectSizes(page, squeezed);

      await render(page, config(after, 600));
      await expectSizes(page, grown);
    });
  }
}

test("suspending during a drag ends the drag", async ({ page }) => {
  await render(page, threePanes);
  await expectSizes(page, { a: 200, b: 200, c: 200 });
  const drag = await grabSash(page);
  await drag.move(50);
  await takeEvents(page);

  await suspendAndResume(page, threePanes);
  await expectSizes(page, { a: 250, b: 150, c: 200 });
  expect(
    (await takeEvents(page)).filter(({ type }) => type === "dragEnd"),
  ).toEqual([{ type: "dragEnd", sizes: [250, 150, 200] }]);
  await drag.move(100);
  await expectSizes(page, { a: 250, b: 150, c: 200 });
  await drag.release();
});

test("a component in a pane can load lazily with Suspense around the split view", async ({
  page,
}) => {
  const config: FixtureConfig = {
    panes: [
      { id: "a", visible: true },
      { id: "b", visible: true },
    ],
  };
  await render(page, config);
  await expectSizes(page, { a: 300, b: 300 });

  await render(page, { ...config, lazyContent: true });
  await expect(page.getByText("Lazy content")).toBeVisible();
  await expectSizes(page, { a: 300, b: 300 });

  await dragSash(page, 50);
  await expectSizes(page, { a: 350, b: 250 });
});

test("onVisibleChange is called for a pane that snaps after resuming", async ({
  page,
}) => {
  const config: FixtureConfig = {
    panes: [{ id: "a" }, { id: "b", minSize: 100, snap: true, visible: true }],
  };
  await render(page, config);
  await expectSizes(page, { a: 300, b: 300 });

  await suspendAndResume(page, config, {
    panes: [...config.panes].reverse(),
    visibleChangeHandler: "new",
  });
  await takeEvents(page);

  await dragSash(page, -290);
  await expectSizes(page, { b: 0, a: 600 });
  expect(
    (await takeEvents(page)).filter(({ type }) => type === "visibleChange"),
  ).toEqual([
    {
      type: "visibleChange",
      index: 0,
      visible: false,
      pane: "b",
      handler: "new",
    },
  ]);
});

test.describe("in StrictMode", () => {
  test("pane size props can change after mount with defaultSizes", async ({
    page,
  }) => {
    const config: FixtureConfig = {
      strict: true,
      allotment: { defaultSizes: [300, 300] },
      panes: [{ id: "a", minSize: 50 }, { id: "b" }],
    };
    await render(page, config);
    await expectSizes(page, { a: 300, b: 300 });

    await render(page, {
      ...config,
      panes: [{ id: "a", minSize: 400 }, { id: "b" }],
    });
    await expectSizes(page, { a: 400, b: 200 });

    await render(page, {
      ...config,
      panes: [{ id: "a", minSize: 50, maxSize: 100 }, { id: "b" }],
    });
    await expectSizes(page, { a: 100, b: 500 });
  });

  test("keeps the dragged sizes after suspending", async ({ page }) => {
    const config: FixtureConfig = { ...threePanes, strict: true };
    await render(page, config);
    await expectSizes(page, { a: 200, b: 200, c: 200 });
    await dragSash(page, 50);

    await suspendAndResume(page, config);
    await expectSizes(page, { a: 250, b: 150, c: 200 });
    await dragSash(page, 50);
    await expectSizes(page, { a: 300, b: 100, c: 200 });
  });
});
