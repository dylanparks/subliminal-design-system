import { useState } from 'react';
import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { Drawer } from './Drawer';
import { startOpenDecorator, useStartOpen } from '../../../storybook/startOpen';
import { Button } from '../../Actions/Button/Button';
import { SideNav, SideNavGroup, SideNavItem } from '../../Navigation/SideNav/SideNav';

const noop = () => {};

const meta: Meta<typeof Drawer> = {
  title: 'Surfaces/Drawer',
  component: Drawer,
  // Open on the story's canvas, closed on the Docs page (one button per story there).
  decorators: [startOpenDecorator],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: [
          'A panel that slides in from the start or end edge over a backdrop. Below the MD',
          'breakpoint (768px) it becomes a bottom sheet with a drag handle, a centred header and',
          'stacked full-width actions. Resize the canvas to see it.',
          '',
          '```tsx',
          'const [open, setOpen] = useState(false);',
          '<Button label="Menu" onClick={() => setOpen(true)} />',
          '<Drawer open={open} onClose={() => setOpen(false)} title="Menu" side="start">',
          '  <SideNav aria-label="Main">…</SideNav>',
          '</Drawer>',
          '```',
          '',
          '**Sides follow text direction:** `start` is the left edge in left-to-right pages and',
          'the right edge in right-to-left pages.',
          '',
          '**Accessibility:** built on the native `<dialog>` — focus moves into the drawer and',
          'stays there, the page behind is inert, Escape and the backdrop close it (unless',
          '`dismissible={false}`), and focus returns to the trigger. The title is the dialog’s',
          'name and the support text its description. Swipe-down on the handle is a pointer',
          'shortcut; keyboard and screen reader users close it with Escape or the close button.',
          '',
          '**Motion:** 250ms ease in and out, like other large surfaces. Off with reduced motion.',
        ].join('\n'),
      },
    },
  },
  args: {
    title: 'Filters',
    description: 'Narrow down the component list.',
    side: 'start',
    size: 'medium',
    dismissible: true,
  },
  argTypes: {
    side: { control: 'inline-radio', options: ['start', 'end'] },
    size: { control: 'inline-radio', options: ['medium', 'small'] },
    open: { table: { disable: true } },
    onClose: { table: { disable: true } },
    children: { table: { disable: true } },
    actions: { table: { disable: true } },
    className: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof Drawer>;

function DrawerDemo({
  startOpen,
  ...props
}: ComponentProps<typeof Drawer> & { startOpen?: boolean }) {
  const onCanvas = useStartOpen();
  const [open, setOpen] = useState(startOpen ?? onCanvas);
  return (
    <div style={{ padding: 24 }}>
      <Button label="Open drawer" onClick={() => setOpen(true)} />
      <Drawer {...props} open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

const placeholder = (
  <p
    className="sds-text--content-medium"
    style={{ margin: 0, color: 'var(--sds-neutral-content-primary)' }}
  >
    Drawer content goes here: filters, a form, details about the selected item.
  </p>
);

export const Default: Story = {
  render: (args) => (
    <DrawerDemo
      {...args}
      primaryAction={{ label: 'Apply', onClick: noop }}
      secondaryAction={{ label: 'Reset', onClick: noop }}
    >
      {placeholder}
    </DrawerDemo>
  ),
};

export const EndSmall: Story = {
  name: 'End side, small',
  args: { side: 'end', size: 'small', title: 'Details', description: undefined },
  render: (args) => <DrawerDemo {...args}>{placeholder}</DrawerDemo>,
};

export const Navigation: Story = {
  name: 'Navigation (SideNav)',
  args: { title: 'Subliminal', description: undefined, size: 'small' },
  render: (args) => (
    <DrawerDemo {...args}>
      <SideNav aria-label="Documentation">
        <SideNavGroup title="Getting started">
          <SideNavItem href="#" selected>
            Introduction
          </SideNavItem>
          <SideNavItem href="#">Installation</SideNavItem>
        </SideNavGroup>
        <SideNavGroup title="Components" collapsible>
          <SideNavItem href="#">Button</SideNavItem>
          <SideNavItem href="#">Drawer</SideNavItem>
          <SideNavItem href="#">Table</SideNavItem>
        </SideNavGroup>
      </SideNav>
    </DrawerDemo>
  ),
};

export const NotDismissible: Story = {
  name: 'Not dismissible',
  args: {
    dismissible: false,
    title: 'Finish setup',
    description: 'Choose a workspace name to continue.',
  },
  render: (args) => {
    function Demo() {
      const [open, setOpen] = useState(useStartOpen());
      return (
        <div style={{ padding: 24 }}>
          <Button label="Open drawer" onClick={() => setOpen(true)} />
          <Drawer
            {...args}
            open={open}
            onClose={() => setOpen(false)}
            primaryAction={{ label: 'Continue', onClick: () => setOpen(false) }}
          >
            {placeholder}
          </Drawer>
        </div>
      );
    }
    return <Demo />;
  },
};

export const KeyboardFlow: Story = {
  name: 'Keyboard: focus moves in and returns on close',
  args: { description: undefined },
  render: (args) => (
    <DrawerDemo {...args} startOpen={false}>
      {placeholder}
    </DrawerDemo>
  ),
  play: async () => {
    const trigger = screen.getByRole('button', { name: 'Open drawer' });
    await userEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Filters' });
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    // Escape goes through the native cancel event, which synthetic key presses don't fire;
    // Drawer.test.tsx covers it. Close from the keyboard with the close button instead.
    screen.getByRole('button', { name: 'Close' }).focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const RightToLeft: Story = {
  name: 'Right-to-left (start = right edge)',
  globals: { direction: 'rtl' },
  args: { title: 'عوامل التصفية', description: 'تضييق قائمة المكونات.', closeLabel: 'إغلاق' },
  render: (args) => (
    <DrawerDemo
      {...args}
      primaryAction={{ label: 'تطبيق', onClick: noop }}
      secondaryAction={{ label: 'إعادة تعيين', onClick: noop }}
    >
      <p
        className="sds-text--content-medium"
        style={{ margin: 0, color: 'var(--sds-neutral-content-primary)' }}
      >
        محتوى الدرج.
      </p>
    </DrawerDemo>
  ),
};
