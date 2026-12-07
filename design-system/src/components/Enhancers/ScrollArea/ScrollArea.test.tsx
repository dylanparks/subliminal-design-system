import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScrollArea } from './ScrollArea';

/** jsdom has no layout: give the viewport a size and content size. */
function size(el: HTMLElement, { client = 100, scroll = 100, clientW = 100, scrollW = 100 } = {}) {
  Object.defineProperties(el, {
    clientHeight: { configurable: true, value: client },
    scrollHeight: { configurable: true, value: scroll },
    clientWidth: { configurable: true, value: clientW },
    scrollWidth: { configurable: true, value: scrollW },
  });
}

/** jsdom has no matchMedia. */
const mockReducedMotion = (reduce: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({ matches: reduce && query.includes('reduce'), media: query }) as MediaQueryList,
  );

describe('ScrollArea', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('passes props, ref and maxHeight to the scrolling element', () => {
    const ref = createRef<HTMLElement>();
    render(
      <ScrollArea
        viewportAs="ul"
        viewportRef={ref}
        role="listbox"
        aria-label="Fruit"
        id="fruit"
        maxHeight={120}
        viewportClassName="list"
        className="box"
      >
        <li role="option" aria-selected={false}>
          Apple
        </li>
      </ScrollArea>,
    );
    const list = screen.getByRole('listbox', { name: 'Fruit' });
    expect(list.tagName).toBe('UL');
    expect(list).toHaveAttribute('id', 'fruit');
    expect(list).toHaveClass('sds-scroll-area__viewport', 'list');
    expect(list).toHaveStyle({ maxHeight: '120px' });
    expect(ref.current).toBe(list);
    expect(list.parentElement).toHaveClass('sds-scroll-area', 'box');
  });

  it('shows no track while nothing overflows', () => {
    const { container } = render(<ScrollArea>short</ScrollArea>);
    expect(container.querySelector('.sds-scroll-area__scrollbar')).not.toBeInTheDocument();
  });

  it('shows a hidden-from-AT track for each overflowing axis, and marks the edges', () => {
    const { container } = render(
      <ScrollArea orientation="both" aria-label="Log" role="region" tabIndex={0}>
        long
      </ScrollArea>,
    );
    const viewport = screen.getByRole('region');
    size(viewport, { client: 100, scroll: 400, clientW: 100, scrollW: 300 });
    fireEvent.scroll(viewport);
    const tracks = container.querySelectorAll('.sds-scroll-area__scrollbar');
    expect(tracks).toHaveLength(2);
    tracks.forEach((t) => expect(t).toHaveAttribute('aria-hidden', 'true'));
    const root = container.firstElementChild!;
    expect(root).toHaveAttribute('data-overflow-bottom');
    expect(root).toHaveAttribute('data-overflow-right');
    expect(root).not.toHaveAttribute('data-overflow-top');
  });

  it('sizes the thumb to the visible share, at least 24px', () => {
    const { container } = render(<ScrollArea role="region">x</ScrollArea>);
    const viewport = screen.getByRole('region');
    size(viewport, { client: 100, scroll: 10000 });
    fireEvent.scroll(viewport);
    const thumb = container.querySelector<HTMLElement>('.sds-scroll-area__thumb')!;
    expect(thumb.style.height).toBe('24px');
    expect(thumb.style.top).toBe('4px');
  });

  it('only renders fades when asked', () => {
    const { container, rerender } = render(<ScrollArea>x</ScrollArea>);
    expect(container.querySelector('.sds-scroll-area__fade')).not.toBeInTheDocument();
    rerender(<ScrollArea fades>x</ScrollArea>);
    expect(container.querySelectorAll('.sds-scroll-area__fade')).toHaveLength(4);
  });

  it('jumps on a track click, smoothly unless reduced motion is on', () => {
    for (const reduce of [false, true]) {
      mockReducedMotion(reduce);
      const { container, unmount } = render(<ScrollArea role="region">x</ScrollArea>);
      const viewport = screen.getByRole('region');
      size(viewport, { client: 100, scroll: 400 });
      const scrollTo = vi.fn();
      viewport.scrollTo = scrollTo;
      fireEvent.scroll(viewport);
      const track = container.querySelector<HTMLElement>('.sds-scroll-area__scrollbar')!;
      track.getBoundingClientRect = () => ({ top: 0, left: 0, height: 100, width: 12 }) as DOMRect;
      // jsdom has no PointerEvent, so send a MouseEvent of that type (it carries clientY).
      fireEvent(track, new MouseEvent('pointerdown', { bubbles: true, clientY: 50 }));
      expect(scrollTo).toHaveBeenCalledWith({
        top: 150,
        behavior: reduce ? 'auto' : 'smooth',
      });
      unmount();
      vi.unstubAllGlobals();
    }
  });

  it('keeps focus where it was when a track is pressed', () => {
    const { container } = render(<ScrollArea role="region">x</ScrollArea>);
    const viewport = screen.getByRole('region');
    size(viewport, { client: 100, scroll: 400 });
    fireEvent.scroll(viewport);
    const track = container.querySelector('.sds-scroll-area__scrollbar')!;
    expect(fireEvent.mouseDown(track)).toBe(false);
  });

  it('becomes a tab stop when it scrolls with nothing focusable inside', () => {
    render(<ScrollArea aria-label="Notes">long text</ScrollArea>);
    const viewport = screen.getByLabelText('Notes');
    expect(viewport).not.toHaveAttribute('tabindex');
    size(viewport, { client: 100, scroll: 400 });
    fireEvent.scroll(viewport);
    expect(viewport).toHaveAttribute('tabindex', '0');
  });

  it("isn't a tab stop when its content is focusable, or it has a role", () => {
    const { unmount } = render(
      <ScrollArea aria-label="Links">
        <a href="#a">A link</a>
      </ScrollArea>,
    );
    const links = screen.getByLabelText('Links');
    size(links, { client: 100, scroll: 400 });
    fireEvent.scroll(links);
    expect(links).not.toHaveAttribute('tabindex');
    unmount();

    render(<ScrollArea role="listbox" aria-label="Fruit" />);
    const list = screen.getByRole('listbox');
    size(list, { client: 100, scroll: 400 });
    fireEvent.scroll(list);
    expect(list).not.toHaveAttribute('tabindex');
  });
});
