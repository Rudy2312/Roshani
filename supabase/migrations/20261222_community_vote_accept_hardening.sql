-- ============================================================================
-- Roshani Community - Stage 3B Hardening (Forward-only migration)
-- 1. Enforce published-target check in community_cast_vote
-- 2. Enforce self-acceptance guard in community_accept_answer
-- ============================================================================

create or replace function public.community_cast_vote(
  p_user_id text,
  p_target_type text,
  p_target_id bigint,
  p_value smallint
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_author_id text;
  v_prev smallint;
  v_ref text;
begin
  if p_target_type not in ('question', 'answer') or p_value not in (-1, 1) then
    raise exception 'Invalid vote parameters';
  end if;

  if p_target_type = 'question' then
    select author_id into v_author_id
    from public.community_questions
    where id = p_target_id and status = 'published';
  else
    select a.author_id into v_author_id
    from public.community_answers a
    join public.community_questions q on q.id = a.question_id
    where a.id = p_target_id and q.status = 'published';
  end if;

  if v_author_id is null then
    raise exception 'Published target not found';
  end if;
  if v_author_id = p_user_id then
    raise exception 'Self-voting is not allowed';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_user_id || ':' || p_target_type || ':' || p_target_id));

  select value into v_prev
  from public.community_votes
  where user_id = p_user_id and target_type = p_target_type and target_id = p_target_id
  for update;

  v_ref := p_target_type || ':' || p_target_id || ':voter:' || p_user_id || ':' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSUS');

  if v_prev is null then
    insert into public.community_votes (user_id, target_type, target_id, value)
    values (p_user_id, p_target_type, p_target_id, p_value);
    if p_value = 1 then
      insert into public.community_point_transactions (user_id, event_type, points, reference_id)
      values (v_author_id, 'upvote_received', 2, v_ref);
    end if;
  elsif v_prev = p_value then
    delete from public.community_votes
    where user_id = p_user_id and target_type = p_target_type and target_id = p_target_id;
    if p_value = 1 then
      insert into public.community_point_transactions (user_id, event_type, points, reference_id)
      values (v_author_id, 'upvote_reversal', -2, v_ref || ':rev');
    end if;
  else
    update public.community_votes
    set value = p_value
    where user_id = p_user_id and target_type = p_target_type and target_id = p_target_id;
    if v_prev = 1 and p_value = -1 then
      insert into public.community_point_transactions (user_id, event_type, points, reference_id)
      values (v_author_id, 'upvote_reversal', -2, v_ref || ':flip');
    elsif v_prev = -1 and p_value = 1 then
      insert into public.community_point_transactions (user_id, event_type, points, reference_id)
      values (v_author_id, 'upvote_received', 2, v_ref);
    end if;
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.community_accept_answer(
  p_actor_id text,
  p_question_id bigint,
  p_answer_id bigint
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_role text;
  v_is_admin boolean := false;
  v_q_author text;
  v_prev_answer_id bigint;
  v_prev_author text;
  v_new_author text;
begin
  select role into v_actor_role from public.roshani_users where id = p_actor_id;
  v_is_admin := (v_actor_role = 'admin');

  select author_id, accepted_answer_id
  into v_q_author, v_prev_answer_id
  from public.community_questions
  where id = p_question_id
  for update;

  if v_q_author is null then
    raise exception 'Question not found';
  end if;
  if not v_is_admin and v_q_author <> p_actor_id then
    raise exception 'Only the question author or an admin can accept an answer';
  end if;

  if p_answer_id is null then
    if v_prev_answer_id is not null then
      update public.community_answers set is_accepted = false, updated_at = now() where id = v_prev_answer_id;
      update public.community_questions set accepted_answer_id = null, updated_at = now() where id = p_question_id;
      select author_id into v_prev_author from public.community_answers where id = v_prev_answer_id;
      if v_prev_author is not null and v_prev_author <> v_q_author then
        insert into public.community_point_transactions (user_id, event_type, points, reference_id)
        values (v_prev_author, 'accepted_answer_reversal', -25, 'answer:' || v_prev_answer_id || ':unacc:' || gen_random_uuid()::text);
      end if;
    end if;
    return jsonb_build_object('ok', true, 'accepted_answer_id', null);
  end if;

  select author_id into v_new_author
  from public.community_answers
  where id = p_answer_id and question_id = p_question_id;

  if v_new_author is null then
    raise exception 'Answer not found for this question';
  end if;
  if v_new_author = v_q_author then
    raise exception 'Cannot accept your own answer';
  end if;

  if v_prev_answer_id is not null and v_prev_answer_id <> p_answer_id then
    update public.community_answers set is_accepted = false where id = v_prev_answer_id;
    select author_id into v_prev_author from public.community_answers where id = v_prev_answer_id;
    if v_prev_author is not null and v_prev_author <> v_q_author then
      insert into public.community_point_transactions (user_id, event_type, points, reference_id)
      values (v_prev_author, 'accepted_answer_reversal', -25, 'answer:' || v_prev_answer_id || ':rev:' || gen_random_uuid()::text);
    end if;
  end if;

  update public.community_questions set accepted_answer_id = p_answer_id, updated_at = now() where id = p_question_id;
  update public.community_answers set is_accepted = true, updated_at = now() where id = p_answer_id;

  if v_new_author <> v_q_author and v_prev_answer_id is distinct from p_answer_id then
    insert into public.community_point_transactions (user_id, event_type, points, reference_id)
    values (v_new_author, 'accepted_answer', 25, 'answer:' || p_answer_id || ':acc:' || gen_random_uuid()::text);
  end if;

  return jsonb_build_object('ok', true, 'accepted_answer_id', p_answer_id);
end;
$$;

revoke all on function public.community_cast_vote(text, text, bigint, smallint) from public, anon, authenticated;
grant execute on function public.community_cast_vote(text, text, bigint, smallint) to service_role;

revoke all on function public.community_accept_answer(text, bigint, bigint) from public, anon, authenticated;
grant execute on function public.community_accept_answer(text, bigint, bigint) to service_role;
