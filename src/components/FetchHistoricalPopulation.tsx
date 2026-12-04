import { FetchHistoricalCountyGDP } from "./FetchHistoricalCountyGDP";
import { countyGDPRelease } from "../lib/county-gdp-history";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { CountySite } from "../data/counties";
import type { StateSite } from "../data/states";
import { countyPopulation, countyPopulationPath, countyPopulationSource, firstPopulationYear } from "../lib/county-population-history";
import { populationPrecision, populationSourceFor, stateData } from "../lib/fetch-state-data";

export type HistoricalArea = {name: string; counties?: string[]; states?: StateSite[]; edition?: CountySite};

export function FetchHistoricalPopulation({areas, year, label, regionalSource, onNavigate}: {
  areas: HistoricalArea[]; year: number; label: string; regionalSource?: {name: string; url: string}; onNavigate?: () => void;
}) {
  const key = [...new Set(areas.flatMap(a => a.counties ?? []))].sort().join(",");
  const [loaded, setLoaded] = useState<{key: string; rows: Map<string, readonly (number | null)[]>}>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [limit, setLimit] = useState(8);
  useEffect(() => {
    if (!key) return;
    let active = true;
    Promise.all(key.split(",").map(async fips => [fips, await countyPopulation(fips)] as const)).then(entries => {
      if (active) setLoaded({key, rows: new Map(entries)});
    }, () => {if (active) setError(key);});
    return () => {active = false;};
  }, [key, attempt]);
  const sources = new Map<string, string>();
  const rows = areas.slice(0, limit).map(area => {
    const states = area.states ?? [], codes = area.counties ?? [];
    const counts = [...states.map(s => stateData[s.name]?.population[year]), ...codes.map(c => loaded?.rows.get(c)?.[year - firstPopulationYear])];
    const available = counts.filter((v): v is number => v != null);
    const stateSource = states.length && populationSourceFor(year);
    if (stateSource && states.some(s => stateData[s.name]?.population[year] != null)) sources.set(stateSource.url, stateSource.name);
    for (const c of codes) {
      const s = countyPopulationSource(c, year);
      if (s && loaded?.rows.get(c)?.[year - firstPopulationYear] != null) sources.set(s.url, s.name + (s.url.includes("-agesex-") ? " · state FIPS " + c.slice(0, 2) : ""));
    }
    return <div key={area.name}><h4>{area.name}</h4>
      <p>{available.length && counts.length === available.length ? <strong>{available.reduce((a,b) => a+b, 0).toLocaleString("en-US")} residents</strong>
        : counts.length > 1 ? "A total is unavailable. Published figures cover " + available.length + " of " + counts.length + " areas."
        : "No July estimate for this geography in " + year + "."}</p>
      {counts.length > 1 && <p>{counts.length} {codes.length ? "counties or county equivalents" : "state editions"} in this area.</p>}
      {codes.length > 0 && year >= countyGDPRelease.start
        ? <FetchHistoricalCountyGDP codes={codes} year={year} people={counts.length === available.length ? available.reduce((a,b)=>a+b,0) : undefined} />
        : <p>GDP for {year} is unavailable in this snapshot.</p>}
      {area.edition && <Link to={countyPopulationPath(area.edition,year)} onClick={onNavigate}>Open {area.edition.displayName} population history</Link>}
    </div>;
  });
  return <section aria-label={label} data-fetch-year={year}>
    <h3>Population · July 1, {year}</h3>
    {key && loaded?.key !== key ? error === key ? <p>Population history couldn’t load. <button onClick={() => {setError(undefined); setAttempt(n=>n+1);}}>Try again</button></p> : <p>Loading population history…</p> : <>
      {rows}
      {areas.length > limit && <button onClick={() => setLimit(n=>n+20)}>Show more places ({areas.length - limit} remaining)</button>}
      {year <= 1969 && areas.some(a => a.states?.length) && <p>{populationPrecision}</p>}
      {regionalSource && <p><a href={regionalSource.url}>{regionalSource.name}</a></p>}
      {[...sources].map(([url,name]) => <p key={url}><a href={url} target="_blank" rel="noreferrer">{name}</a></p>)}
    </>}
  </section>;
}
