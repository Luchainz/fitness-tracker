# Working notes for Claude

- **Start with `docs/BACKEND_HANDOFF.md`**, then `docs/HANDOFF_FULL.md`. The hard rules in BACKEND_HANDOFF §3 always
  apply: GIDDIT shares its Supabase database with another live app (the DJ app), and GIDDIT only ever touches the
  `giddit` schema. Never touch other schemas, never add triggers on `auth.users`, never delete or ban logins, and
  never run schema-sync tools (`supabase db push/reset`, `prisma db push`, `drizzle-kit push`) on it.
- Hosting: the new owner's Vercel project (fill in when created: project `<name>`, team `<team-slug>`, production
  link `<https://…>`). After every pushed change, end the reply with the newest READY preview link for the branch and
  the production link.
- The new owner merges their own pull requests. Whenever a change is pushed, open a pull request for it (or reuse the
  open one for the branch) without being asked, and always end the reply with the pull request link to merge.
- Never commit secrets: the repo is public.
- Database changes go in a new file in `supabase/giddit/` (next is `0002_…`), safe to run twice, applied by hand by
  the owner. Before pushing one, run `tests/db/run.sh` against a throwaway local Postgres: it fails if anything
  outside the `giddit` schema changes.
