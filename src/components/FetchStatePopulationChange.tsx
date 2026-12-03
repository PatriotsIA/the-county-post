import { Link } from "react-router-dom";
import type { Comparison } from "../lib/fetch-state-comparison";
import { populationSource, stateData } from "../lib/fetch-state-data";

const signed = new Intl.NumberFormat("en-US", {signDisplay: "exceptZero", maximumFractionDigits: 2});

export function FetchStatePopulationChange({query, onNavigate}: {query: Comparison; onNavigate: () => void}) {
  const [from, to] = query.years;
  if (query.years.length !== 2 || from >= to) return <p>Choose two different years for the population change, for example “from 2020 to 2025.”</p>;
  const byPercent = query.populationChange === "percent";
  const decline = query.rank === "low";
  const rows = query.places.map(state => {
    const population = stateData[state.name]?.population;
    const start = population?.[from], end = population?.[to];
    const change = start != null && end != null ? end - start : undefined;
    const percent = change !== undefined && start > 0 ? change / start * 100 : undefined;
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
  const magnitude = (v: number) => Math.abs(v).toLocaleString("en-US", {maximumFractionDigits: 2}) + (byPercent ? "%" : " residents");
  const names = new Intl.ListFormat("en-US").format(leaders.map(row => row.state.name));
  const summary = !complete ? "A growth ranking needs population figures for every selected state at both ends of the period. The available estimates cover 2020 through 2025."
    : !leaders.length ? "None of the selected states " + (decline ? "lost" : "gained") + " residents during this period."
    : names + (leaders.length > 1 ? " tied for the largest " : " had the largest ") + (byPercent ? "percentage " : "") +
      (decline ? "decrease" : "increase") + " (" + magnitude(winner) + ").";
  const table = <dl>{rows.map(row => <div key={row.state.slug}>
    <dt><Link to={"/" + row.state.slug} onClick={onNavigate} data-fetch-result={row.state.name}
      data-fetch-available={row.value !== undefined || undefined}
      data-fetch-high={complete && row.value === high || undefined} data-fetch-low={complete && row.value === low || undefined}
      data-fetch-fastest={complete && fastest !== undefined && fastest > 0 && row.percent === fastest || undefined}
      data-fetch-winner={leaders.includes(row) || undefined}>{row.state.name}</Link></dt>
    <dd>{row.value === undefined ? "Unavailable" : signed.format(row.value) + (byPercent ? "%" : " residents")}<br />
      <small>{from} · {row.start?.toLocaleString("en-US") ?? "Unavailable"} → {to} · {row.end?.toLocaleString("en-US") ?? "Unavailable"}</small>
    </dd>
  </div>)}</dl>;
  return <section className="fetch-measure" aria-label="Population change ranking">
    <h4>Population change, {from}–{to}</h4>
    <p>{summary}</p>
    <p>{byPercent ? "Percentage change uses each state’s starting population." : "Resident counts show the net change between the two July estimates."}</p>
    {rows.length > 8 ? <details open={query.sort ? true : undefined}><summary>Changes for all {rows.length} {rows.some(row => row.state.abbr === "DC") ? "editions" : "states"}</summary>{table}</details> : table}
    <a href={populationSource} target="_blank" rel="noreferrer">Census population estimates · Vintage 2025</a>
  </section>;
}
