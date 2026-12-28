/** Time to allow for a stylesheet that loads after the split view mounts. */
const DELAY = 3000;

let hasWarned = false;

/**
 * Logs a warning, once per page, if a split view doesn't have the styles that it
 * needs. Only for use in development.
 *
 * @param element The outermost element of the split view
 * @returns A function that cancels the check
 */
export function warnIfUnstyled(element: HTMLElement): () => void {
  let timeout: ReturnType<typeof setTimeout>;

  const check = () => {
    if (hasWarned) {
      return;
    }

    if (document.readyState !== "complete") {
      // Stylesheets may still be loading
      timeout = setTimeout(check, DELAY);
      return;
    }

    if (isUnstyled(element)) {
      hasWarned = true;

      console.warn(
        `Allotment's styles are missing, so panes won't be laid out correctly. Add \`import "allotment/dist/style.css"\` to your app. See https://allotment.mulberryhousesoftware.com/docs/faq#allotments-styles-are-missing`,
      );
    }
  };

  timeout = setTimeout(check, DELAY);

  return () => clearTimeout(timeout);
}

/**
 * Looks at the styles that apply rather than for the stylesheet, as they can
 * come from anywhere, such as a bundle or an app's own CSS-in-JS.
 */
function isUnstyled(element: HTMLElement): boolean {
  // The split view may have been rendered into another window
  const view = element.ownerDocument.defaultView;
  const container = element.querySelector(".split-view-container");

  // Nothing to check if it isn't rendered, which is always so in jsdom
  if (!view || !container || container.getClientRects().length === 0) {
    return false;
  }

  // Panes can have their own class names, so allow for one that overrides the
  // position from the stylesheet, or that sets one when there is no stylesheet
  return (
    view.getComputedStyle(container).position === "static" &&
    [...container.children].every(
      (pane) => view.getComputedStyle(pane).position !== "absolute",
    )
  );
}
