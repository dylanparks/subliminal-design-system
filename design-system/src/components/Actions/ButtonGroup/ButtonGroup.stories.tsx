import type { Meta, StoryObj } from '@storybook/react-vite';
import { ButtonGroup } from './ButtonGroup';

const meta: Meta<typeof ButtonGroup> = {
  component: ButtonGroup,
  title: 'Actions/ButtonGroup',
  argTypes: {
    selectionMode: {
      control: 'select',
      options: ['single', 'multiple'],
    },
    mode: { table: { disable: true } },
    size: {
      control: 'select',
      options: ['xsmall', 'small', 'medium'],
    },
    value: { control: false },
  },
  args: {
    selectionMode: 'single',
    size: 'small',
    items: [
      { value: 'day', label: 'Day' },
      { value: 'week', label: 'Week' },
      { value: 'month', label: 'Month' },
    ],
    defaultValue: ['day'],
  },
};

export default meta;
type Story = StoryObj<typeof ButtonGroup>;

export const Single: Story = {};

export const Multi: Story = {
  args: {
    selectionMode: 'multiple',
    items: [
      { value: 'bold', label: 'Bold' },
      { value: 'italic', label: 'Italic' },
      { value: 'underline', label: 'Underline' },
      { value: 'strike', label: 'Strike' },
    ],
    defaultValue: ['bold', 'underline'],
  },
};
