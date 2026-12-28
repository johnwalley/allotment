---
id: server-rendering
title: Server rendering and Next.js
description: Use Allotment with Next.js and other frameworks that render React on the server.
---

# Server rendering and Next.js

Allotment can be rendered on the server, but it can only size the panes in the browser, where it can measure its container. The server sends the content of the panes, and Allotment lays them out once React has hydrated the page.

## Next.js

Use Allotment in a Client Component, a file starting with `"use client"`:

```jsx
"use client";

import { Allotment } from "allotment";
import "allotment/dist/style.css";

export default function Layout() {
  return (
    <div style={{ height: 400 }}>
      <Allotment>
        <Allotment.Pane minSize={200}>Sidebar</Allotment.Pane>
        <Allotment.Pane>Main</Allotment.Pane>
      </Allotment>
    </div>
  );
}
```

You can then use `Layout` from any page, including a Server Component.

The Pages Router works the same way, but doesn't need `"use client"`.

## Before the panes are sized

Until the page has hydrated, the panes have no sizes and overlap. To hide them until Allotment has laid them out, add this CSS:

```css
.split-view-view:not([style]) {
  visibility: hidden;
}
```

## Rendering on the client only

Skip server rendering if the component that contains Allotment needs something that only exists in the browser, for example [saved sizes](persist-sizes.md) in `localStorage`. In Next.js, import that component with `next/dynamic` and [turn off SSR](https://nextjs.org/docs/app/guides/lazy-loading#skipping-ssr):

```jsx
"use client";

import dynamic from "next/dynamic";

const Layout = dynamic(() => import("./layout"), { ssr: false });

export default function Page() {
  return <Layout />;
}
```

Import your own component, as here, rather than `Allotment` itself. `Allotment.Pane` isn't available on a dynamically imported `Allotment`.

## Other frameworks

The same approach works elsewhere. Render Allotment as usual, and use your framework's client-only component or a lazy import for anything that needs the browser.
