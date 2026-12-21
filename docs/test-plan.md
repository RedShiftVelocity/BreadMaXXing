# BreadMaXXing Test Plan

Live: https://breadmaxxing-fo3o.vercel.app
Repo: RedShiftVelocity/BreadMaXXing

## Workflow rule (every change)
1. Build locally: `npm run build` must pass.
2. Run locally: `npm run start`, smoke-test changed pages + API.
3. Push feature branch → Vercel preview → verify preview.
4. Merge PR → verify production.
Never push to Vercel without a local build first (free quota).

## Environments to check
- Desktop wide (≥1280px), laptop (1024px), mobile (390px)
- Production (Neon storage) and local (memory storage)

## 1. Layout / formatting
- [ ] Sidebar: all 7 items visible, active item highlighted, due badge shows count
- [ ] Mobile: sidebar becomes top bar, nav wraps, no horizontal scroll
- [ ] Home views (Today/Goals/Tasks/Habits/Check-ins/Vision/Settings): one view at a time, headings plain words
- [ ] Goal page `/goals/<id>`: header, edit panel, metrics, tasks, subgoals, attachments, linked goals, check-in form — no overlap, no overflow, controls aligned, cards equal rhythm
- [ ] Long goal title / long metric name / long tag list does not break layout
- [ ] Empty states read plainly (no tasks, no subgoals, no attachments, no linked goals)
- [ ] Buttons/inputs/selects same height in a row; focus visible

## 2. Today view
- [ ] Check-ins due section lists only due goals; empty message when none
- [ ] Open tasks listed with goal name; checking one removes it from Today
- [ ] Habits show today's state; toggling updates count
- [ ] Goals grid shows primary + secondary metrics with progress bars

## 3. Goals
- [ ] Add goal (name only) → appears in Goals + Today
- [ ] Add goal with primary metric + life area → metric and area badge show
- [ ] Search filters by title/why/tags; area filter filters; favorites sort first
- [ ] Open goal → goal page loads; back link returns to Goals view

## 4. Goal page
- [ ] Edit title/why; favorite toggle; mark done (disappears from Goals) / reopen
- [ ] Life area select and tags input save and show as badges
- [ ] Check-in cadence select (daily/weekly/monthly/whenever); due badge logic: no check-in + cadence = due; recent check-in = not due
- [ ] Log metric value → current, progress %, sparkline, log history update
- [ ] Add secondary metric → shows as (secondary), does not change primary progress
- [ ] Promote secondary → becomes (primary), old primary becomes (secondary)
- [ ] Delete metric (in-page confirm, no native dialog) → gone; delete goal (in-page confirm) → gone everywhere, including its subgoals, metrics, tasks, habits and check-ins
- [ ] Add/toggle/delete task; add subgoal → appears, opens its own page, part-of link listed
- [ ] Attach photo/file (≤25 MB) → thumbnail + name; >25 MB rejected; remove attachment
- [ ] Link goal (related/depends-on/blocks/contributes-to) → listed both sides
- [ ] Check-in form saves; appears in Check-ins view with goal name

## 5. Tasks / Habits / Check-ins views
- [ ] Add task (no goal), toggle, delete
- [ ] Add habit, toggle today on/off, day count correct; delete habit (✕) → gone
- [ ] Check-in with and without goal; history newest first; delete check-in → gone

## 6. Vision
- [ ] Vision shows as stable text; only ✎ Edit button; no textarea by default
- [ ] Edit → textarea + Save/Cancel; Cancel restores; Save persists after reload
- [ ] Life areas grid lists goals per area; empty area message

## 7. Settings / data
- [ ] Storage shows `neon` in production, `memory` locally
- [ ] Export downloads JSON with goals/metrics/tasks/checkins/relations/attachments/habits/vision
- [ ] Import of that file adds 0 duplicates; import into empty DB restores records

## 8. API (curl)
- [ ] `GET /api/goals` → storage + goals with primary/secondary/subgoals/tasks/attachments
- [ ] `POST /api/goals` primary+secondary; `GET /api/goals/<id>` includes connections
- [ ] `PATCH /api/goals/<id>` title/area/tags/favorite/status/cadence; `DELETE` removes
- [ ] `POST /api/metrics` secondary; second primary → 409; `PATCH promote`; `DELETE`
- [ ] `POST /api/metrics/<id>/logs` updates current + history; bad value → 400
- [ ] Tasks/habits/checkins/relations CRUD; `GET /api/connections?type=&id=`
- [ ] `POST /api/upload` with file → Blob URL; without token → 501
- [ ] `GET /api/export`, `POST /api/import`, `GET /api/openapi.json`, `/docs`, `/llms.txt` → 200

## 9. Persistence
- [ ] Create goal in production, reload, still there (Neon)
- [ ] Redeploy production, data still there
- [ ] Attachment URL opens after redeploy (Blob)

## Known gaps (not failures)
- No sign-in yet: anyone with URL can edit (Clerk later)
- No background reminders; check-in due is in-app only
- Agent tokens/API hardening later
