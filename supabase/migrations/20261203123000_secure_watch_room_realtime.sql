alter table public.watch_room_messages
  add column sender_name text not null default 'Room member';

alter table public.watch_room_messages
  alter column sender_name drop default;

create function public.is_watch_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.watch_room_members
    where room_id = p_room_id
      and user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_watch_room_member(uuid) from public;
grant execute on function public.is_watch_room_member(uuid) to authenticated;

create function public.is_valid_watch_room_movie(p_movie jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when p_movie is null then true
    else coalesce(
      jsonb_typeof(p_movie) = 'object'
      and jsonb_typeof(p_movie -> 'id') = 'number'
      and coalesce(p_movie ->> 'id', '') ~ '^[0-9]+$'
      and jsonb_typeof(p_movie -> 'title') = 'string'
      and jsonb_typeof(p_movie -> 'year') = 'string'
      and jsonb_typeof(p_movie -> 'genre') = 'string'
      and jsonb_typeof(p_movie -> 'rating') = 'string'
      and jsonb_typeof(p_movie -> 'runtime') = 'string'
      and jsonb_typeof(p_movie -> 'poster') = 'string'
      and jsonb_typeof(p_movie -> 'backdrop') = 'string'
      and jsonb_typeof(p_movie -> 'description') = 'string'
      and jsonb_typeof(p_movie -> 'tag') = 'string',
      false
    )
  end;
$$;

revoke all on function public.is_valid_watch_room_movie(jsonb) from public;
grant execute on function public.is_valid_watch_room_movie(jsonb) to authenticated;

drop function public.create_watch_room(text, boolean);

create function public.create_watch_room(
  p_name text,
  p_is_private boolean,
  p_current_movie jsonb
)
returns public.watch_rooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_room public.watch_rooms;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required to create a room.';
  end if;
  if coalesce(char_length(trim(p_name)), 0) not between 1 and 80 then
    raise exception 'Room names must contain between 1 and 80 characters.';
  end if;
  if not public.is_valid_watch_room_movie(p_current_movie) then
    raise exception 'The selected movie is invalid.';
  end if;

  insert into public.watch_rooms (code, name, owner_id, is_private, current_movie)
  values (
    'SCN-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
    trim(p_name),
    auth.uid(),
    coalesce(p_is_private, false),
    p_current_movie
  )
  returning * into new_room;

  insert into public.watch_room_members (room_id, user_id, role)
  values (new_room.id, auth.uid(), 'owner');

  return new_room;
end;
$$;

drop policy if exists "Members and public rooms can be read" on public.watch_rooms;
create policy "Members and public rooms can be read"
  on public.watch_rooms for select to authenticated
  using (
    not is_private
    or owner_id = (select auth.uid())
    or (select public.is_watch_room_member(id))
  );

drop policy if exists "Room members are visible to room members" on public.watch_room_members;
create policy "Room members are visible to room members"
  on public.watch_room_members for select to authenticated
  using ((select public.is_watch_room_member(room_id)));

drop policy if exists "Room members read messages" on public.watch_room_messages;
create policy "Room members read messages"
  on public.watch_room_messages for select to authenticated
  using ((select public.is_watch_room_member(room_id)));

drop policy if exists "Room members send their own messages" on public.watch_room_messages;
create policy "Room messages are sent through the membership RPC" 
  on public.watch_room_messages for insert to authenticated
  with check (false);

drop policy if exists "Room members read votes" on public.watch_room_votes;
create policy "Room members read votes"
  on public.watch_room_votes for select to authenticated
  using ((select public.is_watch_room_member(room_id)));

drop policy if exists "Room members manage their own room votes" on public.watch_room_votes;
create policy "Room members manage their own room votes"
  on public.watch_room_votes for all to authenticated
  using (
    user_id = (select auth.uid())
    and (select public.is_watch_room_member(room_id))
  )
  with check (
    user_id = (select auth.uid())
    and (select public.is_watch_room_member(room_id))
  );

create or replace function public.send_watch_room_message(p_room_id uuid, p_body text)
returns public.watch_room_messages
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_message public.watch_room_messages;
  clean_body text := trim(p_body);
begin
  if auth.uid() is null or not public.is_watch_room_member(p_room_id) then
    raise exception 'You must be a room member to send a message.';
  end if;
  if char_length(clean_body) not between 1 and 1000 then
    raise exception 'Messages must contain between 1 and 1000 characters.';
  end if;

  insert into public.watch_room_messages (room_id, user_id, sender_name, body)
  select
    p_room_id,
    auth.uid(),
    coalesce(nullif(profile.display_name, ''), 'Room member'),
    clean_body
  from public.profiles profile
  where profile.id = auth.uid()
  returning * into new_message;

  if new_message.id is null then
    raise exception 'Could not load your profile to send this message.';
  end if;

  return new_message;
end;
$$;

create or replace function public.set_watch_room_movie(p_room_id uuid, p_movie jsonb)
returns public.watch_rooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_room public.watch_rooms;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required to update the room.';
  end if;
  if not public.is_valid_watch_room_movie(p_movie) then
    raise exception 'The selected movie is invalid.';
  end if;

  update public.watch_rooms
  set current_movie = p_movie
  where id = p_room_id and owner_id = auth.uid()
  returning * into updated_room;

  if updated_room.id is null then
    raise exception 'Only the room owner can change the selected movie.';
  end if;
  return updated_room;
end;
$$;

revoke all on function public.send_watch_room_message(uuid, text) from public;
revoke all on function public.set_watch_room_movie(uuid, jsonb) from public;
revoke all on function public.create_watch_room(text, boolean, jsonb) from public;
revoke all on function public.is_valid_watch_room_movie(jsonb) from public;
grant execute on function public.send_watch_room_message(uuid, text) to authenticated;
grant execute on function public.set_watch_room_movie(uuid, jsonb) to authenticated;
grant execute on function public.create_watch_room(text, boolean, jsonb) to authenticated;
grant execute on function public.is_valid_watch_room_movie(jsonb) to authenticated;

create policy "Watch room members can receive private realtime events"
  on realtime.messages for select to authenticated
  using (
    realtime.topic() ~ '^watch-room:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89aAbB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$'
    and (select public.is_watch_room_member(substring(realtime.topic() from 12)::uuid))
  );

create policy "Watch room members can send private realtime events"
  on realtime.messages for insert to authenticated
  with check (
    realtime.topic() ~ '^watch-room:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89aAbB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$'
    and (select public.is_watch_room_member(substring(realtime.topic() from 12)::uuid))
  );

alter publication supabase_realtime add table public.watch_rooms;
grant select, insert on realtime.messages to authenticated;
revoke update on public.watch_rooms from authenticated;
