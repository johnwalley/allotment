import { LayoutService } from "../layout-service";
import { PaneView } from "./pane-view";

describe("PaneView preferredSize", () => {
  const layout = new LayoutService();

  function createPane(preferredSize?: number | string) {
    return new PaneView(layout, {
      element: document.createElement("div"),
      preferredSize,
    });
  }

  test("keeps pixel units when the preferred size changes", () => {
    const pane = createPane("200px");
    expect(pane.preferredSize).toBe(200);

    pane.preferredSize = "300px";
    expect(pane.preferredSize).toBe(300);
  });

  test("treats percentages as having no preferred size before measurement", () => {
    const unmeasured = new LayoutService();
    const pane = new PaneView(unmeasured, {
      element: document.createElement("div"),
      preferredSize: "50%",
    });

    expect(pane.preferredSize).toBeUndefined();

    unmeasured.setSize(400);
    expect(pane.preferredSize).toBe(200);
  });

  test("resolves percentages against the current container size", () => {
    layout.setSize(400);
    const pane = createPane("25%");
    expect(pane.preferredSize).toBe(100);

    pane.preferredSize = " 50% ";
    layout.setSize(600);
    expect(pane.preferredSize).toBe(300);
  });

  test("accepts zero and unitless numeric strings", () => {
    const pane = createPane(0);
    expect(pane.preferredSize).toBe(0);

    pane.preferredSize = " 42.5 ";
    expect(pane.preferredSize).toBe(42.5);
  });

  test.each(["auto", " ", "px", "%", "badpx", "bad%", "Infinity"])(
    "ignores %p both initially and on update",
    (value) => {
      expect(createPane(value).preferredSize).toBeUndefined();

      const pane = createPane(200);
      pane.preferredSize = value;
      expect(pane.preferredSize).toBeUndefined();
    },
  );
});
