import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { repoColor, seriesColors } from "../../skills/dispatcher/board/components/repo-colors.js";
import { activity, build, halve, mondayOf, months, parseExcludes, parseLog, type Pr, weeklyCost } from "./weekly.ts";

describe("parseLog", () => {
  test("reads squash merges and merge commits, and skips commits that name no PR", () => {
    const log = [
      "@@Add the C Parser (#59)",
      "",
      " 20 files changed, 10440 insertions(+), 18 deletions(-)",
      "@@Merge pull request #56 from realJohnDoe/some-branch",
      "",
      " 9 files changed, 18929 insertions(+)",
      "@@chore: bump version",
      "",
      " 1 file changed, 1 insertion(+), 1 deletion(-)",
      "@@Remove dead code (#12)",
      "",
      " 2 files changed, 40 deletions(-)",
    ].join("\n");
    assert.deepEqual(
      [...parseLog(log)],
      [
        [59, { added: 10440, deleted: 18 }],
        [56, { added: 18929, deleted: 0 }],
        [12, { added: 0, deleted: 40 }],
      ],
    );
  });

  test("keeps the newest commit when a PR number appears twice", () => {
    const log = "@@Redo (#7)\n\n 1 file changed, 5 insertions(+)\n@@First try (#7)\n\n 1 file changed, 99 insertions(+)";
    assert.deepEqual(parseLog(log).get(7), { added: 5, deleted: 0 });
  });
});

describe("dates", () => {
  test("weeks start on the Monday on or before a date", () => {
    assert.equal(mondayOf("2026-05-20"), "2026-05-18");
    assert.equal(mondayOf("2026-05-18"), "2026-05-18");
    assert.equal(mondayOf("2026-05-24"), "2026-05-18");
  });

  test("search ranges are calendar months, clipped to the window, and halve without gaps", () => {
    assert.deepEqual(months("2026-05-20", "2026-07-03"), [
      ["2026-05-20", "2026-05-31"],
      ["2026-06-01", "2026-06-30"],
      ["2026-07-01", "2026-07-03"],
    ]);
    assert.deepEqual(halve(["2026-06-01", "2026-06-30"]), [
      ["2026-06-01", "2026-06-15"],
      ["2026-06-16", "2026-06-30"],
    ]);
  });
});

describe("build", () => {
  const pr = (repo: string, number: number, mergedAt: string): Pr => ({ repo: `me/${repo}`, number, title: `${repo} ${number}`, mergedAt });
  const prs = [
    pr("big", 1, "2026-05-20T10:00:00Z"),
    pr("big", 2, "2026-05-26T10:00:00Z"),
    pr("big", 3, "2026-05-27T10:00:00Z"),
    pr("mid", 1, "2026-05-21T10:00:00Z"),
    pr("mid", 2, "2026-05-28T10:00:00Z"),
    pr("small", 1, "2026-05-22T10:00:00Z"),
    pr("tiny", 1, "2026-05-29T10:00:00Z"),
  ];
  const lines = (p: Pr) => (p.repo === "me/big" && p.number === 3 ? undefined : { added: p.number * 100, deleted: 1 });
  const opts = { since: "2026-05-20", until: "2026-05-31", top: 2, excluded: (p: Pr) => (p.repo === "me/mid" && p.number === 2 ? "generated" : undefined) };

  test("bins by Monday week, folds repos past the top ones into Other, and keeps exclusions in the PR counts", () => {
    const r = build(prs, lines, opts);
    assert.deepEqual(r.weeks, ["2026-05-18", "2026-05-25"]);
    assert.deepEqual(r.series, ["big", "mid", "Other"]);
    assert.deepEqual(r.otherRepos, ["small", "tiny"]);
    assert.deepEqual(r.prs, { big: [1, 2], mid: [1, 1], Other: [1, 1] });
    assert.deepEqual(r.adds, { big: [100, 200], mid: [100, 0], Other: [100, 100] });
    assert.deepEqual(r.missing, { big: 1 });
    assert.deepEqual(r.excluded, [{ repo: "mid", number: 2, title: "mid 2", added: 200, reason: "generated", url: "https://github.com/me/mid/pull/2" }]);
    assert.deepEqual(r.totals, { prs: 7, added: 600, deleted: 5, repos: 4 });
  });

  test("bins PR sizes by lines added, leaving out missing and excluded PRs", () => {
    const sized = (added: number) => ({ added, deleted: 0 });
    const sizes = [0, 9, 10, 99, 100, 2500, 40000];
    const many = sizes.map((_, i) => pr("big", i + 1, "2026-05-20T10:00:00Z"));
    const r = build([...many, pr("big", 99, "2026-05-20T10:00:00Z"), pr("mid", 1, "2026-05-21T10:00:00Z")],
      (p) => (p.number === 99 ? undefined : sized(p.repo === "me/mid" ? 5 : sizes[p.number - 1])),
      { ...opts, excluded: (p) => (p.repo === "me/mid" ? "" : undefined) });
    assert.deepEqual(r.sizes.bins, [0, 10, 50, 100, 250, 500, 1000, 2500]);
    assert.deepEqual(r.sizes.prs.big, [2, 1, 1, 1, 0, 0, 0, 2]);
    assert.deepEqual(r.sizes.prs.mid, [0, 0, 0, 0, 0, 0, 0, 0]);
  });

  test("doesn't fold a single repo into Other", () => {
    assert.deepEqual(build(prs, lines, { ...opts, top: 3 }).series, ["big", "mid", "small", "tiny"]);
  });
});

