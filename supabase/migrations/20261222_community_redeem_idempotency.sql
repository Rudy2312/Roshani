-- Phase 3, Stage 3C3 Corrective Pass: Idempotent Reward Redemption
-- Forward-only migration. Do not execute against production without review.

alter table public.community_reward_redemptions
  add column if not exists client_request_id text;

create unique index if not exists idx_community_redemptions_user_req
  on public.community_reward_redemptions (user_id, client_request_id)
  where client_request_id is not null;

create or replace function public.community_redeem_reward(
  p_user_id text,
  p_reward_id bigint,
  p_client_request_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_req_id text := nullif(btrim(coalesce(p_client_request_id, '')), '');
  v_existing record;
  v_reward record;
  v_balance integer;
  v_ref text;
begin
  -- Serialize concurrent redemptions for the same user
  perform 1 from public.roshani_users where id = p_user_id for update;

  if v_req_id is not null then
    select reward_id, reference_code
    into v_existing
    from public.community_reward_redemptions
    where user_id = p_user_id and client_request_id = v_req_id;

    if found then
      if v_existing.reward_id <> p_reward_id then
        raise exception 'Client request ID already used for a different reward' using errcode = '22023';
      end if;
      return jsonb_build_object(
        'ok', true,
        'reference_code', v_existing.reference_code,
        'balance', public.community_get_balance(p_user_id),
        'idempotent', true
      );
    end if;
  end if;

  select id, point_cost, stock, is_active
  into v_reward
  from public.community_rewards
  where id = p_reward_id
  for update;

  if not found or v_reward.is_active = false then
    raise exception 'Reward is unavailable';
  end if;

  if v_reward.stock <= 0 then
    raise exception 'Reward is out of stock';
  end if;

  v_balance := public.community_get_balance(p_user_id);
  if v_balance < v_reward.point_cost then
    raise exception 'Insufficient points';
  end if;

  v_ref := 'RWD-' || upper(substr(md5(random()::text || clock_timestamp()::text || p_user_id), 1, 10));

  update public.community_rewards
  set stock = stock - 1, updated_at = now()
  where id = p_reward_id;

  insert into public.community_reward_redemptions (user_id, reward_id, points_spent, reference_code, client_request_id)
  values (p_user_id, p_reward_id, v_reward.point_cost, v_ref, v_req_id);

  insert into public.community_point_transactions (user_id, event_type, points, reference_id)
  values (p_user_id, 'reward_redemption', -v_reward.point_cost, v_ref);

  return jsonb_build_object(
    'ok', true,
    'reference_code', v_ref,
    'balance', public.community_get_balance(p_user_id)
  );
end;
$$;

revoke all on function public.community_redeem_reward(text, bigint, text) from public, anon, authenticated;
grant execute on function public.community_redeem_reward(text, bigint, text) to service_role;
