import { useMemo, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableSelectAllCell,
  TableSelectCell,
} from './Table';
import type { TableSortDirection } from './Table';
import { Avatar } from '../Avatar/Avatar';
import { Tag } from '../Tag/Tag';
import { Button } from '../../Actions/Button/Button';
import { MoreHorizontalIcon } from '../../../icons';

const meta: Meta<typeof Table> = {
  component: Table,
  title: 'DataDisplay/Table',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Tabular data, including the props tables in these docs. Built from native table',
          'elements, so screen readers can move by row and column.',
          '',
          '```tsx',
          '<Table caption="Button props">',
          '  <TableHead>',
          '    <TableRow>',
          '      <TableHeaderCell>Prop</TableHeaderCell>',
          '      <TableHeaderCell>Type</TableHeaderCell>',
          '    </TableRow>',
          '  </TableHead>',
          '  <TableBody>',
          '    <TableRow>',
          '      <TableCell type="code" rowHeader>size</TableCell>',
          '      <TableCell type="code">ButtonSize</TableCell>',
          '    </TableRow>',
          '  </TableBody>',
          '</Table>',
          '```',
          '',
          '**Name every table** with `caption` (or `hideCaption` to keep it for screen readers) or',
          '`aria-label`.',
          '',
          '**Sorting:** give a header `sortDirection` (`none`, `ascending`, `descending`) and',
          '`onSort`. The header becomes a button and the active sort is announced via `aria-sort`.',
          'The table doesn’t sort rows itself.',
          '',
          '**Selection:** `TableSelectCell` and `TableSelectAllCell` are labelled checkboxes; set',
          '`selected` on the row for the highlight.',
          '',
          '**Overflow:** a table wider than its container scrolls sideways, and the scroll area',
          'becomes a focusable region so keyboard users can scroll it.',
        ].join('\n'),
      },
    },
  },
  argTypes: {
    children: { table: { disable: true } },
    className: { table: { disable: true } },
    size: { control: 'inline-radio', options: ['medium', 'small'] },
  },
};

export default meta;
type Story = StoryObj<typeof Table>;

const props = [
  { name: 'variant', type: "'primary' | 'secondary' | 'static' | 'negative'", def: "'primary'" },
  { name: 'fillStyle', type: "'filled' | 'hollow' | 'ghost'", def: "'filled'" },
  { name: 'size', type: "'xsmall' | 'small' | 'medium' | 'large'", def: "'small'" },
  { name: 'disabled', type: 'boolean', def: 'false' },
];

