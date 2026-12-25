-- READ ONLY PREFLIGHT for 202612250001_admin_access.sql. Expected project ref: jyznguhencjwtzupxjjk (arsc),
-- or hibojpijrkzgyqdxkuoe (arsc-test) for the rehearsal.

-- 1. Must be 0 before, 2 after.
SELECT count(*) AS access_functions FROM pg_proc
WHERE pronamespace = 'arsc_printing'::regnamespace AND proname IN ('admin_access_list', 'admin_set_access');

-- 2. Must be at least 1, otherwise nobody can open the new page.
SELECT count(*) AS printing_admins FROM arsc_printing.user_roles WHERE role = 'admin';

-- 3. Must return UNIQUE (user_id, role) and PRIMARY KEY (user_id); the functions rely on both.
SELECT conrelid::regclass AS table_name, pg_get_constraintdef(oid) AS definition FROM pg_constraint
WHERE conrelid IN ('arsc_printing.user_roles'::regclass, 'arsc_printing.member_memberships'::regclass) AND contype IN ('p', 'u');
