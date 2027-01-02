# Throughput

An HTML report of your merged PRs and the lines they added, per week, stacked by repo: one chart of PR counts, one of lines added, and below them a histogram of PR sizes (PRs per bin of lines added: under 10, 10–49, 50–99, 100–249, 250–499, 500–999, 1,000–2,499, 2,500 and up). It covers every repo GitHub search finds PRs of yours in. The seven busiest repos get their own color; the rest fold into "Other", since more than eight series can't be told apart.

```
node tools/throughput/throughput.ts --out throughput.html
```

| Option | Default | |
|---|---|---|
| `--since`, `--until` | six months back, today | the window, `YYYY-MM-DD`, both inclusive |
| `--out` | `throughput.html` | where the page goes |
| `--author` | `@me` | whose PRs |
| `--public` | off | only PRs in public repos |
| `--back` | none | where the page's "Workshop board" link goes; with it the page takes the board's look |
| `--top` | `7` | repos with their own color |
| `--exclude` | none | `owner/repo#N` or `repo#N`, comma-separated: more PRs to leave out of the lines chart for this run, on top of `exclude.txt` |
| `--costs` | none | `sessions.json` from the `session-costs` branch: adds the chart of Claude session cost per week |
| `--activity` | none | also write each repo's last merge date and PRs merged in the last 30 days to this JSON file |
| `--cache` | `<tmp>/throughput-cache` | the partial clones, reused on later runs |

It needs `gh` signed in and `git`. It prints the totals, the PRs it found no lines for, and the exclusions as JSON. The first run over six months of a busy repo takes several minutes; later runs fetch only what's new.

`exclude.txt` lists the PRs every run leaves out of the lines chart and the size histogram (they still count as PRs), such as migrated code or generated data: one `owner/repo#N` per line, with the reason after ` # `. The page lists each one in a collapsed table under the lines chart, with its title, lines added and reason. An entry that matches no merged PR in the window, such as one older than `--since`, is printed as a warning and otherwise ignored.

Check the lines chart before sharing it: one huge bar usually means a bulk PR (vendored or migrated code, a lockfile, generated JSON). Find it in the table view, try it with `--exclude`, then add it to `exclude.txt` to keep it out.

## Reading the charts

The weekly charts (PRs, lines added and, with `--costs`, session cost) share their weeks. Hovering a week highlights it in all of them; a click, tap or left and right arrow keeps it selected until Esc or the same week again. Each panel's header shows the selected week's total, and only the chart being pointed at shows the breakdown by repo. Weeks before the first recorded session are shaded in the cost chart: their cost is unknown, not zero.

## Where the numbers come from

- **PRs:** GitHub search, `is:pr author:@me is:merged` (see `--author` and `--public`), one query per month. Search returns at most 1,000 results per query, so a busier month is split in half until each part fits. Search allows 30 requests a minute, so the script paces itself.
- **Lines:** search doesn't return line counts, and asking the pulls API for each PR needs access to every repo, so the script reads git history instead. It fetches each repo's default branch back to the window's start, plus one commit so the oldest one has a parent to compare with, into a partial bare clone (commits and trees, no file contents up front), then takes each PR's squash commit (`... (#N)`) or merge commit (`Merge pull request #N`) and counts its insertions against the first parent. For squash merges this matches GitHub's "additions".
- **Missing lines:** a PR merged into another branch has no such commit on the default branch, and a repo `git` can't fetch has none at all. Those PRs still count in the PR chart (but not the size histogram, which also leaves out excluded PRs), and the page says how many there are per repo.

## Session costs

With `--costs`, the page also has a chart of the estimated cost of cloud sessions per week, stacked by repo. A session counts in the week it started. The [`session-costs`](../../skills/session-costs/SKILL.md) skill records them daily, for sessions in public repos and sessions with no repo. To leave an outlier off the chart, rename its `usd` to `outlierUsd` in `sessions.json` and give the reason in `outlierWhy`; the page lists it under the chart.

## On the workshop board

[`board.yml`](../../.github/workflows/board.yml) publishes the report for the repository owner's PRs in public repos at <https://realjohndoe.github.io/joes-workshop/throughput.html>, linked from the Board · Throughput switcher on both pages. Linked that way (`--back`), it wears the board's look: [`board.css`](../../skills/dispatcher/board/board.css) and `workshop.css` inlined, and each repo in the colour its chips have on the board ([`repo-colors.js`](../../skills/dispatcher/board/components/repo-colors.js)). Without `--back` it is a neutral page that follows light or dark mode. The first run of each day (UTC) builds it, and so does the first after a change to this folder; later runs take it from the Actions cache, unless the session costs changed.

The same build writes `activity.json` (`--activity`), published next to the report. The [homepage](https://realjohndoe.github.io/) reads it to show each project's last merge and PRs merged in the last 30 days, so a change to its shape needs a change there too.

## Developing

`weekly.ts` holds the parsing and binning, and `weekly.test.ts` pins them. `report.html` is the page, with `__DATA__` replaced by the report JSON (`Report` in `weekly.ts`, plus `generated`).