export const PropsTable: Story = {
  name: 'Props table',
  args: { size: 'medium', caption: 'Button props' },
  render: (args) => (
    <Table {...args}>
      <TableHead>
        <TableRow>
          <TableHeaderCell width="20%">Prop</TableHeaderCell>
          <TableHeaderCell>Type</TableHeaderCell>
          <TableHeaderCell width="15%">Default</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {props.map((p) => (
          <TableRow key={p.name}>
            <TableCell type="code" rowHeader>
              {p.name}
            </TableCell>
            <TableCell type="code">{p.type}</TableCell>
            <TableCell type="code">{p.def}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

const people = [
  { id: 'eva', name: 'Eva Michaels', email: 'eva@example.com', role: 'Admin', status: 'Active' },
  {
    id: 'marcus',
    name: 'Marcus Lee',
    email: 'marcus@example.com',
    role: 'Editor',
    status: 'Active',
  },
  {
    id: 'priya',
    name: 'Priya Natarajan',
    email: 'priya@example.com',
    role: 'Viewer',
    status: 'Invited',
  },
  { id: 'tom', name: 'Tomás García', email: 'tomas@example.com', role: 'Editor', status: 'Active' },
];

function MembersTable({ size }: { size?: 'medium' | 'small' }) {
  const [selected, setSelected] = useState<Set<string>>(new Set(['marcus']));
  const [sort, setSort] = useState<{ key: 'name' | 'role'; dir: TableSortDirection }>({
    key: 'name',
    dir: 'ascending',
  });

  const rows = useMemo(() => {
    const sorted = [...people].sort((a, b) => a[sort.key].localeCompare(b[sort.key]));
    return sort.dir === 'descending' ? sorted.reverse() : sorted;
  }, [sort]);

  const dirFor = (key: 'name' | 'role'): TableSortDirection =>
    sort.key === key ? sort.dir : 'none';
  const toggleSort = (key: 'name' | 'role') =>
    setSort((s) => ({
      key,
      dir: s.key === key && s.dir === 'ascending' ? 'descending' : 'ascending',
    }));
  const toggleRow = (id: string, on: boolean) =>
    setSelected((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <Table size={size} caption="Workspace members" hideCaption>
      <TableHead>
        <TableRow>
          <TableSelectAllCell
            checked={selected.size === people.length}
            indeterminate={selected.size > 0 && selected.size < people.length}
            onChange={(on) => setSelected(on ? new Set(people.map((p) => p.id)) : new Set())}
          />
          <TableHeaderCell sortDirection={dirFor('name')} onSort={() => toggleSort('name')}>
            Name
          </TableHeaderCell>
          <TableHeaderCell sortDirection={dirFor('role')} onSort={() => toggleSort('role')}>
            Role
          </TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell align="end">Actions</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((p) => (
          <TableRow key={p.id} selected={selected.has(p.id)}>
            <TableSelectCell
              checked={selected.has(p.id)}
              onChange={(on) => toggleRow(p.id, on)}
              label={`Select ${p.name}`}
            />
            <TableCell rowHeader meta={p.email}>
              {p.name}
            </TableCell>
            <TableCell>{p.role}</TableCell>
            <TableCell type="status">
              <Tag
                label={p.status}
                size="small"
                fillStyle="hollow"
                status={p.status === 'Active' ? 'success' : 'warning'}
              />
            </TableCell>
            <TableCell type="actions" align="end">
              <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                <Button variant="secondary" fillStyle="hollow" size="xsmall" label="Edit" />
                <Button
                  variant="secondary"
                  fillStyle="ghost"
                  size="xsmall"
                  showLabel={false}
                  label={`More actions for ${p.name}`}
                  icon={<MoreHorizontalIcon size={20} />}
                />
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export const SortAndSelect: Story = {
  name: 'Sorting and selection',
  render: (args) => <MembersTable size={args.size} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nameHeader = canvas.getByRole('columnheader', { name: 'Name' });
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(within(nameHeader).getByRole('button'));
    await expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select Eva Michaels' }));
    await expect(canvas.getByRole('checkbox', { name: 'Select all rows' })).toBePartiallyChecked();
  },
};

export const WithMedia: Story = {
  name: 'Media cells',
  render: () => (
    <Table aria-label="Team" size="medium">
      <TableHead>
        <TableRow>
          <TableHeaderCell>
            <span className="sds-table__sr-only">Photo</span>
          </TableHeaderCell>
          <TableHeaderCell>Name</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {people.slice(0, 3).map((p) => (
          <TableRow key={p.id}>
            <TableCell type="media">
              <Avatar size="small" name={p.name} />
            </TableCell>
            <TableCell rowHeader meta={p.role}>
              {p.name}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

export const Truncation: Story = {
  render: () => (
    <div style={{ maxWidth: 480 }}>
      <Table aria-label="Files" layout="fixed" size="small">
        <TableHead>
          <TableRow>
            <TableHeaderCell>File</TableHeaderCell>
            <TableHeaderCell width={96} align="end">
              Size
            </TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell truncate rowHeader>
              design-system/src/components/DataDisplay/Table/Table.stories.tsx
            </TableCell>
            <TableCell align="end">12 KB</TableCell>
          </TableRow>
          <TableRow>
            <TableCell truncate rowHeader>
              README.md
            </TableCell>
            <TableCell align="end">48 KB</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  ),
};

export const Overflow: Story = {
  name: 'Horizontal scroll',
  render: () => (
    <div style={{ maxWidth: 360 }}>
      <MembersTable size="small" />
    </div>
  ),
};

export const RightToLeft: Story = {
  name: 'Right-to-left',
  globals: { direction: 'rtl' },
  render: () => (
    <Table aria-label="الأعضاء">
      <TableHead>
        <TableRow>
          <TableHeaderCell sortDirection="ascending">الاسم</TableHeaderCell>
          <TableHeaderCell align="end">العدد</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        <TableRow>
          <TableCell rowHeader meta="مسؤول">
            ليلى
          </TableCell>
          <TableCell align="end">12</TableCell>
        </TableRow>
        <TableRow>
          <TableCell rowHeader meta="محرر">
            سامي
          </TableCell>
          <TableCell align="end">7</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};
