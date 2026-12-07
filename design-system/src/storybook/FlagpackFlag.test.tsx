import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { FlagImage, hasFlag, loadFlagUrl, renderFlagpackFlag } from './FlagpackFlag';
import { PhoneField } from '../components/Fields/PhoneField/PhoneField';
import { getCountryList, getFlagCode } from '../components/Fields/PhoneField/countries';

// The src format depends on the environment (dev-server URL, inlined data: URI in Vitest and
// the library build), so compare against importing the same file directly.
const expectedSrc = (size: 'l' | 'm', code: string) =>
  import(`@sds-flagpack-flags/${size}/${code}.svg?url`).then((m) => m.default as string);

describe('FlagImage — bundled flags', () => {
  it('bundles a flag for every country PhoneField can show, in both sizes', () => {
    const missing = getCountryList().flatMap((c) =>
      (['l', 'm'] as const)
        .filter((size) => !hasFlag(getFlagCode(c.code), size))
        .map((size) => `${size}/${getFlagCode(c.code)}`),
    );
    expect(missing).toEqual([]);
  });

  it('resolves a module URL for the SVG, not a /flags/ path the host must serve', async () => {
    const url = await loadFlagUrl('US', 'm');
    expect(url).toBe(await expectedSrc('m', 'US'));
    expect(url).not.toMatch(/^\/flags\//);
  });

  it('resolves undefined for an unknown code', async () => {
    expect(hasFlag('ZZ', 'm')).toBe(false);
    await expect(loadFlagUrl('ZZ', 'm')).resolves.toBeUndefined();
  });

  it('renders react-flagpack-compatible markup with a decorative image', async () => {
    const { container } = render(<FlagImage code="GB-UKM" size="l" />);
    const box = container.querySelector('.flag')!;
    expect(box.tagName).toBe('SPAN');
    expect(box).toHaveClass('flag', 'size-l', 'border', 'border-radius');
    await waitFor(() => expect(box.querySelector('img')).toBeInTheDocument());
    const img = box.querySelector('img')!;
    expect(img).toHaveAttribute('alt', '');
    expect(img.getAttribute('src')).toBe(await expectedSrc('l', 'GB-UKM'));
  });

  it('renders an empty flag box (no broken image) for an unknown code', async () => {
    const { container } = render(<FlagImage code="ZZ" size="m" />);
    await loadFlagUrl('ZZ', 'm');
    expect(container.querySelector('.flag')).toBeInTheDocument();
    expect(container.querySelector('.flag img')).not.toBeInTheDocument();
  });
});

describe('PhoneField — flags', () => {
  it('shows no flags without renderFlag', async () => {
    const user = userEvent.setup();
    const { container } = render(<PhoneField label="Phone" defaultCountry="US" />);
    expect(container.querySelector('.sds-phone-field__country-flag')).not.toBeInTheDocument();
    await user.click(screen.getByRole('combobox'));
    const menu = screen.getByRole('menu');
    expect(menu.querySelector('.sds-phone-field__flag')).not.toBeInTheDocument();
    expect(menu.querySelector('.sds-menu-item__icon')).not.toBeInTheDocument();
  });

  it('passes the country, Flagpack code and slot size to renderFlag', async () => {
    const user = userEvent.setup();
    const calls: Array<{
      code: string;
      flagpackCode: string;
      size: string;
      width: number;
      height: number;
    }> = [];
    render(
      <PhoneField
        label="Phone"
        defaultCountry="GB"
        size="large"
        renderFlag={({ country, flagpackCode, size, width, height }) => {
          calls.push({ code: country.code, flagpackCode, size, width, height });
          return <svg data-testid={`flag-${country.code}-${size}`} />;
        }}
      />,
    );
    expect(calls[0]).toEqual({
      code: 'GB',
      flagpackCode: 'GB-UKM',
      size: 'large',
      width: 32,
      height: 24,
    });
    const trigger = screen.getByTestId('flag-GB-large').parentElement!;
    expect(trigger).toHaveClass('sds-phone-field__flag', 'sds-phone-field__flag--large');

    await user.click(screen.getByRole('combobox'));
    const menu = screen.getByRole('menu');
    expect(menu.querySelectorAll('.sds-phone-field__flag--medium')).toHaveLength(
      getCountryList().length,
    );
    expect(calls).toContainEqual({
      code: 'US',
      flagpackCode: 'US',
      size: 'medium',
      width: 20,
      height: 15,
    });
  });

  it('leaves the flag out for countries where renderFlag returns null', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <PhoneField
        label="Phone"
        defaultCountry="FR"
        renderFlag={({ country }) => (country.code === 'US' ? <svg /> : null)}
      />,
    );
    expect(container.querySelector('.sds-phone-field__country-flag')).not.toBeInTheDocument();
    await user.click(screen.getByRole('combobox'));
    expect(screen.getByRole('menu').querySelectorAll('.sds-phone-field__flag')).toHaveLength(1);
    const us = screen.getByRole('menuitemradio', { name: /United States/ });
    expect(us.querySelector('.sds-phone-field__flag')).toBeInTheDocument();
  });

  it('draws Flagpack flags through renderFlagpackFlag', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <PhoneField label="Phone" defaultCountry="US" renderFlag={renderFlagpackFlag} />,
    );
    const trigger = container.querySelector('.sds-phone-field__country-flag')!;
    await waitFor(() => expect(trigger.querySelector('.flag.size-l img')).toBeInTheDocument());
    expect(trigger.querySelector('.flag img')!.getAttribute('src')).toBe(
      await expectedSrc('l', 'US'),
    );

    await user.click(screen.getByRole('combobox'));
    const menu = screen.getByRole('menu');
    await waitFor(() => {
      expect(menu.querySelectorAll('.flag.size-m img')).toHaveLength(getCountryList().length);
    });
    const gb = screen.getByRole('menuitemradio', { name: /United Kingdom/ });
    expect(gb.querySelector('.flag img')!.getAttribute('src')).toBe(
      await expectedSrc('m', 'GB-UKM'),
    );
  });
});
