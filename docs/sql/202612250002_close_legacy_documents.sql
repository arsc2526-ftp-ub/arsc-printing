-- Menutup bucket `documents` dari ARSC Printing versi lama.
-- Bucket itu dulu publik. Terpasang di `arsc` dan `arsc-test` sejak 25 Desember 2026.
-- ARSC Printing sekarang memakai `arsc_printing_documents`, dan servernya tidak bergantung pada aturan di bawah.
-- Berkas lama di dalamnya tidak dihapus, hanya tidak lagi terbuka untuk umum. Aman dijalankan dua kali.
BEGIN;
UPDATE storage.buckets SET public = false WHERE id = 'documents';
DROP POLICY IF EXISTS "Anyone can read documents" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload documents" ON storage.objects;
COMMIT;

-- Hanya membaca. Harus PASS.
SELECT 'bucket dokumen lama tertutup' AS periksa, CASE WHEN
  NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'documents' AND public)
  AND NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND roles && '{anon,public}'::name[] AND concat(qual, with_check) ~ '''documents''')
THEN 'PASS' ELSE 'GAGAL' END AS hasil;
