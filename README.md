# BreadMaXXing

Lets get this bread.

A fun, human goal planner — not a technical admin console. Inspired by the
essence of [AstroPop by UniverseTBD](https://universetbd.org/AstroPop/):
invitation over instruction, bring unfinished work, listening counts,
show-and-tell, curiosity over compliance, TBD together.

## Core ideas

- Each goal has **one primary metric** and **multiple secondary metrics**.
  The primary drives progress; secondaries chart alongside.
- **Subgoals** are full goals inside goals.
- **Everything connects**: goals, subgoals, metrics, tasks, habits, notes,
  and files can relate to each other (depends on, blocks, related, tracks…).
  Opening any entity shows its connections.
- **Photos and attachments** on every entity, with a direct Attach button.
- **Regular scheduled check-ins**: log numbers, add a photo, say what you
  found, plan the next step.
- **Documented REST API** so AI agents can make changes on the user's behalf,
  with scoped tokens, approval modes, and an audit log.

## Stack (free to start)

- **Vercel** — Next.js frontend, Functions as the REST API, free
  `*.vercel.app` URL to start.
- **Neon** — serverless Postgres via the Vercel Marketplace.
- **Vercel Blob** — attachments, large photos upload direct-to-Blob.
  Cloudflare R2 added externally once data grows.
- **Auth later** — initially no sign-in; default user hardcoded as
  `admin@manishsinha.me`. Clerk (Vercel-recommended) when auth lands.
- No background work/reminders yet; check-ins are in-app first.

## Status

Spec v0.1 drafted 17 Dec 2026. Implementation starting.
