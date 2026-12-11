-- Everything outside the giddit schema that GIDDIT must never change: tables, columns, functions, triggers,
-- policies and their grants. run.sh takes this before and after GIDDIT's SQL and checks they match.
select 'table', n.nspname, c.relname, c.relkind::text, coalesce(c.relacl::text, '')
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname not in ('giddit', 'pg_catalog', 'information_schema', 'pg_toast') and n.nspname not like 'pg_temp%'
union all
select 'column', table_schema, table_name || '.' || column_name, data_type, coalesce(column_default, '')
  from information_schema.columns where table_schema not in ('giddit', 'pg_catalog', 'information_schema')
union all
select 'function', n.nspname, p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', md5(p.prosrc), coalesce(p.proacl::text, '')
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname not in ('giddit', 'pg_catalog', 'information_schema')
union all
select 'trigger', n.nspname, c.relname || '.' || t.tgname, md5(pg_get_triggerdef(t.oid)), ''
  from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
  where not t.tgisinternal and n.nspname <> 'giddit'
union all
select 'policy', schemaname, tablename || '.' || policyname, md5(coalesce(qual, '') || coalesce(with_check, '')), roles::text
  from pg_policies where schemaname <> 'giddit'
union all
select 'schema', nspname, '', '', coalesce(nspacl::text, '') from pg_namespace where nspname <> 'giddit' and nspname not like 'pg_temp%' and nspname not like 'pg_toast_temp%'
order by 1, 2, 3;
