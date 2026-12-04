import { Link } from "react-router-dom";
import type { StateSite } from "../data/states";

type Row = {state: StateSite; annualFigures: {year: number; amount?: number}[]};
const list = new Intl.ListFormat("en-US");

export function FetchStateYearlyDirection({rows, from, to, label, decline, every, sort, onNavigate}: {
  rows: Row[]; from: number; to: number; label: string; decline: boolean; every: boolean;
  sort?: "high" | "low"; onNavigate: () => void;
}) {
  const span = to - from;
  const answers = rows.map(({state, annualFigures}) => {
    const up: number[] = [], down: number[] = [], flat: number[] = [];
    const gaps: string[] = [];
    let next = from + 1;
    for (const {year, amount} of annualFigures) {
      if (amount === undefined) continue;
      if (next < year) gaps.push(next === year - 1 ? String(next) : next + "–" + (year - 1));
      next = year + 1;
      if (amount > 0) up.push(year);
      else if (amount < 0) down.push(year);
      else flat.push(year);
    }
    if (next <= to) gaps.push(next === to ? String(to) : next + "–" + to);
    const known = up.length + down.length + flat.length;
    const matches = (decline ? down : up).length;
    const complete = known === span;
    // One counterexample settles “every”, and one example settles “ever”.
    const verdict = every ? (known > matches ? "No" : complete ? "Yes" : "Unknown")
      : (matches > 0 ? "Yes" : complete ? "No" : "Unknown");
    return {state, up, down, flat, gaps, matches, known, complete, verdict};
  });
  if (sort) {
    answers.sort((a, b) => Number(b.complete) - Number(a.complete) || (sort === "low" ? a.matches - b.matches : b.matches - a.matches));
  }
  const confirmed = answers.filter(a => a.verdict === "Yes").map(a => a.state.name);
  const geography = rows.some(row => row.state.abbr === "DC") ? "editions" : "states";
  const unknown = answers.filter(a => a.verdict === "Unknown").length;
  const table = <dl>{answers.map(({state, up, down, flat, gaps, known, complete, verdict}) =>
    <div key={state.slug}><dt><Link to={"/" + state.slug} onClick={onNavigate} data-fetch-result={state.name}
      data-fetch-available={known > 0 || undefined}>{state.name}</Link></dt>
      <dd><strong>{verdict}</strong>
        {up.length > 0 && <div>Rose in {list.format(up.map(String))}.</div>}
        {down.length > 0 && <div>Fell in {list.format(down.map(String))}.</div>}
        {flat.length > 0 && <div>Stayed the same in {list.format(flat.map(String))}.</div>}
        {!complete && <div>Comparable figures for {known} of {span} yearly changes. Missing comparisons for {list.format(gaps)}.</div>}
      </dd>
    </div>)}</dl>;
  return <>
    <h4>Did {label} {decline ? "fall" : "rise"} {every ? "every year" : "in any year"} from {from} to {to}?</h4>
    {rows.length > 1 && <p>Yes for {confirmed.length} of {rows.length} {geography}.{confirmed.length > 0 && confirmed.length <= 8 && " " + list.format(confirmed) + "."}{unknown > 0 && " Incomplete figures leave " + unknown + " undecided."}</p>}
    {sort && <p>Ordered by the number of years with {decline ? "a decline" : "an increase"}. Incomplete records appear last.</p>}
    {rows.length > 8 ? <details open={sort ? true : undefined}><summary>Results for all {rows.length} {geography}</summary>{table}</details> : table}
    <p>Each year is compared with the year before it. Ask “Show me each year” for the figures.</p>
  </>;
}
