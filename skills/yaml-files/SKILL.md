---
name: yaml-files
description: Rules for keeping user data safe in YAML files and Markdown frontmatter (versions, unreadable files, unknown keys, errors, dates, diffs, remote writes, round-trip tests). Use when an app reads or writes user data as YAML files or Markdown frontmatter, or when reviewing code that does.
---

# YAML files

The file is the user's data: loading and saving it must not lose any. An app that **only reads** follows 1, 2, 4 and 5. One that **writes** follows all eight; 3, 6, 7 and 8 apply only to writing.

Precedents are paths in my repos. Copy the rule, not the code.

1. **Version.** Put a `version` in the file, refuse one you don't know, and migrate old ones in one place on load. A format without a version (Meridian's hand-written entries) has to keep reading every old shape instead. Precedent: `parsePlan` in realJohnDoe/rentenluecke `src/model/schema.ts`.
2. **Never overwrite what you couldn't read.** Keep the original, tell the user, and don't autosave over it. Precedent: `unreadableFiles` in realJohnDoe/meridian (filled in `src/storage/sync.ts`). Counterexample: [rentenluecke#71](https://github.com/realJohnDoe/rentenluecke/issues/71), where the example plan overwrites an unreadable saved one.
3. **Keep what you don't know.** Unknown keys survive a save, written as the user typed them. Say whether comments survive, and tell the user if they don't. Precedent: `KeyRoles` and `RawScalar` in Meridian `src/fileIO.ts`; `src/model/AGENTS.md` lists what a save normalises away, comments included.
4. **Useful errors.** Give the line for a syntax error (`FrontmatterError` in Meridian `src/fileIO.ts`) and the field path for an invalid value (`PlanIssue` in rentenluecke `src/model/schema.ts`).
5. **Dates are strings.** Keep the precision the user wrote: Meridian's YAML 1.2 core schema leaves bare dates as strings (`yamlParse` in `src/fileIO.ts`). Never convert through UTC: when you need a `Date`, build a local one from its parts, as `parseDate` does in realJohnDoe/time-lines `src/timeline.js`.
6. **Files that diff well.** Stable filename, key order and ids, and no change on disk when nothing was edited. Precedents in Meridian `src/model/__tests__/`: `deterministic-ids.test.ts` (ids), `round-trip-totality.test.ts` (an unedited round trip is byte-identical).
7. **Check before overwriting a remote file.** Write only if it is still the version you loaded. Precedent: `write` with `expectedVersion` in Meridian `src/storage/backend.ts`.
8. **Round-trip test.** Load, save, compare, including the example the app ships. Precedent: rentenluecke `src/model/io.test.ts`.
