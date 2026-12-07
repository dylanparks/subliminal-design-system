import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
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

describe('Table', () => {
  it('renders a captioned table with column and row headers', () => {
    render(
      <Table caption="Button props">
        <TableHead>
          <TableRow>
            <TableHeaderCell>Prop</TableHeaderCell>
            <TableHeaderCell>Type</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell type="code" rowHeader>
              size
            </TableCell>
            <TableCell type="code">ButtonSize</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    const table = screen.getByRole('table', { name: 'Button props' });
    expect(within(table).getAllByRole('columnheader')).toHaveLength(2);
    expect(within(table).getByRole('rowheader', { name: 'size' })).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: 'Prop' })).toHaveAttribute(
      'scope',
      'col',
    );
  });

  it('can hide the caption visually and falls back to aria-label', () => {
    const { rerender } = render(
      <Table caption="Members" hideCaption>
        <TableBody>
          <TableRow>
            <TableCell>A</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByText('Members')).toHaveClass('sds-table__sr-only');
    rerender(
      <Table aria-label="Members">
        <TableBody>
          <TableRow>
            <TableCell>A</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole('table', { name: 'Members' })).toBeInTheDocument();
  });

  it('applies size, alignment, type, meta and truncation', () => {
    const { container } = render(
      <Table size="small" aria-label="t" layout="fixed">
        <TableBody>
          <TableRow selected>
            <TableCell align="end" meta="Admin" icon={<svg data-testid="i" />} truncate>
              A very long name
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(container.querySelector('.sds-table')).toHaveClass('sds-table--small');
    expect(container.querySelector('table')).toHaveClass('sds-table__table--fixed');
    expect(container.querySelector('tr')).toHaveClass('sds-table__row--selected');
    const cell = container.querySelector('td')!;
    expect(cell).toHaveClass('sds-table__cell--align-end', 'sds-table__cell--truncate');
    // Fits (jsdom has no layout): not a tab stop, no tooltip.
    expect(screen.getByText('A very long name')).not.toHaveAttribute('tabindex');
    expect(screen.getByText('Admin')).toHaveClass('sds-table__cell-meta');
    expect(screen.getByTestId('i').parentElement).toHaveAttribute('aria-hidden', 'true');
  });

  it('sortable headers are buttons and announce the active sort', async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();
    render(
      <Table aria-label="t">
        <TableHead>
          <TableRow>
            <TableHeaderCell sortDirection="ascending" onSort={onSort}>
              Name
            </TableHeaderCell>
            <TableHeaderCell sortDirection="none">Role</TableHeaderCell>
            <TableHeaderCell>Notes</TableHeaderCell>
          </TableRow>
        </TableHead>
      </Table>,
    );
    const [name, role, notes] = screen.getAllByRole('columnheader');
    expect(name).toHaveAttribute('aria-sort', 'ascending');
    expect(role).not.toHaveAttribute('aria-sort');
    expect(within(notes).queryByRole('button')).not.toBeInTheDocument();
    await user.click(within(name).getByRole('button', { name: 'Name' }));
    expect(onSort).toHaveBeenCalled();
  });

  it('selection cells are labelled checkboxes', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onSelectAll = vi.fn();
    render(
      <Table aria-label="t">
        <TableHead>
          <TableRow>
            <TableSelectAllCell checked={false} indeterminate onChange={onSelectAll} />
            <TableHeaderCell>Name</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableSelectCell checked={false} onChange={onSelect} label="Select Marcus" />
            <TableCell>Marcus</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    await user.click(screen.getByRole('checkbox', { name: 'Select Marcus' }));
    expect(onSelect).toHaveBeenCalledWith(true);
    const all = screen.getByRole('checkbox', { name: 'Select all rows' });
    expect(all).toBePartiallyChecked();
    await user.click(all);
    expect(onSelectAll).toHaveBeenCalled();
  });

  it('a cut-off cell is a tab stop that shows its full text, without announcing it twice', async () => {
    const sw = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(300);
    const cw = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);
    render(
      <Table aria-label="People">
        <TableBody>
          <TableRow>
            <TableCell truncate>A very long name that does not fit</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    const text = screen.getByText('A very long name that does not fit');
    expect(text).toHaveAttribute('tabindex', '0');
    act(() => text.focus());
    const tip = await waitFor(() => {
      const el = document.querySelector('.sds-tooltip');
      expect(el).toBeInTheDocument();
      return el!;
    });
    expect(tip).toHaveTextContent('A very long name that does not fit');
    expect(tip).toHaveAttribute('aria-hidden', 'true');
    expect(text).not.toHaveAttribute('aria-describedby');
    sw.mockRestore();
    cw.mockRestore();
  });

  it('a cut-off path wraps in its tooltip after each slash', async () => {
    const sw = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(300);
    const cw = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);
    render(
      <Table aria-label="Files">
        <TableBody>
          <TableRow>
            <TableCell truncate>design-system/src/Table.tsx</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    act(() => screen.getByText('design-system/src/Table.tsx').focus());
    await waitFor(() => expect(document.querySelector('.sds-tooltip')).toBeInTheDocument());
    expect(document.querySelector('.sds-tooltip__text')!.textContent).toBe(
      'design-system/​src/​Table.tsx',
    );
    sw.mockRestore();
    cw.mockRestore();
  });
});
