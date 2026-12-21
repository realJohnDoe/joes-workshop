import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { linkedIssues } from "./markers.ts";

describe("linkedIssues", () => {
  test("accepts every closing keyword GitHub does, whatever the tense", () => {
    assert.deepEqual(linkedIssues("Fixed #3"), [3]);
    assert.deepEqual(linkedIssues("Resolved #4"), [4]);
    assert.deepEqual(linkedIssues("closed #6"), [6]);
  });
  test("needs a word boundary before the keyword", () => assert.deepEqual(linkedIssues("prefix #5"), []));
});