describe("parseExcludes", () => {
  test("reads one reference per line with its reason, dropping comment and blank lines", () => {
    const text = ["# header comment", "", "realJohnDoe/Structra#61  # 25.8k lines", "kenpo-notes#90", "  "].join("\n");
    assert.deepEqual(parseExcludes(text), [
      { ref: "realjohndoe/structra#61", reason: "25.8k lines" },
      { ref: "kenpo-notes#90", reason: "" },
    ]);
  });
});

describe("repo colors", () => {
  test("a series has the colour its repo's chips have on the board, and no two share one", () => {
    const series = ["meridian", "unlisted", "joes-workshop", "another", "Other"];
    const colors = seriesColors(series);
    assert.equal(colors.meridian, repoColor("o/meridian"));
    assert.equal(colors["joes-workshop"], repoColor("o/joes-workshop"));
    assert.equal(new Set(Object.values(colors)).size, series.length);
  });
});

test("session costs add up per week, keep the window and fold the cheaper repos", () => {
  const r = (repo: string, usd: number, date: string) => ({ key: "k", date, repo, usd });
  const c = weeklyCost(
    [
      r("o/a", 0.1, "2026-12-21"),
      r("o/a", 0.2, "2026-12-27"),
      r("o/a", 5, "2026-12-28"),
      r("o/b", 3, "2026-12-28"),
      r("o/c", 1, "2026-12-28"),
      r("several", 0.5, "2026-12-28"),
      r("o/a", 9, "2026-12-01"),
      { key: "left-out" },
      { key: "k", date: "2026-12-28", repo: "o/a", outlierUsd: 4000, outlierWhy: "Huge" },
    ],
    { since: "2026-12-21", until: "2027-01-02", top: 2 },
  );
  assert.deepEqual(c.series, ["a", "b", "Other"]);
  assert.deepEqual(c.usd, { a: [0.3, 5], b: [0, 3], Other: [0, 1.5] });
  assert.equal(c.count, 6);
  assert.equal(c.total, 9.8);
  assert.equal(c.from, "2026-12-01"); // the first record, even one before the window
  assert.deepEqual(c.outliers, [{ date: "2026-12-28", repo: "a", usd: 4000, why: "Huge" }]);
});

test("activity is each repo's newest merge and its merges in the last 30 days", () => {
  const pr = (repo: string, mergedAt: string): Pr => ({ repo, number: 1, title: "t", mergedAt });
  const prs = [pr("o/a", "2026-03-01T00:00:00Z"), pr("o/a", "2026-03-20T00:00:00Z"), pr("o/a", "2026-01-01T00:00:00Z"), pr("o/b", "2026-01-02T00:00:00Z")];
  assert.deepEqual(activity(prs, Date.parse("2026-03-25T00:00:00Z")), {
    "o/a": { lastMerged: "2026-03-20T00:00:00Z", merged30: 2 },
    "o/b": { lastMerged: "2026-01-02T00:00:00Z", merged30: 0 },
  });
});
