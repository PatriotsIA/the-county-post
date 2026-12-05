import { archivedGDPYear, gdpHistoryId, gdpHistoryPath } from "../lib/county-gdp-history";
import { countyBoundaryNote, countyPopulationPath, populationHistoryId } from "../lib/county-population-history";
import { FetchComparisonOverview } from "./FetchRegionStatistics";
import type { FigureTopic } from "../lib/fetch-figure-help";
import { countyTrend, matchingYears } from "../lib/fetch-county-trend";
import { FetchCountySources } from "./FetchCountySources";
import { percentGapAnswer, type ResultChoices } from "../lib/fetch-comparison-followup";
import { useEffect, useMemo, useRef, useState } from "react";
import { FetchCompoundFigures } from "./FetchCompoundFigures";
import { Link } from "react-router-dom";
import { getCountiesForState } from "../data/counties";
import { getStateBySlug, states } from "../data/states";
import { formatAtlasValue } from "../lib/county-atlas-format";
import {
  comparisonSeries,
  comparisonPath,
  placeKey,
  placeLabel as label,
  type ComparisonPlace,
  type CountySeries,
  countyMeasures,
  type CountyComparison,
  type CountyFigure,
  type CountySlot,
} from "../lib/fetch-county-comparison";
import type { FetchOutcome } from "../lib/fetch-content";

type Measure = (typeof countyMeasures)[number];

