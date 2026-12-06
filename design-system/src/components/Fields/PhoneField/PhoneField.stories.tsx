import type { Meta, StoryObj } from '@storybook/react-vite';
import { PhoneField } from './PhoneField';
// Storybook-only adapter: PhoneField ships no flags, so stories plug in react-flagpack's.
import { renderFlagpackFlag } from '../../../storybook/FlagpackFlag';

const meta: Meta<typeof PhoneField> = {
  component: PhoneField,
  title: 'Fields/PhoneField',
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '38rem', width: '100%' }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'PhoneField ships no flag images. Pass `renderFlag` to draw flags from any source ' +
          '(these stories use react-flagpack); PhoneField sizes, rounds and clips each one to ' +
          'its slot. Return `null` to show no flag for a country, or leave `renderFlag` out for none.',
      },
    },
  },
  argTypes: {
    size: {
      control: 'select',
      options: ['large', 'medium'],
    },
    defaultCountry: {
      control: 'text',
      description: 'ISO 3166-1 alpha-2 country code (e.g. "US", "GB", "AU")',
    },
    disabled: { control: 'boolean' },
    error: { control: 'boolean' },
    success: { control: 'boolean' },
    renderFlag: {
      control: false,
      description:
        'Draws a country flag: `(flag: { country, flagpackCode, size, width, height }) => ReactNode`.',
    },
  },
  args: {
    label: 'Phone number',
    size: 'large',
    disabled: false,
    error: false,
    success: false,
    renderFlag: renderFlagpackFlag,
  },
};

export default meta;
type Story = StoryObj<typeof PhoneField>;

export const Default: Story = {};

export const Error: Story = {
  args: {
    defaultValue: '555',
    error: true,
    message: 'Please enter a valid phone number.',
  },
};

export const Success: Story = {
  args: {
    defaultValue: '2025551234',
    success: true,
    message: 'Phone number verified.',
  },
};

export const WithoutFlags: Story = {
  args: { renderFlag: undefined },
};
