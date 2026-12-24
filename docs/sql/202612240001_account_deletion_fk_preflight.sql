-- READ ONLY PREFLIGHT. Run on the confirmed project before 202612240001_account_deletion_fk.sql.
-- Expected project ref: jyznguhencjwtzupxjjk (arsc). Do not use supabase db push.

-- 1. Must list exactly these six constraints; confdeltype a = NO ACTION, c = CASCADE, n = SET NULL.
SELECT conrelid::regclass AS table_name, conname, confdeltype
FROM pg_constraint
WHERE contype = 'f' AND confrelid = 'auth.users'::regclass AND connamespace = 'arsc_printing'::regnamespace
ORDER BY 1, 2;

-- 2. How many accounts cannot be deleted today (counts only, no personal data).
SELECT count(*) AS blocked_accounts
FROM auth.users u
WHERE EXISTS (SELECT 1 FROM arsc_printing.user_roles r WHERE r.user_id = u.id)
   OR EXISTS (SELECT 1 FROM arsc_printing.orders o WHERE u.id IN (o.member_id, o.verified_by, o.approved_by))
   OR EXISTS (SELECT 1 FROM arsc_printing.member_memberships m WHERE m.verified_by = u.id);

-- 3. Accounts whose Halo profile is already gone while the login still exists (possible half-finished deletions).
SELECT count(*) AS accounts_without_halo_profile
FROM auth.users u WHERE NOT EXISTS (SELECT 1 FROM public.users p WHERE p.id = u.id);

-- 4. Must return the original CHECK that requires verified_by and verified_at.
SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint
WHERE conrelid = 'arsc_printing.member_memberships'::regclass AND contype = 'c';
