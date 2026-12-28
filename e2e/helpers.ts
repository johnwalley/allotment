import { expect, Page, test as base } from "@playwright/test";
import path from "path";
import { pathToFileURL } from "url";

import type { FixtureConfig, FixtureEvent } from "./fixture";

const FIXTURE_URL = pathToFileURL(
  path.resolve(__dirname, "fixture/index.html"),
).href;

export type Direction = "horizontal" | "vertical";

/** Loads the fixture page, and fails the test if the page throws an error. */
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));

    await page.goto(FIXTURE_URL);
    await use(page);

    expect(errors).toEqual([]);
  },
});

export { expect };

/** Renders the split view, or updates it if it's already rendered. */
export async function render(page: Page, config: FixtureConfig) {
  await page.evaluate((config) => window.renderFixture(config), config);
}

/** The callbacks called since the last call to this function. */
export function takeEvents(page: Page): Promise<FixtureEvent[]> {
  return page.evaluate(() => window.fixtureEvents.splice(0));
}

/** Checks the rendered size of each pane, by id, along the split direction. */
export async function expectSizes(
  page: Page,
  sizes: Record<string, number>,
  direction: Direction = "horizontal",
) {
  await expect
    .poll(() =>
      page.evaluate((direction) => {
        const panes = document.querySelectorAll<HTMLElement>("[data-pane]");

        return Object.fromEntries(
          [...panes].map((pane) => {
            const rect = pane
              .closest(".split-view-view")!
              .getBoundingClientRect();

            return [
              pane.dataset.pane,
              direction === "vertical" ? rect.height : rect.width,
            ];
          }),
        );
      }, direction),
    )
    .toEqual(sizes);
}

/** The position of the middle of a sash, along the split direction. */
export async function sashPosition(
  page: Page,
  direction: Direction = "horizontal",
  index = 0,
): Promise<number> {
  const box = (await page.locator(".sash").nth(index).boundingBox())!;

  return direction === "vertical"
    ? box.y + box.height / 2
    : box.x + box.width / 2;
}

/**
 * Presses the mouse on a sash. Returns functions to move the mouse to an offset
 * from where it was pressed, and to release it.
 */
export async function grabSash(
  page: Page,
  direction: Direction = "horizontal",
  index = 0,
) {
  const vertical = direction === "vertical";
  const container = (await page.getByTestId("container").boundingBox())!;

  // Half of a sash at the very edge is cut off, so stay inside the container
  const near = vertical ? container.y : container.x;
  const start = Math.min(
    Math.max(await sashPosition(page, direction, index), near + 1),
    near + 600 - 1,
  );
  const across = (vertical ? container.x : container.y) + 300;

  const moveTo = (position: number) =>
    vertical
      ? page.mouse.move(across, position, { steps: 5 })
      : page.mouse.move(position, across, { steps: 5 });

  await moveTo(start);
  await page.mouse.down();

  return {
    start,
    move: (offset: number) => moveTo(start + offset),
    release: () => page.mouse.up(),
  };
}

/** Drags a sash by an offset in pixels, then releases it. */
export async function dragSash(
  page: Page,
  offset: number,
  direction: Direction = "horizontal",
  index = 0,
) {
  const drag = await grabSash(page, direction, index);
  await drag.move(offset);
  await drag.release();
}
