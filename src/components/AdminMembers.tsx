'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';

type Person = { email: string; emailConfirmed: boolean; member: boolean; admin: boolean; self: boolean };
type Kind = 'member' | 'admin';
type Notice = { tone: 'ok' | 'error'; text: string };

const EMAIL = /[^\s,;<>"']+@[^\s,;<>"']+\.[^\s,;<>"']+/g;
const card = 'rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)]';
const field = 'w-full rounded-m border border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface-container-lowest)] px-4 text-bodyMedium';

/** Members print without waiting for approval; admins open this page. */
export function AdminMembers({ getHeaders }: { getHeaders: () => Promise<Record<string, string>> }) {
  const [people, setPeople] = React.useState<Person[] | null>(null);
  const [query, setQuery] = React.useState('');
  const [emails, setEmails] = React.useState('');
  const [adminEmail, setAdminEmail] = React.useState('');
  const [removing, setRemoving] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<Notice | null>(null);

  const call = React.useCallback(async (body?: object) => {
    const response = await fetch('/api/admin/members', {
      headers: await getHeaders(), cache: 'no-store', ...(body && { method: 'POST', body: JSON.stringify(body) }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error?.message ?? 'Belum bisa memuat data. Coba lagi sebentar.');
    return data;
  }, [getHeaders]);

  const load = React.useCallback(async () => {
    try {
      setPeople((await call()).items);
    } catch (error) {
      setPeople([]);
      setNotice({ tone: 'error', text: error instanceof Error ? error.message : 'Belum bisa memuat data.' });
    }
  }, [call]);
  React.useEffect(() => { void load(); }, [load]);

  const change = async (list: string[], kind: Kind, enabled: boolean) => {
    if (!list.length) return setNotice({ tone: 'error', text: 'Isi dulu alamat emailnya.' });
    setBusy(true);
    try {
      const result: { changed: number; missing: string[] } = await call({ emails: list, kind, enabled });
      const missing = result.missing.length ? ` Belum punya akun ARSC: ${result.missing.join(', ')}. Minta mereka mendaftar di Halo PSDM dulu.` : '';
      setNotice({ tone: result.missing.length ? 'error' : 'ok', text: `${result.changed} akun diperbarui.${missing}` });
      if (kind === 'member' && list.length > 1) setEmails(result.missing.join('\n'));
      else if (!result.missing.length) { setEmails(''); setAdminEmail(''); }
      setRemoving(null);
      await load();
    } catch (error) {
      setNotice({ tone: 'error', text: error instanceof Error ? error.message : 'Perubahan belum tersimpan.' });
    } finally {
      setBusy(false);
    }
  };

  const shown = people?.filter((p) => p.email.toLowerCase().includes(query.trim().toLowerCase())) ?? [];
  const row = (person: Person, kind: Kind) => {
    const enabled = person[kind];
    const asking = removing === kind + person.email;
    return (
      <li key={person.email} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-bodyMedium">{person.email}</p>
          <p className="text-bodySmall text-[var(--md-sys-color-on-surface-variant)]">
            {kind === 'admin' ? (person.self ? 'Akunmu' : 'Petugas') : enabled ? 'Anggota aktif' : 'Nonaktif'}
            {!person.emailConfirmed && ' · email belum dikonfirmasi'}
          </p>
        </div>
        {asking ? (
          <span className="flex gap-2">
            <Button variant="ghost" onClick={() => setRemoving(null)}>Batal</Button>
            <Button variant="destructive" disabled={busy} onClick={() => void change([person.email], kind, false)}>Ya, nonaktifkan</Button>
          </span>
        ) : !(kind === 'admin' && person.self) && (
          <Button variant="outline" disabled={busy} onClick={() => enabled ? setRemoving(kind + person.email) : void change([person.email], kind, true)}>
            {enabled ? 'Nonaktifkan' : 'Aktifkan'}
          </Button>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      {notice && (
        <p role={notice.tone === 'ok' ? 'status' : 'alert'} className={`rounded-m p-4 text-bodyMedium ${notice.tone === 'ok'
          ? 'bg-[var(--md-custom-color-success-container)] text-[var(--md-custom-color-on-success-container)]'
          : 'bg-[var(--md-custom-color-warning-container)] text-[var(--md-custom-color-on-warning-container)]'}`}>{notice.text}</p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <section aria-label="Anggota" className={card}>
          <div className="space-y-3 border-b border-[var(--md-sys-color-outline-variant)] p-4">
            <h2 className="text-titleMedium-emphasized">Anggota</h2>
            <input type="search" aria-label="Cari anggota" placeholder="Cari email" value={query} onChange={(e) => setQuery(e.target.value)} className={`${field} h-12`} />
          </div>
          {people === null ? <p role="status" className="p-4">Memuat anggota…</p>
            : <ul className="divide-y divide-[var(--md-sys-color-outline-variant)]">{shown.filter((p) => p.member || !p.admin).map((p) => row(p, 'member'))}</ul>}
          {people !== null && !shown.length && <p className="p-4 text-bodyMedium text-[var(--md-sys-color-on-surface-variant)]">Tidak ada anggota yang cocok.</p>}
        </section>

        <div className="space-y-6">
          <form className={`${card} space-y-3 p-4`} onSubmit={(e) => { e.preventDefault(); void change(emails.match(EMAIL) ?? [], 'member', true); }}>
            <h2 className="text-titleMedium-emphasized">Tambah anggota</h2>
            <label className="block space-y-2 text-bodySmall text-[var(--md-sys-color-on-surface-variant)]">
              <span>Tempel satu atau banyak email sekaligus. Pesanan mereka langsung masuk antrean cetak.</span>
              <textarea rows={4} value={emails} onChange={(e) => setEmails(e.target.value)} className={`${field} py-3 text-[var(--md-sys-color-on-surface)]`} />
            </label>
            <Button type="submit" disabled={busy} className="w-full">Tambah anggota</Button>
          </form>
          <section aria-label="Petugas" className={card}>
            <h2 className="p-4 pb-0 text-titleMedium-emphasized">Petugas</h2>
            <ul className="divide-y divide-[var(--md-sys-color-outline-variant)]">{people?.filter((p) => p.admin).map((p) => row(p, 'admin'))}</ul>
            <form className="space-y-3 border-t border-[var(--md-sys-color-outline-variant)] p-4" onSubmit={(e) => { e.preventDefault(); void change(adminEmail.match(EMAIL) ?? [], 'admin', true); }}>
              <label className="block space-y-2 text-bodySmall text-[var(--md-sys-color-on-surface-variant)]">
                <span>Petugas bisa membuka semua pesanan dan mengatur anggota.</span>
                <input type="email" aria-label="Email petugas baru" placeholder="Email petugas baru" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} className={`${field} h-12 text-[var(--md-sys-color-on-surface)]`} />
              </label>
              <Button type="submit" variant="outline" disabled={busy} className="w-full">Jadikan petugas</Button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
