import type { Meta, StoryObj } from '@storybook/react-vite';
import { CheckboxGroup } from './CheckboxGroup';
import { Checkbox } from './Checkbox';

// ─── Meta ─────────────────────────────────────────────────────────────────────

const meta: Meta<typeof CheckboxGroup> = {
  component: CheckboxGroup,
  title: 'Inputs/CheckboxGroup',
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Layout container and state manager for a set of Checkboxs. Provide `defaultValue` (uncontrolled) or `value` + `onChange` (controlled) to let the group own checked state — each Checkbox only needs a `value` prop. Add `allValues` and a `parent` Checkbox to get automatic select-all / indeterminate wiring.',
      },
    },
  },
  argTypes: {
    errorMessage: { table: { disable: true } },
    onValueChange: { table: { disable: true } },
    error: {
      control: 'boolean',
      description: 'Whether the group is in an error state.',
      table: { defaultValue: { summary: 'false' } },
    },
    message: {
      control: 'text',
      description: 'Validation message shown when `error` is true.',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables all Checkboxs in the group.',
      table: { defaultValue: { summary: 'false' } },
    },
    size: {
      control: 'select',
      options: ['large', 'medium'],
      description: 'Controls vertical gap between items.',
      table: { defaultValue: { summary: 'large' } },
    },
    label: { table: { disable: true } },
    children: { table: { disable: true } },
    value: { table: { disable: true } },
    defaultValue: { table: { disable: true } },
    onChange: { table: { disable: true } },
    allValues: { table: { disable: true } },
    className: { table: { disable: true } },
  },
  args: {
    error: false,
    message: 'Please select at least one option.',
    disabled: false,
    size: 'large',
  },
};

export default meta;
type Story = StoryObj<typeof CheckboxGroup>;

// ─── Story helper ─────────────────────────────────────────────────────────────
// The group label slot accepts any non-interactive content — this is one example.

function GroupLabel({ text }: { text: string }) {
  return (
    <span
      style={{
        fontFamily: 'var(--sds-typography-font-family-subtitle)',
        fontWeight:
          'var(--sds-typography-font-weight-subtitle)' as React.CSSProperties['fontWeight'],
        fontSize: 'var(--sds-typography-font-size-subtitle-medium)',
        lineHeight: 'var(--sds-typography-line-height-subtitle-medium)',
        letterSpacing: 'var(--sds-typography-letter-spacing-subtitle-medium)',
        color: 'var(--sds-neutral-content-primary)',
      }}
    >
      {text}
    </span>
  );
}

// ─── Default ──────────────────────────────────────────────────────────────────

export const Default: Story = {
  render: (args) => (
    <CheckboxGroup {...args} defaultValue={[]} label={<GroupLabel text="Select options" />}>
      <Checkbox
        value="a"
        label="Option A"
        description="Description for option A"
        size={args.size}
      />
      <Checkbox
        value="b"
        label="Option B"
        description="Description for option B"
        size={args.size}
      />
      <Checkbox value="c" label="Option C" size={args.size} />
    </CheckboxGroup>
  ),
};

// ─── Error ────────────────────────────────────────────────────────────────────

export const Error: Story = {
  args: {
    error: true,
    message: 'Please select at least one option.',
  },
  render: (args) => (
    <CheckboxGroup {...args} defaultValue={[]} label={<GroupLabel text="Select options" />}>
      <Checkbox value="a" label="Option A" error size={args.size} />
      <Checkbox value="b" label="Option B" error size={args.size} />
      <Checkbox value="c" label="Option C" error size={args.size} />
    </CheckboxGroup>
  ),
};

// ─── Disabled ─────────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => (
    <CheckboxGroup {...args} defaultValue={['a']} label={<GroupLabel text="Select options" />}>
      <Checkbox
        value="a"
        label="Option A"
        description="Description for option A"
        size={args.size}
      />
      <Checkbox
        value="b"
        label="Option B"
        description="Description for option B"
        size={args.size}
      />
      <Checkbox value="c" label="Option C" size={args.size} />
    </CheckboxGroup>
  ),
};

// ─── With parent (select all) ─────────────────────────────────────────────────

export const WithParent: Story = {
  render: (args) => (
    <CheckboxGroup
      {...args}
      defaultValue={[]}
      allValues={['a', 'b', 'c']}
      label={<GroupLabel text="Select options" />}
    >
      <Checkbox parent label="Select all" size={args.size} />
      <Checkbox
        value="a"
        label="Option A"
        description="Description for option A"
        size={args.size}
      />
      <Checkbox
        value="b"
        label="Option B"
        description="Description for option B"
        size={args.size}
      />
      <Checkbox value="c" label="Option C" size={args.size} />
    </CheckboxGroup>
  ),
};
