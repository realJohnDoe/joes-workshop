#!/usr/bin/env node
// Keeps the session cost records on the home repo's `session-costs` branch. The records
// come from the session tools, which only Claude can call. See ../SKILL.md.
// Usage: node collect.ts oldest --home owner/repo                     prints the day of the oldest record
//        node collect.ts new --home owner/repo   < ["session_…", …]   prints the IDs with no record
//        node collect.ts add --home owner/repo   < [Session, …]       records them and pushes
import { readFileSync } from "node:fs";
import { arg, main, run } from "../../_shared/cli.ts";
import { api } from "../../_shared/github.ts";
import { attachedRepos } from "../../_shared/repos.ts";
import { BRANCH, FILE, keyOf, type Lookup, type Record_, type Session, toRecord } from "./costs.ts";

main(() => {
  const cmd = process.argv[2];
  const home = arg("--home");
  if ((cmd !== "oldest" && cmd !== "new" && cmd !== "add") || !home) throw new Error("usage: collect.ts oldest|new|add --home owner/repo");
  const clone = attachedRepos().repos.find((r) => r.repo.toLowerCase() === home.toLowerCase());
  if (!clone) throw new Error(`${home} is not checked out: attach it to the session.`);
  const git = (args: string[], input?: string) => run("git", ["-C", clone.path, ...args], input).trim();

  // The branch holds one file and starts with the first record.
  const exists = git(["ls-remote", "--heads", "origin", BRANCH]) !== "";
  if (exists) git(["fetch", "--quiet", "origin", BRANCH]);
  const parent = exists ? git(["rev-parse", "FETCH_HEAD"]) : undefined;
  const records: Record_[] = parent ? JSON.parse(git(["show", `${parent}:${FILE}`])) : [];
  const known = new Set(records.map((r) => r.key));

  if (cmd === "oldest") {
    const days = records.flatMap((r) => r.date ?? []).sort();
    if (!days.length) throw new Error("nothing is recorded yet: pass the window's dates");
    console.log(days[0]);
    return;
  }
  const input = JSON.parse(readFileSync(0, "utf8"));

  if (cmd === "new") {
    console.log(JSON.stringify((input as string[]).filter((id) => !known.has(keyOf(id)))));
    return;
  }

  const found = new Map<string, ReturnType<Lookup>>();
  const lookup: Lookup = (repo) => {
    const id = repo.toLowerCase();
    if (!found.has(id)) {
      try {
        const r = api<{ private: boolean; full_name: string }>(`repos/${repo}`);
        found.set(id, r.private === false && r.full_name);
      } catch (e) {
        // `gh` says why on stderr: usually that the repo isn't attached to the session.
        const why = String((e as { stderr?: string }).stderr ?? "").match(/^gh: .*/m)?.[0] ?? (e as Error).message;
        console.error(`session-costs: can't look up ${repo}; its sessions are left for a later run (${why})`);
        found.set(id, undefined);
      }
    }
    return found.get(id);
  };
  let added = 0;
  for (const s of input as Session[]) {
    const record = known.has(keyOf(s.id)) ? undefined : toRecord(s, lookup);
    if (!record) continue;
    records.push(record);
    known.add(record.key);
    added++;
  }
  if (added) {
    const blob = git(["hash-object", "-w", "--stdin"], records.map((r) => JSON.stringify(r)).join(",\n").replace(/^/, "[\n") + "\n]\n");
    const tree = git(["mktree"], `100644 blob ${blob}\t${FILE}\n`);
    const commit = git(["commit-tree", tree, ...(parent ? ["-p", parent] : []), "-m", `Record ${added} session costs`]);
    git(["push", "--quiet", "origin", `${commit}:refs/heads/${BRANCH}`]);
  }
  console.log(JSON.stringify({ added, total: records.length, shown: records.filter((r) => r.repo).length }));
});
