begin;
create table public.profiles(
 id uuid primary key references auth.users on delete cascade,
 username text unique not null check(username ~ '^[a-z0-9_]{3,24}$'),
 first_name text not null, last_name text not null, avatar text default '',
 admin boolean not null default false, blocked boolean not null default false,
 videos boolean not null default false, news boolean not null default false,
 upcoming boolean not null default false, promo boolean not null default false,
 unsubscribe uuid unique default gen_random_uuid(), consent_at timestamptz);
create function public.new_player() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,username,first_name,last_name,promo,consent_at)
 values(new.id,new.raw_user_meta_data->>'username',left(new.raw_user_meta_data->>'first_name',60),
 left(new.raw_user_meta_data->>'last_name',60),coalesce(new.raw_user_meta_data->>'promo'='true',false),
 case when new.raw_user_meta_data->>'promo'='true' then now() end);
 return new;
end $$;
create trigger player after insert on auth.users for each row execute function public.new_player();
create table public.posts(
 id uuid primary key default gen_random_uuid(), author uuid references public.profiles on delete cascade,
 kind text not null check(kind in ('video','category','news','schedule','topic','reply','suggest','comment','poll','report','settings')),
 title text not null default '', body text not null default '', category text default '',
 parent uuid references public.posts on delete cascade, yt text check(yt ~ '^[A-Za-z0-9_-]{11}$'),
 featured boolean default false, published timestamptz not null default now(), extra jsonb default '{}');
create unique index video_once on public.posts(yt) where kind='video';
create unique index one_config on public.posts(kind) where kind='settings';
create index timeline on public.posts(kind,published desc);
create table public.actions(
 actor uuid references public.profiles on delete cascade,
 kind text check(kind in ('favorite','like','vote')), target text not null,
 post uuid references public.posts on delete cascade, choice integer,
 primary key(actor,kind,target));
create table public.throttle(bucket text primary key, hits int default 1, expires timestamptz);
create function public.consume(k text) returns integer language sql set search_path='' as $$
 delete from public.throttle where expires<now();
 insert into public.throttle values(k,1,now()+interval '1 minute')
 on conflict(bucket) do update set hits=public.throttle.hits+1 returning hits
$$;
revoke all on function public.consume(text), public.new_player() from public,anon,authenticated;
grant execute on function public.consume(text) to service_role;
do $$ declare t text;
begin
 foreach t in array array['profiles','posts','actions','throttle'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;
insert into public.posts(kind,title,extra) values
 ('category','Akcija','{"image":0}'),('category','Sandbox','{"image":1}'),
 ('category','Utrke','{"image":2}'),('category','Avantura','{"image":3}');
commit;
