-- REVIEW ONLY. Do not apply until approved under DATA_AND_OPERATIONS_GUIDE.md. Never use `supabase db push`.
-- Run 202612250001_admin_access_preflight.sql first.
--
-- Lets a Printing admin manage members and admins from /admin instead of the SQL Editor.
-- Adds two functions in arsc_printing. Reads auth.users to match an email; writes only
-- arsc_printing.member_memberships and arsc_printing.user_roles.
BEGIN;

CREATE FUNCTION arsc_printing.admin_access_list(p_admin uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM arsc_printing.user_roles WHERE user_id = p_admin AND role = 'admin') THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  RETURN (
    SELECT coalesce(jsonb_agg(jsonb_build_object(
        'email', u.email, 'emailConfirmed', u.email_confirmed_at IS NOT NULL,
        'member', coalesce(m.status = 'verified', false), 'admin', r.user_id IS NOT NULL, 'self', u.id = p_admin
      ) ORDER BY u.email), '[]')
    FROM auth.users u
    LEFT JOIN arsc_printing.member_memberships m ON m.user_id = u.id
    LEFT JOIN arsc_printing.user_roles r ON r.user_id = u.id AND r.role = 'admin'
    WHERE m.user_id IS NOT NULL OR r.user_id IS NOT NULL);
END $$;

-- Returns how many accounts changed and which emails have no ARSC login yet.
CREATE FUNCTION arsc_printing.admin_set_access(p_admin uuid, p_emails text[], p_kind text, p_enabled boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE wanted text[]; found uuid[]; missing jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM arsc_printing.user_roles WHERE user_id = p_admin AND role = 'admin') THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  SELECT array_agg(DISTINCT lower(btrim(e))) INTO wanted FROM unnest(p_emails) e WHERE btrim(e) <> '';
  IF p_kind NOT IN ('member', 'admin') OR p_enabled IS NULL OR coalesce(cardinality(wanted), 0) NOT BETWEEN 1 AND 300 THEN RAISE EXCEPTION 'INVALID_INPUT'; END IF;
  SELECT coalesce(array_agg(id), '{}') INTO found FROM auth.users WHERE lower(email) = ANY (wanted);
  SELECT coalesce(jsonb_agg(e ORDER BY e), '[]') INTO missing FROM unnest(wanted) e
    WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE lower(u.email) = e);

  IF p_kind = 'member' THEN
    INSERT INTO arsc_printing.member_memberships (user_id, status, verified_by, verified_at)
      SELECT id, CASE WHEN p_enabled THEN 'verified' ELSE 'suspended' END,
        CASE WHEN p_enabled THEN p_admin END, CASE WHEN p_enabled THEN now() END FROM unnest(found) id
    ON CONFLICT (user_id) DO UPDATE
      SET status = excluded.status, verified_by = excluded.verified_by, verified_at = excluded.verified_at;
  ELSIF p_enabled THEN
    INSERT INTO arsc_printing.user_roles (user_id, role) SELECT id, 'admin' FROM unnest(found) id ON CONFLICT DO NOTHING;
  ELSE
    -- Nobody can remove themselves, so at least one admin always remains.
    IF p_admin = ANY (found) THEN RAISE EXCEPTION 'SELF_REMOVAL'; END IF;
    DELETE FROM arsc_printing.user_roles WHERE role = 'admin' AND user_id = ANY (found);
  END IF;
  RETURN jsonb_build_object('changed', cardinality(found), 'missing', missing);
END $$;

REVOKE ALL ON FUNCTION arsc_printing.admin_access_list(uuid), arsc_printing.admin_set_access(uuid, text[], text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION arsc_printing.admin_access_list(uuid), arsc_printing.admin_set_access(uuid, text[], text, boolean) TO service_role;

COMMIT;
NOTIFY pgrst, 'reload schema';

-- Post-verification: preflight query 1 now returns 2.
-- Rollback: DROP FUNCTION arsc_printing.admin_access_list(uuid), arsc_printing.admin_set_access(uuid, text[], text, boolean);
