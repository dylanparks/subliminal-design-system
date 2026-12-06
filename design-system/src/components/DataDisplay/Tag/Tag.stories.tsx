import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tag } from './Tag';
import type { TagStatus } from './Tag';
import { CircleIcon } from '../../../icons';

const DemoIcon = ({ size }: { size: number }) => <CircleIcon size={size} />;

const meta: Meta<typeof Tag> = {
  component: Tag,
  title:     'DataDisplay/Tag',
  parameters: {
    // Known a11y violation, reported but not yet fixed: informational tag text fails color contrast (#008caa: 3.62:1 on #e1faff filled, 3.93:1 on #ffffff hollow).
    // 'todo' keeps it out of the CI gate; remove this once fixed.
    a11y: { test: 'todo' },
    layout: 'padded',
    docs: {
      description: {
        component:
          'Non-interactive label used to categorise or annotate content. Supports six semantic statuses, filled and hollow fill styles, two sizes, and an optional decorative icon.',
      },
    },
  },
  argTypes: {
    label:        { control: 'text' },
    size:         { control: 'radio', options: ['large', 'small'] },
    fillStyle:    { control: 'radio', options: ['filled', 'hollow'] },
    status:       { control: 'select', options: ['primary', 'neutral', 'informational', 'success', 'warning', 'error'] },
    iconPosition: { control: 'radio', options: ['start', 'end'] },
    isStatic:     { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    icon:         { table: { disable: true } },
    role:         { table: { disable: true } },
    className:    { table: { disable: true } },
    'aria-label': { table: { disable: true } },
    type:         { table: { disable: true } },
  },
  args: {
    label:        'Label',
    size:         'large',
    fillStyle:    'filled',
    status:       'primary',
    iconPosition: 'start',
    isStatic:     false,
  },
};

export default meta;
type Story = StoryObj<typeof Tag>;

// ─── Playground ───────────────────────────────────────────────────────────────

export const Playground: Story = {};

// ─── All statuses ──────────────────────────────────────────────────────────────

const ALL_STATUSES: TagStatus[] = ['primary', 'neutral', 'informational', 'success', 'warning', 'error'];

export const AllStatusesFilled: Story = {
  name: 'All Statuses — Filled',
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {ALL_STATUSES.map((status) => (
        <Tag key={status} label={status} status={status} fillStyle="filled" />
      ))}
    </div>
  ),
};

export const AllStatusesHollow: Story = {
  name: 'All Statuses — Hollow',
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {ALL_STATUSES.map((status) => (
        <Tag key={status} label={status} status={status} fillStyle="hollow" />
      ))}
    </div>
  ),
};

// ─── Sizes ────────────────────────────────────────────────────────────────────

export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      {(['large', 'small'] as const).map((size) => (
        <Tag key={size} label={size} size={size} />
      ))}
    </div>
  ),
};

// ─── With icons ───────────────────────────────────────────────────────────────

export const WithIconStart: Story = {
  name: 'Icon — Start',
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {ALL_STATUSES.map((status) => (
        <Tag
          key={status}
          label={status}
          status={status}
          icon={<DemoIcon size={20} />}
          iconPosition="start"
        />
      ))}
    </div>
  ),
};

export const WithIconEnd: Story = {
  name: 'Icon — End',
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {ALL_STATUSES.map((status) => (
        <Tag
          key={status}
          label={status}
          status={status}
          icon={<DemoIcon size={20} />}
          iconPosition="end"
        />
      ))}
    </div>
  ),
};

export const SmallWithIcon: Story = {
  name: 'Small — With Icon',
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {ALL_STATUSES.map((status) => (
        <Tag
          key={status}
          label={status}
          status={status}
          size="small"
          icon={<DemoIcon size={16} />}
        />
      ))}
    </div>
  ),
};

// ─── Static (on-media) ────────────────────────────────────────────────────────

export const StaticOnMedia: Story = {
  name: 'Static — On Media',
  parameters: {
    backgrounds: { default: 'dark' },
  },
  render: () => (
    <div
      style={{
        display:         'flex',
        flexWrap:        'wrap',
        gap:             8,
        padding:         16,
        backgroundColor: '#1a2540',
        borderRadius:    12,
      }}
    >
      <Tag label="Filled" isStatic fillStyle="filled" />
      <Tag label="Hollow" isStatic fillStyle="hollow" />
      <Tag label="With icon" isStatic fillStyle="filled" icon={<DemoIcon size={20} />} />
    </div>
  ),
};
