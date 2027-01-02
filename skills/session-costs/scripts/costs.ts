// The pure part of session costs: the records the `session-costs` skill keeps, which the
// throughput report adds up per week. No I/O, so the tests cover it directly.
import { createHash } from "node:crypto";

// The branch and file the records live in, in the home repo.
export const BRANCH = "session-costs";
export const FILE = "sessions.json";

// What `get_session` reports about one session.
export type Session = { id: string; created_at: string; repos: string[]; cost_usd: number | null };

// One session, as published: a hash of its ID, and, unless it is left out of the chart,
// the day it started, its repo ("several" when it had more than one, "none/No repo" when
// it had none) and its cost.
// A record marked by hand as an outlier holds its cost in `outlierUsd` in place of `usd`,
// which leaves it out of the chart, and says why in `outlierWhy`, which the page shows.
export type Record_ = { key: string; date?: string; repo?: string; usd?: number; outlierUsd?: number; outlierWhy?: string };

export const SEVERAL = "several";
// Shaped like `owner/name`, since the chart labels a series by the part after the slash.
export const NONE = "none/No repo";

// Repos that were renamed, so that old sessions count under today's name.
const RENAMED: Record<string, string> = { "realjohndoe/agent-skills": "realJohnDoe/joes-workshop" };

export const keyOf = (id: string) => createHash("sha256").update(id).digest("hex").slice(0, 16);

// `owner/name` from a session source URL.
export const repoOf = (url: string): string | undefined => {
  const repo = url.match(/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?\/?$/i)?.[1];
  return repo && (RENAMED[repo.toLowerCase()] ?? repo);
};

// What GitHub says about a repo: its name as GitHub spells it if public, false if
// private, undefined if it can't be looked up.
export type Lookup = (repo: string) => string | false | undefined;

// The record for a session, or undefined to try it again on a later run. The page is
// public, so a session with repos is published only when every one of them is.
export const toRecord = (s: Session, lookup: Lookup): Record_ | undefined => {
  const key = keyOf(s.id);
  const repos = [...new Set(s.repos.map((url) => repoOf(url) ?? url))];
  const seen = repos.map(lookup);
  if (seen.includes(false) || s.cost_usd === null) return { key };
  if (seen.includes(undefined)) return undefined;
  // Source URLs differ in letter case, which would split one repo in the chart.
  const names = [...new Set(seen as string[])];
  return { key, date: s.created_at.slice(0, 10), repo: names.length > 1 ? SEVERAL : (names[0] ?? NONE), usd: Math.round(s.cost_usd * 100) / 100 };
};
