import { FetchStateYearlyDirection } from "./FetchStateYearlyDirection";
import { Link } from "react-router-dom";
import type { Comparison } from "../lib/fetch-state-comparison";
import { stateGDP, type useStatistics } from "../lib/fetch-statistics-snapshot";
import { StatePopulationSources } from "./StatePopulationSources";
import { populationCoverage, populationYears, stateData } from "../lib/fetch-state-data";

const list = new Intl.ListFormat("en-US");
const signed = new Intl.NumberFormat("en-US", {signDisplay: "exceptZero", maximumFractionDigits: 2});

const dollars = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD", maximumFractionDigits: 0});
const signedDollars = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD", maximumFractionDigits: 0, signDisplay: "exceptZero"});

function difference(start: number | undefined, end: number | undefined, intervals: number) {
  if (start === undefined || end === undefined) return {};
  const amount = (end - start) / intervals;
  const percent = start <= 0 || end < 0 ? undefined : intervals === 1 ? (end - start) / start * 100
    : (Math.pow(end / start, 1 / intervals) - 1) * 100;
  return {amount, percent};
}

// A missing interval can change the winning year. A complete run without a
// gain (or loss) ranks at zero and is described explicitly in the answer.
function largestChange(values: (number | undefined)[], span: number, decline: boolean) {
  if (values.length !== span) return;
  let best = 0;
  for (const value of values) {
    if (value === undefined) return;
    best = decline ? Math.min(best, value) : Math.max(best, value);
  }
  return best;
}

