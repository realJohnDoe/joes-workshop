import assert from "node:assert/strict";
import { test } from "node:test";
import { keyOf, toRecord, type Session } from "./costs.ts";

const session = (repos: string[], cost_usd: number | null = 0.304): Session => ({
  id: "session_1",
  created_at: "2027-01-01T21:27:15Z",
  repos: repos.map((r) => `https://github.com/${r}`),
  cost_usd,
});
const isPublic = (repo: string) => (repo === "o/secret" ? false : repo === "o/unknown" ? undefined : repo.toLowerCase());
const key = keyOf("session_1");

test("a session in public repos is published without its ID", () => {
  assert.deepEqual(toRecord(session(["o/a"]), isPublic), { key, date: "2027-01-01", repo: "o/a", usd: 0.3 });
  assert.equal(toRecord(session(["o/a", "o/b"]), isPublic)!.repo, "several");
  assert.ok(!JSON.stringify(toRecord(session(["o/a"]), isPublic)).includes("session_1"));
});

test("one repo spelled two ways counts once, as GitHub spells it", () => {
  assert.equal(toRecord(session(["o/A", "o/a"]), isPublic)!.repo, "o/a");
});

test("a private repo or no cost leaves only the key", () => {
  for (const s of [session(["o/a", "o/secret"]), session([], null), session(["o/a"], null)])
    assert.deepEqual(toRecord(s, isPublic), { key });
  assert.deepEqual(toRecord(session(["o/unknown", "o/secret"]), isPublic), { key });
});

test("a session with no repo is its own category", () => {
  assert.deepEqual(toRecord(session([]), isPublic), { key, date: "2027-01-01", repo: "none/No repo", usd: 0.3 });
});

test("a renamed repo counts under its new name", () => {
  assert.equal(toRecord(session(["realJohnDoe/agent-skills"]), isPublic)!.repo, "realjohndoe/joes-workshop");
});

test("a repo that can't be looked up is tried again later", () => {
  assert.equal(toRecord(session(["o/unknown"]), isPublic), undefined);
});
