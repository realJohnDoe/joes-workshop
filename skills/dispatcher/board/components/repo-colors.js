// One colour per repo, shared by the board's repo chips and the charts of the
// throughput report linked from it (tools/throughput), so a repo looks the same on both.
// The hues are told apart as chart series on the board's dark readout surface, and each
// reads as chip text there.
const PALETTE = ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#0ca30c", "#9085e9", "#e66767"];
/** The repos with a colour of their own, by name without the owner. */
const OWN = new Map(
  ["meridian", "joes-workshop", "git-grow", "structra", "tracemap", "realJohnDoe.github.io", "rentenluecke"].map((name, i) => [name, PALETTE[i]]),
);
/** The report's fold of its smaller repos. */
const OTHER = "#8b87a8";

/** A repo's colour on its own: any repo without one keeps the same colour from run to run. @param {string} repo owner/name */
export const repoColor = (repo) => {
  const own = OWN.get(repo.split("/")[1] ?? repo);
  if (own) return own;
  let h = 0;
  for (const c of repo) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
};

/**
 * Colours for a chart's series (repo names, maybe "Other"). Stacked bars can't share a
 * colour, so a repo without its own takes one no other series has.
 * @param {string[]} series
 * @returns {Record<string, string>}
 */
export const seriesColors = (series) => {
  const taken = new Set(series.map((s) => OWN.get(s)));
  const free = PALETTE.filter((c) => !taken.has(c));
  return Object.fromEntries(series.map((s) => [s, s === "Other" ? OTHER : (OWN.get(s) ?? free.shift() ?? OTHER)]));
};
