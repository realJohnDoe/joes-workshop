---
name: backfill-session-costs
description: Record the costs of older cloud sessions, one two-week batch at a time, for the weekly cost chart on the throughput report. Use when asked to backfill session costs; first attach the repos those sessions ran in (`add_repo` with `access: "push"`).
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
- **Without:** `node <the session-costs skill's directory>/scripts/collect.ts oldest --home realJohnDoe/joes-workshop` prints the day of the oldest record. List back to it, and on until `collect.ts new` returns one of the IDs created on or before that day. The window ends on the day the newest such session was created and starts 14 days earlier. This skips gaps with no sessions.
- **`after <session_id>`:** start listing after that session, to skip the newer ones.

## Rules

- Copy IDs, dates, repo URLs and costs only from tool results, never from memory. If an ID fails, find it in the listing again.
- Write each `add` input to a file in the scratchpad before piping it to the script.
- If the script can't look up a repo, name it in the report with the reason the script printed; its sessions stay unrecorded until the repo is attached. Don't attach repos yourself.
- Change no code, open no PR, and write nothing but what the script pushes.

## Report

The window, how many sessions were added, how many had no cost, which repos couldn't be looked up (if any, also the paths of the input files: once the repos are attached, the caller can pipe those to `add` again, with no new listing), and the last listed session ID that was created inside the window (for `after` next time). If no unrecorded session is left, or none in the window had a cost, say so: there is probably nothing older to record.
