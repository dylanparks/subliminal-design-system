import { useCallback, useState } from 'react';
import type { RefObject } from 'react';

/**
 * Where a popup should portal to: the `<dialog>` holding its anchor, or `document.body`.
 *
 * A modal `<dialog>` sits in the browser's top layer, above everything in `document.body`
 * whatever its z-index, so a popup opened from inside one has to render inside it too.
 */
export const portalContainer = (anchor: Element | null | undefined): HTMLElement =>
  anchor?.closest('dialog') ?? document.body;

/**
 * A ref for a popup's anchor that also finds the popup's portal container.
 *
 * Returns a callback ref to put on the anchor (it keeps `ref` current too) and the container
 * to pass to `createPortal`.
 */
export function usePortalContainer<T extends Element>(ref: RefObject<T | null>) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const anchorRef = useCallback(
    (el: T | null) => {
      ref.current = el;
      if (el) {
        const next = portalContainer(el);
        setContainer((prev) => (prev === next ? prev : next));
      }
    },
    [ref],
  );
  return [anchorRef, container ?? document.body] as const;
}
