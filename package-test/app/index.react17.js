// React 17 doesn't have `react-dom/client`
import { render } from "react-dom";

import { app } from "./app";

render(app, document.getElementById("root"));
