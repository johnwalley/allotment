import type { Page } from "@playwright/test";

import type { PaneConfig } from "./fixture";
import {
  Direction,
  dragSash,
  expect,
  expectSizes,
  render,
  test,
} from "./helpers";

/** Ids of the panes that have a separator that can be seen. */
function separators(page: Page, direction: Direction = "horizontal") {
  return page.evaluate((direction) => {
    const panes = [...document.querySelectorAll<HTMLElement>("[data-pane]")];

    return panes
      .filter((pane) => {
        const view = pane.closest(".split-view-view")!;
        const style = getComputedStyle(view, "::before");
        const rect = view.getBoundingClientRect();
        const [thickness, length] =
          direction === "vertical"
            ? [style.height, style.width]
            : [style.width, style.height];

        // A separator is clipped by its pane, so a hidden pane doesn't show it
        return (
          style.content !== "none" &&
          thickness === "1px" &&
          length === "600px" &&
          rect.width > 0 &&
          rect.height > 0
        );
      })
      .map((pane) => pane.dataset.pane);
  }, direction);
}

/** Waits until the panes fill the split view. No separators show before that. */
async function waitForLayout(page: Page, direction: Direction) {
  await expect
    .poll(() =>
      page.evaluate((direction) => {
        const views = [...document.querySelectorAll(".split-view-view")];

        return views.reduce((total, view) => {
          const { height, width } = view.getBoundingClientRect();
          return total + (direction === "vertical" ? height : width);
        }, 0);
      }, direction),
    )
    .toBe(600);
}

const cases: { name: string; panes: PaneConfig[]; expected: string[] }[] = [
  {
    name: "all panes visible",
    panes: [{ id: "a" }, { id: "b" }, { id: "c" }],
    expected: ["b", "c"],
  },
  {
    name: "first of two panes hidden",
    panes: [{ id: "a", visible: false }, { id: "b" }],
    expected: [],
  },
  {
    name: "last of two panes hidden",
    panes: [{ id: "a" }, { id: "b", visible: false }],
    expected: [],
  },
  {
    name: "first of three panes hidden",
    panes: [{ id: "a", visible: false }, { id: "b" }, { id: "c" }],
    expected: ["c"],
  },
  {
    name: "middle pane hidden",
    panes: [{ id: "a" }, { id: "b", visible: false }, { id: "c" }],
    expected: ["c"],
  },
  {
    name: "last of three panes hidden",
    panes: [{ id: "a" }, { id: "b" }, { id: "c", visible: false }],
    expected: ["b"],
  },
  {
    name: "first two panes hidden",
    panes: [
      { id: "a", visible: false },
      { id: "b", visible: false },
      { id: "c" },
    ],
    expected: [],
  },
  {
    name: "hidden first pane that can be dragged open",
    panes: [{ id: "a", snap: true, visible: false }, { id: "b" }],
    expected: ["b"],
  },
];

for (const direction of ["horizontal", "vertical"] as const) {
  for (const { name, panes, expected } of cases) {
    test(`${direction} separators with ${name}`, async ({ page }) => {
      await render(page, {
        allotment: { vertical: direction === "vertical" },
        panes,
      });
      await waitForLayout(page, direction);

      expect(await separators(page, direction)).toEqual(expected);
    });
  }
}

test("separator={false} draws no separators", async ({ page }) => {
  await render(page, {
    allotment: { separator: false },
    panes: [{ id: "a" }, { id: "b" }, { id: "c" }],
  });
  await expectSizes(page, { a: 200, b: 200, c: 200 });

  expect(await separators(page)).toEqual([]);
});

test("the separator follows changes to visible and className", async ({
  page,
}) => {
  const update = (visible: boolean, className: string) =>
    render(page, {
      panes: [
        { id: "a", visible },
        { id: "b", className },
      ],
    });

  await update(true, "one");
  await expect.poll(() => separators(page)).toEqual(["b"]);
  await update(false, "one");
  await expect.poll(() => separators(page)).toEqual([]);
  await update(false, "two");
  expect(await separators(page)).toEqual([]);
  await update(true, "two");
  await expect.poll(() => separators(page)).toEqual(["b"]);
  await update(true, "three");
  expect(await separators(page)).toEqual(["b"]);
});

test("the separator stays when a pane is snapped closed", async ({ page }) => {
  await render(page, {
    allotment: { defaultSizes: [200, 400] },
    panes: [{ id: "a", minSize: 100, snap: true, visible: true }, { id: "b" }],
  });
  await expectSizes(page, { a: 200, b: 400 });

  await dragSash(page, -200);
  await expectSizes(page, { a: 0, b: 600 });
  expect(await separators(page)).toEqual(["b"]);

  await dragSash(page, 200);
  await expectSizes(page, { a: 200, b: 400 });
  expect(await separators(page)).toEqual(["b"]);
});
