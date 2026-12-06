import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { SideNav, SideNavGroup, SideNavItem } from './SideNav';

function Nav(props: { onOpenChange?: (open: boolean) => void; defaultOpen?: boolean }) {
  return (
    <SideNav aria-label="Docs">
      <SideNavGroup title="Getting started">
        <SideNavItem href="/intro" selected>
          Introduction
        </SideNavItem>
        <SideNavItem href="/install">Installation</SideNavItem>
      </SideNavGroup>
      <SideNavGroup
        title="Components"
        collapsible
        defaultOpen={props.defaultOpen}
        onOpenChange={props.onOpenChange}
      >
        <SideNavItem href="/button">Button</SideNavItem>
        <SideNavItem href="/button/api" level={2}>
          API
        </SideNavItem>
      </SideNavGroup>
    </SideNav>
  );
}

describe('SideNav', () => {
  it('is a named navigation landmark with labelled lists', () => {
    render(<Nav />);
    expect(screen.getByRole('navigation', { name: 'Docs' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Getting started' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Components' })).toBeInTheDocument();
  });

  it('defaults the landmark name', () => {
    render(
      <SideNav>
        <SideNavGroup>
          <SideNavItem href="/">Home</SideNavItem>
        </SideNavGroup>
      </SideNav>,
    );
    expect(screen.getByRole('navigation', { name: 'Side navigation' })).toBeInTheDocument();
  });

  it('marks the selected item as the current page', () => {
    render(<Nav />);
    const current = screen.getByRole('link', { name: 'Introduction' });
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(current).toHaveClass('sds-side-nav-item--selected', 'sds-text--subtitle-small');
    expect(screen.getByRole('link', { name: 'Installation' })).not.toHaveAttribute('aria-current');
  });

  it('indents level 2 items', () => {
    render(<Nav />);
    expect(screen.getByRole('link', { name: 'API' })).toHaveClass('sds-side-nav-item--level-2');
  });

  it('collapses a group from its title and takes its links out of reach', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Nav onOpenChange={onOpenChange} />);
    const toggle = screen.getByRole('button', { name: 'Components' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(toggle.getAttribute('aria-controls')!)).toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(
      screen.getByRole('link', { name: 'Button', hidden: true }).closest('[inert]'),
    ).not.toBeNull();
  });

  it('starts closed with defaultOpen={false}', () => {
    render(<Nav defaultOpen={false} />);
    expect(screen.getByRole('button', { name: 'Components' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('renders a button item without href and a custom element with render', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <SideNav>
        <SideNavGroup>
          <SideNavItem onClick={onClick}>Open settings</SideNavItem>
          <SideNavItem
            href="/a"
            selected
            render={({ children, ...p }) => (
              <a data-router="" {...p}>
                {children}
              </a>
            )}
          >
            Routed
          </SideNavItem>
        </SideNavGroup>
      </SideNav>,
    );
    await user.click(screen.getByRole('button', { name: 'Open settings' }));
    expect(onClick).toHaveBeenCalled();
    const routed = screen.getByRole('link', { name: 'Routed' });
    expect(routed).toHaveAttribute('data-router');
    expect(routed).toHaveAttribute('aria-current', 'page');
  });

  it('hides item icons from screen readers', () => {
    render(
      <SideNav>
        <SideNavGroup>
          <SideNavItem href="/" icon={<svg data-testid="icon" />}>
            Home
          </SideNavItem>
        </SideNavGroup>
      </SideNav>,
    );
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
  });
});
