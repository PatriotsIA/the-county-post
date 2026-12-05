import { formatAtlasValue } from "./county-atlas-format";
import { placeLabel, type ComparisonPlace, type CountyComparison, type CountyFigure, type CountySeries } from "./fetch-county-comparison";
import type { FetchOutcome } from "./fetch-content";

function comparablePeriod(rows: (CountyFigure | undefined)[]) {
  const first = rows[0];
  return !!first?.basis && !!first.kind && rows.every(row =>
    row?.value !== undefined && row.kind === first.kind && row.basis === first.basis);
}

export function matchingYears(series: CountySeries[]) {
  return (series[0]?.years || []).filter(year =>
    comparablePeriod(series.map(s => s.figure(year)))).sort();
}

function endpoint(series: CountySeries | null | undefined, year?: string): CountyFigure | undefined {
  if (series === null) return {text: "This place’s data is temporarily unavailable."};
  return year ? series?.figure(year) : undefined;
}

function describe(row: CountyFigure | undefined, year: string) {
  return row?.value !== undefined ? row.text + " (" + (row.period || year) + ")"
    : row && !row.text.includes(year) ? year + " · " + row.text : row?.text || "Checking " + year + "…";
}

export function countyTrend(places: ComparisonPlace[], series: (CountySeries | null | undefined)[],
  requested: NonNullable<CountyComparison["trend"]>, complete: boolean) {
  const available = series.filter(s => s != null);
  const inferPeriod = !requested.from || !requested.to;
  const shared = inferPeriod && series.every(s => s !== undefined) ? matchingYears(available) : [];
  const from = requested.from || shared[0], to = requested.to || shared.at(-1);
  const start = series.map(s => endpoint(s, from)), end = series.map(s => endpoint(s, to));
  const changes = start.map((a, i) => {
    const b = end[i];
    if (!from || !to || from >= to || a?.value === undefined || b?.value === undefined ||
        !a.basis || !b.basis || !a.kind || a.kind !== b.kind || a.unit !== b.unit) return;
    const gap = b.value - a.value;
    if (requested.amount) return a.kind === "currency" ? gap : undefined;
    return a.kind === "percent" ? gap : a.value > 0 ? gap / a.value * 100 : undefined;
  });
  const lines = places.map((_, i) => {
    if (!from || !to || from >= to) return;
    const change = changes[i];
    const unit = start[i]?.kind === "percent" ? (Math.abs(change ?? 0) === 1 ? " percentage point" : " percentage points") : "%";
    const signed = change === undefined ? "" : requested.amount
      ? (change > 0 ? "+" : "") + formatAtlasValue(change, "currency")
      : change.toLocaleString("en-US", {maximumFractionDigits: 2, signDisplay: "exceptZero"}) + unit;
    if (start[i]?.value === undefined || end[i]?.value === undefined)
      return [describe(start[i], from), describe(end[i], to)].join(" · ");
    const residents = requested.annual && start[i]?.basis?.startsWith("Census July resident estimate|")
      ? (end[i]!.value! - start[i]!.value!).toLocaleString("en-US", {signDisplay: "exceptZero"}) + " residents" : undefined;
    return [describe(start[i], from) + " to " + describe(end[i], to), residents, signed].filter(Boolean).join(" · ");
  });
  const hasMargin = [...start, ...end].some(r => r?.margin !== undefined);
  const anyValue = [...start, ...end].some(r => r?.value !== undefined);
  const unavailable = series.every(s => s === null);
  let outcome: FetchOutcome = unavailable ? "unavailable" : anyValue ? "partial" : "empty";
  let ranking: { changes: number[]; leaders: ComparisonPlace[]; fastest: ComparisonPlace[] } | undefined;
  let summary: string;
  if (!complete || series.length !== available.length || !from || !to || from >= to || !comparablePeriod(start) || !comparablePeriod(end)) {
    summary = "A change comparison needs two matching published periods for all selected places.";
    if (shared.length === 1 && available.length === places.length) summary += " Their one comparable year is " + shared[0] + ".";
  } else if ([...start, ...end].some(r => r?.coverage !== undefined && r.coverage < 100)) {
    summary = "Reporting coverage is incomplete, so a whole-county ranking is unavailable.";
  } else if (!changes.every(n => n !== undefined)) {
    summary = requested.amount ? "A dollar change needs currency figures for both years."
      : "Percentage growth needs a positive starting value and comparable units in each place.";
  } else {
    outcome = "answer";
    const min = Math.min(...changes), max = Math.max(...changes);
    const decline = requested.direction === "decline" || (!requested.direction && max <= 0);
    const rates = requested.amount ? changes.map((change, i) => {
      const baseline = start[i]?.value;
      return baseline !== undefined && baseline > 0 ? change / baseline * 100 : undefined;
    }) : changes;
    const peak = rates.every(rate => rate !== undefined) ? Math.max(...rates) : 0;
    ranking = { changes, leaders: [], fastest: places.filter((_, i) =>
      peak > 0 && rates[i] !== undefined && rates[i] > 0 && Math.abs(rates[i] - peak) < 1e-8) };
    if (min === 0 && max === 0) summary = "The figure was unchanged in each selected place.";
    else if (decline && min >= 0) summary = "None of the selected places recorded a decline.";
    else if (!decline && max <= 0) summary = "None of the selected places recorded an increase.";
    else if (Math.abs(max - min) < 1e-8) {
      ranking.leaders = places;
      summary = "All selected places had the same change.";
    }
    else {
      const candidates = changes.filter(change => decline ? change < 0 : change > 0);
      const magnitudes = candidates.map(Math.abs);
      const best = (decline ? -1 : 1) * (requested.least ? Math.min(...magnitudes) : Math.max(...magnitudes));
      const winners = places.filter((_, i) => Math.abs(changes[i] - best) < 1e-8);
      ranking.leaders = winners;
      const names = winners.map(place => {
        const name = "fips" in place ? place.displayName : place.name;
        return places.some(other => other !== place && ("fips" in other ? other.displayName : other.name) === name)
          ? placeLabel(place) : name;
      }).join(" and ");
      const degree = requested.least ? (places.length === 2 ? "smaller" : "smallest")
        : (places.length === 2 ? "larger" : "largest");
      summary = names + (winners.length > 1 ? " tied for the " : " had the ") +
        degree + " " + (decline ? "decline" : "increase") + ".";
    }
    if (requested.amount) summary += " Changes are in dollars.";
    else if (start[0]?.kind !== "percent") summary += " Changes are measured as a percentage of the starting figure.";
  }
  return {from, to, start, end, lines, summary, outcome, hasMargin, ranking};
}
