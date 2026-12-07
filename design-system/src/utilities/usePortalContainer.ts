import { useCallback, useEffect, useState } from 'react';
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

/** The open modal `<dialog>` drawn on top, if any (the last one in the document). */
function topModalDialog(): HTMLDialogElement | null {
  if (typeof document === 'undefined') return null;
  let dialogs: HTMLDialogElement[];
  try {
    dialogs = Array.from(document.querySelectorAll<HTMLDialogElement>('dialog:modal'));
  } catch {
    // No :modal support (older engines, jsdom): count every open dialog.
    dialogs = Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]'));
  }
  return dialogs[dialogs.length - 1] ?? null;
}

/**
 * The portal container for a popup with no anchor, such as a toast: the open modal `<dialog>`
 * on top while there is one, so the popup shows above its backdrop and stays interactive, and
 * `document.body` otherwise. Follows dialogs as they open and close.
 */
export function useTopLayerContainer(): HTMLElement | null {
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(topModalDialog);
  useEffect(() => {
    if (typeof MutationObserver === 'undefined') return;
    const update = () => {
      const next = topModalDialog();
      setDialog((prev) => (prev === next ? prev : next));
    };
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open'],
    });
    update();
    return () => mo.disconnect();
  }, []);
  return dialog ?? (typeof document === 'undefined' ? null : document.body);
}