export function FetchStateChange({query, snapshot, onNavigate}: {query: Comparison; snapshot: ReturnType<typeof useStatistics>; onNavigate: () => void}) {
  const metric = query.metrics[0];
  const economic = metric === "gdp" || metric === "gdpPerCapita";
  const perCapita = metric === "gdpPerCapita";
  const label = economic ? (perCapita ? "GDP per capita" : "GDP") : "Population";
  const data = snapshot.data;
  if (economic && !data) return <p>{snapshot.failed
    ? <>Fetch couldn’t load the GDP figures. <button onClick={snapshot.retry}>Try again</button></> : "Loading GDP figures…"}</p>;
  const [from, to] = query.years;
  if (query.years.length !== 2 || from >= to) return <p>Choose two different years for the change, for example “from 2020 to 2025.”</p>;
  const byPercent = query.changeUnit === "percent";
  const decline = query.rank === "low";
  const average = query.changeBasis === "annual";
  const peak = query.changeBasis === "peak";
  const yearly = query.changeBasis === "yearly";
  const directionCheck = query.changeBasis === "everyYear" || query.changeBasis === "anyYear";
  const span = to - from;
  const available = economic ? data!.years : [populationYears.at(-1)!, populationYears[0]];
  const firstStep = Math.max(from + 1, available[0]);
  const lastStep = Math.min(to, available.at(-1)!);
  const steps = yearly || peak || directionCheck ? Array.from({length: Math.max(0, lastStep - firstStep + 1)}, (_, i) => firstStep + i) : [];
  const rows = query.places.map(state => {
    const population = stateData[state.name]?.population;
    const value = (year: number) => economic ? stateGDP(data!, state, year, perCapita) : population?.[year];
    const start = value(from), end = value(to);
    const {amount, percent} = difference(start, end, average ? span : 1);
    const annualFigures = steps.map(year => {
      const level = value(year);
      const delta = difference(value(year - 1), level, 1);
      return {year, level, amount: delta.amount, percent: delta.percent, change: byPercent ? delta.percent : delta.amount};
    });
    const change = peak ? largestChange(annualFigures.map(entry => entry.change), span, decline) : byPercent ? percent : amount;
    const peakPeriods = peak && change ? annualFigures.filter(entry => entry.change === change)
      .map(entry => (entry.year - 1) + "–" + entry.year) : [];
    return {state, start, end, percent: peak ? largestChange(annualFigures.map(entry => entry.percent), span, false) : percent,
      value: change, annualFigures, periods: list.format(peakPeriods)};
  });
  const sources = <>
    {economic && <a href={data!.bea} target="_blank" rel="noreferrer">BEA GDP · {data!.beaRelease}</a>}
    {economic && perCapita && " · "}
    {!economic && <StatePopulationSources from={from} to={to} />}
    {perCapita && <a href={data!.census} target="_blank" rel="noreferrer">Census population estimates · Vintage 2025</a>}
  </>;
  if (directionCheck) return <section className="fetch-measure" aria-label={label + " yearly direction"}>
    <FetchStateYearlyDirection rows={rows} from={from} to={to} label={economic ? label : "population"} decline={decline}
      every={query.changeBasis === "everyYear"} sort={query.sort} onNavigate={onNavigate} />
    <p>{economic ? (perCapita ? "GDP per capita uses current-dollar GDP and each year’s July population estimate." : "GDP is measured in current dollars.") : "Population figures are July 1 estimates."}</p>
    {sources}
  </section>;
  const values = rows.flatMap(row => row.value ?? []);
  const complete = rows.length > 0 && values.length === rows.length;
  const high = Math.max(...values), low = Math.min(...values);
  const rates = rows.flatMap(row => row.percent ?? []);
  const fastest = rates.length === rows.length ? Math.max(...rates) : undefined;
  const winner = decline ? low : high;
  const leaders = complete && (decline ? winner < 0 : winner > 0) ? rows.filter(row => row.value === winner) : [];
  const ascending = query.sort ? query.sort === "low" : decline;
  rows.sort((a, b) => a.value === undefined ? Number(b.value !== undefined) : b.value === undefined ? -1 :
    ascending ? a.value - b.value : b.value - a.value);
  const formatValue = (value?: number) => value === undefined ? "Unavailable" : economic ? dollars.format(value) : value.toLocaleString("en-US", {maximumFractionDigits: 2});
  const formatChange = (value?: number) => value === undefined ? "Unavailable" : byPercent ? signed.format(value) + "%" :
    economic ? signedDollars.format(value) : signed.format(value) + " residents";
  const magnitude = (value: number) => byPercent ? Math.abs(value).toLocaleString("en-US", {maximumFractionDigits: 2}) + "%"
    : formatValue(Math.abs(value)) + (economic ? (perCapita ? " per resident" : "") : " residents");
  const names = list.format(leaders.map(row => row.state.name));
  const series = economic ? label : "population";
  const perYear = average ? " per year" : "";
  const direction = decline ? "decline" : "increase";
  const peakLabel = "Largest one-year " + direction;
  const coverage = economic ? "The available estimates cover " + available[0] + " through " + available.at(-1) + "." : populationCoverage;
  let summary: string;
  if (peak && !complete) summary = "A yearly ranking needs a comparable change for every year in " + from + "–" + to + ". " + coverage;
  else if (peak && !leaders.length) summary = (rows.length === 1 ? rows[0].state.name : "None of the selected states") + (rows.length === 1 ? " recorded no " : " recorded a ") + "yearly " + direction + " in " + label + " during this period.";
  else if (peak) summary = leaders.map(row => row.state.name + " (" + row.periods + ")").join(", ") + " had the largest one-year " + direction + " in " + label + ", " + magnitude(winner) + ".";
  else if (!complete && byPercent && rows.some(row => row.start === 0)) summary = "Percentage growth is unavailable from a zero starting value. Ask for the change in " + (economic ? "dollars." : "residents.");
  else if (!complete) summary = "A growth ranking needs " + series + " figures for every selected state at both ends of the period. " + coverage;
  else if ((economic || average || yearly) && rows.length === 1) {
    const row = rows[0];
    summary = label + " in " + row.state.name + (row.value === 0 ? " was unchanged." : (row.value! > 0 ? " increased by " : " decreased by ") + magnitude(row.value!) + perYear + ".");
  } else if (!leaders.length) summary = "None of the selected states " + (economic ? "recorded a " + (decline ? "decrease" : "gain") + " in " + label
    : (decline ? "lost" : "gained") + " residents") + " during this period.";
  else summary = names + (leaders.length > 1 ? " tied for the largest " : " had the largest ") + (byPercent ? "percentage " : "") +
      (decline ? "decrease" : "increase") + " (" + magnitude(winner) + perYear + ").";
  const table = <dl>{rows.map(row => <div key={row.state.slug}>
    <dt><Link to={"/" + row.state.slug} onClick={onNavigate} data-fetch-result={row.state.name}
      data-fetch-available={row.value !== undefined || undefined}
      data-fetch-high={complete && row.value === high || undefined} data-fetch-low={complete && row.value === low || undefined}
      data-fetch-fastest={complete && fastest !== undefined && fastest > 0 && row.percent === fastest || undefined}
      data-fetch-winner={leaders.includes(row) || undefined}>{row.state.name}</Link></dt>
    <dd>{peak && row.value === 0 ? "No yearly " + direction : formatChange(row.value)}{row.value !== undefined && perYear}<br />
      {peak ? <small>{row.periods || (row.value === undefined ? "Incomplete yearly figures" : from + "–" + to)}</small>
        : <small>{from} · {formatValue(row.start)} → {to} · {formatValue(row.end)}</small>}
      {yearly && row.annualFigures.length > 0 && <ul aria-label={row.state.name + " yearly changes"}>
        {row.annualFigures.map(entry => <li key={entry.year}>{entry.year} · {formatValue(entry.level)} · {formatChange(entry.change)}</li>)}
      </ul>}
    </dd>
  </div>)}</dl>;
  return <section className="fetch-measure" aria-label={label + " change ranking"}>
    <h4>{peak ? peakLabel + " in " + label : label + (average ? " average annual change" : " change")}, {from}–{to}</h4>
    <p>{summary}</p>
    <p>{economic ? (perCapita ? "GDP per capita uses current-dollar GDP and the July population estimate for each year." : "GDP is measured in current dollars.") : average || yearly || peak ? "Population figures are July 1 estimates." : byPercent ? "Percentage change uses each state’s starting population." : "Resident counts show the net change between the two July estimates."}</p>
    {complete && span > 1 && !average && !yearly && !peak && <p>Ask “What was that per year?” for an average or “Show me each year” for the yearly figures.</p>}
    {average && <p>{byPercent ? "This is the compound annual growth rate. It gives the steady yearly rate that connects the starting and ending figures."
      : "The average yearly change divides the total change by " + span + (span === 1 ? " year." : " years.")}</p>}
    {peak && <p>{byPercent ? "Percentages use the preceding year’s figure as the baseline." : "Each change compares two consecutive years."} Ask “Show me each year” for the figures.</p>}
    {yearly && <p>Each year shows the published figure and its change from the preceding year. The summary covers the full period. Ask “Which year grew the most?” for the largest one-year increase.</p>}
    {rows.length > 8 ? <details open={yearly || query.sort ? true : undefined}><summary>Changes for all {rows.length} {rows.some(row => row.state.abbr === "DC") ? "editions" : "states"}</summary>{table}</details> : table}
    {economic && byPercent && !average && !peak && <p>{yearly ? "The summary percentage" : "Percentage change"} covers the full period and uses {label} in {from} as the baseline.</p>}
    {sources}
  </section>;
}
