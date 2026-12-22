// What to open and close so there is one can't-push issue per repo it can't push to.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { cantPushWrites } from "./cantPush.ts";

const R = "o/repo";
const why = (repo: string) => ({ repo, reason: "can't push (403)" });

describe("cantPushWrites", () => {
  test("a repo it can't push to with no open issue: file one", () =>
    assert.deepEqual(cantPushWrites([], [why(R)]), { open: [why(R)], close: [] }));

  test("one already open: files none", () =>
    assert.deepEqual(cantPushWrites([{ repo: R, number: 96 }], [why(R)]), { open: [], close: [] }));

  test("a repo it can push to again, or that is detached: close its issue", () =>
    assert.deepEqual(cantPushWrites([{ repo: R, number: 95 }, { repo: "o/other", number: 96 }], [why("o/other")]), {
      open: [],
      close: [{ repo: R, number: 95 }],
    }));

  test("repos match whatever their case", () =>
    assert.deepEqual(cantPushWrites([{ repo: "O/Repo", number: 96 }], [why("o/REPO")]), { open: [], close: [] }));
});
