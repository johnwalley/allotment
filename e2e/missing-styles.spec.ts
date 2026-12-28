import type { Page } from "@playwright/test";

import type { FixtureConfig } from "./fixture";
import { expect, render, test as base } from "./helpers";

const panes: FixtureConfig["panes"] = [{ id: "a" }, { id: "b" }];

/** `warnings` holds the warnings about missing styles logged by the page. */
const test = base.extend<{ warnings: string[] }>({
  warnings: async ({ page }, use) => {
    const warnings: string[] = [];
    page.on("console", (message) => {
      if (message.text().includes("Allotment's styles are missing")) {
        warnings.push(message.text());
      }
    });

    await page.clock.install();
    await use(warnings);
  },
});

/** Removes the stylesheets, which the fixture adds when it loads. */
function removeStyles(page: Page) {
  return page.evaluate(() =>
    document.querySelectorAll("style").forEach((style) => style.remove()),
  );
}

/** Waits for longer than it takes for the warning to appear. */
async function waitForCheck(page: Page) {
  await page.clock.runFor(10_000);
}

test("warns once when the styles are missing", async ({ page, warnings }) => {
  await removeStyles(page);
  await render(page, {
    panes: [{ id: "a" }, { id: "b" }],
    strict: true,
  });
  await waitForCheck(page);
  expect(warnings).toHaveLength(1);
  expect(warnings[0]).toContain('import "allotment/dist/style.css"');

  // Mount another one
  await render(page, { panes, strict: false });
  await waitForCheck(page);
  expect(warnings).toHaveLength(1);
});

test("warns when only a pane's className sets a position", async ({
  page,
  warnings,
}) => {
  await removeStyles(page);
  await page.addStyleTag({
    content: ".split-view-view { position: relative }",
  });
  await render(page, { panes });
  await waitForCheck(page);
  expect(warnings).toHaveLength(1);
});

test("doesn't warn when the styles are there", async ({ page, warnings }) => {
  await render(page, { panes });
  await waitForCheck(page);
  expect(warnings).toEqual([]);
});

test("doesn't warn when a pane overrides its position", async ({
  page,
  warnings,
}) => {
  await page.addStyleTag({
    content: ".split-view-view { position: relative !important }",
  });
  await render(page, { panes });
  await waitForCheck(page);
  expect(warnings).toEqual([]);
});

test("doesn't warn when the app has its own styles", async ({
  page,
  warnings,
}) => {
  await removeStyles(page);
  await page.addStyleTag({
    content: ".split-view-view { position: absolute }",
  });
  await render(page, { panes });
  await waitForCheck(page);
  expect(warnings).toEqual([]);
});

test("doesn't warn when the styles load late", async ({ page, warnings }) => {
  await removeStyles(page);
  await render(page, { panes });
  await page.clock.runFor(2000);
  await page.addStyleTag({
    content: ".split-view-container { position: relative }",
  });
  await waitForCheck(page);
  expect(warnings).toEqual([]);
});

test("doesn't warn when the split view is hidden", async ({
  page,
  warnings,
}) => {
  await removeStyles(page);
  await page.addStyleTag({ content: "#root { display: none }" });
  await render(page, { panes });
  await waitForCheck(page);
  expect(warnings).toEqual([]);
});
