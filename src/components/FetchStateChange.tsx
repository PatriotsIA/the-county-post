import { Link } from "react-router-dom";
import type { Comparison } from "../lib/fetch-state-comparison";
import { stateGDP, type useStatistics } from "../lib/fetch-statistics-snapshot";
import { populationSource, stateData } from "../lib/fetch-state-data";

const signed = new Intl.NumberFormat("en-US", {signDisplay: "exceptZero", maximumFractionDigits: 2});

const dollars = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD", maximumFractionDigits: 0});
const signedDollars = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD", maximumFractionDigits: 0, signDisplay: "exceptZero"});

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
  const rows = query.places.map(state => {
    const population = stateData[state.name]?.population;
    const value = (year: number) => economic ? stateGDP(data!, state, year, perCapita) : population?.[year];
    const start = value(from), end = value(to);
    const change = start != null && end != null ? end - start : undefined;
    const percent = change !== undefined && start !== undefined && start > 0 ? change / start * 100 : undefined;
    return {state, start, end, change, percent, value: byPercent ? percent : change};
  });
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
  const formatValue = (value?: number) => value === undefined ? "Unavailable" : economic ? dollars.format(value) : value.toLocaleString("en-US");
  const magnitude = (value: number) => byPercent ? Math.abs(value).toLocaleString("en-US", {maximumFractionDigits: 2}) + "%"
    : formatValue(Math.abs(value)) + (economic ? (perCapita ? " per resident" : "") : " residents");
  const names = new Intl.ListFormat("en-US").format(leaders.map(row => row.state.name));
  const series = economic ? label : "population";
  const available = economic ? data!.years : [2020, 2025];
  let summary: string;
  if (!complete) summary = "A growth ranking needs " + series + " figures for every selected state at both ends of the period. The available estimates cover " + available[0] + " through " + available.at(-1) + ".";
  else if (economic && rows.length === 1) {
    const row = rows[0];
    summary = label + " in " + row.state.name + (row.value === 0 ? " was unchanged." : (row.value! > 0 ? " increased by " : " decreased by ") + magnitude(row.value!) + ".");
  } else if (!leaders.length) summary = "None of the selected states " + (economic ? "recorded a " + (decline ? "decrease" : "gain") + " in " + label
    : (decline ? "lost" : "gained") + " residents") + " during this period.";
  else summary = names + (leaders.length > 1 ? " tied for the largest " : " had the largest ") + (byPercent ? "percentage " : "") +
      (decline ? "decrease" : "increase") + " (" + magnitude(winner) + ").";
  const table = <dl>{rows.map(row => <div key={row.state.slug}>
    <dt><Link to={"/" + row.state.slug} onClick={onNavigate} data-fetch-result={row.state.name}
      data-fetch-available={row.value !== undefined || undefined}
      data-fetch-high={complete && row.value === high || undefined} data-fetch-low={complete && row.value === low || undefined}
      data-fetch-fastest={complete && fastest !== undefined && fastest > 0 && row.percent === fastest || undefined}
      data-fetch-winner={leaders.includes(row) || undefined}>{row.state.name}</Link></dt>
    <dd>{row.value === undefined ? "Unavailable" : byPercent ? signed.format(row.value) + "%" : economic ? signedDollars.format(row.value) : signed.format(row.value) + " residents"}<br />
      <small>{from} · {formatValue(row.start)} → {to} · {formatValue(row.end)}</small>
    </dd>
  </div>)}</dl>;
  return <section className="fetch-measure" aria-label={label + " change ranking"}>
    <h4>{label} change, {from}–{to}</h4>
    <p>{summary}</p>
    <p>{economic ? (perCapita ? "GDP per capita uses current-dollar GDP and the July population estimate for each year." : "GDP is measured in current dollars.") : byPercent ? "Percentage change uses each state’s starting population." : "Resident counts show the net change between the two July estimates."}</p>
    {rows.length > 8 ? <details open={query.sort ? true : undefined}><summary>Changes for all {rows.length} {rows.some(row => row.state.abbr === "DC") ? "editions" : "states"}</summary>{table}</details> : table}
    {economic && byPercent && <p>Percentage change covers the full period and uses {label} in {from} as the baseline.</p>}
    {economic && <a href={data!.bea} target="_blank" rel="noreferrer">BEA GDP · {data!.beaRelease}</a>}
    {economic && perCapita && " · "}
    {(!economic || perCapita) && <a href={perCapita ? data!.census : populationSource} target="_blank" rel="noreferrer">Census population estimates · Vintage 2025</a>}
  </section>;
}
