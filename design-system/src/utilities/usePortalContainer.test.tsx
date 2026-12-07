import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { portalContainer, usePortalContainer } from './usePortalContainer';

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
