export type PrintLayout = '1-up' | '2-up' | '4-up';

const pagesPerSheet: Record<PrintLayout, number> = {
  '1-up': 1,
  '2-up': 2,
  '4-up': 4,
};

export function countPrintSheets(pages: number, copies: number, layout: PrintLayout) {
  return Math.ceil(pages / pagesPerSheet[layout]) * copies;
}

/** Rupiah per printed sheet. Visible copy in copy.ts must match; tests/home-render.test.ts checks it. */
export function printSheetRate(color: 'bw' | 'color') {
  return color === 'color' ? 500 : 300;
}
