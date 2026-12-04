import type { CountySite } from "../data/counties";
import sources from "../data/county-population-sources.json";

type CountyRows = Record<string, (number | null)[]>;
const files = import.meta.glob<CountyRows>("../data/county-population-history/*.json", {import: "default"});
export const firstPopulationYear = sources[0].start;
export const lastPopulationYear = sources[sources.length - 1].end;
export const countyBoundaryNote = "Estimates use the county boundaries in each Census release. Changes across releases can reflect boundary changes or revisions.";
export const populationHistoryId = "county-population-history";

export async function countyPopulation(fips: string): Promise<readonly (number | null)[]> {
  const file = files["../data/county-population-history/" + fips.slice(0, 2) + ".json"];
  return file ? (await file())[fips] ?? [] : [];
}
export function countyPopulationSource(fips: string, year: number) {
  const s = sources.find(source => source.start <= year && source.end >= year);
  if (!s) return;
  const release = s.end === lastPopulationYear ? "Vintage " + s.end : s.start + "–" + s.end;
  return {url: s.url.replace("{state}", fips.slice(0, 2)).replace("{year}", String(year)), name: "Census population estimates · " + (s.url.includes("{year}") ? year : release)};
}
export function countyPopulationPath(county: CountySite, year?: number) {
  return `/${county.state.slug}/${county.slug}/data/demographics${year ? "?populationYear=" + year : ""}#${populationHistoryId}`;
}
export function availablePopulationYears(row: readonly (number | null)[]) {
  return row.flatMap((v, i) => v == null ? [] : [firstPopulationYear + i]);
}
