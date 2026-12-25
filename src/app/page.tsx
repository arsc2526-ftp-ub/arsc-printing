import Link from 'next/link';
import { FileTextDuotone } from '@/components/icons';
import { COPY_HOME, COPY_PAGES, COPY_UI } from '@/lib/copy';
import { getM3LayerVars, M3StateLayer } from '@/components/m3';
import { HomeQueueStrip } from '@/components/HomeQueueStrip';
import { HeroLineReveal, TariffCardReveal, ProcessRowReveal } from '@/components/HomeMotion';

export default function HomePage() {
  const processSteps = [
    { title: COPY_PAGES.home.text012, desc: COPY_PAGES.home.text013 },
    { title: COPY_PAGES.home.text014, desc: COPY_PAGES.home.text015 },
    { title: COPY_PAGES.home.text016, desc: COPY_PAGES.home.text017 },
  ];

  return (
    <>
      <section className="bg-atelier-grid border-b border-[var(--md-sys-color-outline-variant)]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-10 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-7 min-w-0">
          <h1 className="text-displaySmall-emphasized lg:text-displayLarge-emphasized font-display !tracking-[-0.03em] text-[var(--md-sys-color-on-surface)] max-w-[620px]">
            {COPY_HOME.heroTitle.split('\n').map((line, i) => (
              <HeroLineReveal key={line} index={i} className="block">
                {line}
              </HeroLineReveal>
            ))}
          </h1>
          <p className="text-bodyLarge text-[var(--md-sys-color-on-surface-variant)] mt-space4 max-w-[520px]">
            {COPY_HOME.heroSubtitle}
          </p>

          <div className="mt-space6 flex flex-col sm:flex-row sm:items-center gap-space2 sm:gap-space4">
            <Link
              href="/order"
              style={getM3LayerVars('primary')}
              className="m3-control h-12 px-6 rounded-m bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] text-labelLarge-emphasized flex items-center justify-center gap-space2 w-full sm:w-auto"
            >
              <M3StateLayer />
              <FileTextDuotone className="w-5 h-5" aria-hidden="true" />
              <span>{COPY_UI.orderCta}</span>
            </Link>

            <Link
              href="/track"
              style={getM3LayerVars('surface')}
              className="m3-control h-12 px-4 rounded-m text-[var(--md-sys-color-primary)] text-labelLarge-emphasized flex items-center justify-center w-full sm:w-auto"
            >
              <M3StateLayer />
              <span>{COPY_PAGES.home.text004}</span>
            </Link>
          </div>
        </div>

        <TariffCardReveal className="lg:col-span-5 min-w-0">
          <div className="p-6 md:p-8 rounded-2xl bg-[#0a1128] text-[#fefcfb] dark:border dark:border-[var(--md-sys-color-outline-variant)] dark:bg-[var(--md-sys-color-surface-container)]">
            <h2 className="text-headlineSmall-emphasized font-display">
              {COPY_HOME.tariffHeading}
            </h2>
            <div className="mt-space6 space-y-space4">
              <div className="flex items-baseline justify-between gap-space4 border-b border-white/15 pb-space4">
                <span className="text-titleMedium text-white/80">{COPY_HOME.tariffBwLabel}</span>
                <span className="text-amount-emphasized font-display text-right text-[#90d5e8]">
                  {COPY_HOME.tariffBwValue}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-space4">
                <span className="text-titleMedium text-white/80">{COPY_HOME.tariffColorLabel}</span>
                <span className="text-amount-emphasized font-display text-right text-[#90d5e8]">
                  {COPY_HOME.tariffColorValue}
                </span>
              </div>
            </div>
          </div>
        </TariffCardReveal>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 md:px-8 pb-16">

      {/* Queue strip */}
      <HomeQueueStrip />

      {/* Process section: 384/768 split on desktop, 3 stacked rows */}
      <section className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start">
        <div className="lg:col-span-4 min-w-0">
          <h2 className="text-headlineMedium-emphasized font-display text-[var(--md-sys-color-primary)]">
            {COPY_PAGES.home.text011}
          </h2>
          <p className="text-bodyMedium text-[var(--md-sys-color-on-surface-variant)] mt-space2">
            {COPY_PAGES.home.text018}
          </p>
        </div>

        <ol className="lg:col-span-8 min-w-0 divide-y divide-[var(--md-sys-color-outline-variant)] border-y border-[var(--md-sys-color-outline-variant)]">
          {processSteps.map((step, idx) => (
            <ProcessRowReveal key={step.title} index={idx} className="py-space4 flex items-start gap-space4">
              <span className="w-8 font-display text-titleLarge-emphasized text-[#1282a2] shrink-0">
                {idx + 1}
              </span>
              <div className="min-w-0">
                <h3 className="text-titleMedium-emphasized text-[var(--md-sys-color-on-surface)]">
                  {step.title}
                </h3>
                <p className="text-bodyMedium text-[var(--md-sys-color-on-surface-variant)] mt-space1">
                  {step.desc}
                </p>
              </div>
            </ProcessRowReveal>
          ))}
        </ol>
      </section>
      </div>
    </>
  );
}
