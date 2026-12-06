import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
// @ts-expect-error — a plain ESM build script, no type declarations.
import { buildColorLayer } from '../../build-color-layer.mjs';

/**
 * Composed colours whose opacity is a Brand `Opacity/*` variable (Relay exports
 * `opacityArg: { type: 'alias' }` for those) must derive from that variable, and an opacity alias
 * to anything else must fail the build rather than be guessed at.
 */
const BRAND = 'Brand';
const SET_ID = 'VariableCollectionId:1:1';

const color = (hex: string, alpha = 1) => {
  const n = parseInt(hex.slice(1), 16);
  return {
    colorSpace: 'srgb',
    components: [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255],
    alpha,
    hex,
  };
};
const alias = (name: string, set = BRAND) => ({
  targetVariableId: `VariableID:${name}`,
  targetVariableName: name,
  targetVariableSetId: SET_ID,
  targetVariableSetName: set,
});

type OpacityArg =
  { type: 'number'; value: number } | { type: 'alias'; alias: ReturnType<typeof alias> };

const composed = (palette: 'Light' | 'Dark', opacityArg: OpacityArg) => ({
  $type: 'color',
  $value: color('#1A39DE', 0.93),
  $extensions: {
    'com.figma.composedColor': {
      colorArg: { type: 'alias', alias: alias(`Colors/${palette}/Primary`) },
      opacityArg,
    },
  },
});

let dir: string;
const write = (file: string, json: object) =>
  writeFileSync(join(dir, file), JSON.stringify(json, null, 2));

function fixture(light: OpacityArg, dark: OpacityArg) {
  write('Brand.Default.tokens.json', {
    Colors: {
      Light: { Primary: { $type: 'color', $value: color('#1A39DE') } },
      Dark: { Primary: { $type: 'color', $value: color('#8296FF') } },
    },
    Opacity: { Interactive: { Hover: { $type: 'number', $value: 93 } } },
    $extensions: { 'com.figma.modeName': 'Default' },
  });
  write('Color mode.Lightmode.tokens.json', {
    Hover: composed('Light', light),
    $extensions: { 'com.figma.modeName': 'Lightmode' },
  });
  write('Color mode.Darkmode.tokens.json', {
    Hover: composed('Dark', dark),
    $extensions: { 'com.figma.modeName': 'Darkmode' },
  });
}

const hoverOpacity: OpacityArg = { type: 'alias', alias: alias('Opacity/Interactive/Hover') };

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'sds-color-layer-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('colour layer: Brand opacities', () => {
  it('emits Brand Opacity/* as --sds-opacity-* percentages', () => {
    fixture(hoverOpacity, hoverOpacity);
    const { css, opacityPaths } = buildColorLayer(dir);
    expect(css).toContain('--sds-opacity-interactive-hover: 93%;');
    expect(opacityPaths).toEqual([['opacity', 'interactive', 'hover']]);
  });

  it('mixes an aliased opacity through the Brand variable, under the per-token override', () => {
    fixture(hoverOpacity, hoverOpacity);
    const { css, summary } = buildColorLayer(dir);
    expect(css).toContain(
      'color-mix(in srgb, var(--sds-brand-light-primary) var(--sds-mix-hover, var(--sds-opacity-interactive-hover)), transparent)',
    );
    expect(summary.composedOnBrandOpacity).toBe(1);
  });

  it('keeps a numeric opacity as a literal percentage', () => {
    fixture({ type: 'number', value: 40 }, hoverOpacity);
    const { css } = buildColorLayer(dir);
    expect(css).toContain('var(--sds-mix-hover, 40%)');
    expect(css).toContain('var(--sds-mix-hover, var(--sds-opacity-interactive-hover))');
  });

  it('fails on an opacity alias outside Brand Opacity/*', () => {
    fixture({ type: 'alias', alias: alias('Opacity/Interactive/Hover', 'Globals') }, hoverOpacity);
    expect(() => buildColorLayer(dir)).toThrow(/isn't a Brand Opacity\/\* number/);
  });

  it('fails on an opacity alias to a Brand variable that is not an opacity', () => {
    fixture({ type: 'alias', alias: alias('Colors/Light/Primary') }, hoverOpacity);
    expect(() => buildColorLayer(dir)).toThrow(/isn't a Brand Opacity\/\* number/);
  });
});
