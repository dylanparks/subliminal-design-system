import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { portalContainer, usePortalContainer, useTopLayerContainer } from './usePortalContainer';

function Anchored() {
  const ref = useRef<HTMLButtonElement>(null);
  const [anchorRef, container] = usePortalContainer(ref);
  return (
    <>
      <button ref={anchorRef}>Anchor</button>
      {createPortal(<div role="status">Popup</div>, container)}
    </>
  );
}

describe('usePortalContainer', () => {
  it('portals to document.body outside a dialog', () => {
    render(<Anchored />);
    expect(screen.getByRole('status').parentElement).toBe(document.body);
  });

  it('portals into the dialog holding the anchor, so it shows above the modal', () => {
    render(
      <dialog open>
        <Anchored />
      </dialog>,
    );
    expect(screen.getByRole('status').parentElement?.tagName).toBe('DIALOG');
  });

  it('falls back to document.body with no anchor', () => {
    expect(portalContainer(null)).toBe(document.body);
  });
});

function Unanchored() {
  const container = useTopLayerContainer();
  return container && createPortal(<div role="status">Toast</div>, container);
}

describe('useTopLayerContainer', () => {
  it('follows the open dialog on top, and returns to document.body when it closes', async () => {
    // jsdom has no showModal(), so no dialog is ever :modal there. Treat open dialogs as modal,
    // as showModal() would make them in a browser.
    const qsa = document.querySelectorAll.bind(document);
    const spy = vi
      .spyOn(document, 'querySelectorAll')
      .mockImplementation((selector: string) =>
        qsa(selector === 'dialog:modal' ? 'dialog[open]' : selector),
      );
    render(<Unanchored />);
    expect(screen.getByRole('status').parentElement).toBe(document.body);

    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    dialog.setAttribute('open', '');
    await waitFor(() => expect(screen.getByRole('status').parentElement).toBe(dialog));

    dialog.removeAttribute('open');
    await waitFor(() => expect(screen.getByRole('status').parentElement).toBe(document.body));
    dialog.remove();
    spy.mockRestore();
  });
});
