'use client';

import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { COPY_HOME, COPY_UI } from '@/lib/copy';

export function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;

  return (
    <footer className="w-full bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-on-surface-variant)] border-t border-[var(--md-sys-color-outline-variant)] pb-24 md:pb-0">
      <div className="page-frame grid grid-cols-1 gap-10 py-14 text-sm leading-relaxed md:grid-cols-[1.45fr_1fr_1fr] md:py-16">
        <div>
          <Image src="/logo-arsc.png" alt="" width={185} height={105} className="h-14 w-auto" />
          <p className="mt-5 max-w-sm">
            Agritech Research and Study Club · Fakultas Teknologi Agroindustri dan Biosistem (FTAB), Universitas Brawijaya
          </p>
        </div>

        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--md-sys-color-primary)]">Lokasi dan jam</p>
          <p className="mt-1">{COPY_UI.locationLabel}</p>
          <p className="mt-1">{COPY_UI.serviceHours}</p>
        </div>

        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--md-sys-color-primary)]">Tarif dan kontak</p>
          <p className="mt-1">{COPY_HOME.tariffBwLabel} {COPY_HOME.tariffBwValue} · {COPY_HOME.tariffColorLabel} {COPY_HOME.tariffColorValue} per lembar</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
            <a
              href={COPY_UI.contactWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-[var(--md-sys-color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
            >
              {COPY_UI.contactWhatsappLabel}
            </a>
            <a href={COPY_UI.siteUrl} className="inline-flex min-h-11 items-center text-[var(--md-sys-color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]">
              {COPY_UI.siteLabel}
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-[var(--md-sys-color-outline-variant)]">
        <p className="page-frame py-5 text-xs">© {new Date().getFullYear()} {COPY_UI.brandName}</p>
      </div>
    </footer>
  );
}
