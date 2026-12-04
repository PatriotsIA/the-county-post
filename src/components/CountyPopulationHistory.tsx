import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import type { CountySite } from "../data/counties";
import { availablePopulationYears, countyBoundaryNote, countyPopulation, countyPopulationSource, firstPopulationYear, populationHistoryId } from "../lib/county-population-history";

const PopulationChart = lazy(() => import("./AtlasCharts").then(m => ({default: m.CountyPopulationChart})));

export function CountyPopulationHistory({county}: {county: CountySite}) {
  const {search} = useLocation();
  const year = Number(new URLSearchParams(search).get("populationYear"));
  return <PopulationTable key={county.fips + "/" + year} county={county} year={year} />;
}

function PopulationTable({county, year}: {county: CountySite; year: number}) {
  const [row, setRow] = useState<readonly (number | null)[]>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [chosen, setChosen] = useState<number>();
  useEffect(() => {
    let active = true;
    countyPopulation(county.fips).then(data => { if (active) setRow(data); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [county.fips, retry]);
  const years = availablePopulationYears(row ?? []);
  const decades = [...new Set(years.map(y => y - y % 10))].reverse();
  const selected = chosen ?? (decades.includes(year - year % 10) ? year - year % 10 : decades[0]);
  const shown = years.filter(y => y >= selected && y < selected + 10).reverse();
  return <section className="card atlas-section" id={populationHistoryId} aria-label="County population history">
    <h2>{county.displayName} population history</h2>
    {failed ? <p>Population history could not load. <button onClick={() => {setFailed(false); setRetry(n => n + 1);}}>Try again</button></p>
      : !row ? <p>Loading population estimates…</p> : !years.length ? <p>No July estimates are available for this county identifier.</p>
      : <>
        <p>July 1 resident estimates for {county.displayName}, {county.state.abbr}, from {years[0]} through {years.at(-1)}.</p>
        {year > 0 && !years.includes(year) && <p>No July estimate is available for {year} for this county identifier.</p>}
        <Suspense fallback={null}><PopulationChart row={row} start={firstPopulationYear} first={years[0]} last={years.at(-1)!} /></Suspense>
        <label>Decade <select value={selected} onChange={e => setChosen(Number(e.target.value))}>{decades.map(d => <option key={d} value={d}>{d}s</option>)}</select></label>
        <table className="county-population-table">
          <thead><tr><th scope="col">Year</th><th scope="col">Residents</th><th scope="col">Census source</th></tr></thead>
          <tbody>{shown.map(y => {
            const source = countyPopulationSource(county.fips, y)!;
            return <tr key={y}><th scope="row">{y}</th><td>{row[y - firstPopulationYear]!.toLocaleString("en-US")}</td>
              <td><a href={source.url} target="_blank" rel="noreferrer" aria-label={"Census source for " + y}>View source</a></td></tr>;
          })}</tbody>
        </table>
        <p>{countyBoundaryNote}{county.state.abbr === "CT" && " Recent releases use Connecticut planning regions."}{" "}<a href="https://www.census.gov/programs-surveys/geography/technical-documentation/county-changes.html" target="_blank" rel="noreferrer">Census county boundary changes</a></p>
      </>}
  </section>;
}
