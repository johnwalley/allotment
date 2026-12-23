import { LayoutService } from "../layout-service";
import { PaneView } from "./pane-view";

function makePaneView(preferredSize: number | string | undefined) {
  const layoutService = new LayoutService();
  layoutService.setSize(1000);
  return new PaneView(layoutService, {
    element: document.createElement("div"),
    preferredSize,
  });
}

describe("PaneView preferredSize", () => {
  test("parses px values without dividing by 100", () => {
    expect(makePaneView("300px").preferredSize).toBe(300);
  });

  test("setter parses px values the same as the constructor", () => {
    const view = makePaneView("200px");
    view.preferredSize = "300px";
    expect(view.preferredSize).toBe(300);
  });

  test("parses bare numeric strings", () => {
    expect(makePaneView("250").preferredSize).toBe(250);
  });

  test("parses percentage strings against the layout service size", () => {
    expect(makePaneView("25%").preferredSize).toBe(250);
  });

  test("invalid strings fall back to no preferred size", () => {
    expect(makePaneView("auto").preferredSize).toBeUndefined();
    expect(makePaneView("abcpx").preferredSize).toBeUndefined();
  });

  test("setter falls back to no preferred size for invalid strings", () => {
    const view = makePaneView("300px");
    view.preferredSize = "auto";
    expect(view.preferredSize).toBeUndefined();
  });
});
