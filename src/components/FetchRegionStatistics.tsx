import { useEffect, useState } from "react";
import { getCountiesForState } from "../data/counties";
import { states } from "../data/states";
import type { FetchRegion } from "../lib/fetch-regions";
import statisticsUrl from "../data/fetch-region-statistics.json?url";

type Snapshot = {
  years: number[]; census: string; bea: string; beaRelease: string;
  areas: Record<string, { p: number[]; g: (number | null)[] | null }>;
};
let snapshot: Promise<Snapshot> | undefined;
function loadStatistics() {
  return snapshot ??= fetch(statisticsUrl).then(response => {
    if (!response.ok) throw new Error("Regional figures unavailable");
    return response.json() as Promise<Snapshot>;
  }).catch((error: unknown) => { snapshot = undefined; throw error; });
}

const number = new Intl.NumberFormat("en-US");
const percent = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2, style: "percent" });

export function FetchRegionStatistics({ region, state, year }: { region: FetchRegion; state?: string; year?: string }) {
  const [data, setData] = useState<Snapshot>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    loadStatistics().then(value => { if (current) setData(value); }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [attempt]);

  const scope = states.find(s => s.abbr === state);
  const members = region.counties.filter(c => !state || c.state.abbr === state);
  const prefix = scope && getCountiesForState(scope.slug)[0]?.fips.slice(0, 2);
  // Metro definitions retain modern planning-area FIPS even where editions use historical counties.
  const fips = region.statisticFips?.filter(id => !state || id.startsWith(prefix || "--")) ?? members.map(c => c.fips);
  const historicEditions = region.wholeStates && members.some(c => c.state.abbr === "CT");
  const allCounties = fips.length > 0 && members.length === fips.length && members.every(c => c.displayName.endsWith(" County"));
  const areaLabel = historicEditions ? "county editions" : allCounties ? (fips.length === 1 ? "county" : "counties")
    : region.missing?.length === fips.length && fips.length > 0 ? (fips.length === 1 ? "planning region" : "planning regions")
    : (fips.length === 1 ? "county or equivalent" : "counties or county equivalents");
  const records = region.wholeStates ? [...new Set(fips.map(id => id.slice(0, 2) + "000"))] : fips;
  const selected = year ? Number(year) : data?.years.at(-1);
  const index = selected && data ? data.years.indexOf(selected) : -1;
  function total(metric: "p" | "g", i: number) {
    if (!data || !records.length || i < 0) return;
    let sum = 0;
    for (const id of records) {
      const value = data.areas[id]?.[metric]?.[i];
      if (value == null) return;
      sum += value;
    }
    return sum;
  }
  const population = total("p", index);
  const previous = total("p", index - 1);
  const gdp = total("g", index);
  const change = population != null && previous != null ? population - previous : undefined;

  return <section aria-label="Regional statistics">
    <h3>{region.name}{scope ? " · " + scope.name : ""}</h3>

    {failed ? <p>Fetch couldn’t load the regional figures. <button onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>Try again</button></p>
      : !data ? <p>Loading regional figures…</p>
      : index < 0 ? <p>This regional snapshot covers {data.years[0]} through {data.years.at(-1)}. Type a year in that range.</p>
      : <>
        <p>{number.format(fips.length)} {areaLabel} · July {selected}<br/>
          {population == null ? "A population total is unavailable for this boundary." : <strong>{number.format(population)} residents</strong>}
          {change != null && previous != null && previous > 0 && <><br/>
            {change === 0 ? "No change" : (change > 0 ? "Up " : "Down ") + number.format(Math.abs(change)) + " residents (" + percent.format(Math.abs(change) / previous) + ")"} since July {selected! - 1}.
          </>}
        </p>
        <p><strong>GDP, {selected}</strong> · {gdp == null ? "BEA does not publish a separate GDP figure for every part of this boundary." : "$" + number.format(gdp * 1000) + " in current dollars"}</p>
        <p>Sources · <a href={region.url} target="_blank" rel="noreferrer">{region.source}</a> · <a href={data.census} target="_blank" rel="noreferrer">Census population estimates, Vintage 2025</a> · <a href={data.bea} target="_blank" rel="noreferrer">BEA county GDP, {data.beaRelease}</a></p>
        <p>You can ask “Which counties are included?” or “What about {selected === data.years[0] ? selected + 1 : selected! - 1}?”</p>
      </>}
  </section>;
}
