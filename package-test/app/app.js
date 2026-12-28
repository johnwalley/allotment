import "allotment/dist/style.css";

import { Allotment } from "allotment";
import { createElement as h, StrictMode, version } from "react";

window.reactVersion = version;

export const app = h(
  StrictMode,
  null,
  h(
    "div",
    { style: { width: 600, height: 300 } },
    h(
      Allotment,
      { defaultSizes: [200, 400] },
      h(Allotment.Pane, null, h("div", { "data-pane": "a" }, "a")),
      h(Allotment.Pane, null, h("div", { "data-pane": "b" }, "b")),
    ),
  ),
);
