---
id: overview
title: Overview
description: What the allotment package exports, and how to use its TypeScript types.
---

# API Overview

For most purposes the `Allotment` component is all that is needed. Consider using the `Allotment.Pane` sub-component if you need more fine-grained control over the individual panes.

## Exports

Everything below is exported from the `allotment` package.

<div className="api-table">

| Export                          | Description                                                                                                                                          |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Allotment`<br />Component      | The split view. Each child becomes a pane. See [Allotment](allotment.md).                                                                            |
| `Allotment.Pane`<br />Component | Wraps a child to set per-pane options such as sizes and snapping. See [Pane](pane.md).                                                               |
| `LayoutPriority`<br />Enum      | `Low`, `Normal` or `High`, for the `priority` prop on `Allotment.Pane`. See [Pane](pane.md#priority).                                                |
| `setSashSize`<br />Function     | `(size: number) => void`. Sets the size of the draggable area between panes, for every `Allotment` on the page. See [Styling](styling.md#sash-size). |
| `AllotmentHandle`<br />Type     | The ref handle, with the `reset` and `resize` methods. See [Ref methods](allotment.md#ref-methods).                                                  |
| `AllotmentProps`<br />Type      | The props accepted by `Allotment`.                                                                                                                   |

</div>

The stylesheet is published separately and must be imported once, usually at the root of your app:

```tsx
import "allotment/dist/style.css";
```

## TypeScript

Allotment is written in TypeScript and includes its own types, so there's no `@types` package to install.

Use `AllotmentHandle` to type a ref and `AllotmentProps` for the props of `Allotment`. The props of `Allotment.Pane` don't have an exported type, but you can get them with `React.ComponentProps`:

```tsx
import * as React from "react";
import {
  Allotment,
  type AllotmentHandle,
  type AllotmentProps,
} from "allotment";

type PaneProps = React.ComponentProps<typeof Allotment.Pane>;

const sidebarProps: Omit<PaneProps, "children"> = {
  minSize: 200,
  snap: true,
};

export function Layout(props: Omit<AllotmentProps, "children">) {
  const ref = React.useRef<AllotmentHandle>(null);

  return (
    <Allotment ref={ref} {...props}>
      <Allotment.Pane {...sidebarProps}>Sidebar</Allotment.Pane>
      <Allotment.Pane>Main</Allotment.Pane>
    </Allotment>
  );
}
```
