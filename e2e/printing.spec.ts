import { expect, test, type Page } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { emailOf, PASSWORD } from '../supabase/tests/sim';
import { SIM_PORT } from './config';

const pdf = async (pages: number, size: [number, number] = [595.28, 841.89]) => {
  const doc = await PDFDocument.create();
  for (let i = 1; i <= pages; i++) doc.addPage(size).drawText(`Halaman ${i}`, { x: 72, y: size[1] - 90, size: 28 });
  return { name: 'tugas.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) };
};
const orders = async () => (await fetch(`http://127.0.0.1:${SIM_PORT}/uji/pesanan`)).json() as Promise<Record<string, unknown>[]>;
const total = (page: Page) => page.getByRole('complementary').getByText(/^Rp [\d.]+$/).last();

async function signIn(page: Page, path: '/member' | '/admin/login', who: 'member' | 'admin' | 'outsider') {
  await page.goto(path);
  await page.getByLabel(/email/i).fill(emailOf(who));
  await page.getByLabel(/sandi/i).fill(PASSWORD);
  await page.getByRole('button', { name: /masuk/i }).click();
}
async function fillOrder(page: Page, name: string, file: Awaited<ReturnType<typeof pdf>>) {
  await page.getByLabel('Nama lengkap').fill(name);
  await page.getByLabel('Nomor WhatsApp').fill('081200000000');
  await page.locator('#document_file').setInputFiles(file);
  await expect(page.getByRole('region', { name: 'Pratinjau hasil cetak' }).getByRole('img')).toBeVisible();
}
async function send(page: Page) {
  await page.getByRole('button', { name: 'Periksa pesanan' }).click();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Kirim pesanan' }).click();
  await expect(page).toHaveURL(/order-success/, { timeout: 30_000 });
}

test('a guest order waits for payment review, then an admin sends it to the printer', async ({ page, browser }) => {
  await page.goto('/order');
  await fillOrder(page, 'Tamu Sintetis', await pdf(2));
  await expect(page.getByRole('radio', { name: 'Ukuran asli' })).toBeChecked();
  await expect(total(page)).toHaveText('Rp 600');
  await page.getByRole('radio', { name: 'Warna' }).click();
  await expect(total(page)).toHaveText('Rp 1.000');
  await page.getByRole('button', { name: 'Lanjut ke pembayaran' }).click();
  await page.getByRole('button', { name: 'Periksa pesanan' }).click();
  await expect(page.getByText('Unggah bukti pembayaran sebelum mengirim pesanan.')).toBeVisible();
  await page.locator('#proof_file').setInputFiles('tests/fixtures/proof.png');
  await send(page);
  await expect(page.getByRole('heading', { name: 'Pesanan terkirim' })).toBeVisible();
  expect((await orders()).at(-1)).toMatchObject({ customer_name: 'Tamu Sintetis', status: 'pending_verification', amount_due: 1000, scale_mode: '100', job: null });

  const admin = await (await browser.newContext()).newPage();
  await signIn(admin, '/admin/login', 'admin');
  const card = admin.getByRole('region', { name: 'Daftar pesanan' });
  await expect(card.getByText('Tamu Sintetis')).toBeVisible();
  await card.getByRole('button', { name: 'Verifikasi pembayaran' }).click();
  await admin.getByRole('dialog').getByRole('button', { name: /verifikasi/i }).click();
  await card.getByRole('button', { name: 'Setujui cetak' }).click();
  await admin.getByRole('dialog').getByRole('button', { name: /setujui|antrean/i }).click();
  await expect.poll(async () => (await orders()).at(-1)).toMatchObject({ status: 'approved', payment_status: 'verified', job: 'ready' });
});

test('member orders with 2 and 4 pages per sheet go straight to the print queue', async ({ page }) => {
  await signIn(page, '/member', 'member');
  await expect(page.getByRole('button', { name: 'Keluar' })).toBeVisible();

  await page.goto('/order');
  await expect(page.getByText(/Masuk sebagai anggota ARSC/)).toBeVisible();
  await fillOrder(page, 'Anggota Slide', await pdf(4, [841.89, 595.28]));
  await expect(page.getByRole('radio', { name: 'Mendatar' })).toBeChecked();
  await page.getByRole('radio', { name: '2', exact: true }).click();
  await expect(page.getByText('4 halaman menjadi 2 lembar per salinan.')).toBeVisible();
  await expect(total(page)).toHaveText('Rp 600');
  const paper = await page.getByRole('img', { name: 'Lembar 1' }).boundingBox();
  expect(paper!.height).toBeGreaterThan(paper!.width);
  await page.getByRole('button', { name: 'Lanjut ke pembayaran' }).click();
  await send(page);
  await expect(page.getByText('Masuk antrean cetak').first()).toBeVisible();

  await page.goto('/order');
  await fillOrder(page, 'Anggota Catatan', await pdf(4));
  await page.getByLabel('Jumlah salinan').fill('2');
  await page.getByRole('radio', { name: '4', exact: true }).click();
  await expect(total(page)).toHaveText('Rp 600');
  await page.getByRole('button', { name: 'Lanjut ke pembayaran' }).click();
  await send(page);

  expect((await orders()).slice(-2)).toMatchObject([
    { customer_name: 'Anggota Slide', status: 'queued', layout: '2-up', orientation: 'landscape', job: 'ready' },
    { customer_name: 'Anggota Catatan', status: 'queued', layout: '4-up', copies: 2, orientation: 'portrait', job: 'ready' },
  ]);
  await page.goto('/member');
  await expect(page.getByText('Rp 600')).toHaveCount(2);
});

test('an admin adds and removes members without touching the database', async ({ page, browser }) => {
  await signIn(page, '/admin/login', 'admin');
  await page.getByRole('button', { name: 'Anggota' }).first().click();
  await page.getByLabel(/Tempel satu atau banyak email/).fill(`${emailOf('outsider')}\nbelum-daftar@contoh.test`);
  await page.getByRole('button', { name: 'Tambah anggota' }).click();
  await expect(page.getByText(/1 akun diperbarui\. Belum punya akun ARSC: belum-daftar@contoh\.test/)).toBeVisible();
  const row = page.getByRole('region', { name: 'Anggota' }).getByRole('listitem').filter({ hasText: emailOf('outsider') });
  await expect(row.getByText('Anggota aktif')).toBeVisible();

  const guest = await (await browser.newContext()).newPage();
  await signIn(guest, '/member', 'outsider');
  await expect(guest.getByRole('button', { name: 'Keluar' })).toBeVisible();

  await row.getByRole('button', { name: 'Nonaktifkan' }).click();
  await row.getByRole('button', { name: 'Ya, nonaktifkan' }).click();
  await expect(row.getByText('Nonaktif', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Petugas' }).getByRole('listitem').filter({ hasText: 'Akunmu' }).getByRole('button')).toHaveCount(0);
});

test('a wrong password is explained in plain language', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByLabel(/email/i).fill(emailOf('admin'));
  await page.getByLabel(/sandi/i).fill('salah-semua');
  await page.getByRole('button', { name: /masuk/i }).click();
  await expect(page.getByText('Email atau kata sandi tidak cocok.')).toBeVisible();
});

for (const width of [375, 768, 1280]) test(`no page scrolls sideways at ${width}px`, async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width, height: 850 });
  for (const path of ['/', '/order', '/track', '/queue', '/member', '/admin/login', '/tidak-ada']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});

test('a member who opens the admin page is told why it stays closed', async ({ page }) => {
  await signIn(page, '/member', 'member');
  await expect(page.getByRole('button', { name: 'Keluar' })).toBeVisible();
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login\?alasan=bukan-petugas/);
  await expect(page.getByText(/bukan akun petugas/)).toBeVisible();
});
