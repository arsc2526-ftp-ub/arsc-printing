-- REVIEW ONLY. Do not apply until approved under DATA_AND_OPERATIONS_GUIDE.md. Never use `supabase db push`.
-- Run 202612240001_account_deletion_fk_preflight.sql first.
--
-- Halo PSDM's "delete account" removes the shared auth.users row. Printing's foreign keys used
-- NO ACTION, so the delete fails for anyone with a Printing role or order, after Halo has already
-- removed the profile. Roles now disappear with the account; orders stay for bookkeeping, unlinked.
-- Touches arsc_printing constraints only.
BEGIN;

ALTER TABLE arsc_printing.user_roles
  DROP CONSTRAINT user_roles_user_id_fkey,
  ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- The old check required verified_by on every verified row, so removing one admin account would be
-- rejected for every member they verified. verified_at alone still proves the verification.
ALTER TABLE arsc_printing.member_memberships
  DROP CONSTRAINT member_memberships_check,
  ADD CONSTRAINT member_memberships_check CHECK ((status = 'verified') = (verified_at IS NOT NULL)),
  DROP CONSTRAINT member_memberships_verified_by_fkey,
  ADD CONSTRAINT member_memberships_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE arsc_printing.orders
  DROP CONSTRAINT orders_member_id_fkey,
  DROP CONSTRAINT orders_verified_by_fkey,
  DROP CONSTRAINT orders_approved_by_fkey,
  ADD CONSTRAINT orders_member_id_fkey FOREIGN KEY (member_id) REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD CONSTRAINT orders_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD CONSTRAINT orders_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES auth.users(id) ON DELETE SET NULL;

COMMIT;

-- Post-verification: rerun preflight query 1. Expect c for both user_id constraints and n for the other four.
-- Rollback: the same statements without the ON DELETE clauses, and the original
-- CHECK ((status='verified') = (verified_by IS NOT NULL AND verified_at IS NOT NULL)).
-- Rollback of the check fails once a verifier has been deleted; that is expected.
-- Note: an undelivered queued job of a deleted member is no longer claimed; cancel it in /admin.
