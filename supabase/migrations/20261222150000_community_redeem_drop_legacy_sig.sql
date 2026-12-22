-- Phase 3, Stage 3C3: Drop obsolete 2-arg community_redeem_reward(text, bigint) signature
-- Forward-only migration. Preserves 3-arg community_redeem_reward(text, bigint, text).

drop function if exists public.community_redeem_reward(text, bigint);

revoke all on function public.community_redeem_reward(text, bigint, text) from public, anon, authenticated;
grant execute on function public.community_redeem_reward(text, bigint, text) to service_role;
