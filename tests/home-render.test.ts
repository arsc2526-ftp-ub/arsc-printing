// @ts-expect-error bun:test types are provided by bun runtime
import { test, expect } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import HomePage from '../src/app/page';
import { printSheetRate } from '../src/lib/print-pricing';

const bw = `Rp ${printSheetRate('bw')} per lembar`;
const color = `Rp ${printSheetRate('color')} per lembar`;

test('HomePage renders exact tariff pairs and no literal backslash-n', () => {
  const html = renderToStaticMarkup(React.createElement(HomePage));
  expect(html).not.toContain('\\n');
  expect(html).toContain('Hitam putih');
  expect(html).toContain(bw);
  expect(html).toContain('Warna');
  expect(html).toContain(color);
  expect(html.indexOf('Hitam putih')).toBeLessThan(html.indexOf(bw));
  expect(html.indexOf(bw)).toBeLessThan(html.indexOf('Warna'));
  expect(html.indexOf('Warna')).toBeLessThan(html.indexOf(color));
});
