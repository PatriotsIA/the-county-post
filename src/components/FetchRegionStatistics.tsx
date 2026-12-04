import { Link } from "react-router-dom";
import { useState } from "react";
import { getCountiesForState, type CountySite } from "../data/counties";
import { states, type StateSite } from "../data/states";
import type { FetchRegion } from "../lib/fetch-regions";
import { statewideCrime } from "../lib/county-crime";
import type { EditionStatistics } from "../lib/fetch-edition-statistics";
import { StatePopulationSources } from "./StatePopulationSources";
import { stateData, populationCoverage, populationHistoryPath } from "../lib/fetch-state-data";
import { historicalPopulation } from "../lib/fetch-atlas";
import { areaId, gdpPerResident, useStatistics } from "../lib/fetch-statistics-snapshot";

const number = new Intl.NumberFormat("en-US");
const percent = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2, style: "percent" });

type StatisticsProps = {detail?: EditionStatistics["detail"]; year?: string; onNavigate?: () => void; listItem?: boolean} & (
  {region: FetchRegion; state?: string; edition?: never} |
  {region?: never; state?: never; edition: StateSite | CountySite}
);
export function FetchRegionStatistics({ region, state, edition, year, detail, onNavigate, listItem }: StatisticsProps) {
  const {data, failed, retry} = useStatistics();
  const scope = states.find(s => s.abbr === state);
  const county = edition && "fips" in edition ? edition : undefined;
  const statewide = edition && "abbr" in edition ? edition : undefined;
  const members = region ? region.counties.filter(c => !state || c.state.abbr === state) : county ? [county] : getCountiesForState(statewide?.slug);
  const historic = county && historicalPopulation(county);
  const prefix = scope && getCountiesForState(scope.slug)[0]?.fips.slice(0, 2);
  // Metro definitions retain modern planning-area FIPS even where editions use historical counties.
  const fips = region?.statisticFips?.filter(id => !state || id.startsWith(prefix || "--")) ?? members.map(c => c.fips);
  const historicEditions = (region?.wholeStates || statewide) && members.some(c => c.state.abbr === "CT");
  const allCounties = fips.length > 0 && members.length === fips.length && members.every(c => c.displayName.endsWith(" County"));
  const areaLabel = historicEditions ? "county editions" : allCounties ? (fips.length === 1 ? "county" : "counties")
    : region?.missing?.length === fips.length && fips.length > 0 ? (fips.length === 1 ? "planning region" : "planning regions")
    : (fips.length === 1 ? "county or equivalent" : "counties or county equivalents");
  const records = (region?.wholeStates || statewide) ? [...new Set(fips.map(id => id.slice(0, 2) + "000"))] : fips;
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
  const population = statewide && selected ? stateData[statewide.name].population[selected] : total("p", index);
  const previous = statewide && selected ? stateData[statewide.name].population[selected - 1] : total("p", index - 1);
  const gdp = total("g", index);
  const perResident = detail === "gdpPerCapita" ? gdpPerResident(gdp, population) : undefined;
  const change = population != null && previous != null ? population - previous : undefined;

  const crime = (detail === "crime" || detail === "violentCrime" || detail === "propertyCrime") && statewide ? statewideCrime(statewide.abbr) : undefined;
  const name = county ? county.displayName + ", " + county.state.abbr : statewide?.name || region?.name;
  if (statewide && selected && selected < 2020 && !crime) return <section data-fetch-year={selected} aria-label="Edition statistics">
    <h3>{name}</h3><p>July 1, {selected} · {population == null ? populationCoverage : <strong>{number.format(population)} residents</strong>}</p>
    {population != null && <StatePopulationSources from={selected} />}
    <p>GDP for {selected} is unavailable in this edition.</p>
    <Link onClick={onNavigate} to={populationHistoryPath(statewide.slug, selected)}>Open {name} population history</Link>
  </section>;
  return <section data-fetch-year={index >= 0 ? selected : undefined} aria-label={region ? "Regional statistics" : "Edition statistics"}>
    <h3>{name}{scope ? " · " + scope.name : ""}</h3>

    {crime && <p><strong>Reported crime rates · 2025</strong><br/>
      {year && year !== "2025" ? `The statewide crime release covers 2025. A rate for ${year} is unavailable here.` :
        [detail !== "propertyCrime" && number.format(crime.violent) + " violent offenses", detail !== "violentCrime" && number.format(crime.property) + " property offenses"].filter(Boolean).join(" and ") + " per 100,000 reporting population."}
      {" "}<a href={crime.source.url} target="_blank" rel="noreferrer">{crime.source.name}</a></p>}
    {failed ? <p>Fetch couldn’t load the figures. <button onClick={retry}>Try again</button></p>
      : !data ? <p>Loading figures…</p>
      : index < 0 ? <p>This statistics snapshot covers {data.years[0]} through {data.years.at(-1)}. Type a year in that range.</p>
      : <>
        <p>{!county && number.format(fips.length) + " " + areaLabel + " · "}July {selected}<br/>
          {population == null ? "A population total is unavailable for this boundary." : <strong>{number.format(population)} residents</strong>}
          {change != null && previous != null && previous > 0 && <><br/>
            {change === 0 ? "No change" : (change > 0 ? "Up " : "Down ") + number.format(Math.abs(change)) + " residents (" + percent.format(Math.abs(change) / previous) + ")"} since July {selected! - 1}.
          </>}
        </p>
        {historic && population == null && <p>The 2020 Census counted {number.format(Number(historic.value))} residents on April 1 using this county’s historic boundary. <a href={historic.source.url}>2020 Census county counts</a></p>}
        <p><strong>GDP, {selected}</strong> · {gdp == null ? "BEA does not publish a separate GDP figure for every part of this boundary." : "$" + number.format(gdp * 1000) + " in current dollars"}</p>
        {detail === "gdpPerCapita" && <p><strong>GDP per capita, {selected}</strong> · {perResident != null
          ? "$" + number.format(Math.round(perResident)) + " per resident, using current-dollar GDP and the July population estimate."
          : "Unavailable for this year."}</p>}
        <p>Sources · {region && <><a href={region.url} target="_blank" rel="noreferrer">{region.source}</a> · </>} {statewide && selected === 2020 ? <StatePopulationSources from={2019} to={2020} /> : <a href={data.census} target="_blank" rel="noreferrer">Census population estimates, Vintage 2025</a>} · <a href={data.bea} target="_blank" rel="noreferrer">BEA county GDP, {data.beaRelease}</a></p>
        {!listItem && <p>You can ask {region && "“Which counties are included?” or "}“What about {selected === data.years[0] ? selected + 1 : selected! - 1}?”</p>}
        {edition && <p><Link onClick={onNavigate} to={county ? "/" + county.state.slug + "/" + county.slug + "/data" : "/" + statewide!.slug}>Open {county ? county.displayName + " data" : "the " + statewide!.name + " edition"}</Link></p>}
      </>}
  </section>;
}

