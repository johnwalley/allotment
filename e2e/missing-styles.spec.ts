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

const incomplete = {
  "the container": ".split-view-container { position: relative }",
  "one pane": ".split-view-view:first-child { position: absolute }",
  "panes in the flow": ".split-view-view { position: relative }",
};

for (const [name, content] of Object.entries(incomplete)) {
  test(`warns when styles only position ${name}`, async ({
    page,
    warnings,
  }) => {
    await removeStyles(page);
    await page.addStyleTag({ content });
    await render(page, { panes });
    await waitForCheck(page);
    expect(warnings).toHaveLength(1);
  });
}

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
  const styles = await page.evaluate(() =>
    [...document.querySelectorAll("style")].map((style) => style.textContent),
  );
  await removeStyles(page);
  await render(page, { panes });
  await page.clock.runFor(2000);
  await page.addStyleTag({ content: styles.join("\n") });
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

test("warns in a shadow root inside a styled split view", async ({
  page,
  warnings,
}) => {
  await render(page, { panes });
  await page.evaluate(() => {
    // Put the split view in a pane of a copy of itself
    const root = document.getElementById("root")!;
    const outer = root.cloneNode(true) as HTMLElement;
    root.replaceWith(outer);
    outer
      .querySelector("[data-pane]")!
      .attachShadow({ mode: "open" })
      .append(root);
  });
  await waitForCheck(page);
  expect(warnings).toHaveLength(1);
});

test.describe("in another document", () => {
  /** Moves the split view to a frame that is still loading. */
  function moveToFrame(page: Page) {
    return page.evaluate(() => {
      const frame = document.createElement("iframe");
      document.body.append(frame);
      const frameDocument = frame.contentDocument!;
      frameDocument.open();
      frameDocument.write("<body>");
      frameDocument.body.append(document.getElementById("root")!);
    });
  }

  function finishLoading(page: Page) {
    return page.evaluate(() =>
      document.querySelector("iframe")!.contentDocument!.close(),
    );
  }

  test("waits for that document to load", async ({ page, warnings }) => {
    await render(page, { panes });
    await moveToFrame(page);
    await waitForCheck(page);
    expect(warnings).toEqual([]);

    await finishLoading(page);
    await waitForCheck(page);
    expect(warnings).toHaveLength(1);
  });

  test("doesn't wait for the main document", async ({ page, warnings }) => {
    await render(page, { panes });
    await moveToFrame(page);
    await finishLoading(page);
    await page.evaluate(() =>
      Object.defineProperty(document, "readyState", { value: "loading" }),
    );
    await waitForCheck(page);
    expect(warnings).toHaveLength(1);
  });
});
