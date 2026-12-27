import type { ReactNode } from 'react';

/** Kepala halaman yang sama dengan arsc-home: pita penuh, judul besar, pengantar di bawahnya. */
export function PageHeader({ title, lead, children }: { title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="bg-atelier-grid border-b border-[var(--md-sys-color-outline-variant)]">
      <div className="page-frame py-14 md:py-20">
        <h1 className="page-title max-w-4xl">{title}</h1>
        {lead && <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--md-sys-color-on-surface-variant)] md:text-lg">{lead}</p>}
        {children}
      </div>
    </header>
  );
}
