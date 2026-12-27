/** Reviewed M3_SPEC §5–7 registry. Reference: docs/COPY_MANIFEST.json.
 * Order, payment and device job states are different domains. Never expose job
 * states through the customer formatter or infer them from an approved order. */
import type { Order, OrderStatus } from '@/types/order';
import type { JobStatus } from '@/types/print-job';
export type PaymentStatus = Order['payment_status'];
type StatusCopy = { readonly label: string; readonly sentence: string };

export const COPY_ORDER_STATUS = {
  "pending_verification": {
    "label": "Menunggu pemeriksaan",
    "sentence": "Petugas akan memeriksa pembayaran dan berkasmu."
  },
  "queued": {
    "label": "Masuk antrean cetak",
    "sentence": "Pesanan anggota langsung masuk antrean cetak. Tagihannya tetap dicatat dan diperiksa petugas."
  },
  "approved": {
    "label": "Masuk antrean cetak",
    "sentence": "Pesanan sudah disetujui dan menunggu diproses."
  },
  "delivered": {
    "label": "Sudah diserahkan",
    "sentence": "Penyerahan pesanan sudah dicatat oleh petugas."
  },
  "cancelled": {
    "label": "Dibatalkan",
    "sentence": "Pesanan ini tidak akan dilanjutkan. Jika sudah membayar, hubungi petugas."
  }
} as const satisfies Record<OrderStatus, StatusCopy>;

export const COPY_PAYMENT_STATUS = {
  "pending": {
    "label": "Menunggu pemeriksaan",
    "sentence": "Petugas akan memeriksa pembayaran dan berkasmu."
  },
  "verified": {
    "label": "Pembayaran terverifikasi",
    "sentence": "Pembayaran sudah diverifikasi."
  },
  "rejected": {
    "label": "Pembayaran perlu diperiksa",
    "sentence": "Bukti pembayaran belum dapat diverifikasi. Hubungi petugas ARSC untuk melanjutkan."
  }
} as const satisfies Record<PaymentStatus, StatusCopy>;

export const COPY_JOB_STATUS = {
  "ready": {
    "label": "Masuk antrean cetak",
    "sentence": "Pesanan sudah disetujui dan menunggu diproses."
  },
  "claimed": {
    "label": "Sedang disiapkan",
    "sentence": "Printer sedang menyiapkan pesanan."
  },
  "submitted": {
    "label": "Sedang diproses",
    "sentence": "Proses cetak sedang berjalan. Tunggu pemeriksaan petugas."
  },
  "backend_completed": {
    "label": "Menunggu pemeriksaan hasil",
    "sentence": "Proses di printer selesai. Petugas masih perlu memeriksa hasil cetak."
  },
  "needs_reconciliation": {
    "label": "Perlu pemeriksaan petugas",
    "sentence": "Ada proses yang perlu diperiksa. Jangan mengirim ulang pesanan yang sama."
  },
  "failed": {
    "label": "Proses terhenti",
    "sentence": "Petugas perlu memeriksa pesanan sebelum melanjutkan."
  }
} as const satisfies Record<JobStatus, StatusCopy>;

export const COPY_TIMELINE_STEPS = [
  "Terkirim",
  "Pembayaran diperiksa",
  "Diproses",
  "Hasil diperiksa",
  "Diserahkan"
] as const;

export const COPY_SIMULATION = {
} as const;

export const COPY_TOASTS = {
  "copyPickup": "Kode ambil disalin.",
  "clipboardFailed": "Belum bisa menyalin. Pilih teksnya, lalu salin sendiri.",
  "cancelSuccess": "Pesanan dibatalkan.",
  approve: 'Pesanan disetujui dan masuk antrean cetak.',
  "backendUnavailable": "Layanan belum bisa dihubungi. Coba lagi sebentar.",
  "genericActionFailed": "Perubahan belum tersimpan. Periksa koneksi lalu coba lagi.",
  "logoutSuccess": "Kamu sudah keluar."
} as const;

export const COPY_LOADING = {
  "parse": "Memeriksa PDF…",
  "submit": "Mengirim pesanan…",
  "list": "Memuat pesanan…",
  "genericRefresh": "Memperbarui…",
} as const;

export const COPY_VALIDATION = {
  "name": "Isi nama lengkapmu.",
  "contact": "Isi nomor WhatsApp yang bisa dihubungi.",
  "pdfMissing": "Pilih dokumen PDF terlebih dahulu.",
  "invalidPdf": "Berkas belum bisa dibaca sebagai PDF. Simpan ulang sebagai PDF lalu coba lagi.",
  "pdfSize": "Ukuran PDF melebihi 10 MB. Perkecil berkas lalu unggah kembali.",
  "proofMissing": "Unggah bukti pembayaran sebelum mengirim pesanan.",
  "proofType": "Bukti pembayaran harus PNG atau JPEG.",
  "proofSize": "Ukuran bukti melebihi 5 MB. Perkecil gambar lalu coba lagi.",
  "copies": "Jumlah salinan harus antara 1 dan 100.",
  "agreement": "Periksa ringkasan dan centang konfirmasi sebelum mengirim.",
  "forbidden": "Pesanan ini tidak dapat dibuka dari browser ini.",
  "notFound": "Pesanan tidak ditemukan. Periksa ID pesananmu.",
} as const;

