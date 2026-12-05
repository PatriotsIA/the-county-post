import type { CountySite } from "../data/counties";
import type { ContentResult } from "./fetch-content";
import { availablePopulationYears, countyBoundaryNote, countyPopulation, countyPopulationPath, countyPopulationSource, firstPopulationYear, populationHistoryId, populationWindow } from "./county-population-history";

export async function historicalCountyAnswer(county: CountySite, question: string, signal: AbortSignal): Promise<ContentResult> {
  const series = await countyPopulation(county.fips);
  signal.throwIfAborted();
  const available = availablePopulationYears(series);
  const window = populationWindow(question);
  const requested = window ? [window.start, window.end] :
    [...new Set((question.match(/\b(?:1[789]|20)\d{2}\b/g) ?? []).map(Number))].sort((a,b) => a-b);
  const latest = available.at(-1);
  if (requested.length === 1 && /\bsince\b/i.test(question) && latest && latest > requested[0]) requested.push(latest);
  const annual = !!window || /\b(?:each|every|any) year|year (?:by|after) year|yearly|annually/i.test(question);
  const yearlyDirection = /\b(?:did|has|have)\b/i.test(question) && /\b(?:grow|grew|rise|rose|gain|increase|decline|fall|fell|drop|lose|shrink|decrease)(?:n|d|ed)?\b/i.test(question);
  let years = requested.length ? requested : available.filter(y => y === available[0] || y === latest || y % 10 === 0);
  if (annual && requested.length === 2) {
    const [from, to] = requested;
    years = Array.from({length: to - from + 1}, (_, i) => from + i);
  }
  const sources = new Map<string, string>();
  const lines = years.map(year => {
    const count = series[year - firstPopulationYear];
    if (count == null) return "No July population estimate for " + year + " for this county identifier.";
    const s = countyPopulationSource(county.fips, year)!;
    sources.set(s.url, s.name);
    return "July 1, " + year + " · " + count.toLocaleString("en-US") + " residents";
  });
  if (!sources.size) lines.push(available.length ? "Available July estimates span " + available[0] + "–" + latest + "." : "There are no annual estimates for this county identifier.");
  if (years.length >= 2) {
    const from = years[0], to = years[years.length - 1];
    const a = series[from - firstPopulationYear], b = series[to - firstPopulationYear];
    if (a != null && b != null) {
      const delta = b - a;
      lines.unshift("Net change from " + from + " to " + to + " · " + delta.toLocaleString("en-US", {signDisplay:"exceptZero"}) + " residents" +
        (a > 0 ? " (" + (delta / a).toLocaleString("en-US", {style:"percent", maximumFractionDigits:2, signDisplay:"exceptZero"}) + ")." : "."));
    } else if (sources.size) lines.unshift("Net change is unavailable because a requested endpoint is missing.");
    if (annual && yearlyDirection && requested.length === 2) {
      const decline = /\b(?:declin|fall|fell|drop|los|shrink|decreas)/i.test(question);
      const any = /\bany year/i.test(question);
      const matches: number[] = [], exceptions: number[] = [];
      for (let y = from + 1; y <= to; y++) {
        const before = series[y - 1 - firstPopulationYear], after = series[y - firstPopulationYear];
        if (before == null || after == null) continue;
        ((decline ? after < before : after > before) ? matches : exceptions).push(y);
      }
      const complete = matches.length + exceptions.length === to - from;
      const verdict = any ? (matches.length ? "Yes" : complete ? "No" : "Unknown") : (exceptions.length ? "No" : complete ? "Yes" : "Unknown");
      const known = matches.length + exceptions.length;
      lines.unshift(verdict + ". " + (decline ? "Declines" : "Increases") + " occurred in " + matches.length +
        " of " + known + " comparable years." + (complete ? "" : " Missing yearly comparisons: " + (to - from - known) + "."));
    }
    lines.push(countyBoundaryNote);
  }
  return {heading: county.displayName + " population history", lines,
    links: [...sources].map(([url, title]) => ({url, title})), outcome: !sources.size ? "empty" : years.some(y => series[y - firstPopulationYear] == null) ? "partial" : "answer",
    path: countyPopulationPath(county, years.at(-1)), targetId: populationHistoryId};
}
