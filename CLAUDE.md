# Working notes for Claude

- **Start with `docs/NEON_SETUP.md`**, then `docs/HANDOFF_FULL.md`. GIDDIT's backend is its own Neon project (Neon
  Postgres + Neon Auth + Data API; no Supabase, not shared with the DJ app). Never create, change or grant anything in
  Neon's own `neon_auth` or `auth` schemas; only read `neon_auth` tables.
- Hosting: the new owner's Vercel project (fill in when created: project `<name>`, team `<team-slug>`, production
  link `<https://…>`). After every pushed change, end the reply with the newest READY preview link for the branch and
  the production link.
- The new owner merges their own pull requests. Whenever a change is pushed, open a pull request for it (or reuse the
  open one for the branch) without being asked, and always end the reply with the pull request link to merge.
- Never commit secrets: the repo is public.
- Database changes go in a new file in `db/` (next is `0002_…`), safe to run twice, applied by hand by the owner in
  the Neon SQL Editor. Before pushing one, run `tests/db/run.sh` against a throwaway local Postgres: it fails if
  Neon's own schemas change.
