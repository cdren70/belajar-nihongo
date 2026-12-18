-- =============================================================
-- Skema Database Belajar Nihongo (Hardened Production Edition)
-- Jalankan di Supabase Dashboard > SQL Editor
-- =============================================================

-- 1. Fungsi pemicu updated_at otomatis ------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Profil pengguna -------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(btrim(full_name)) between 2 and 80),
  target_level text not null default 'N5' check (target_level in ('N5', 'N4')),
  show_furigana boolean not null default true,
  show_romaji boolean not null default false,
  jp_font_scale text not null default 'normal' check (jp_font_scale in ('normal', 'large', 'xlarge')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tambahkan kolom baru secara aman jika tabel sudah dibuat di Tahap 1
alter table public.profiles
  add column if not exists jp_font_scale text not null default 'normal';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_full_name_len_chk'
  ) then
    alter table public.profiles
      add constraint profiles_full_name_len_chk
      check (full_name is null or char_length(btrim(full_name)) between 2 and 80);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_jp_font_scale_chk'
  ) then
    alter table public.profiles
      add constraint profiles_jp_font_scale_chk
      check (jp_font_scale in ('normal', 'large', 'xlarge'));
  end if;
end $$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 3. Progres per bab -------------------------------------------
create table if not exists public.chapter_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  chapter smallint not null check (chapter between 1 and 50),
  completed_sections text[] not null default '{}'
    check (
      cardinality(completed_sections) <= 10
      and completed_sections <@ array['kosakata', 'pola', 'contoh', 'kaiwa', 'kanji', 'kuis']::text[]
    ),
  percent smallint not null default 0 check (percent between 0 and 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, chapter)
);

drop trigger if exists chapter_progress_set_updated_at on public.chapter_progress;
create trigger chapter_progress_set_updated_at
  before update on public.chapter_progress
  for each row execute function public.set_updated_at();

-- 4. Riwayat kuis (tamper-evident: tidak boleh diubah/dihapus user)
create table if not exists public.quiz_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  chapter smallint not null check (chapter between 1 and 50),
  score smallint not null check (score >= 0),
  total smallint not null check (total between 1 and 50 and score <= total),
  answers jsonb not null default '[]'
    check (jsonb_typeof(answers) = 'array' and pg_column_size(answers) <= 16384),
  created_at timestamptz not null default now()
);

create index if not exists quiz_attempts_user_chapter_idx
  on public.quiz_attempts (user_id, chapter, created_at desc);

-- 5. Hak akses minimum (Least Privilege) & Row Level Security ---
revoke all on public.profiles from anon, public;
revoke all on public.chapter_progress from anon, public;
revoke all on public.quiz_attempts from anon, public;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.chapter_progress to authenticated;
grant select, insert on public.quiz_attempts to authenticated;

alter table public.profiles enable row level security;
alter table public.chapter_progress enable row level security;
alter table public.quiz_attempts enable row level security;

alter table public.profiles force row level security;
alter table public.chapter_progress force row level security;
alter table public.quiz_attempts force row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "progress_select_own" on public.chapter_progress;
drop policy if exists "progress_all_own" on public.chapter_progress;
create policy "progress_select_own" on public.chapter_progress
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "progress_insert_own" on public.chapter_progress;
create policy "progress_insert_own" on public.chapter_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "progress_update_own" on public.chapter_progress;
create policy "progress_update_own" on public.chapter_progress
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "quiz_select_own" on public.quiz_attempts;
create policy "quiz_select_own" on public.quiz_attempts
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "quiz_insert_own" on public.quiz_attempts;
create policy "quiz_insert_own" on public.quiz_attempts
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- 6. Buat profil otomatis dengan sanitasi panjang nama ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_name text;
begin
  clean_name := nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80), '');
  if clean_name is not null and char_length(clean_name) < 2 then
    clean_name := null;
  end if;

  insert into public.profiles (id, full_name)
  values (new.id, clean_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
