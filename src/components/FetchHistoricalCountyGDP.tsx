import { useEffect, useState } from "react";
import { countyGDPHistory, countyGDPRelease } from "../lib/county-gdp-history";

export function FetchHistoricalCountyGDP({codes, year, people}: {codes: string[]; year: number; people?: number}) {
  const key = codes.join(",");
  const [loaded, setLoaded] = useState<{key: string; year: number; sum?: number; failed?: boolean}>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all(key.split(",").map(async code => (await countyGDPHistory(code))?.nominal[year-countyGDPRelease.start])).then(values => {
      const sum = values.every(v => v != null) ? values.reduce((a,b) => a+b,0) * 1000 : undefined;
      if (active) setLoaded({key, year, sum});
    }, () => {if (active) setLoaded({key, year, failed:true});});
    return () => {active = false;};
  }, [key, year, attempt]);
  if (loaded?.key !== key || loaded.year !== year) return <p>Loading GDP…</p>;
  if (loaded.failed) return <p>GDP history couldn’t load. <button onClick={() => {setLoaded(undefined);setAttempt(a=>a+1);}}>Try again</button></p>;
  return <p>GDP, {year} · {loaded.sum == null ? "No complete BEA total for this boundary." : "$" + loaded.sum.toLocaleString("en-US") + " in current dollars."}
    {people != null && people > 0 && loaded.sum != null && " $" + Math.round(loaded.sum / people).toLocaleString("en-US") + " per resident."}
    {" "}<a href={countyGDPRelease.url}>BEA county GDP summary</a></p>;
}
