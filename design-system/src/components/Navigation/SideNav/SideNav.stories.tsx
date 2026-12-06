import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { SideNav, SideNavGroup, SideNavItem } from './SideNav';
import { CircleIcon, DiamondIcon, SettingsIcon, StarIcon } from '../../../icons';

const meta: Meta<typeof SideNav> = {
  component: SideNav,
  title: 'Navigation/SideNav',
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: [
          'Vertical navigation for documentation and app sidebars.',
          '',
          '```tsx',
          '<SideNav aria-label="Documentation">',
          '  <SideNavGroup title="Getting started">',
          '    <SideNavItem href="/docs" selected>Introduction</SideNavItem>',
          '  </SideNavGroup>',
          '  <SideNavGroup title="Components" collapsible>',
          '    <SideNavItem href="/docs/button">Button</SideNavItem>',
          '    <SideNavItem href="/docs/button/api" level={2}>API</SideNavItem>',
          '  </SideNavGroup>',
          '</SideNav>',
          '```',
          '',
          '**Current page:** set `selected` on the item for the current route; it gets',
          '`aria-current="page"`.',
          '',
          '**Routers:** `render={(props) => <NextLink {...props} />}` keeps the styles and ARIA.',
          '',
          '**Keyboard:** Tab moves through the links in order; Enter or Space opens and closes a',
          'collapsible group. Links in a closed group are skipped (the group is `inert`).',
          '',
          '**Small screens:** put the SideNav in a `Drawer` with `side="start"`; it drops its own',
          'width, background and border there.',
        ].join('\n'),
      },
    },
  },
  argTypes: {
    children: { table: { disable: true } },
    className: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof SideNav>;

function DocsNav({ initial = 'Introduction' }: { initial?: string }) {
  const [current, setCurrent] = useState(initial);
  const item = (label: string, extra: Partial<Parameters<typeof SideNavItem>[0]> = {}) => (
    <SideNavItem
      href="#"
      selected={current === label}
      onClick={(e) => {
        e.preventDefault();
        setCurrent(label);
      }}
      {...extra}
    >
      {label}
    </SideNavItem>
  );
  return (
    <div style={{ height: 640, display: 'flex' }}>
      <SideNav aria-label="Documentation">
        <SideNavGroup title="Getting started">
          {item('Introduction', { icon: <StarIcon /> })}
          {item('Installation', { icon: <DiamondIcon /> })}
          {item('Theming', { icon: <SettingsIcon /> })}
        </SideNavGroup>
        <SideNavGroup title="Components" collapsible>
          {item('Button', { icon: <CircleIcon /> })}
          {item('Props', { level: 2 })}
          {item('Accessibility', { level: 2 })}
          {item('Link', { icon: <CircleIcon /> })}
          {item('Table', { icon: <CircleIcon /> })}
        </SideNavGroup>
        <SideNavGroup title="Resources" collapsible defaultOpen={false}>
          {item('Changelog')}
          {item('Figma library')}
        </SideNavGroup>
      </SideNav>
    </div>
  );
}

export const Default: Story = {
  render: () => <DocsNav />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('link', { name: 'Theming' }));
    await expect(canvas.getByRole('link', { name: 'Theming' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const toggle = canvas.getByRole('button', { name: 'Components' });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  },
};

export const WithoutIcons: Story = {
  name: 'Without icons',
  render: () => (
    <div style={{ height: 480, display: 'flex' }}>
      <SideNav aria-label="Settings">
        <SideNavGroup title="Account">
          <SideNavItem href="#" selected>
            Profile
          </SideNavItem>
          <SideNavItem href="#">Security</SideNavItem>
          <SideNavItem href="#">Notifications</SideNavItem>
        </SideNavGroup>
        <SideNavGroup title="Workspace">
          <SideNavItem href="#">Members</SideNavItem>
          <SideNavItem href="#">Billing</SideNavItem>
        </SideNavGroup>
      </SideNav>
    </div>
  ),
};

export const RightToLeft: Story = {
  name: 'Right-to-left',
  globals: { direction: 'rtl' },
  render: () => (
    <div style={{ height: 420, display: 'flex' }}>
      <SideNav aria-label="التوثيق">
        <SideNavGroup title="البداية">
          <SideNavItem href="#" selected icon={<StarIcon />}>
            مقدمة
          </SideNavItem>
          <SideNavItem href="#" icon={<DiamondIcon />}>
            التثبيت
          </SideNavItem>
        </SideNavGroup>
        <SideNavGroup title="المكونات" collapsible>
          <SideNavItem href="#">زر</SideNavItem>
          <SideNavItem href="#" level={2}>
            الخصائص
          </SideNavItem>
        </SideNavGroup>
      </SideNav>
    </div>
  ),
};
