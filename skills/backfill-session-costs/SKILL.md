---
name: backfill-session-costs
description: Record the costs of older cloud sessions, one two-week batch at a time, for the weekly cost chart on the throughput report. Use when asked to backfill session costs.
argument-hint: "[from to] [after <session_id>]"
context: fork
model: haiku
background: false
---

# Backfill session costs

Record one batch of older sessions, as `../session-costs/SKILL.md` (next to this skill's directory) describes. Read it first; only the window differs. Then stop: one batch per call.

Arguments: `$ARGUMENTS`

## The window

- **With two dates** (`YYYY-MM-DD YYYY-MM-DD`): sessions created from the first up to and including the second.
- **Without:** `node <the session-costs skill's directory>/scripts/collect.ts oldest --home realJohnDoe/joes-workshop` prints the day of the oldest record. Take the 14 days before it, and that day too.
- **`after <session_id>`:** start listing after that session, to skip the newer ones.

## Rules

- Copy IDs, dates, repo URLs and costs only from tool results, never from memory. If an ID fails, find it in the listing again.
- If the script can't look up a repo, name it in the report; its sessions stay unrecorded until the repo is attached. Don't attach repos yourself.
- Change no code, open no PR, and write nothing but what the script pushes.

## Report

The window, how many sessions were added, how many had no cost, which repos couldn't be looked up, and the last listed session ID that was created inside the window (for `after` next time). If the window held no sessions, or none had a cost, say so: there is probably nothing older to record, and calling again would repeat the same window.
