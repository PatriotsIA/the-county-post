import { FetchStateChange } from "./FetchStateChange";
import { percentGapAnswer } from "../lib/fetch-comparison-followup";
import { FetchComparisonOverview } from "./FetchRegionStatistics";
import type { FigureTopic } from "../lib/fetch-figure-help";
import { useState } from "react";
import { Link } from "react-router-dom";
import { statewideCrime } from "../lib/county-crime";
import { stateGDP, useStatistics } from "../lib/fetch-statistics-snapshot";
import { StatePopulationSources } from "./StatePopulationSources";
import { stateData, populationCoverage, populationHistoryPath, populationYears } from "../lib/fetch-state-data";
import { states } from "../data/states";
import { getCountiesForState } from "../data/counties";
import { isSingleStateAnswer, oneStateFigure, stateMeasures, type Comparison, type StateMeasure } from "../lib/fetch-state-comparison";

const number = new Intl.NumberFormat("en-US");
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function FetchStateComparison({
  query,
  topic,
  percentGap,
  update,
  onNavigate,
}: {
  query: Comparison;
  topic?: FigureTopic;
  percentGap?: "higher" | "lower";
  update: (next: Comparison) => void;
  onNavigate: () => void;
}) {
  const { places, metrics, years } = query;
  const snapshot = useStatistics(metrics.includes("gdp") || metrics.includes("gdpPerCapita"));
  const single = isSingleStateAnswer(query);
  const comparable = oneStateFigure(query);
  const large = places.length > 8;
  const [editorOpen, setEditorOpen] = useState(false);
  const showSources = topic === "sources";
  const slots = Math.min(states.length, Math.max(2, places.length + 1));
  return (
    <section className="fetch-answer fetch-comparison">
      <h3>{single ? places[0].name : "Compare states"}</h3>
      {query.guidance && <p>{query.guidance}</p>}
      {!metrics.length && places.length > 0 && !query.guidance && <FetchComparisonOverview places={places} year={years[0]?.toString()} />}
      {(!places.length) && <p>Type the states and what you want to compare, for example “Compare rent in Texas and Oklahoma.”</p>}
      {places.length > 0 && query.changeUnit && !showSources && <FetchStateChange query={query} snapshot={snapshot} onNavigate={onNavigate} />}
      {places.length > 0 && (!query.changeUnit || showSources) &&
        stateMeasures
          .filter((m) => metrics.includes(m.key))
          .map((m) => {
            const gdp = m.key === "gdp" || m.key === "gdpPerCapita";
            const crime = m.key === "violentCrime" || m.key === "propertyCrime";
            const crimeSource = crime ? statewideCrime(places[0].abbr).source : undefined;
            if (gdp && !snapshot.data) return <p key={m.key}>{snapshot.failed ?
              <>Fetch couldn’t load the GDP figures. <button onClick={snapshot.retry}>Try again</button></> : "Loading GDP figures…"}</p>;
            const currency = gdp || ["rent", "income", "perCapita", "homeValue"].includes(m.key);
            const format = (v: number) => (currency ? money.format(v) : number.format(v));
            const latest = gdp ? snapshot.data!.years.at(-1)! : 2025;
            const periods = m.key === "population" || gdp || crime ? (years.length ? years : [latest]) : [0];
            return periods.map((year) => {
              const values = places.map((state) => {
                const row = stateData[state.name];
                if (m.key === "population") return { value: row?.population[year], margin: undefined };
                if (m.key === "gdp" || m.key === "gdpPerCapita") {
                  const value = stateGDP(snapshot.data!, state, year, m.key === "gdpPerCapita");
                  return {value, margin: undefined};
                }
                if (m.key === "violentCrime" || m.key === "propertyCrime") {
                  const rates = statewideCrime(state.abbr);
                  return {value: year === 2025 ? rates[m.key === "violentCrime" ? "violent" : "property"] : undefined, margin: undefined};
                }
                if (m.key === "counties")
                  return {
                    value: years.length ? undefined : getCountiesForState(state.slug).length,
                    margin: undefined,
                  };
                const pair =
                  !years.length || years.every((y) => y === 2024) || query.surveyPeriod
                    ? row?.[m.key]
                    : undefined;
                return { value: pair?.[0], margin: pair?.[1] };
              });
              const period =
                gdp ? `${year} · current dollars` + (m.key === "gdpPerCapita" ? " per resident, using the July population estimate" : "")
                : crime ? `${year} · offenses per 100,000 reporting population`
                : m.key === "population"
                  ? `July 1, ${year}`
                  : m.key === "counties"
                    ? "Current site directory"
                    : "2020–2024 survey estimate";
              let citation: {url: string; name: string} | undefined;
              if (gdp) citation = {url: snapshot.data!.bea, name: "BEA GDP · " + snapshot.data!.beaRelease};
              else if (crimeSource) citation = crimeSource;
              else if ("table" in m) citation = {url: "https://data.census.gov/table/ACSDT5Y2024." + m.table, name: "Census survey table " + m.table};
              else if (m.key === "counties") citation = {url: "/states", name: "County Post directory"};
              const source = <>
                {citation ? <a href={citation.url} target="_blank" rel="noreferrer">{citation.name}</a> : <StatePopulationSources from={year} />}
                {m.key === "gdpPerCapita" && <> · <a href={snapshot.data!.census} target="_blank" rel="noreferrer">Census population estimates</a></>}
              </>;
              if (showSources) return (
                <section key={m.key + year} className="fetch-measure" data-fetch-year={year || undefined} aria-label={"Sources for " + m.label}>
                  <h4>{m.label}</h4>
                  <p>{source}</p>
                  <p>{period} · {places.map(place => place.name).join(", ")}</p>
                  {values.some(v => v.value === undefined) && <p>Figures are unavailable for the requested period for at least one state.</p>}
                </section>
              );
              const figures = values.flatMap(row => row.value ?? []);
              const complete = figures.length === places.length;
              const high = complete ? Math.max(...figures) : undefined;
              const low = complete ? Math.min(...figures) : undefined;
              const display = places.map((state, i) => ({state, ...values[i]}));
              if (comparable && query.sort) display.sort((a, b) => {
                if (a.value === undefined) return b.value === undefined ? 0 : 1;
                if (b.value === undefined) return -1;
                return query.sort === "low" ? a.value - b.value : b.value - a.value;
              });
              const rows = <dl>{display.map(({state, value, margin}) => (
                <div key={state.slug}>
                  <dt>{(large || comparable) ? <Link to={"/" + state.slug} onClick={onNavigate}
                    aria-label={large ? state.name : "Open the " + state.name + " edition"}
                    data-fetch-result={comparable ? state.name : undefined}
                    data-fetch-available={comparable && value !== undefined || undefined}
                    data-fetch-low={comparable && complete && value === low || undefined}
                    data-fetch-high={comparable && complete && value === high || undefined}
                    data-fetch-winner={comparable && complete && value === (query.rank === "low" ? low : high) || undefined}>
                    {state.name}</Link> : state.name}</dt>
                  <dd>
                    {value === undefined ? "Unavailable" : format(value)}
                    {margin !== undefined && <small> ±{format(margin)}</small>}
                    {(topic === "margin" || topic === "reliability") && value !== undefined && margin !== undefined &&
                      <small>Range using the published margin: {format(value - margin)} to {format(value + margin)}.</small>}
                  </dd>
                </div>
              ))}</dl>;
              const [a, b] = values.map((v) => v.value);
              return (
                <section key={m.key + year} className="fetch-measure" data-fetch-year={year || undefined}>
                  <h4>{m.label}</h4>
                  <p>{period}</p>
                  {percentGap && comparable && places.length === 2 && <p>{a === undefined || b === undefined
                    ? "A percentage difference needs a published figure for both states for the same period."
                    : percentGapAnswer(percentGap, {name: places[0].name, value: a, text: format(a)}, {name: places[1].name, value: b, text: format(b)})}</p>}
                  {!large && rows}

                  {values.every((v) => v.value === undefined) ? (
                    <p>
                      No figure for the requested year.{" "}
                      {crime ? "The statewide crime release covers 2025." : gdp ? `The GDP series covers ${snapshot.data!.years[0]} through ${latest}.` : m.key === "population"
                        ? populationCoverage
                        : m.key === "counties"
                          ? "Directory counts cover the current edition."
                          : "This survey covers 2020–2024."}
                    </p>
                  ) : (
                    <>
                      {values.length > 2 &&
                        high !== undefined && low !== undefined &&
                        (() => {
                          const at = (value: number) =>
                            places
                              .filter((_, i) => figures[i] === value)
                              .map((s) => s.name)
                              .join(", ");
                          return (
                            <p>
                              {high === low
                                ? "All selected states have the same figure."
                                : query.rank === "low"
                                  ? `Lowest: ${at(low)} (${format(low)}). Highest: ${at(high)} (${format(high)}).`
                                  : `Highest: ${at(high)} (${format(high)}). Lowest: ${at(low)} (${format(low)}).`}
                            </p>
                          );
                        })()}
                      {values.length === 2 && a !== undefined && b !== undefined && (
                        <p>
                          {a === b
                            ? "The published figures are equal."
                            : `${places[(query.rank === "low" ? a < b : a > b) ? 0 : 1].name} has the ${query.rank === "low" ? "lower" : "higher"} figure. The ${m.key === "counties" ? "published counts" : m.key === "gdpPerCapita" ? "unrounded figures" : gdp || crime ? "published figures" : "published estimates"} differ by ${format(Math.abs(a - b))}${m.key === "age" ? " years" : ""}.`}
                        </p>
                      )}
                    </>
                  )}
                  {large && <details open={query.sort ? true : undefined}><summary>Figures for all {places.length} {places.some(s => s.abbr === "DC") ? "editions" : "states"}</summary>{rows}</details>}
                  {source}
                  {single && m.key === "population" && year < 2020 && figures.length > 0 &&
                    <p><Link to={populationHistoryPath(places[0].slug, year)} onClick={onNavigate}>Open {places[0].name} population history</Link></p>}
                  {"table" in m && <small>± shows the survey’s margin of error.</small>}
                </section>
              );
            });
          })}
      {!query.changeUnit && !showSources && metrics.includes("population") &&
        years.length >= 2 &&
        places.length > 0 &&
        years.every((y) => populationYears.includes(y)) && (
          <section className="fetch-measure">
            <h4>
              Population change, {Math.min(...years)}–{Math.max(...years)}
            </h4>
            {places.map((s) => {
              const row = stateData[s.name].population;
              const start = row[Math.min(...years)],
                end = row[Math.max(...years)];
              if (start === undefined || end === undefined) return <p key={s.slug}>{s.name} · Incomplete population figures for this period.</p>;
              const delta = end - start;
              return (
                <p key={s.slug}>
                  {s.name} · {delta >= 0 ? "+" : "−"}
                  {number.format(Math.abs(delta))} ({((100 * delta) / start).toFixed(1)}%)
                </p>
              );
            })}
          </section>
        )}
      {!single && <details className="fetch-comparison-editor" onToggle={event => setEditorOpen(event.currentTarget.open)}>
        <summary>Edit state comparison</summary>
      {(!large || editorOpen) && <>
      <div className="fetch-state-pickers" aria-live="off">
        {Array.from({ length: slots }, (_, i) => (
          <div key={i}>
            {places[i] && (
              <button
                aria-label={`Change place ${i + 1} · ${places[i].name}`}
                onClick={() => document.getElementById("fetch-comparison-state-" + i)?.focus()}
              >
                Change place
              </button>
            )}
            <label>
              {i >= 2 && i === places.length ? "Add a state" : "State " + (i + 1)}
              <select
                id={"fetch-comparison-state-" + i}
                disabled={i > 0 && !places[i - 1]}
                value={places[i]?.slug || ""}
                onChange={(event) => {
                  const state = states.find((s) => s.slug === event.target.value);
                  if (!state) update({ ...query, places: places.filter((_, index) => index !== i) });
                  else {
                    const next = [...places];
                    next[i] = state;
                    update({ ...query, places: next.filter(Boolean) });
                  }
                }}
              >
                <option value="">{places[i] ? "Remove this state" : "Choose a state"}</option>
                {states.map((s) => (
                  <option
                    key={s.slug}
                    value={s.slug}
                    disabled={places.some((p, j) => j !== i && p.slug === s.slug)}
                  >
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ))}
      </div>
      <label>
        Measure
        <select
          value={metrics.length === 1 ? metrics[0] : ""}
          onChange={(event) =>
            update({
              ...query,
              metrics: [event.target.value as StateMeasure],
              changeUnit: undefined, changeBasis: undefined,
              years: [],
              guidance: undefined,
            })
          }
        >
          <option value="" disabled>
            {metrics.length ? "Multiple measures shown" : "Choose a measure"}
          </option>
          {stateMeasures.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>
      </label>
      {metrics.includes("population") && (
        <label>
          Population year
          <select
            value={years.length === 1 ? years[0] : years.length ? "" : 2025}
            onChange={(event) => update({ ...query, changeUnit: undefined, changeBasis: undefined, years: [Number(event.target.value)] })}
          >
            {(years.length > 1 || years.some(y => !populationYears.includes(y))) && (
              <option value={years.length === 1 ? years[0] : ""}>{years.join(", ")}</option>
            )}
            {populationYears.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
      )}
      </>}
      </details>}
      {!large && ((!comparable && !query.changeUnit) || showSources) && places.map((s) => (
        <Link key={s.slug} to={"/" + s.slug} onClick={onNavigate}>
          Open the {s.name} edition
        </Link>
      ))}
    </section>
  );
}
