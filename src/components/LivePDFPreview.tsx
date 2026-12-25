'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { PageOrientation } from '@/lib/sheet-layout';

const PdfSheet = dynamic(() => import('./PdfCanvas'), {
  ssr: false,
  loading: () => <p role="status" className="p-3">Menyiapkan pratinjau…</p>,
});

interface Props {
  fileUrl: string;
  actualPages: number;
  pagesPerSheet: 1 | 2 | 4;
  orientation: PageOrientation;
  originalSize: boolean;
  grayscale: boolean;
}

export default function LivePDFPreview({ fileUrl, actualPages, pagesPerSheet, orientation, originalSize, grayscale }: Props) {
  const [wanted, setSheet] = useState(1);
  const [width, setWidth] = useState(0);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const sheets = Math.ceil(actualPages / pagesPerSheet);
  const sheet = Math.min(wanted, sheets);

  useEffect(() => {
    if (!panel) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(panel);
    return () => observer.disconnect();
  }, [panel]);

  const stepButton = 'min-h-12 rounded-m border border-[var(--md-sys-color-outline)] px-4 disabled:opacity-40';
  return (
    <section aria-label="Pratinjau hasil cetak" className="space-y-4 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] p-4">
      <div>
        <h2 className="text-titleMedium-emphasized">Pratinjau hasil cetak</h2>
        <p className="text-bodySmall text-[var(--md-sys-color-on-surface-variant)]">
          {actualPages} halaman menjadi {sheets} lembar per salinan. Printer menyisakan tepi tipis yang tidak tercetak.
        </p>
      </div>
      <div ref={setPanel} className="mx-auto w-full max-w-[440px] overflow-hidden rounded-xs shadow-elevation-1">
        {width > 0 && (
          <PdfSheet
            key={[sheet, pagesPerSheet, orientation, originalSize, width].join(':')}
            {...{ fileUrl, sheet, pagesPerSheet, orientation, originalSize, grayscale, width }}
          />
        )}
      </div>
      {sheets > 1 && (
        <div className="grid grid-cols-2 items-center gap-3 text-labelLarge sm:flex sm:justify-center">
          <button type="button" disabled={sheet === 1} onClick={() => setSheet(sheet - 1)} className={stepButton}>Sebelumnya</button>
          <span aria-live="polite" className="order-first col-span-2 text-center sm:order-none">Lembar {sheet} dari {sheets}</span>
          <button type="button" disabled={sheet === sheets} onClick={() => setSheet(sheet + 1)} className={stepButton}>Berikutnya</button>
        </div>
      )}
    </section>
  );
}