function AnnualPopulation({places, series, from, to, expandable = false}: {
  places: ComparisonPlace[]; series: (CountySeries | null | undefined)[]; from: number; to: number; expandable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const table = (!expandable || open) && <div className="county-history-scroll"><table className="county-history-table">
    <caption>July 1 population estimates, {from}–{to}</caption>
    <thead><tr><th scope="col">Year</th>{places.map(place => <th key={placeKey(place)} scope="col">{label(place)}</th>)}</tr></thead>
    <tbody>{Array.from({length: to - from + 1}, (_, i) => {
      const year = String(from + i);
      return <tr key={year}><th scope="row">{year}</th>{series.map((record, j) =>
        <td key={placeKey(places[j])}>{record?.figure(year).value?.toLocaleString("en-US") ?? "Unavailable"}</td>)}</tr>;
    })}</tbody>
  </table></div>;
  return expandable ? <details onToggle={e => setOpen(e.currentTarget.open)}><summary>See annual population estimates</summary>{table}</details> : table;
}

function difference(
  a: CountyFigure,
  b: CountyFigure,
  left: ComparisonPlace,
  right: ComparisonPlace,
  rank?: CountyComparison["rank"],
) {
  if (a.value === undefined || b.value === undefined) return;
  if (!a.basis || a.basis !== b.basis || !a.kind || a.kind !== b.kind)
    return "The periods, units or sources differ or are incomplete, so a direct difference is unavailable.";
  const selected = (rank === "low" ? a.value < b.value : a.value > b.value) ? left : right;
  const order = rank === "low" ? "lower" : "higher";
  if ([a, b].some((row) => row.coverage !== undefined && row.coverage < 100)) {
    const ordering =
      a.value === b.value
        ? "Participating agencies show the same figure in every selected place."
        : `Participating agencies in ${label(selected)} recorded the ${order} figure.`;
    return ordering + " Reporting coverage is incomplete, so a whole-county ranking is unavailable.";
  }
  const gap = Math.abs(a.value - b.value);
  if (!gap) return "Both places have the same published figure.";
  const amount =
    a.kind === "percent"
      ? `${Number(gap.toFixed(2))} percentage points`
      : formatAtlasValue(gap, a.kind, a.unit);
  const overlap = a.margin !== undefined && b.margin !== undefined && gap <= a.margin + b.margin;
  const summary = `${label(selected)} has the ${order} published figure by ${amount}.`;
  return overlap ? summary + " The published margins of error overlap." : summary;
}

function groupSummary(rows: CountyFigure[], places: ComparisonPlace[], rank?: CountyComparison["rank"]) {
  if (rows.length === 2) return difference(rows[0], rows[1], places[0], places[1], rank);
  if (rows.some((r) => r.value === undefined))
    return "A figure is missing for at least one place. The available figures are listed below.";
  if (
    !rows[0].basis ||
    !rows[0].kind ||
    rows.some((r) => r.basis !== rows[0].basis || r.kind !== rows[0].kind)
  )
    return "The periods, units or sources differ or are incomplete, so a group ranking is unavailable.";
  if (rows.some((r) => r.coverage !== undefined && r.coverage < 100))
    return "Reporting coverage is incomplete, so a whole-county ranking is unavailable.";
  const values = rows.map((r) => r.value!);
  const high = Math.max(...values),
    low = Math.min(...values);
  if (high === low) return "All selected places have the same published figure.";
  const at = (v: number) =>
    places
      .filter((_, i) => values[i] === v)
      .map(label)
      .join("; ");
  const summary = rank === "low"
    ? `Lowest published figure: ${at(low)} (${rows[values.indexOf(low)].text}). Highest: ${at(high)} (${rows[values.indexOf(high)].text}).`
    : `Highest published figure: ${at(high)} (${rows[values.indexOf(high)].text}). Lowest: ${at(low)} (${rows[values.indexOf(low)].text}).`;
  const endpoint = rank === "low" ? low : high;
  const leaderMargins = rows.flatMap(row => row.value === endpoint && row.margin !== undefined ? [row.margin] : []);
  const widestMargin = Math.max(...leaderMargins);
  const overlaps = rows.some(row => row.value !== endpoint && row.margin !== undefined &&
    Math.abs(row.value! - endpoint) <= row.margin + widestMargin);
  return overlaps ? summary + " The leading estimate’s margin of error overlaps another place’s estimate." : summary;
}

const currentDollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function combinedCountyGDP(places: ComparisonPlace[], rows: (CountyFigure | undefined)[], measure: Measure, complete: boolean) {
  if (!complete) return { text: "Confirm each county before calculating the combined GDP." };
  if (measure.key === "real-gdp") return { text: "A combined real GDP figure needs a regional estimate. Chained-dollar county figures cannot be added reliably." };
  if (places.some(p => !("fips" in p))) return { text: "Choose county records for the total. State totals can overlap the selected counties." };
  const problems = rows.flatMap((row, i) => {
    if (!row || row.value === undefined) return [label(places[i]) + " — " + (row?.text || "Awaiting data.")];
    if (!row.countyGDP || !row.basis || !Number.isFinite(row.value))
      return [label(places[i]) + " — the annual county series or its dollar units could not be verified."];
    return [];
  });
  if (problems.length) return { text: "Combined GDP is unavailable. " + problems.join(" ") };
  const periods = [...new Set(rows.map(row => row?.period))];
  if (periods.length > 1) {
    const details = periods.map(year => year + " — " + places.filter((_, i) => rows[i]?.period === year).map(label).join(", "));
    return { text: "Combined GDP needs one reporting year. " + details.join(". ") + "." };
  }
  const value = rows.reduce((sum, row) => sum + row!.value!, 0);
  return { value, text: "Combined GDP for " + places.length + (places.length === 1 ? " county" : " counties") +
    " in " + rows[0]!.period + " was " + currentDollars.format(value) +
    " in current dollars. Fetch added the published county figures below." };
}

function CountyFigures({
  regional,
  places,
  measure,
  query,
  setYear,
  setOrder,
  onNavigate,
  finish,
  showLatest,
  setTrendAmount,
  topic,
  reportCommonYear,
  percentGap,
  annualRent,
  showAnnualRent,
  retryRanking,
  archiveGDP,
}: {
  archiveGDP: boolean;
  regional?: boolean;
  topic?: FigureTopic;
  percentGap?: "higher" | "lower";
  annualRent?: boolean;
  showAnnualRent: () => void;
  retryRanking?: () => void;
  reportCommonYear: (query: CountyComparison, year?: string) => void;
  places: ComparisonPlace[];
  measure: Measure;
  query: CountyComparison;
  setYear: (year?: string) => void;
  setOrder: (sort: "low" | "high") => void;
  showLatest: () => void;
  setTrendAmount: (amount: boolean) => void;
  onNavigate: () => void;
  finish: (outcome: FetchOutcome) => void;
}) {
  const { year } = query;
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Record<string, CountySeries | null>>({});
  const cache = useRef(new Map<string, CountySeries | null>());
  useEffect(() => {
    const abort = new AbortController();
    const pending = places.filter((p) => !cache.current.has(placeKey(p)));
    let next = 0;
    async function load() {
      while (!abort.signal.aborted && next < pending.length) {
        const place = pending[next++];
        const series = await comparisonSeries(place, measure, abort.signal, archiveGDP).catch(() => null);
        if (abort.signal.aborted) return;
        const id = placeKey(place);
        cache.current.set(id, series);
        setLoaded((current) => ({ ...current, [id]: series }));
      }
    }
    void Promise.all(Array.from({ length: Math.min(4, pending.length) }, load));
    return () => abort.abort();
  }, [places, measure, attempt, archiveGDP]);

  const series = places.map((p) => loaded[placeKey(p)]);
  const complete = query.slots.every(s => s.county || s.statewide);
  const trend = query.trend && countyTrend(places, series, query.trend, complete && places.length >= 2);
  const rows = trend?.to ? trend.end : series.map((s) =>
    s === null ? { text: "This place’s data is temporarily unavailable." } : s?.figure(year),
  );
  const ready = series.every(s => s !== undefined);
  const failed = series.some((s) => s === null);
  const total = query.totalGDP && !trend && ready && ["gdp", "real-gdp"].includes(measure.key)
    ? combinedCountyGDP(places, rows, measure, complete) : undefined;
  const outcome = trend?.outcome ?? (series.every((s) => s === null)
    ? "unavailable"
    : rows.every((r) => r?.value !== undefined)
      ? (total && total.value === undefined ? "partial" : "answer")
      : !failed && rows.every((r) => r?.value === undefined)
        ? "empty"
        : "partial");
  useEffect(() => {
    if (ready && complete) finish(outcome);
  }, [ready, complete, outcome, finish, query]);
  const years = [...new Set([...(year ? [year] : []), ...series.flatMap((s) => s?.years || [])])]
    .sort()
    .reverse();
  const summary = !total && !trend && rows.every(r => r !== undefined) && complete && places.length >= 2 && groupSummary(rows, places, query.rank);
  const comparableYear = !query.trend && complete && places.length >= 2 && series.every(s => s != null) &&
    rows.some(row => !row?.basis || row.basis !== rows[0]?.basis)
    ? matchingYears(series).at(-1) : undefined;
  const comparable = complete && places.length >= 2 && !query.trend && rows.every(r =>
    r?.value !== undefined && Number.isFinite(r.value) && r.basis && r.kind && r.basis === rows[0]?.basis &&
    r.kind === rows[0]?.kind && (r.coverage === undefined || r.coverage >= 100));
  const canOrder = comparable || !!trend?.ranking;
  const entries = places.map((place, i) => ({
    place, series: series[i], row: rows[i], line: trend?.lines[i], loading: series[i] === undefined, hasFigure: rows[i]?.value !== undefined || trend?.start[i]?.value !== undefined,
    value: trend ? trend.ranking?.changes[i] : rows[i]?.value,
  }));
  const descending = query.sort === "high";
  const ordered = canOrder ? [...entries].sort((a, b) => descending ? b.value! - a.value! : a.value! - b.value!) : [];
  const lowest = ordered.at(descending ? -1 : 0)?.value;
  const highest = ordered.at(descending ? 0 : -1)?.value;
  let percentAnswer;
  if (percentGap && ready) {
    if (!comparable || entries.length !== 2) {
      percentAnswer = "A percentage difference needs two comparable figures for the same period with complete coverage.";
    } else {
      const [a, b] = entries.map(entry => ({name: label(entry.place), value: entry.value!, text: entry.row!.text}));
      percentAnswer = percentGapAnswer(percentGap, a, b);
    }
  }
  const periods = trend ? [...new Set([trend.from, trend.to].filter(Boolean))] : year ? [year] : [];
  const annualPopulation = ready && query.trend?.annual && measure.key === "population" && trend?.from && trend.to &&
    /^\d{4}$/.test(trend.from) && /^\d{4}$/.test(trend.to) && Number(trend.to) - Number(trend.from) < 100
    ? {from: Number(trend.from), to: Number(trend.to)} : undefined;
  const displayed = canOrder && query.sort ? ordered : entries;
  const showSources = topic === "sources";
  useEffect(() => {
    reportCommonYear(query, !showSources && comparableYear !== year ? comparableYear : undefined);
    return () => reportCommonYear(query);
  }, [query, comparableYear, year, showSources, reportCommonYear]);
  if (showSources && trend) return (
    <>
      {[...new Set([trend.from, trend.to])].filter((y): y is string => !!y).map(y =>
        <FetchCountySources key={y} measure={measure.label} places={places} rows={y === trend.from ? trend.start : trend.end} year={y} />
      )}
      {(!trend.from || !trend.to) && <p>{ready ? trend.summary : "Checking the published periods…"}</p>}
    </>
  );
  if (showSources || (topic === "calculation" && total?.value !== undefined)) {
    const sourceRows = query.totalGDP && measure.key === "gdp" ? rows.map(row =>
      row?.countyGDP && row.value !== undefined ? { ...row, text: currentDollars.format(row.value) } : row) : rows;
    return (
      <>
        {topic === "calculation" && total && <p>{total.text}</p>}
        <FetchCountySources measure={measure.label} places={places} rows={sourceRows} year={year} />
      </>
    );
  }
  return (
    <section className="fetch-measure">
      <h4>
        {measure.label}
        {year && ` · ${year}`}
      </h4>
      {trend && ready && (
        <>
          <p>{trend.from && trend.to && trend.from !== trend.to && trend.from + " to " + trend.to + " · "}{trend.summary}</p>
          {annualPopulation && places.length <= 4 && <AnnualPopulation places={places} series={series} {...annualPopulation} />}
          {measure.key === "population" && <p>{countyBoundaryNote}</p>}
          {trend.hasMargin && <p>These changes use survey estimates and carry sampling uncertainty.</p>}
          {trend.start.some(row => row?.kind === "currency") && <button onClick={() => setTrendAmount(!query.trend?.amount)}>
            {query.trend?.amount ? "Compare percentage changes" : "Compare dollar changes"}
          </button>}
          <button onClick={showLatest}>
            Compare latest {measure.key === "median-gross-rent" ? "rents" : "figures"}
          </button>
        </>
      )}
      {total && <p>{total.text}</p>}
      {percentAnswer && <p>{percentAnswer}</p>}
      {!query.trend && summary && <p>{summary}</p>}
      {annualRent && ready && (comparable && rows.length === 2 && measure.key === "median-gross-rent" ? (
        <p>The difference over 12 months is {formatAtlasValue(highest! - lowest!, "currency")} × 12 = <strong>{formatAtlasValue((highest! - lowest!) * 12, "currency")}</strong>, using the two published monthly rents.</p>
      ) : <p>To calculate a yearly rent difference, choose two counties with monthly rents for the same period.</p>)}
      {query.sort && ready && <p>{canOrder
        ? (trend ? "Changes sorted" : "Sorted") + (query.sort === "low" ? " from lowest to highest." : " from highest to lowest.")
        : "A full ordering needs comparable figures for every selected place."}</p>}
      {canOrder && <div className="fetch-actions">
        {retryRanking && <button onClick={retryRanking}>Use updated ranking</button>}
        {comparable && !annualRent && rows.length === 2 && measure.key === "median-gross-rent" && <button onClick={showAnnualRent}>Show yearly rent difference</button>}
        <button aria-pressed={query.sort === "low"} onClick={() => setOrder("low")}>{trend ? "Lowest change first" : "Lowest first"}</button>
        <button aria-pressed={query.sort === "high"} onClick={() => setOrder("high")}>{trend ? "Highest change first" : "Highest first"}</button>
      </div>}
      {comparableYear && comparableYear !== year && (
        <button onClick={() => setYear(comparableYear)}>Compare all places in {comparableYear}</button>
      )}
      {failed && (
        <button
          onClick={() => {
            for (const [id, value] of cache.current) if (value === null) cache.current.delete(id);
            setLoaded((current) => Object.fromEntries(Object.entries(current).filter(([, v]) => v !== null)));
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </button>
      )}
      {displayed.map(({place: c, series: record, row, line, value, hasFigure, loading}) => {
        const atExtreme = (limit?: number) => canOrder && value !== undefined && limit !== undefined &&
          (trend ? Math.abs(value - limit) < 1e-8 : value === limit);
        const countyHistory = measure.key === "population" && "fips" in c;
        const gdpArchive = archiveGDP && "fips" in c;
        const path = gdpArchive ? gdpHistoryPath(c, periods.at(-1)) : countyHistory ? countyPopulationPath(c, Number(periods.at(-1))) : comparisonPath(c, measure);
        const history = !gdpArchive && "fips" in c && "series" in measure && periods.length
          ? new URLSearchParams({ series: measure.series, years: periods.join(",") }).toString() : "";
        return (
          <section key={placeKey(c)} aria-label={label(c)}>
            <h4>{label(c)}</h4>
            <p>
              {line || (row ? (
                <>
                  {trend && !trend.to && row.value !== undefined && "Latest published figure · "}
                  <strong>{total && row.countyGDP && row.value !== undefined ? currentDollars.format(row.value) : row.text}</strong>
                  {row.period && " · " + row.period}
                </>
              ) : (
                "Checking the published figures…"
              ))}
            </p>
            {annualPopulation && places.length > 4 && <AnnualPopulation places={[c]} series={[record]} {...annualPopulation} expandable />}
            {(topic === "margin" || topic === "reliability") && row?.value !== undefined && row.kind && row.margin !== undefined && (
              <p>Range using the published margin: {formatAtlasValue(row.value - row.margin, row.kind, row.unit)} to {formatAtlasValue(row.value + row.margin, row.kind, row.unit)}.</p>
            )}
            {row?.note && <p>{row.note}</p>}
            {row?.source && (
              <p>
                {row.url && /^https?:\/\//i.test(row.url) ? (
                  <a href={row.url} target="_blank" rel="noreferrer">
                    {row.source}
                  </a>
                ) : (
                  row.source
                )}
              </p>
            )}
            <Link
              data-fetch-result={label(c)}
              data-fetch-low={atExtreme(lowest) || undefined}
              data-fetch-high={atExtreme(highest) || undefined}
              data-fetch-winner={(trend ? trend.ranking?.leaders.includes(c) : atExtreme(query.rank === "low" ? lowest : highest)) || undefined}
              data-fetch-fastest={trend?.ranking?.fastest.includes(c) || undefined}
              data-fetch-available={hasFigure || undefined}
              data-fetch-loading={loading || undefined}
              data-fetch-target={
                hasFigure && "fips" in c
                  ? gdpArchive ? gdpHistoryId : countyHistory ? populationHistoryId : "domain" in measure
                    ? "atlas-" + measure.key
                    : "econ-" + measure.series + (history ? "-years" : "")
                  : undefined
              }
              to={history ? path + "?" + history : path}
              onClick={onNavigate}
            >
              Open {"fips" in c ? c.displayName + " data" : "the " + c.name + " edition"}
            </Link>
          </section>
        );
      })}
      {!regional && !query.trend && !!years.length && (
        <details className="fetch-comparison-editor"><summary>Change reporting year</summary>
        <label>
          Year
          <select value={year || ""} onChange={(e) => setYear(e.target.value || undefined)}>
            <option value="">Latest available</option>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label></details>
      )}
    </section>
  );
}

export function FetchCountyComparison({
  regional,
  query,
  choices,
  chooseResult,
  topic,
  reportCommonYear,
  percentGap,
  annualRent,
  showAnnualRent,
  retryRanking,
  update,
  onNavigate,
  finish,
}: {
  query: CountyComparison;
  choices?: ResultChoices;
  chooseResult: (place: ComparisonPlace) => void;
  regional?: boolean;
  topic?: FigureTopic;
  percentGap?: "higher" | "lower";
  annualRent?: boolean;
  showAnnualRent: () => void;
  retryRanking?: () => void;
  reportCommonYear: (query: CountyComparison, year?: string) => void;
  update: (q: CountyComparison) => void;
  onNavigate: () => void;
  finish: (outcome: FetchOutcome) => void;
}) {
  const places = useMemo(
    () => [
      ...new Set(
        query.slots.flatMap((s) => {
          const place = s.county || s.statewide;
          return place ? [place] : [];
        }),
      ),
    ],
    [query.slots],
  );
  const archiveGDP = ["gdp", "real-gdp"].includes(query.measure?.key || "") &&
    [query.year, query.trend?.from, query.trend?.to].some(archivedGDPYear);
  const selected = useMemo(() => new Set(places.map(placeKey)), [places]);
  const unresolved = query.slots.some((s) => !s.county && !s.statewide);
  const [editing, setEditing] = useState<CountySlot>();
  const editField = useRef<HTMLSelectElement>(null);
  const firstChoice = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (choices) firstChoice.current?.focus();
  }, [choices]);
  useEffect(() => {
    if (editing) editField.current?.focus();
  }, [editing]);
  const mixed = query.slots.some((s) => s.statewide);
  const referenceState = query.slots[0]?.state;
  function change(i: number, slot: CountySlot) {
    update({ ...query, slots: query.slots.map((s, index) => (i === index ? slot : s)) });
  }
  function chooseMeasure(measure?: Measure) {
    update({ ...query, measure, totalGDP: query.totalGDP && ["gdp", "real-gdp"].includes(measure?.key || ""), criteria: undefined, alternative: undefined, guidance: undefined });
  }
  return (
    <section className="fetch-answer fetch-comparison">
      <h3>{mixed ? "Compare states and counties" : "Compare counties"}</h3>
      {query.guidance && <p>{query.guidance}</p>}
      {choices && <div role="group" aria-label="Choose a comparison result">
        {choices.savedLinks && <p>These choices come from your saved comparison.</p>}
        <p>{choices.reason === "tie" ? "These places tie." : "That name matches several results."} {choices.places.map(label).join(", ")}.</p>
        <p>Choose a place below, or reply with its name, state or number.</p>
        <div className="fetch-actions">{choices.places.map((place, index) =>
          <button key={placeKey(place)} ref={index === 0 ? firstChoice : undefined} onClick={() => chooseResult(place)}>
            {index + 1}. {label(place)}
          </button>
        )}</div>
      </div>}
      {query.alternative && <button onClick={() => chooseMeasure(query.alternative)}>Compare {query.alternative.label}</button>}
      {unresolved && (
        <p>For each missing place, type its name and state.</p>
      )}
      {query.criteria && !unresolved && places.length >= 2 && (
        <>
          {!regional && <details className="fetch-comparison-editor"><summary>Change comparison year</summary><label>
            Comparison year{" "}
            <input
              type="number"
              placeholder="Latest"
              min="1900"
              max="2099"
              defaultValue={query.year || ""}
              key={query.year || "latest"}
              onBlur={(e) => {
                const year = e.target.value;
                if ((!year || /^(?:19|20)\d{2}$/.test(year)) && year !== (query.year || ""))
                  update({ ...query, year: year || undefined });
              }}
            />
          </label></details>}
          <FetchCompoundFigures showSources={topic === "sources"} places={places} query={query} onNavigate={onNavigate} finish={finish} />
        </>
      )}
      {query.criteria && places.length === 1 && (
        <div>
          <p>{label(places[0])} is your reference. Choose another place below.</p>
          {referenceState && (
            <button
              onClick={() =>
                update({
                  ...query,
                  slots: [
                    ...query.slots,
                    ...getCountiesForState(referenceState.slug)
                      .filter((county) => !selected.has(county.fips))
                      .map((county) => ({ county, state: referenceState })),
                  ],
                })
              }
            >
              Compare all counties in {referenceState.name}
            </button>
          )}
        </div>
      )}
      {!choices && query.measure?.key === "gdp" && !query.totalGDP && !query.criteria && !query.trend && !unresolved && !mixed && places.length >= 2 &&
        <button onClick={() => update({ ...query, totalGDP: true })}>Show combined GDP</button>}
      {!choices?.savedLinks && !query.criteria && query.measure && places.length > 0 && (
        <CountyFigures
          regional={regional}
          key={query.measure.key + archiveGDP}
          archiveGDP={archiveGDP}
          topic={topic}
          percentGap={percentGap}
          annualRent={annualRent}
          showAnnualRent={showAnnualRent}
          retryRanking={retryRanking}
          reportCommonYear={reportCommonYear}
          places={places}
          measure={query.measure}
          query={query}
          setTrendAmount={amount => update({ ...query, trend: { ...query.trend, amount }, guidance: undefined })}
          showLatest={() => update({ ...query, year: undefined, trend: undefined })}
          setOrder={sort => update({ ...query, sort, rank: sort, guidance: undefined })}
          setYear={(year) => update({ ...query, year })}
          onNavigate={onNavigate}
          finish={finish}
        />
      )}
      {!query.measure && !query.guidance && !unresolved && places.length > 0 && <FetchComparisonOverview places={places} year={query.year} />}
      {query.slots.filter(slot => !slot.county && !slot.statewide && (slot.name || slot.candidates?.length)).slice(0, 1).map((slot, i) =>
        <p key={i}>{slot.name ? "Which place did you mean by “" + slot.name + "”?" : "Which county did you mean?"} {slot.candidates?.slice(0, 4).map(label).join(" or ")}{slot.candidates?.length ? "?" : ""}</p>)}
      {!regional && <details className="fetch-comparison-editor">
      <summary>Edit comparison</summary>
      <div className="fetch-state-pickers" aria-live="off">
        {query.slots.map((s, i) =>
          editing !== s && (s.county || s.statewide) ? (
            <button key={i} aria-label={"Change place " + (i + 1) + " · " + label((s.county || s.statewide)!)}
              onClick={() => setEditing(s)}>
              Edit {label((s.county || s.statewide)!)}
            </button>
          ) : (
            <div key={i}>
              <label>
                State {i + 1}
                <select
                  ref={editing === s ? editField : undefined}
                  value={s.state?.slug || ""}
                  onChange={(e) => change(i, { state: getStateBySlug(e.target.value) })}
                >
                  <option value="">Choose state</option>
                  {states.map((state) => (
                    <option key={state.slug} value={state.slug}>
                      {state.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                County {i + 1}
                <select
                  disabled={!s.state && !s.candidates?.length}
                  value={s.statewide ? "statewide" : s.county?.fips || ""}
                  onChange={(e) => {
                    if (e.target.value === "statewide") {
                      change(i, { state: s.state, statewide: s.state });
                      return;
                    }
                    const options = s.candidates || getCountiesForState(s.state?.slug);
                    const c = options.find((c) => c.fips === e.target.value);
                    change(i, {
                      state: c?.state || s.state,
                      county: c,
                      candidates: s.state ? s.candidates : undefined,
                    });
                  }}
                >
                  <option value="">{s.candidates?.length ? "Which county?" : "Choose county"}</option>
                  {s.state && !s.candidates && (
                    <option value="statewide" disabled={!s.statewide && selected.has(s.state.slug)}>
                      Entire state of {s.state.name}
                    </option>
                  )}
                  {(s.candidates || getCountiesForState(s.state?.slug)).map((c) => (
                    <option key={c.fips} value={c.fips} disabled={s.county !== c && selected.has(c.fips)}>
                      {s.candidates ? label(c) : c.displayName}
                    </option>
                  ))}
                </select>
              </label>
              {editing === s && <button onClick={() => setEditing(undefined)}>Done editing</button>}
              {query.slots.length > (query.totalGDP ? 1 : 2) && (
                <button
                  aria-label={"Remove place " + (i + 1)}
                  onClick={() => {
                    setEditing(undefined);
                    update({ ...query, slots: query.slots.filter((_, index) => index !== i) });
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          ),
        )}
      </div>
      <button
        onClick={() => update({ ...query, slots: [...query.slots, { state: query.slots.at(-1)?.state }] })}
      >
        Add another place
      </button>
      <label>
        Measure
        <select
          value={query.measure?.key || ""}
          onChange={(e) => chooseMeasure(countyMeasures.find(m => m.key === e.target.value))}
        >
          <option value="" disabled>
            Choose a measure
          </option>
          {countyMeasures.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>
      </label>
      </details>}
      {!query.totalGDP && !unresolved && places.length < 2 && <p>Choose two different places.</p>}
    </section>
  );
}
