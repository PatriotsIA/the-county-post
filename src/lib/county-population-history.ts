import type { CountySite } from "../data/counties";
import sources from "../data/county-population-sources.json";

type CountyRows = Record<string, (number | null)[]>;
const files = import.meta.glob<CountyRows>("../data/county-population-history/*.json", {import: "default"});
export const firstPopulationYear = sources[0].start;
export const lastPopulationYear = sources[sources.length - 1].end;
// Count annual observations inclusively, anchored to the published Census release.
export function populationWindow(question: string) {
  const match = /\b(?:(?:over|during|for|in)\s+)?(?:the\s+)?(?:last|past|previous|most recent)\s+(?:(\d{1,2}|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty)[ -]years?|decade)\b(?:\s+(?:ending in|ending|through)\s+((?:19|20)\d{2}))?/i.exec(question);
  if (!match || /\b(?:1[789]|20)\d{2}\b/.test(question.replace(match[0], ""))) return;
  const words: Record<string, number> = {two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, twenty:20, thirty:30, forty:40, fifty:50};
  const count = match[1] ? Number(match[1]) || words[match[1].toLowerCase()] : 10;
  if (!count) return;
  const end = match[2] ? Number(match[2]) : lastPopulationYear;
  return {start: end - count + 1, end, phrase: match[0]};
}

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
