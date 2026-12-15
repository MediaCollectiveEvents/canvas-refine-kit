begin;

-- require_owner() updates session_activity. PostgREST must execute this RPC
-- in a read-write transaction, even though guest evidence itself is read-only.
alter function public.portal_owner_guest_directory() volatile;

notify pgrst, 'reload schema';

commit;
