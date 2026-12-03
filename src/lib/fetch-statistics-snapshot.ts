import { useEffect, useState } from "react";
import { getCountiesForState, type CountySite } from "../data/counties";
import type { StateSite } from "../data/states";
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

export function useStatistics(enabled = true) {
  const [data, setData] = useState<Snapshot>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    loadStatistics().then(value => { if (current) setData(value); }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [attempt, enabled]);
  return {data, failed, retry: () => { setFailed(false); setAttempt(n => n + 1); }};
}

export function areaId(place: StateSite | CountySite) {
  if ("fips" in place) return place.fips;
  const county = getCountiesForState(place.slug)[0];
  return county && county.fips.slice(0, 2) + "000";
}

// BEA records annual GDP in thousands of current dollars.
export function gdpPerResident(thousands?: number | null, population?: number) {
  if (thousands == null || !population || population <= 0) return;
  return thousands * 1000 / population;
}

export function stateGDP(data: Snapshot, state: StateSite, year: number, perCapita: boolean) {
  const id = areaId(state);
  const area = id && data.areas[id];
  if (!area) return;
  const index = data.years.indexOf(year);
  const thousands = area.g?.[index];
  return perCapita ? gdpPerResident(thousands, area.p[index]) : thousands == null ? undefined : thousands * 1000;
}
