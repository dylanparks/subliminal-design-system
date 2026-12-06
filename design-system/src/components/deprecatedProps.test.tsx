import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { Button } from './Actions/Button/Button';
import { ButtonGroup } from './Actions/ButtonGroup/ButtonGroup';
import { ProgressBar } from './DataDisplay/ProgressBar/ProgressBar';
import { ProgressCircle } from './DataDisplay/ProgressCircle/ProgressCircle';
import { Tag } from './DataDisplay/Tag/Tag';
import { Divider } from './Enhancers/Divider/Divider';
import { StatusLight } from './Enhancers/StatusLight/StatusLight';
import { FileUpload } from './Fields/FileUpload/FileUpload';
import { Checkbox } from './Inputs/Checkbox/Checkbox';
import { CheckboxGroup } from './Inputs/Checkbox/CheckboxGroup';
import { CheckboxIndicator } from './Inputs/InputIndicators/CheckboxIndicator';
import { RadioIndicator } from './Inputs/InputIndicators/RadioIndicator';
import { ToggleIndicator } from './Inputs/InputIndicators/ToggleIndicator';
import { Radio } from './Inputs/Radio/Radio';
import { RadioGroup } from './Inputs/Radio/RadioGroup';
import { Breadcrumbs } from './Navigation/Breadcrumbs/Breadcrumbs';
import { Pagination } from './Navigation/Pagination/Pagination';
import { Tab, TabList, Tabs } from './Navigation/Tabs/Tabs';
import { Modal } from './Surfaces/Modal/Modal';
import { Notification } from './Surfaces/Notification/Notification';

// Each deprecated prop must keep working until it is removed.

// JSDOM does not implement HTMLDialogElement.showModal / close.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  });
});

describe('deprecated prop aliases', () => {
  it('propStatic still applies the static variant', () => {
    const { container } = render(
      <>
        <ProgressCircle propStatic aria-label="Loading" />
        <Divider propStatic />
        <Breadcrumbs propStatic items={[{ label: 'Home', href: '/' }, { label: 'Page' }]} />
        <Tabs propStatic defaultValue="a">
          <TabList aria-label="t">
            <Tab value="a">A</Tab>
          </TabList>
        </Tabs>
      </>,
    );
    expect(container.querySelector('.sds-progress-circle--static')).toBeInTheDocument();
    expect(container.querySelector('.sds-divider--static')).toBeInTheDocument();
    expect(container.querySelector('.sds-breadcrumbs--static')).toBeInTheDocument();
    expect(container.querySelector('.sds-tab--static')).toBeInTheDocument();
  });

  it('isStatic wins over propStatic', () => {
    const { container } = render(<Divider isStatic={false} propStatic />);
    expect(container.querySelector('.sds-divider--static')).not.toBeInTheDocument();
  });

  it('indicator onMedia, selected and selection still work', () => {
    const { container } = render(
      <>
        <CheckboxIndicator selection="indeterminate" onMedia />
        <RadioIndicator selected onMedia />
        <ToggleIndicator onMedia />
      </>,
    );
    expect(
      container.querySelector(
        '.sds-checkbox-indicator--indeterminate.sds-checkbox-indicator--on-media',
      ),
    ).toBeInTheDocument();
    expect(
      container.querySelector('.sds-radio-indicator--selected.sds-radio-indicator--on-media'),
    ).toBeInTheDocument();
    expect(container.querySelector('.sds-toggle-indicator--on-media')).toBeInTheDocument();
  });

  it('CheckboxGroup and RadioGroup keep onValueChange and errorMessage', async () => {
    const onCheckbox = vi.fn();
    const onRadio = vi.fn();
    render(
      <>
        <CheckboxGroup onValueChange={onCheckbox} error errorMessage="Pick one">
          <Checkbox value="a" label="A" />
        </CheckboxGroup>
        <RadioGroup onValueChange={onRadio} error errorMessage="Choose">
          <Radio value="x" label="X" />
        </RadioGroup>
      </>,
    );
    await userEvent.click(screen.getByLabelText('A'));
    await userEvent.click(screen.getByLabelText('X'));
    expect(onCheckbox).toHaveBeenCalledWith(['a']);
    expect(onRadio).toHaveBeenCalledWith('x');
    expect(screen.getByText('Pick one')).toBeInTheDocument();
    expect(screen.getByText('Choose')).toBeInTheDocument();
  });

  it('ProgressBar keeps validationMessage', () => {
    render(<ProgressBar value={10} error validationMessage="Failed" />);
    expect(screen.getByText('Failed')).toBeInTheDocument();
  });

  it('FileUpload keeps errorMessage (error color) and hint (neutral)', () => {
    const { rerender, container } = render(<FileUpload errorMessage="Too big" />);
    expect(container.querySelector('.sds-file-upload__error-message')).toHaveTextContent('Too big');
    rerender(<FileUpload hint="PNG only" />);
    expect(container.querySelector('.sds-file-upload__hint')).toHaveTextContent('PNG only');
  });

  it('Tag keeps type and solid/outline', () => {
    const { container } = render(<Tag label="x" type="success" fillStyle="outline" />);
    expect(container.querySelector('.sds-tag--success.sds-tag--hollow')).toBeInTheDocument();
  });

  it('StatusLight keeps variant and maps informative to informational', () => {
    const { container } = render(
      <StatusLight variant="informative" label="Info">
        <span />
      </StatusLight>,
    );
    expect(container.querySelector('.sds-status-light__dot--informational')).toBeInTheDocument();
  });

  it('Modal and Notification keep dismissable', () => {
    render(
      <>
        <Notification title="N" dismissable />
        <Modal open title="M" onClose={() => {}} dismissable={false} />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Dismiss notification' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close modal' })).not.toBeInTheDocument();
  });

  it('ButtonGroup keeps mode="multi"', () => {
    render(<ButtonGroup mode="multi" items={[{ value: 'a', label: 'A' }]} aria-label="g" />);
    expect(screen.getByRole('checkbox', { name: 'A' })).toBeInTheDocument();
  });

  it('Pagination keeps page and defaultPage', () => {
    const { rerender } = render(<Pagination count={5} defaultPage={4} />);
    expect(screen.getByRole('button', { name: 'Page 4' })).toHaveAttribute('aria-current', 'page');
    rerender(<Pagination key="controlled" count={5} page={2} />);
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
  });

  it('Button keeps disableTooltip', async () => {
    render(<Button label="Edit" showLabel={false} icon={<span />} disableTooltip />);
    await userEvent.hover(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});

describe('FileUpload disabled', () => {
  it('disables the Upload button and ignores drag-over', () => {
    const { container } = render(<FileUpload disabled />);
    expect(screen.getByRole('button', { name: 'Upload' })).toBeDisabled();
    const zone = container.querySelector('.sds-file-upload__zone')!;
    zone.dispatchEvent(new Event('dragenter', { bubbles: true }));
    expect(zone).not.toHaveAttribute('data-drag-over');
  });
});