export const COPY_EMPTY = {
} as const;

export const COPY_UI = {
  "brandName": "ARSC Printing",
  "locationLabel": "Sekretariat ARSC Gedung A FTAB UB",
  "serviceHours": "Jam layanan mengikuti petugas. Pesanan diperiksa saat sekretariat buka.",
  "contactWhatsapp": "https://wa.me/6287882832706",
  "contactWhatsappLabel": "WhatsApp kami",
  "siteUrl": "https://arsc-home.vercel.app",
  "siteLabel": "Situs ARSC",
  "orderCta": "Buat pesanan",
  "navHome": "Beranda",
  "navOrder": "Pesan",
  "navTrack": "Lacak",
  "navQueue": "Antrean",
  "dropzonePdf": "Dokumen PDF",
  "dropzonePdfHelper": "PDF saja, maksimal 10 MB.",
  "dropzoneProof": "Bukti pembayaran",
  "dropzoneProofHelper": "PNG atau JPEG, maksimal 5 MB.",
  "step1Action": "Lanjut ke pembayaran",
  "step2Action": "Periksa pesanan",
  "stepBack": "Kembali",
  "stepSubmit": "Kirim pesanan",
  "qrisTitle": "Kode QRIS pembayaran ARSC",
  "qrisOpen": "Buka QRIS",
  "qrisEstimate": "Ini perkiraan. Tagihan akhir dihitung setelah berkas diterima.",
  "orderAgreement": "Saya sudah memeriksa berkas, pengaturan cetak, dan bukti pembayaran.",
  "orderWarning": "Berkas dan pengaturan tidak dapat diubah setelah pesanan dikirim.",
  "close": "Tutup",
  "cancel": "Batal",
  "pickupLabel": "Kode ambil",
  "pickupMissing": "Kode ambil belum tersedia",
  "copyPickup": "Salin kode ambil",
  "cancelTitle": "Batalkan pesanan?",
  "cancelBody": "Pesanan ini belum disetujui untuk dicetak. Pembatalan tidak mengembalikan pembayaran secara otomatis. Hubungi petugas jika kamu sudah membayar.",
} as const;

export const COPY_HOME = {
  heroTitle: "Cetak tugas,\nlanjutkan harimu.",
  heroSubtitle: "Kirim PDF, bayar sesuai tagihan, lalu ambil pesanan di sekretariat ARSC.",
  tariffHeading: "Tarif per lembar",
  tariffBwLabel: "Hitam putih",
  tariffBwValue: "Rp 300",
  tariffColorLabel: "Warna",
  tariffColorValue: "Rp 500",
  queueCountSuffix: "pesanan dalam antrean",
  queueLink: "Lihat antrean",
} as const;

