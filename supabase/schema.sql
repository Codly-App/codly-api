-- Tabelas do Codly. Rode no SQL Editor do Supabase; pode rodar de novo sem perder dados.
-- O esquema "codly" não é exposto pela API pública do Supabase: só a codly-api acessa.

create schema if not exists codly;
revoke all on schema codly from anon, authenticated;

do $$
declare
    name text;
begin
    foreach name in array array[
        'identities', 'users', 'courses', 'lessons', 'progress', 'stats', 'subscriptions',
        'friendships', 'history', 'lessonContents', 'pushTokens', 'mistakes', 'duos',
        'projects', 'certificates', 'reviews', 'daily'
    ]
    loop
        execute format(
            'create table if not exists codly.%I (id text primary key, data jsonb not null)', name);
        execute format(
            'create index if not exists %I on codly.%I using gin (data jsonb_path_ops)',
            name || '_data', name);
        execute format('alter table codly.%I enable row level security', name);
    end loop;
end $$;
