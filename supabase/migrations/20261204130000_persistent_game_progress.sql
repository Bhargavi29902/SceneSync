create table public.game_progress (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  xp integer not null default 120 check (xp >= 0),
  games_played integer not null default 0 check (games_played >= 0),
  correct_answers integer not null default 0 check (correct_answers >= 0),
  updated_at timestamptz not null default now()
);

alter table public.game_progress enable row level security;

create policy "Users read their own game progress"
  on public.game_progress for select to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.game_progress to authenticated;

create function public.record_game_result(
  p_correct_answers integer,
  p_question_count integer
)
returns table (xp integer, games_played integer, correct_answers integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  earned_xp integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required to save game progress.';
  end if;

  if p_question_count is null or p_question_count < 1 or p_question_count > 100 then
    raise exception 'Question count must be between 1 and 100.';
  end if;

  if p_correct_answers is null or p_correct_answers < 0 or p_correct_answers > p_question_count then
    raise exception 'Correct answer count is invalid.';
  end if;

  earned_xp := p_correct_answers * 30;

  return query
    insert into public.game_progress as current_progress (
      user_id,
      xp,
      games_played,
      correct_answers,
      updated_at
    )
    values ((select auth.uid()), 120 + earned_xp, 1, p_correct_answers, now())
    on conflict (user_id) do update
      set xp = current_progress.xp + earned_xp,
          games_played = current_progress.games_played + 1,
          correct_answers = current_progress.correct_answers + excluded.correct_answers,
          updated_at = now()
    returning
      current_progress.xp,
      current_progress.games_played,
      current_progress.correct_answers;
end;
$$;

revoke execute on function public.record_game_result(integer, integer) from public, anon;
grant execute on function public.record_game_result(integer, integer) to authenticated;

create function public.get_game_leaderboard(p_limit integer default 10)
returns table (
  rank bigint,
  display_name text,
  xp integer,
  games_played integer,
  correct_answers integer
)
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  safe_limit integer := least(greatest(coalesce(p_limit, 10), 1), 50);
begin
  if auth.uid() is null then
    raise exception 'Authentication is required to view the leaderboard.';
  end if;

  return query
    with ranked as (
      select
        row_number() over (
          order by
            public.game_progress.xp desc,
            public.game_progress.correct_answers desc,
            public.game_progress.games_played desc,
            coalesce(nullif(public.profiles.display_name, ''), 'SceneSync member') asc
        )::bigint as member_rank,
        coalesce(nullif(public.profiles.display_name, ''), 'SceneSync member') as member_name,
        public.game_progress.xp,
        public.game_progress.games_played,
        public.game_progress.correct_answers
      from public.game_progress
      join public.profiles on public.profiles.id = public.game_progress.user_id
      where public.game_progress.games_played > 0
      order by member_rank
      limit safe_limit
    )
    select
      ranked.member_rank,
      ranked.member_name,
      ranked.xp,
      ranked.games_played,
      ranked.correct_answers
    from ranked;
end;
$$;

revoke execute on function public.get_game_leaderboard(integer) from public, anon;
grant execute on function public.get_game_leaderboard(integer) to authenticated;
