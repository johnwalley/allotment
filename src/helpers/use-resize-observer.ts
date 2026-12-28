import { RefObject, useRef } from "react";

import useIsomorphicLayoutEffect from "./use-isomorphic-layout-effect";

export interface Size {
  width: number;
  height: number;
}

/**
 * Calls `onResize` with the size of the content box of an element, once it's
 * mounted and whenever it changes.
 *
 * The browser calls a resize observer after layout and before paint. Observing
 * from a layout effect means the first call comes before the element is first
 * painted, which an effect can be too late for.
 */
export function useResizeObserver(
  ref: RefObject<HTMLElement>,
  onResize: (size: Size) => void,
) {
  const previousSize = useRef<Size | undefined>(undefined);
  const onResizeRef = useRef(onResize);

  useIsomorphicLayoutEffect(() => {
    onResizeRef.current = onResize;
  });

  useIsomorphicLayoutEffect(() => {
    if (!ref.current || !("ResizeObserver" in window)) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      const size = getContentSize(entry);

      if (
        size.width !== previousSize.current?.width ||
        size.height !== previousSize.current?.height
      ) {
        previousSize.current = size;
        onResizeRef.current(size);
      }
    });

    observer.observe(ref.current);

    return () => {
      observer.disconnect();
    };
  }, [ref]);
}

function getContentSize({
  contentBoxSize,
  contentRect,
}: ResizeObserverEntry): Size {
  // Not supported by older browsers
  if (!contentBoxSize) {
    return { width: contentRect.width, height: contentRect.height };
  }

  // Older versions of Firefox have a single object instead of an array
  const { inlineSize, blockSize } = Array.isArray(contentBoxSize)
    ? contentBoxSize[0]
    : contentBoxSize;

  return { width: inlineSize, height: blockSize };
}
