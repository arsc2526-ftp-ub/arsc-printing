'use client';

import { useEffect, useRef, useState } from 'react';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { placePage, sheetGrid, type PageOrientation } from '@/lib/sheet-layout';

// Legacy build: the default one needs a browser from the past few months.
GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

/** Draws one printed sheet: the PDF pages it holds, placed the way the printer places them. */
export default function PdfCanvas({ fileUrl, sheet, pagesPerSheet, orientation, originalSize, grayscale, width }: {
  fileUrl: string;
  sheet: number;
  pagesPerSheet: 1 | 2 | 4;
  orientation: PageOrientation;
  originalSize: boolean;
  grayscale: boolean;
  width: number;
}) {
  const slot = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = slot.current;
    if (!container) return;
    const task = getDocument({ url: fileUrl });
    const grid = sheetGrid(pagesPerSheet, orientation);
    const ratio = (width * Math.min(window.devicePixelRatio || 1, 2)) / grid.width;
    const paper = document.createElement('canvas');
    paper.className = 'block w-full bg-white';
    paper.width = Math.round(grid.width * ratio);
    paper.height = Math.round(grid.height * ratio);
    let disposed = false;

    void (async () => {
      const pdf = await task.promise;
      const first = (sheet - 1) * pagesPerSheet + 1;
      for (let i = 0; i < pagesPerSheet && first + i <= pdf.numPages; i++) {
        const source = await pdf.getPage(first + i);
        const place = placePage(grid, i, source.getViewport({ scale: 1 }), originalSize);
        const viewport = source.getViewport({ scale: place.scale * ratio });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await source.render({ canvas, viewport }).promise;
        if (disposed) return;
        paper.getContext('2d')?.drawImage(canvas, place.x * ratio, place.y * ratio);
      }
      container.replaceChildren(paper);
      setReady(true);
    })().catch(() => { if (!disposed) setFailed(true); });

    return () => {
      disposed = true;
      paper.remove();
      void task.destroy().catch(() => {});
    };
  }, [fileUrl, sheet, pagesPerSheet, orientation, originalSize, width]);

  return (
    <>
      {!ready && <p role="status" className="p-3">{failed ? 'Pratinjau tidak bisa ditampilkan. Pesanan tetap bisa dikirim.' : 'Memuat pratinjau…'}</p>}
      <div ref={slot} role="img" aria-label={`Lembar ${sheet}`} hidden={!ready} className={grayscale ? 'grayscale' : undefined} />
    </>
  );
}
