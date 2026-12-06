import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, within } from 'storybook/test';
import { CodeBlock } from './CodeBlock';
import { Code } from '../Code/Code';

const snippet = `import { Button } from 'subliminal-design-system';

export function Save() {
  return <Button variant="primary" label="Save changes" onClick={save} />;
}`;

const meta: Meta<typeof CodeBlock> = {
  component: CodeBlock,
  title: 'DataDisplay/CodeBlock',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Multi-line code with an optional header (a file name, or tabs for equivalent snippets),',
          'line numbers and a copy button. Use `Code` for code inside a sentence.',
          '',
          '```tsx',
          '<CodeBlock code={source} language="tsx" title="Save.tsx" showLineNumbers />',
          '<CodeBlock tabs={[{ value: "npm", label: "npm", code: "npm i …" }, …]} />',
          '```',
          '',
          '**Syntax colours:** pass `renderCode` and return your highlighter’s output (for example',
          'Shiki). The library doesn’t bundle one. Copy always copies the raw `code`.',
          '',
          '**Accessibility:** the code area is a focusable region so keyboard users can scroll long',
          'lines; line numbers are hidden from screen readers; copying is announced in a status',
          'region. The code stays left-to-right inside right-to-left pages. All labels are props so',
          'they can be translated.',
        ].join('\n'),
      },
    },
  },
  args: { code: snippet, language: 'tsx' },
  argTypes: {
    renderCode: { table: { disable: true } },
    tabs: { table: { disable: true } },
    className: { table: { disable: true } },
    onTabChange: { table: { disable: true } },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 640 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof CodeBlock>;

export const Default: Story = {};

export const WithTitle: Story = {
  name: 'Title and line numbers',
  args: { title: 'Save.tsx', showLineNumbers: true },
};

export const WithTabs: Story = {
  name: 'Tabs',
  args: {
    code: undefined,
    tabs: [
      { value: 'npm', label: 'npm', code: 'npm install subliminal-design-system', language: 'sh' },
      { value: 'pnpm', label: 'pnpm', code: 'pnpm add subliminal-design-system', language: 'sh' },
      { value: 'yarn', label: 'yarn', code: 'yarn add subliminal-design-system', language: 'sh' },
    ],
    'aria-label': 'Package manager',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('tab', { name: 'pnpm' }));
    await expect(canvas.getByRole('region', { name: 'pnpm' })).toHaveTextContent('pnpm add');
    // The result shows in the copy button's tooltip (portalled to the body). The test browser
    // may refuse clipboard access, so either outcome counts.
    await userEvent.click(canvas.getByRole('button', { name: 'Copy code' }));
    await expect(await screen.findByRole('tooltip')).toHaveTextContent(/Copied|Copy failed/);
  },
};

export const LongLines: Story = {
  name: 'Long lines scroll',
  args: {
    code: `const tokens = ['--sds-interactive-primary-filled-background-default', '--sds-interactive-primary-filled-background-hover', '--sds-interactive-primary-filled-background-active'];`,
    showLineNumbers: true,
  },
};

export const InlineCode: Story = {
  name: 'Code (inline)',
  render: () => (
    <p className="sds-text--content-medium" style={{ color: 'var(--sds-neutral-content-primary)' }}>
      Set <Code>size</Code> to <Code>&quot;small&quot;</Code> next to 16px text, or use{' '}
      <span className="sds-text--content-small">
        <Code size="small">size=&quot;small&quot;</Code> beside 14px copy
      </span>
      .
    </p>
  ),
};

export const RightToLeft: Story = {
  name: 'Right-to-left page',
  globals: { direction: 'rtl' },
  parameters: {
    docs: {
      description: {
        story:
          'Code always reads left to right, line numbers included. The header follows the page: ' +
          'the title starts on the right and the copy button sits at the end, on the left.',
      },
    },
  },
  render: () => {
    const terminal = ['pnpm add ai @ai-sdk/react zod', 'pnpm dev'].join('\n');
    const labels = {
      copyLabel: 'نسخ الرمز',
      copiedLabel: 'تم النسخ',
      copyFailedLabel: 'تعذّر النسخ',
    };
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <p className="sds-text--content-medium" style={{ margin: 0 }}>
          ثبّت الحزم ثم شغّل خادم التطوير.
        </p>
        <CodeBlock {...labels} title="الطرفية" code={terminal} />
        <CodeBlock {...labels} title="Save.tsx" showLineNumbers code={snippet} language="tsx" />
        <CodeBlock
          {...labels}
          tabs={[
            { value: 'npm', label: 'npm', code: 'npm i subliminal-design-system' },
            { value: 'pnpm', label: 'pnpm', code: 'pnpm add subliminal-design-system' },
          ]}
        />
        <CodeBlock {...labels} code="pnpm dev" />
      </div>
    );
  },
};