export function FetchComparisonOverview({places, year}: {places: (CountySite | StateSite)[]; year?: string}) {
  const {data, failed, retry} = useStatistics();
  const [limit, setLimit] = useState(8);
  if (year && Number(year) < 2020 && places.some(p => !("fips" in p))) {
    const y = Number(year);
    return <section data-fetch-year={y} aria-label={places.length === 1 ? "Place overview" : "Comparison overview"}>
      <h4>Population · July 1, {y}</h4>
      {places.slice(0, limit).map(p => {
        const count = "fips" in p ? undefined : stateData[p.name].population[y];
        return <p key={p.slug + ("fips" in p ? p.fips : "")}><strong>{"fips" in p ? p.displayName + ", " + p.state.abbr : p.name}</strong> · {count == null ? "Population unavailable" : number.format(count) + " residents"}</p>;
      })}
      {places.length > limit && <button onClick={() => setLimit(n => n + 20)}>Show more places ({places.length - limit} remaining)</button>}
      <p>GDP for {y} is unavailable in this snapshot.</p><StatePopulationSources from={y} />
    </section>;
  }
  if (failed) return <p>Fetch couldn’t load these figures. <button onClick={retry}>Try again</button></p>;
  if (!data) return <p>Loading statistics…</p>;
  const selected = year ? Number(year) : data.years.at(-1)!;
  const i = data.years.indexOf(selected);
  if (i < 0) return <p>These statistics cover {data.years[0]} through {data.years.at(-1)}. Type a year in that range.</p>;
  return <section data-fetch-year={selected} aria-label={places.length === 1 ? "Place overview" : "Comparison overview"}>
    <h4>Population and GDP · {selected}</h4>
    {places.slice(0, limit).map(place => {
      const county = "fips" in place;
      const id = areaId(place);
      const row = id ? data.areas[id] : undefined;
      const gdp = row?.g?.[i];
      return <p key={id}><strong>{county ? place.displayName + ", " + place.state.abbr : place.name}</strong><br/>
        {row ? number.format(row.p[i]) + " residents" : "Population unavailable for this boundary"} · {gdp == null ? "GDP unavailable for this boundary" : "$" + number.format(gdp * 1000) + " GDP"}
      </p>;
    })}
    {places.length > limit && <button onClick={() => setLimit(n => n + 20)}>Show more places ({places.length - limit} remaining)</button>}
    <p>Population is estimated for July. GDP is in current dollars. <a href={data.census}>Census population estimates</a> · <a href={data.bea}>BEA county GDP</a></p>
    <p>{places.length === 1 ? "Type another measure or year for this place." : "Type another measure or year to compare these places."}</p>
  </section>;
}
