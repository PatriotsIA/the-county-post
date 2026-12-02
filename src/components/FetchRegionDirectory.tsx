import { Fragment, useState } from "react";
import type { CountySite } from "../data/counties";
import type { FetchRegion } from "../lib/fetch-regions";

function CountyEditionLinks({members, open}: {members: CountySite[]; open: (c: CountySite) => void}) {
  return <p>{members.map((c, i) => <Fragment key={c.fips}>{i > 0 && " · "}<a href={"/" + c.state.slug + "/" + c.slug}
    onClick={event => {
      if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        open(c);
      }
    }}>{c.displayName}, {c.state.abbr}</a></Fragment>)}</p>;
}

export function FetchRegionDirectory({ region, state, onState, onCounty, onCompare, notice, comparing, countyTask }: {
  region: FetchRegion; state?: string; onState: (abbr: string) => void; onCounty: (county: CountySite) => void;
  onCompare: () => void; notice?: string; comparing: boolean; countyTask: boolean;
}) {
  const [limit, setLimit] = useState(30);
  const stateNames = [...new Map(region.counties.map(c => [c.state.abbr, c.state])).values()];
  const members = state ? region.counties.filter(c => c.state.abbr === state) : region.counties;
  return <section>
    <h3>{region.name}</h3>
    <p>{region.counties.length.toLocaleString("en-US")} county {region.counties.length === 1 ? "edition" : "editions"} in this definition. <a href={region.url} target="_blank" rel="noreferrer">{region.source}</a></p>
    {region.note && <p>{region.note}</p>}
    {!!region.missing?.length && <p>The source includes {region.missing.join(", ")}. Connecticut editions use historical county boundaries. <a href="/connecticut">Open the Connecticut edition</a></p>}
    {notice && <p>{notice}</p>}
    {stateNames.length > 1 && <details className="fetch-comparison-editor"><summary>Filter counties by state</summary><label>Show counties in <select value={state || ""} onChange={e => { setLimit(30); onState(e.target.value); }}>
      <option value="">All states</option>
      {stateNames.map(s => <option key={s.abbr} value={s.abbr}>{s.name}</option>)}
    </select></label></details>}
    {state && <p>{members.length} county editions in {state}.</p>}
    {!!members.length && (countyTask || notice
      ? <><p>Type a county name to continue.</p><details className="fetch-comparison-editor"><summary>Browse counties in {region.name}</summary>
        <div className="fetch-actions">{members.slice(0, limit).map(c => <button key={c.fips} onClick={() => onCounty(c)}>{c.displayName}, {c.state.abbr}</button>)}</div>
        {members.length > limit && <button onClick={() => setLimit(n => n + 30)}>Show more counties</button>}
      </details></>
      : <><CountyEditionLinks members={members.slice(0, limit)} open={onCounty} />
        {members.length > limit && <button onClick={() => setLimit(n => n + 30)}>Show more counties ({members.length - limit} remaining)</button>}</>)}
    {comparing && !countyTask && <button onClick={onCompare}>Compare figures for {members.length.toLocaleString("en-US")} counties</button>}
  </section>;
}

export function FetchRegionOverlap({left, right, measureLabel, explore, openCounty}: {
  left: FetchRegion; right: FetchRegion; measureLabel?: string; explore: (r: FetchRegion) => void; openCounty: (c: CountySite) => void;
}) {
  const [selected, setSelected] = useState<number>();
  const [limit, setLimit] = useState(30);
  const a = new Set(left.counties), b = new Set(right.counties);
  const groups = [
    {label: "In both regions", counties: left.counties.filter(c => b.has(c))},
    {label: "Only in " + left.name, counties: left.counties.filter(c => !b.has(c))},
    {label: "Only in " + right.name, counties: right.counties.filter(c => !a.has(c))},
  ];
  const both = groups[0].counties.length;
  const smaller = a.size <= b.size ? left : right;
  const larger = a.size <= b.size ? right : left;
  let summary = both + " county editions appear in both definitions.";
  if (!left.missing?.length && !right.missing?.length) {
    if (both === 0) summary = "These definitions share no counties.";
    else if (both === a.size && a.size === b.size) summary = "These definitions include the same " + both + " county editions.";
    else if (both === smaller.counties.length) summary = "All " + both + " county editions in " + smaller.name + " are also in " + larger.name + ".";
  }
  const shown = selected === undefined ? undefined : groups[selected];
  return <section>
    <h3>{left.name} and {right.name}</h3>
    {measureLabel && <p>Fetch has county records for {measureLabel.toLowerCase()}. A published figure for each whole region is needed for this comparison.
      {measureLabel.toLowerCase().includes("median") && " Averaging the county medians would give a different statistic."}</p>}
    <p>{summary}</p>
    {[left, right].map(r => <p key={r.id}>{r.name} · {r.counties.length} county editions. <a href={r.url} target="_blank" rel="noreferrer">{r.source}</a></p>)}
    {(left.missing?.length || right.missing?.length) ? <p>The overlap covers matching county editions. The Census lists some Connecticut boundaries as planning regions.</p> : null}
    <div className="fetch-actions">
      {groups.map((g, i) => <button key={g.label} disabled={!g.counties.length} aria-pressed={selected === i} onClick={() => {setSelected(i); setLimit(30);}}>{g.label} ({g.counties.length})</button>)}
    </div>
    {shown && <section><h4>{shown.label}</h4><div className="fetch-actions">
      <CountyEditionLinks members={shown.counties.slice(0, limit)} open={openCounty} />
      {shown.counties.length > limit && <button onClick={() => setLimit(limit + 30)}>Show more counties</button>}
    </div></section>}
    <div className="fetch-actions">{[left, right].map(r => <button key={r.id} onClick={() => explore(r)}>{measureLabel ? "See county figures for " : "Explore "}{r.name}</button>)}</div>
  </section>;
}
