import type { CountySite } from "../data/counties";
import release from "../data/county-gdp-release.json";

export {release as countyGDPRelease};
type GDPRow = {nominal: (number | null)[]; real: (number | null)[]};
const files = import.meta.glob<Record<string, GDPRow>>("../data/county-gdp-history/*.json", {import: "default"});
export async function countyGDPHistory(fips: string): Promise<GDPRow | undefined> {
  const load = files["../data/county-gdp-history/" + fips.slice(0,2) + ".json"];
  return load && (await load())[fips];
}
export function archivedGDPYear(year?: string) {
  const y = Number(year);
  return y >= release.start && y < 2020;
}

export function historicGDPRequest(question: string) {
  return /\bBEA\b|\b(?:gdp|gross domestic product)\b.*\bhistory\b|\bhistor(?:ical|y)\b.*\b(?:gdp|gross domestic product)\b/i.test(question) ||
    (question.replace(/chained 2017 (?:U\.S\. )?dollars/gi, "").match(/\b(?:1[789]|20)\d{2}\b/g) ?? []).some(archivedGDPYear);
}
export const gdpHistoryId = "county-gdp-history";
export function gdpHistoryPath(county: CountySite, year?: string) {
  return `/${county.state.slug}/${county.slug}/economic-data${year ? "?gdpYear=" + year : ""}#${gdpHistoryId}`;
}

export async function archivedGDPMetric(fips: string, real: boolean) {
  const row = await countyGDPHistory(fips);
  const observations = row?.[real ? "real" : "nominal"].flatMap((v, i) => v == null ? [] :
    [{date: (release.start+i) + "-01-01", value: v * 1000}]) ?? [];
  const latest = observations.at(-1);
  if (!latest) return;
  return {
    key: real ? "real-gross-domestic-product" as const : "gross-domestic-product" as const,
    label: real ? "Real GDP" : "GDP", description: "BEA county GDP summary",
    seriesId: "CAGDP1", seriesUrl: release.url, source: "U.S. Bureau of Economic Analysis",
    units: real ? "Chained 2017 U.S. dollars" : "U.S. dollars",
    frequency: "Annual" as const, valueKind: "currency" as const, latest, observations,
  };
}
