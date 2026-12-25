import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const badgeConfig: Record<string, { label: string; className: string }> = {
  pending_verification: {
    label: 'Menunggu persetujuan',
    className:
      'bg-[var(--md-custom-color-warning-container)] text-[var(--md-custom-color-on-warning-container)] border-transparent',
  },
  queued: {
    label: 'Antrean anggota',
    className:
      'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] border-transparent',
  },
  approved: {
    label: 'Disetujui, siap antre',
    className:
      'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] border-transparent',
  },
  ready: {
    label: 'Menunggu printer',
    className:
      'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] border-transparent',
  },
  claimed: {
    label: 'Sedang disiapkan',
    className:
      'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] border-transparent',
  },
  submitted: {
    label: 'Terkirim ke printer',
    className:
      'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] border-transparent',
  },
  backend_completed: {
    label: 'Periksa hasil cetak',
    className:
      'bg-[var(--md-custom-color-warning-container)] text-[var(--md-custom-color-on-warning-container)] border-transparent font-medium',
  },
  delivered: {
    label: 'Sudah diserahkan',
    className:
      'bg-[var(--md-custom-color-success-container)] text-[var(--md-custom-color-on-success-container)] border-transparent font-medium',
  },
  needs_reconciliation: {
    label: 'Perlu diperiksa petugas',
    className:
      'bg-[var(--md-custom-color-warning-container)] text-[var(--md-custom-color-on-warning-container)] border-transparent font-medium',
  },
  failed: {
    label: 'Proses terhenti',
    className:
      'bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)] border-transparent',
  },
  cancelled: {
    label: 'Dibatalkan',
    className:
      'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)] border-[var(--md-sys-color-outline-variant)]',
  },
  pending: {
    label: 'Data lama, perlu ditinjau',
    className:
      'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)] border-[var(--md-sys-color-outline-variant)]',
  },
  printing: {
    label: 'Status lama',
    className:
      'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)] border-[var(--md-sys-color-outline-variant)]',
  },
  completed: {
    label: 'Status lama',
    className:
      'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)] border-[var(--md-sys-color-outline-variant)]',
  },
};

export default function StatusBadge({
  status,
  className,
}: {
  status?: string | null;
  className?: string;
}) {
  const config = badgeConfig[status ?? ''] ?? {
    label: 'Status tidak dikenal',
    className:
      'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)] border-[var(--md-sys-color-outline-variant)]',
  };

  return (
    <Badge
      variant="outline"
      className={cn(
        'font-normal text-xs px-2.5 py-0.5 rounded-full border transition-colors inline-flex items-center gap-1.5',
        config.className,
        className
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {config.label}
    </Badge>
  );
}
