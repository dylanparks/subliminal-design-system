import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { createRef } from 'react';
import { Link } from './Link';

describe('Link', () => {
  it('renders an anchor with its href and standalone medium styling by default', () => {
    render(<Link href="/docs">Docs</Link>);
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('href', '/docs');
    expect(link).toHaveClass(
      'sds-link--standalone',
      'sds-link--medium',
      'sds-text--content-medium',
    );
  });

  it('inline links inherit the text size unless one is set', () => {
    const { rerender } = render(
      <Link href="/a" inline>
        A
      </Link>,
    );
    const link = screen.getByRole('link', { name: 'A' });
    expect(link).toHaveClass('sds-link--inline');
    expect(link.className).not.toMatch(/sds-text--/);
    rerender(
      <Link href="/a" inline size="small">
        A
      </Link>,
    );
    expect(screen.getByRole('link', { name: 'A' })).toHaveClass('sds-text--content-small');
  });

  it('external links open a new tab safely and announce it', () => {
    render(
      <Link href="https://example.com" external rel="me">
        Example
      </Link>,
    );
    // The accessible name ("Example (opens in a new tab)") is asserted in a real browser by the
    // External story's play test. jsdom 31 drops the space that starts the visually hidden span
    // when computing names, which Chrome keeps, so here the DOM text is checked instead.
    const link = screen.getByRole('link');
    expect(link).toHaveTextContent('Example (opens in a new tab)', { normalizeWhitespace: false });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')!.split(' ').sort()).toEqual(['me', 'noopener', 'noreferrer']);
    expect(link.querySelector('.sds-link__icon')).toHaveAttribute('aria-hidden', 'true');
  });

  it('lets the external announcement be translated', () => {
    render(
      <Link href="https://example.com" external externalLabel="(se abre en una pestaña nueva)">
        Ejemplo
      </Link>,
    );
    expect(screen.getByRole('link')).toHaveTextContent('Ejemplo (se abre en una pestaña nueva)', {
      normalizeWhitespace: false,
    });
  });

  it('applies the static palette', () => {
    render(
      <Link href="/a" isStatic>
        A
      </Link>,
    );
    expect(screen.getByRole('link')).toHaveClass('sds-link--static');
  });

  it('render swaps the element and keeps the props and classes', () => {
    render(
      <Link
        href="/a"
        render={({ children, ...props }) => (
          <a data-router="yes" {...props}>
            {children}
          </a>
        )}
      >
        Routed
      </Link>,
    );
    const link = screen.getByRole('link', { name: 'Routed' });
    expect(link).toHaveAttribute('data-router', 'yes');
    expect(link).toHaveClass('sds-link');
  });

  it('forwards ref and extra anchor attributes', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <Link href="/a" ref={ref} aria-describedby="hint" lang="fr">
        A
      </Link>,
    );
    expect(ref.current).toBeInstanceOf(HTMLAnchorElement);
    expect(ref.current).toHaveAttribute('aria-describedby', 'hint');
    expect(ref.current).toHaveAttribute('lang', 'fr');
  });
});
