import { expect, test } from "@playwright/test";
import { readFileSync } from "fs";
import path from "path";
import { pathToFileURL } from "url";

const APP = path.resolve(__dirname, ".app");

test("the packed library renders and resizes panes", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });

  await page.goto(pathToFileURL(path.join(APP, "index.html")).href);

  // The app runs the version of React it was asked to install
  const installed = JSON.parse(
    readFileSync(path.join(APP, "node_modules/react/package.json"), "utf8"),
  ).version;
  expect(await page.evaluate(() => window.reactVersion)).toBe(installed);

  const width = (pane: string) =>
    page
      .locator(".split-view-view", { has: page.locator(`[data-pane=${pane}]`) })
      .evaluate((view) => view.getBoundingClientRect().width);
  await expect.poll(() => width("a")).toBe(200);
  await expect.poll(() => width("b")).toBe(400);

  const sash = (await page.getByTestId("sash").boundingBox())!;
  const x = sash.x + sash.width / 2;
  const y = sash.y + sash.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 100, y, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => width("a")).toBe(300);
  await expect.poll(() => width("b")).toBe(300);

  expect(errors).toEqual([]);
});

declare global {
  interface Window {
    reactVersion: string;
  }
}
