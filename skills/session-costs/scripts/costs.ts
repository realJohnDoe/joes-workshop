// The pure part of session costs: the records the `session-costs` skill keeps, and the
// histogram the throughput report draws from them. No I/O, so the tests cover it directly.
import { createHash } from "node:crypto";

// The branch and file the records live in, in the home repo.
export const BRANCH = "session-costs";
export const FILE = "sessions.json";

// What `get_session` reports about one session.
export type Session = { id: string; created_at: string; repos: string[]; cost_usd: number | null };

// One session, as published: a hash of its ID, and, unless it is left out of the chart,
// the day it started, its repo ("several" when it had more than one) and its cost.
export type Record_ = { key: string; date?: string; repo?: string; usd?: number };

export const SEVERAL = "several";

export const keyOf = (id: string) => createHash("sha256").update(id).digest("hex").slice(0, 16);

// `owner/name` from a session source URL.
export const repoOf = (url: string): string | undefined =>
  url.match(/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?\/?$/i)?.[1];

// The record for a session, or undefined to try it again on a later run. The page is
// public, so a session is published only when every one of its repos is.
export const toRecord = (s: Session, isPublic: (repo: string) => boolean | undefined): Record_ | undefined => {
  const key = keyOf(s.id);
  const repos = [...new Set(s.repos.map((url) => repoOf(url) ?? url))];
  const seen = repos.map(isPublic);
  if (seen.includes(false) || !repos.length || s.cost_usd === null) return { key };
  if (seen.includes(undefined)) return undefined;
  return { key, date: s.created_at.slice(0, 10), repo: repos.length > 1 ? SEVERAL : repos[0], usd: Math.round(s.cost_usd * 100) / 100 };
};

// Lower edges of the histogram's bins, in USD; the last bin is open-ended.
export const COST_BINS = [0, 0.25, 0.5, 1, 2.5, 5, 10, 25];

export type CostReport = {
  bins: number[];
  series: string[]; // repo names, most sessions first, then "Other" when any are folded
  sessions: Record<string, number[]>; // sessions per bin, per series
  count: number;
  usd: number;
};

// The sessions that started in [since, until], binned by cost and stacked by repo, with
// every repo past the `top` busiest folded into "Other", as in the PR charts.
export const costHistogram = (records: Record_[], opts: { since: string; until: string; top: number }): CostReport => {
  const shown = records.flatMap((r) =>
    r.repo !== undefined && r.usd !== undefined && r.date! >= opts.since && r.date! <= opts.until
      ? [{ name: r.repo === SEVERAL ? "Several repos" : r.repo.split("/")[1], usd: r.usd }]
      : [],
  );
  const count = new Map<string, number>();
  for (const s of shown) count.set(s.name, (count.get(s.name) ?? 0) + 1);
  const ranked = [...count.keys()].sort((a, b) => count.get(b)! - count.get(a)! || a.localeCompare(b));
  const keep = ranked.length > opts.top + 1 ? ranked.slice(0, opts.top) : ranked;
  const series = keep.length < ranked.length ? [...keep, "Other"] : keep;
  const sessions = Object.fromEntries(series.map((s) => [s, COST_BINS.map(() => 0)]));
  for (const s of shown) sessions[keep.includes(s.name) ? s.name : "Other"][COST_BINS.findLastIndex((lo) => s.usd >= lo)]++;
  return { bins: COST_BINS, series, sessions, count: shown.length, usd: shown.reduce((t, s) => t + s.usd, 0) };
};