export const COPY_PAGES = {
  "home": {
    "text004": "Lacak pesanan",
    "text005": "Tarif per lembar",
    "text011": "Dari PDF ke meja ambil",
    "text012": "Unggah PDF",
    "text013": "Pilih jumlah salinan dan pengaturan cetak.",
    "text014": "Bayar dan kirim bukti",
    "text015": "Periksa tagihan, lalu unggah bukti pembayaran.",
    "text016": "Tunggu pemeriksaan",
    "text017": "Petugas memeriksa pembayaran dan menyiapkan pesanan untuk diambil.",
    "text018": "Jam layanan mengikuti petugas. Pesanan diperiksa saat sekretariat buka."
  },
  "order": {
    "text001": "Buat pesanan",
    "text002": "Siapkan PDF dan bukti pembayaran. Kami akan memeriksa pesanan sebelum mencetak.",
    "text003": "Ringkasan pesanan",
    "text004": "Nama lengkap",
    "text005": "Nomor WhatsApp",
    "text013": "Ukuran kertas",
    "text024": "Estimasi biaya",
    "text025": "Ini perkiraan. Tagihan akhir dihitung setelah berkas diterima.",
  },
  "success": {
    "text001": "Pesanan terkirim",
    "text002": "Pembayaran dan berkasmu akan diperiksa petugas.",
    "text010": "Buka halaman ini dari browser yang dipakai saat memesan. Kode ambil saja tidak dapat membuka pesanan.",
  },
  "track": {
    "text001": "Lacak pesanan",
    "text002": "Gunakan ID pesanan dari browser yang dipakai saat memesan.",
    "text003": "ID pesanan",
    "text004": "Tempel ID pesanan",
  },
  "queue": {
    "text001": "Antrean cetak",
    "text002": "Pesanan dalam antrean",
    "text007": "Antrean ini tidak menampilkan nama atau berkas pelanggan.",
  },
  "login": {
    "text001": "Masuk petugas",
    "text002": "Kelola pesanan dan penyerahan hasil cetak.",
  },
  "admin": {
    "text001": "Pesanan",
    "text002": "Meja layanan",
    "text003": "Tanggal rekap",
    "text004": "Waktu Indonesia Barat",
    "text005": "Pesanan dibuat",
    "text006": "Halaman dipesan",
    "text007": "Pembayaran terverifikasi",
    "text008": "Cari nama atau kode ambil",
    "text009": "Semua",
    "text010": "Menunggu",
    "text011": "Disetujui",
    "text012": "Diserahkan",
    "text013": "Dibatalkan",
    "text014": "Terapkan tanggal",
    "text015": "Hapus filter",
    "text016": "Printer",
    "text017": "{total} pesanan",
    "text018": "Halaman {page} dari {pages}",
    "text019": "Tidak ada pesanan yang cocok.",
    "text020": "Ubah kata pencarian atau hapus filter.",
    "text021": "Rekap belum tersedia",
    "text022": "Pembayaran yang diverifikasi hari ini, di luar pesanan yang dibatalkan.",
    "text023": "Pembayaran yang diverifikasi pada tanggal ini, di luar pesanan yang dibatalkan.",
    "text024": "Halaman dokumen × salinan; bukan jumlah lembar yang sudah dicetak.",
    "text025": "Pilih printer",
    "text026": "Simulasi cetak · {last4ofId}",
    "text027": "Printer · {printerKey}",
    "text028": "Tidak aktif · {last4ofId}",
    "text032": "{pages} halaman · {copies} salinan · {color} · {paper}",
    "text033": "Lihat dokumen",
    "text034": "Lihat bukti",
    "text035": "Lihat rincian",
    "text036": "Batalkan pesanan",
    "text037": "Cetak ulang",
    "text038": "Verifikasi pembayaran",
    "text039": "Setujui cetak",
    "text041": "Tandai pembayaran untuk diperiksa?",
    "text043": "Jelaskan apa yang perlu diperbaiki pelanggan.",
    "text044": "Kembali",
    "text045": "Tandai perlu diperiksa",
    "text046": "Verifikasi pembayaran?",
    "text047": "Pastikan bukti pembayaran sesuai dengan tagihan {amount}. Tindakan ini mencatat pemeriksaan petugas, bukan konfirmasi otomatis dari QRIS.",
    "text048": "Masukkan ke antrean cetak?",
    "text049": "Periksa berkas dan printer yang dipilih. Setelah disetujui, pelanggan tidak dapat membatalkan pesanan.",
    "text073": "Kertas terdeteksi habis. Isi baki, periksa apakah ada halaman yang sudah tercetak, lalu tandai hasilnya. Cetak ulang hanya setelah memastikan tidak ada hasil sebagian."
  }
} as const;

/** @deprecated Use COPY_ORDER_STATUS for customer order state only. */
export const COPY_STATUS_MAP = COPY_ORDER_STATUS;
export function customerStatus(order: { readonly status: OrderStatus }): StatusCopy {
  return COPY_ORDER_STATUS[order.status];
}
export function operatorStatus(order: { status: OrderStatus; payment_status: PaymentStatus }, job?: { status: JobStatus }): StatusCopy {
  if (order.status === 'cancelled' || order.status === 'delivered') return COPY_ORDER_STATUS[order.status];
  if (order.payment_status === 'rejected') return COPY_PAYMENT_STATUS.rejected;
  return job ? COPY_JOB_STATUS[job.status] : COPY_ORDER_STATUS[order.status];
}

export const COPY_RECEIPT_EVENTS = {
  approve: 'Disetujui petugas',
  claim: 'Diambil printer',
  submission_started: 'Mulai dikirim ke printer',
  submitted: 'Terkirim ke printer',
  backend_completed: 'Selesai di printer (perlu pemeriksaan hasil)',
  deliver: 'Diserahkan',
  failed: 'Gagal dicetak',
  needs_reconciliation: 'Perlu diperiksa petugas',
  unknown: 'Pembaruan status',
} as const;

export function formatReceiptEvent(type: string): string {
  if (type in COPY_RECEIPT_EVENTS && type !== 'unknown') {
    return COPY_RECEIPT_EVENTS[type as keyof typeof COPY_RECEIPT_EVENTS];
  }
  return COPY_RECEIPT_EVENTS.unknown;
}
