// How every skill reads the workshop's shared conventions on issues and comments: the
// pause issue, marker comments, an issue body's open question, and the issue that says
// the workshop can't push to a repo.
// The `conventions` skill says what to set; this file and the dispatcher's decide.ts
// say how it is read.

// An issue that needs the maintainer to decide something says so in its body.
export const DECISION = "Decision needed";

// The maintainer pauses the workshop by opening an issue with this title in the home repo,
// and resumes it by closing that issue.
export const PAUSE_TITLE = "Pause workshop";
export const isPause = (title: string) => /^pause workshop\b/i.test(title);
// The retired digest issue. Matched only so the first `finish` after its retirement can
// close it, and so it never shows as a card before then; remove once it is closed.
export const isRetiredDigest = (title: string) => /^(Workshop|Farm) digest/.test(title);
// The workshop's own issues in the home repo, which the board never shows as cards.
export const isWorkshopIssue = (title: string) => isPause(title) || isRetiredDigest(title);

// Heads the body of the issue the dispatcher files in the home repo when it can't push
// to a repo; the board shows that issue as Stuck.
export const cantPushMarker = (repo: string) => `<!-- workshop-cant-push: ${repo} -->`;
/** The repo a can't-push issue's body names; undefined for any other body. */
export const cantPushRepo = (body: string | null | undefined) => (body ?? "").match(/<!-- workshop-cant-push: (\S+) -->/)?.[1];

// Comments written before the farm → workshop rename still carry `farm-` markers.
export const marked = (c: { body: string }, m: string) =>
  c.body.includes(m) || c.body.includes(m.replace("workshop", "farm"));

// The first paragraph of a body's `## <heading>` section, on one line and cut
// to 200 characters; `heading` itself when the section is empty. Undefined when
// there is no section or `settled` matches it.
export const sectionParagraph = (
  body: string | null | undefined,
  heading: string,
  settled?: RegExp,
): string | undefined => {
  const m = (body ?? "").match(new RegExp(`^##\\s+${heading}\\s*$([^]*?)(?=^##\\s|(?![^]))`, "im"));
  if (!m || settled?.test(m[1])) return;
  const first = m[1].trim().split(/\n\s*\n/)[0].replace(/\s+/g, " ");
  return first.length > 200 ? `${first.slice(0, 199)}…` : first || heading;
};

/**
 * The open question in an issue body's `## Decision needed` section: its first
 * paragraph, or undefined when there is no section or it has a `Decided:` line.
 */
export const openQuestion = (body: string | null | undefined) =>
  sectionParagraph(body, DECISION, /^\s*(\*\*)?Decided:/im);

// A PR description that says a check was not run: a line that starts with `Not run:`
// (after an optional list bullet or bold). Only that form counts, so prose that
// mentions something not being run, such as a skipped skill, holds nothing.
export const NOT_RUN = /^[ \t]*(?:[-*+][ \t]+)?(?:\*\*)?Not run(?:\*\*)?:/im;

// Prose that says something was not run, re-run, measured, verified or tested, anywhere.
// Broader than NOT_RUN: the retro survey reads it as a sign a session skipped work.
export const SAYS_NOT_RUN = /\b(did not|didn't|not) (run|re-?run|re-?measured?|verified|tested)\b|\bunverified\b/i;

/** The `Not run:` line in `body`, cut to 200 characters; undefined when none. */
export const notRunSentence = (body: string | null | undefined): string | undefined => {
  const s = (body ?? "").split("\n").find((x) => NOT_RUN.test(x));
  if (!s) return;
  const t = s.trim().replace(/^[-*+]\s+/, "").replace(/\s+/g, " ");
  return t.length > 200 ? `${t.slice(0, 199)}…` : t;
};

const mentions = (body: string | null | undefined, keywords: string): number[] =>
  [...(body ?? "").matchAll(new RegExp(`\\b(?:${keywords})\\s+#(\\d+)`, "gi"))].map((m) => Number(m[1]));

// Issues a PR body says it closes, by GitHub's closing keywords.
export const linkedIssues = (body: string | null | undefined): number[] =>
  mentions(body, "close[sd]?|fix(?:e[sd])?|resolve[sd]?");

// Issues a PR body closes or only references (`Refs #n`, which leaves them open).
export const referencedIssues = (body: string | null | undefined): number[] =>
  mentions(body, "close[sd]?|fix(?:e[sd])?|resolve[sd]?|refs?");
