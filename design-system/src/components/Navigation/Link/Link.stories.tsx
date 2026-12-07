import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { Link } from './Link';

const gradient = {
  background:
    'linear-gradient(109deg, var(--sds-accents-gradient-primary-start) 10.664%, var(--sds-accents-gradient-primary-end) 89.336%)',
  padding: 24,
  borderRadius: 'var(--sds-radius-medium)',
};

const meta: Meta<typeof Link> = {
  component: Link,
  title: 'Navigation/Link',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'A text link to another page or another place on the page.',
          '',
          '```tsx',
          '<Link href="/docs/button">Button docs</Link>',
          '<p>Read the <Link href="/docs/tokens" inline>token guide</Link> first.</p>',
          '<Link href="https://github.com/…" external>GitHub</Link>',
          '<Link href="/docs" render={(props) => <NextLink {...props} />}>Docs</Link>',
          '```',
          '',
          '**Inline vs standalone:** use `inline` inside sentences. It stays underlined, because',
          'colour alone can’t mark a link in body text (WCAG 1.4.1). Standalone links (nav, lists,',
          'footers) are underlined on hover and focus.',
          '',
          '**External:** shows an outward arrow, opens a new tab with `rel="noopener noreferrer"`',
          'and tells screen readers it opens a new tab (`externalLabel`, translatable).',
          '',
          '**Routers:** `render` hands the props and classes to your router’s link component.',
        ].join('\n'),
      },
    },
  },
  args: { children: 'Link label', href: '#' },
  argTypes: {
    size: { control: 'select', options: ['large', 'medium', 'small', 'xsmall'] },
    inline: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    external: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    externalLabel: {
      control: 'text',
      table: { defaultValue: { summary: '(opens in a new tab)' } },
    },
    isStatic: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    render: { table: { disable: true } },
    className: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof Link>;

export const Default: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
      <Link {...args} size="large">
        Large link
      </Link>
      <Link {...args} size="medium">
        Medium link
      </Link>
      <Link {...args} size="small">
        Small link
      </Link>
      <Link {...args} size="xsmall">
        XSmall link
      </Link>
    </div>
  ),
};

export const Inline: Story = {
  render: () => (
    <p
      className="sds-text--content-medium"
      style={{ maxWidth: 420, margin: 0, color: 'var(--sds-neutral-content-primary)' }}
    >
      Tokens come from Figma through Relay. Read the{' '}
      <Link href="#" inline>
        token pipeline guide
      </Link>{' '}
      before changing a variable, and check the{' '}
      <Link href="https://www.w3.org/WAI/WCAG22/quickref/" inline external>
        WCAG 2.2 quick reference
      </Link>{' '}
      for contrast rules.
    </p>
  ),
};

export const External: Story = {
  args: { external: true, children: 'Subliminal on GitHub', href: 'https://github.com' },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', {
      name: 'Subliminal on GitHub (opens in a new tab)',
    });
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  },
};

export const Static: Story = {
  args: { isStatic: true },
  render: (args) => (
    <div style={{ ...gradient, display: 'flex', gap: 24 }}>
      <Link {...args}>Static link</Link>
      <Link {...args} external href="https://github.com">
        Static external
      </Link>
    </div>
  ),
};

export const RightToLeft: Story = {
  name: 'Right-to-left',
  globals: { direction: 'rtl' },
  render: () => (
    <div style={{ display: 'flex', gap: 24 }}>
      <Link href="#">رابط</Link>
      <Link href="https://github.com" external externalLabel="(يفتح في علامة تبويب جديدة)">
        رابط خارجي
      </Link>
    </div>
  ),
};
