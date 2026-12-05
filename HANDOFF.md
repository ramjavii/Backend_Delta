# Handoff: move the redesigned frontend into `ramjavii/Frontend-delta`

This branch (`transfer/frontend` in `ramjavii/Backend_Delta`) is **temporary**. It exists only to carry
frontend code from one Claude session to the next, because the previous session could not push to
`ramjavii/Frontend-delta`. It is **not** backend code. Delete this branch once the move is done.

## What is on this branch

- Every file at the root except this `HANDOFF.md` is the **complete, final frontend** (Next.js 14).
  - Tree hash of the frontend content (without this file): `e52cdc232ee86726311bfa5767c47cc1faae0653`
  - It was built as one commit on top of `ramjavii/Frontend-delta` `main` at
    `890d05e4e99eb6b983bc92154116d3da73c5e15a`.
- The commit has no parent on purpose (frontend and backend histories are unrelated).

## Goal

Everything lives under the `ramjavii` account; nothing should depend on the `ignacioelizeche` repos.

| Repo | State |
|---|---|
| `ramjavii/Backend_Delta` | Done. Branch `claude/deploy-page-redesign-3611kk` (commit `f66c35b`), one commit on top of `master`. |
| `ramjavii/Frontend-delta` | **To do.** Put this frontend there on branch `claude/deploy-page-redesign-3611kk`. |

## Steps for the next session

Work in the session's `ramjavii/Frontend-delta` checkout.

```bash
# 1. Fetch this transfer branch (the repo is public)
git fetch https://github.com/ramjavii/backend_delta transfer/frontend:refs/tmp/transfer

# 2. Branch from main and replace the whole tree with the transferred one
git checkout main && git pull
git checkout -b claude/deploy-page-redesign-3611kk
git rm -r -q .
git checkout refs/tmp/transfer -- .
git rm -q --cached HANDOFF.md && rm HANDOFF.md

# 3. Verify: must print e52cdc232ee86726311bfa5767c47cc1faae0653
git add -A && git write-tree
```

If `main` is still at `890d05e`, step 3 must print exactly that hash. If `main` has moved, stop and ask the user
how to combine the new upstream changes before committing.

```bash
# 4. Check it builds
npm install && npx tsc --noEmit -p . && npx next lint && npx next build

# 5. Commit and push
git commit -m "Redesign the UI, fix the production build and wire up the real backend"
git push -u origin claude/deploy-page-redesign-3611kk

# 6. Delete this temporary branch from the backend repo (needs push access to ramjavii/Backend_Delta)
git push https://github.com/ramjavii/backend_delta --delete transfer/frontend
```

Do not open a pull request unless the user asks.

## What the frontend changes contain (for the commit message / PR)

- New dark design system (tokens, Inter/Space Grotesk/JetBrains Mono, vermilion primary), sidebar shell,
  landing page, split auth pages; redesigned dashboard, problems, documents, calendar, forum (list + post page)
  and leaderboard.
- Production build fixed: about 160 TypeScript errors and the lint errors resolved, dead pages/components removed,
  `.next/` and build output untracked.
- Auth: local demo login only when the backend is unreachable (wrong passwords no longer fall back); register
  sends the student/teacher role; logout clears the token; an expired token (401) ends the session.
- Only teachers see "New problem"; forum votes always go through the API (the server toggles them).
- `DATABASE_URL` removed from `.env.local`; README links point to `ramjavii`.

## How it was verified

The frontend was run against the backend on `ramjavii/Backend_Delta` branch `claude/deploy-page-redesign-3611kk`
(built with Qt 6.4) with seeded data. Every page loaded with zero console errors. Login, wrong password, teacher
sign-up, logout plus reload, forum post/reply/vote and the teacher-only "New problem" button were all checked.

To run locally:

```bash
# backend
cmake -S . -B build -G Ninja && cmake --build build
DELTA_JWT_SECRET="$(openssl rand -hex 32)" ./build/RestApiServer   # http://localhost:8080
# frontend
npm install && npx next build && npx next start -p 3000            # uses http://localhost:8080 by default
```

## Open points to mention to the user

- The backend has only been compiled with Qt 6.4. Qt 6.8+ uses a different header API behind a version check;
  do one test build on the team's Qt 6.9 setup.
- Teachers can still self-register (the sign-up page offers it). Restricting that would need an admin approval step.
- An old `delta.db` with a plaintext password is in the git history of both backend repos. Removing the file does
  not remove it from history, so change that password if it is used anywhere.
