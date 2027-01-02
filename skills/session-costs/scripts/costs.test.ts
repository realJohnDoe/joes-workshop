import assert from "node:assert/strict";
import { test } from "node:test";
import { costHistogram, keyOf, toRecord, type Session } from "./costs.ts";

const session = (repos: string[], cost_usd: number | null = 0.304): Session => ({
  id: "session_1",
  created_at: "2027-01-01T21:27:15Z",
  repos: repos.map((r) => `https://github.com/${r}`),
  cost_usd,
});
const isPublic = (repo: string) => (repo === "o/secret" ? false : repo === "o/unknown" ? undefined : true);
const key = keyOf("session_1");

test("a session in public repos is published without its ID", () => {
  assert.deepEqual(toRecord(session(["o/a"]), isPublic), { key, date: "2027-01-01", repo: "o/a", usd: 0.3 });
  assert.equal(toRecord(session(["o/a", "o/b"]), isPublic)!.repo, "several");
  assert.ok(!JSON.stringify(toRecord(session(["o/a"]), isPublic)).includes("session_1"));
});

test("a private repo, no repo or no cost leaves only the key", () => {
  for (const s of [session(["o/a", "o/secret"]), session([]), session(["o/a"], null)])
    assert.deepEqual(toRecord(s, isPublic), { key });
  assert.deepEqual(toRecord(session(["o/unknown", "o/secret"]), isPublic), { key });
});

test("a repo that can't be looked up is tried again later", () => {
  assert.equal(toRecord(session(["o/unknown"]), isPublic), undefined);
});

test("the histogram bins by cost, keeps the window and folds the smaller repos", () => {
  const r = (repo: string, usd: number, date = "2027-01-01") => ({ key: "k", date, repo, usd });
  const h = costHistogram(
    [r("o/a", 0.1), r("o/a", 0.25), r("o/b", 30), r("o/c", 1), r("several", 3), r("o/a", 9, "2026-01-01"), { key: "left-out" }],
    { since: "2026-07-01", until: "2027-01-02", top: 2 },
  );
  assert.deepEqual(h.series, ["a", "b", "Other"]);
  assert.deepEqual(h.sessions.a, [1, 1, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(h.sessions.b, [0, 0, 0, 0, 0, 0, 0, 1]);
  assert.deepEqual(h.sessions.Other, [0, 0, 0, 1, 1, 0, 0, 0]);
  assert.equal(h.count, 5);
});
