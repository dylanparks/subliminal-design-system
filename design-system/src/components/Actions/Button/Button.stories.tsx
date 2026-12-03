import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { CircleIcon } from '../../../icons';

const meta: Meta<typeof Button> = {
  component: Button,
  title: 'Actions/Button',
  argTypes: {
    disableTooltip: { table: { disable: true } },
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'static', 'negative'],
    },
    fillStyle: {
      control: 'select',
      options: ['filled', 'hollow', 'ghost'],
    },
    size: {
      control: 'select',
      options: ['xsmall', 'small', 'medium', 'large'],
    },
    disabled: { control: 'boolean' },
    showLabel: { control: 'boolean' },
    iconPosition: { control: 'select', options: ['start', 'end'] },
  },
  args: {
    label: 'Button',
    variant: 'primary',
    fillStyle: 'filled',
    size: 'small',
    disabled: false,
    showLabel: true,
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

const PlaceholderIcon = () => <CircleIcon />;

export const Default: Story = {};

export const WithIcon: Story = {
  args: { icon: <PlaceholderIcon /> },
};

export const WithIconEnd: Story = {
  args: { icon: <PlaceholderIcon />, iconPosition: 'end' },
};

export const IconOnly: Story = {
  args: { icon: <PlaceholderIcon />, showLabel: false },
};
