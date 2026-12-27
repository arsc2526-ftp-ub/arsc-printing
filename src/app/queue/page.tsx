'use client';

import { useOrders } from '@/contexts/OrderContext';
import { ArrowClockwiseDuotone, ClockDuotone, CheckCircleDuotone } from '@/components/icons';
import { COPY_PAGES, COPY_LOADING, COPY_TOASTS } from '@/lib/copy';
import { M3Pressable } from '@/components/m3';
import { PageHeader } from '@/components/shell/PageHeader';

export default function QueuePage() {
  const { getQueueInfo, refreshOrders, loading, error } = useOrders();
  const queue = getQueueInfo();

  return (
    <>
      <PageHeader title={COPY_PAGES.queue.text001} lead={COPY_PAGES.queue.text007}>
        <M3Pressable
          type="button"
          pair="secondaryContainer"
          disabled={loading}
          aria-busy={loading}
          onClick={() => void refreshOrders()}
          className="min-h-[48px] px-5 rounded-m bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] text-labelLarge-emphasized mt-6 inline-flex items-center justify-center gap-space2"
        >
          <ArrowClockwiseDuotone className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{loading ? COPY_LOADING.genericRefresh : 'Segarkan'}</span>
        </M3Pressable>
      </PageHeader>

      <div className="page-frame grid gap-space6 py-10 md:py-14 lg:grid-cols-[1.4fr_1fr]">

      {error && (
        <div
          role="alert"
          className="p-space4 rounded-2xl lg:col-span-2 bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)] text-bodyMedium"
        >
          {error}
        </div>
      )}

      {/* Real queue count */}
      <div className="p-space6 rounded-2xl bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface)] flex items-center justify-between gap-space4">
        <div className="flex items-center gap-space3">
          <ClockDuotone className="w-6 h-6 text-[var(--md-sys-color-primary)] shrink-0" aria-hidden="true" />
          <span className="text-titleMedium-emphasized">{COPY_PAGES.queue.text002}</span>
        </div>
        <span className="text-headlineLarge-emphasized font-code text-[var(--md-sys-color-primary)]">
          {loading ? COPY_LOADING.list : error ? COPY_TOASTS.backendUnavailable : queue.count}
        </span>
      </div>

      <div className="p-space5 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] flex items-start gap-space3">
        <CheckCircleDuotone className="w-5 h-5 text-[var(--md-sys-color-primary)] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-bodyMedium text-[var(--md-sys-color-on-surface-variant)]">
          {COPY_PAGES.home.text018}
        </p>
      </div>
      </div>
    </>
  );
}
