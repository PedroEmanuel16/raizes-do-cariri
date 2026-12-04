-- Raízes do Cariri: cole tudo no SQL Editor do Supabase e clique em Run.
-- Pode ser executado mais de uma vez sem apagar dados.
create schema if not exists privado;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.obras (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (codigo ~ '^[a-z0-9-]{4,40}$'),
  titulo text not null check (char_length(titulo) between 1 and 120),
  artesao text not null default '',
  material text not null default '',
  ano text not null default '',
  local text not null default '',
  resumo text not null default '' check (char_length(resumo) <= 400),
  historia text not null default '' check (char_length(historia) <= 10000),
  frase text not null default '' check (char_length(frase) <= 90),
  foto text not null default '',
  publicada boolean not null default false,
  exemplo boolean not null default false,
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now()
);

create table if not exists public.configuracoes (
  id int primary key default 1 check (id = 1),
  dados jsonb not null default '{}'::jsonb
);
insert into public.configuracoes (id) values (1) on conflict do nothing;

create or replace function privado.eh_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;
revoke all on function privado.eh_admin() from public;
grant usage on schema privado to authenticated;
grant execute on function privado.eh_admin() to authenticated;

-- O código vai impresso na plaqueta: não pode mudar.
create or replace function privado.proteger_obra() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.codigo is distinct from old.codigo then
    raise exception 'O código da obra não pode mudar.';
  end if;
  new.atualizada_em := now();
  return new;
end $$;
drop trigger if exists proteger_obra on public.obras;
create trigger proteger_obra before update on public.obras
  for each row execute function privado.proteger_obra();

alter table public.admins enable row level security;
alter table public.obras enable row level security;
alter table public.configuracoes enable row level security;

revoke all on public.admins, public.obras, public.configuracoes from anon, authenticated;
grant select on public.obras, public.configuracoes to anon, authenticated;
grant select on public.admins to authenticated;
grant insert, update, delete on public.obras to authenticated;
grant update on public.configuracoes to authenticated;

drop policy if exists "ver proprio acesso" on public.admins;
create policy "ver proprio acesso" on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "ler publicadas" on public.obras;
create policy "ler publicadas" on public.obras for select to anon, authenticated using (publicada);
drop policy if exists "admin gerencia" on public.obras;
create policy "admin gerencia" on public.obras for all to authenticated
  using ((select privado.eh_admin())) with check ((select privado.eh_admin()));

drop policy if exists "ler textos" on public.configuracoes;
create policy "ler textos" on public.configuracoes for select to anon, authenticated using (true);
drop policy if exists "admin edita textos" on public.configuracoes;
create policy "admin edita textos" on public.configuracoes for update to authenticated
  using ((select privado.eh_admin())) with check ((select privado.eh_admin()));

-- Fotos: todos veem, só admin envia e apaga.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 3145728, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];

drop policy if exists "raizes admin fotos" on storage.objects;
create policy "raizes admin fotos" on storage.objects for all to authenticated
  using (bucket_id = 'fotos' and (select privado.eh_admin()))
  with check (bucket_id = 'fotos' and (select privado.eh_admin()));
