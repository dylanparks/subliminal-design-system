import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { ScrollArea } from './ScrollArea';

const paragraphs = Array.from(
  { length: 12 },
  (_, i) =>
    `Paragraph ${i + 1}. Content taller than its box scrolls with the system scrollbar: a 12px ` +
    'track beside the content and a 6px thumb you can drag, or click the track to jump.',
);

const frame = {
  border: '1px solid var(--sds-neutral-stroke-default)',
  borderRadius: 12,
  background: 'var(--sds-neutral-background-default)',
  overflow: 'hidden',
  color: 'var(--sds-neutral-content-primary)',
} as const;

const meta: Meta<typeof ScrollArea> = {
  component: ScrollArea,
  title: 'Enhancers/ScrollArea',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'The system scrollbar. Wrap content that can overflow; the native scrollbar is hidden',
          'and a 12px track with a 6px thumb takes its place, per axis, only while there is more',
          'to scroll. Menu, TimePicker, Combobox, SearchField, CodeBlock, Table, SideNav, Drawer',
          'and Modal all scroll this way.',
          '',
          '```tsx',
          '<ScrollArea maxHeight={240} role="region" aria-label="Release notes" tabIndex={0}>',
          '  …',
          '</ScrollArea>',
          '```',
          '',
          '**Accessibility:** wheel, touch and keyboard scrolling are native. The tracks are',
          'pointer-only and hidden from screen readers. Give a scrolling region with no focusable',
          'content `tabIndex={0}`, a `role="region"` and a name, so keyboard users can scroll it.',
        ].join('\n'),
      },
    },
  },
  argTypes: {
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal', 'both'] },
    maxHeight: { control: 'number' },
    children: { table: { disable: true } },
    viewportRef: { table: { disable: true } },
  },
  args: { maxHeight: 240, fades: false },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 420, ...frame }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ScrollArea>;

export const Vertical: Story = {
  args: { role: 'region', 'aria-label': 'Notes', tabIndex: 0 },
  render: (args) => (
    <ScrollArea {...args}>
      <div style={{ padding: 16, display: 'grid', gap: 12 }} className="sds-text--content-medium">
        {paragraphs.map((p) => (
          <p key={p} style={{ margin: 0 }}>
            {p}
          </p>
        ))}
      </div>
    </ScrollArea>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('region', { name: 'Notes' })).toBeInTheDocument();
    await expect(canvasElement.querySelector('.sds-scroll-area__scrollbar--y')).toBeInTheDocument();
  },
};

export const Horizontal: Story = {
  args: {
    orientation: 'horizontal',
    horizontalTrackInset: 16,
    role: 'region',
    'aria-label': 'Timeline',
    tabIndex: 0,
  },
  render: (args) => (
    <ScrollArea {...args}>
      <div style={{ display: 'flex', gap: 12, padding: 16, width: 'max-content' }}>
        {Array.from({ length: 12 }, (_, i) => (
          <div
            key={i}
            className="sds-text--content-medium"
            style={{
              width: 120,
              padding: 12,
              borderRadius: 8,
              background: 'var(--sds-neutral-background-offset)',
            }}
          >
            Step {i + 1}
          </div>
        ))}
      </div>
    </ScrollArea>
  ),
};

export const WithFades: Story = {
  name: 'Edge fades',
  args: { fades: true, role: 'region', 'aria-label': 'Notes', tabIndex: 0 },
  render: Vertical.render,
};

export const RightToLeft: Story = {
  name: 'Right-to-left page',
  globals: { direction: 'rtl' },
  args: {
    orientation: 'both',
    horizontalTrackInset: 16,
    role: 'region',
    'aria-label': 'جدول',
    tabIndex: 0,
  },
  parameters: {
    docs: {
      description: {
        story:
          'The vertical track sits on the left, the page’s end edge; the horizontal thumb starts ' +
          'on the right, where right-to-left content starts.',
      },
    },
  },
  render: (args) => (
    <ScrollArea {...args}>
      <div style={{ padding: 16, width: 720 }} className="sds-text--content-medium">
        {Array.from({ length: 12 }, (_, i) => (
          <p key={i} style={{ margin: '0 0 12px' }}>
            الفقرة {i + 1}: يمرّر المحتوى الأطول من حاويته باستخدام شريط التمرير الخاص بالنظام.
          </p>
        ))}
      </div>
    </ScrollArea>
  ),
};
