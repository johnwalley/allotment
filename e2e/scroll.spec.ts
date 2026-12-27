import { Page } from "@playwright/test";

import {
  expect,
  expectSizes,
  grabSash,
  render,
  sashPosition,
  test,
} from "./helpers";

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

/** Scrolls the document without the wheel, before the drag starts. */
async function scrollTo(page: Page, top: number) {
  await page.evaluate((top) => window.scrollTo(0, top), top);
  await expect.poll(() => scrollY(page)).toBe(top);
}

test("the sash stays on the pointer when scrolling with the wheel", async ({
  page,
}) => {
  await render(page, {
    allotment: { defaultSizes: [200, 400], vertical: true },
    panes: [{ id: "a" }, { id: "b" }],
    spaceBefore: 300,
    spaceAfter: 2000,
  });
  await expectSizes(page, { a: 200, b: 400 }, "vertical");
  await scrollTo(page, 100);

  const drag = await grabSash(page, "vertical");
  await drag.move(10);
  await page.mouse.wheel(0, 40);
  await expect.poll(() => scrollY(page)).toBe(140);

  await drag.move(11);
  await expectSizes(page, { a: 251, b: 349 }, "vertical");
  expect(await sashPosition(page, "vertical")).toBe(drag.start + 11);

  await page.mouse.wheel(0, -60);
  await expect.poll(() => scrollY(page)).toBe(80);

  await drag.move(12);
  await expectSizes(page, { a: 192, b: 408 }, "vertical");
  expect(await sashPosition(page, "vertical")).toBe(drag.start + 12);
  await drag.release();
});

test("a drag that shortens the page only resizes by the distance moved", async ({
  page,
}) => {
  await render(page, {
    allotment: { defaultSizes: [200, 400], vertical: true },
    panes: [{ id: "a" }, { id: "b" }],
    spaceBefore: 900,
    spaceAfter: "first-pane",
  });
  await expectSizes(page, { a: 200, b: 400 }, "vertical");

  // 900 + 600 + 200, less the height of the window
  await scrollTo(page, 1000);

  const drag = await grabSash(page, "vertical");
  for (let offset = -1; offset >= -10; offset--) {
    await drag.move(offset);
    // Each step shortens the page, and the browser scrolls it back to fit
    await expect.poll(() => scrollY(page)).toBe(1000 + offset);
  }

  await drag.move(-11);
  await expectSizes(page, { a: 189, b: 411 }, "vertical");
  await drag.release();
});
