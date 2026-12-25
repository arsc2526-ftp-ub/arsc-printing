// Where CUPS puts pages on the paper (libcupsfilters 2.1 pdftopdf, the version on Ubuntu 26.04).
// `orientation` is the direction of the document's pages. Two upright pages therefore share a sheet
// lying sideways, and two sideways pages are stacked on an upright sheet.
export const A4_POINTS = { short: 595.28, long: 841.89 } as const;

export type PageOrientation = 'portrait' | 'landscape';

export function sheetGrid(pagesPerSheet: 1 | 2 | 4, orientation: PageOrientation) {
  const upright = orientation === 'portrait';
  const landscape = pagesPerSheet === 2 ? upright : !upright;
  return {
    cols: pagesPerSheet === 4 || (pagesPerSheet === 2 && upright) ? 2 : 1,
    rows: pagesPerSheet === 4 || (pagesPerSheet === 2 && !upright) ? 2 : 1,
    width: landscape ? A4_POINTS.long : A4_POINTS.short,
    height: landscape ? A4_POINTS.short : A4_POINTS.long,
  };
}

/** Position of one page in points from the sheet's top left: row by row, centred in its cell. */
export function placePage(
  grid: ReturnType<typeof sheetGrid>,
  slot: number,
  page: { width: number; height: number },
  originalSize: boolean,
) {
  const cell = { width: grid.width / grid.cols, height: grid.height / grid.rows };
  const scale = originalSize ? 1 : Math.min(cell.width / page.width, cell.height / page.height);
  return {
    x: (slot % grid.cols) * cell.width + (cell.width - page.width * scale) / 2,
    y: Math.floor(slot / grid.cols) * cell.height + (cell.height - page.height * scale) / 2,
    scale,
  };
}
