---
id: allotment
title: Allotment
description: Every prop, callback and ref method of the Allotment component, with types and defaults.
---

# Allotment API

## Props

<div className="api-table">

| Name                                                               | Default    | Description                                                                                                                                                                         |
| ------------------------------------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `className`<br />`string`                                          |            | Sets a class name on the outer element.                                                                                                                                             |
| `defaultSizes`<br />`number[]`                                     |            | An array of initial sizes of the panes. If the sum of the sizes differs from the size of the container then the panes' sizes will be scaled proportionally.                         |
| `id`<br />`string`                                                 |            | The id to set on the outer element.                                                                                                                                                 |
| `maxSize`<br />`number`                                            | `Infinity` | Maximum size of any pane.                                                                                                                                                           |
| `minSize`<br />`number`                                            | `30`       | Minimum size of any pane.                                                                                                                                                           |
| `proportionalLayout`<br />`boolean`                                | `true`     | Resize each view proportionally when resizing container.                                                                                                                            |
| `separator`<br />`boolean`                                         | `true`     | Whether to render a separator between panes.                                                                                                                                        |
| `sizes`<br />`number[]`                                            |            | **Deprecated.** Use `defaultSizes` instead.                                                                                                                                         |
| `snap`<br />`boolean`                                              | `false`    | Enable snap to zero for all panes.                                                                                                                                                  |
| `vertical`<br />`boolean`                                          | `false`    | Direction to split. If true then the panes will be stacked vertically, otherwise they will be stacked horizontally.                                                                 |
| `onChange`<br />`(sizes: number[]) => void`                        |            | Callback that is fired when the pane sizes change (usually on drag). Recommended to add a debounce function to rate limit the callback.                                             |
| `onDragStart`<br />`(sizes: number[]) => void`                     |            | Callback that is fired when the user starts dragging a sash.                                                                                                                        |
| `onDragEnd`<br />`(sizes: number[]) => void`                       |            | Callback that is fired when the user stops dragging a sash.                                                                                                                         |
| `onReset`<br />`() => void`                                        |            | Callback that is fired whenever the user double clicks a sash.                                                                                                                      |
| `onVisibleChange`<br />`(index: number, visible: boolean) => void` |            | Callback that is fired whenever the user changes the visibility of a pane by snapping. Only called for panes with a `visible` prop, and only if the new value is different from it. |

</div>

## Ref methods

You can use a ref to get access to the Allotment component instance and call its methods manually.

<div className="api-table">

| Name                                      | Description                                                                                                                                     |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `reset`<br />`() => void`                 | Distribute the panes equally, then resize any pane with a `preferredSize` to that size. If an `onReset` prop is provided, it is called instead. |
| `resize`<br />`(sizes: number[]) => void` | Resize the panes to the given sizes.                                                                                                            |

</div>

```tsx
import * as React from "react";
import { Allotment, AllotmentHandle } from "allotment";

function App() {
  const ref = React.useRef<AllotmentHandle>(null);

  return (
    <div>
      <button onClick={() => ref.current?.reset()}>Reset</button>
      <button onClick={() => ref.current?.resize([100, 200])}>Resize</button>
      <Allotment ref={ref}>
        <div />
        <div />
      </Allotment>
    </div>
  );
}
```
