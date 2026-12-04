import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import type { CountySite } from "../data/counties";
import { countyGDPHistory, countyGDPRelease, gdpHistoryId } from "../lib/county-gdp-history";

const dollars = new Intl.NumberFormat("en-US", {style:"currency", currency:"USD", maximumFractionDigits:0});
const display = (v?: number | null) => v == null ? "Unavailable" : dollars.format(v * 1000);

export function CountyGDPHistory({county}: {county: CountySite}) {
  const {hash, search} = useLocation();
  const requested = Number(new URLSearchParams(search).get("gdpYear"));
  const [open, setOpen] = useState(hash === "#" + gdpHistoryId);
  const [data, setData] = useState<Awaited<ReturnType<typeof countyGDPHistory>> | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!open) return;
    let active = true;
    countyGDPHistory(county.fips).then(row => {if (active) setData(row);}, () => {if (active) setFailed(true);});
    return () => {active = false;};
  }, [county.fips, open, attempt]);
  return <section className="card atlas-section" id={gdpHistoryId} aria-label="County GDP history">
    <details open={open} onToggle={e => setOpen(e.currentTarget.open)}>
      <summary>{county.displayName} GDP history · {countyGDPRelease.start}–{countyGDPRelease.end}</summary>
      {open && (failed ? <p>GDP history could not load. <button onClick={() => {setFailed(false); setAttempt(a=>a+1);}}>Try again</button></p>
        : data === null ? <p>Loading GDP history…</p> : !data ? <p>BEA has no separate GDP series for this county identifier.</p> : <>
          <p>Current dollars measure output at each year’s prices. Chained 2017 dollars adjust for inflation.</p>
          {requested >= countyGDPRelease.start && requested <= countyGDPRelease.end && <p><strong>{requested}</strong> · {display(data.nominal[requested-countyGDPRelease.start])} in current dollars · {display(data.real[requested-countyGDPRelease.start])} in chained 2017 dollars.</p>}
          <div className="county-history-scroll"><table className="county-history-table"><thead><tr><th scope="col">Year</th><th scope="col">Current dollars</th><th scope="col">Chained 2017 dollars</th></tr></thead>
            <tbody>{data.nominal.map((value,i) => <tr key={i}><th scope="row">{countyGDPRelease.start+i}</th><td>{display(value)}</td><td>{display(data.real[i])}</td></tr>).reverse()}</tbody>
          </table></div>
        </>)}
      {open && <p><a href={countyGDPRelease.url}>BEA county GDP summary (CAGDP1)</a> · {countyGDPRelease.date}</p>}
    </details>
  </section>;
}
