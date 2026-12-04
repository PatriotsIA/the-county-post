import snapshot from "../data/fetch-state-census.json";
import archive from "../data/state-population-history.json";
import type { stateMeasures } from "./fetch-state-comparison";

type StateRow = { population: Record<string, number> } & Record<
  Extract<(typeof stateMeasures)[number], {table: string}>["key"],
  number[]
>;

const archiveSeries: Record<string, number[]> = archive.series;
export const stateData: Record<string, StateRow> = Object.fromEntries(Object.entries(snapshot).map(([name, row]) => {
  const history = archiveSeries[name];
  const first = archive.end - history.length + 1;
  const population = {...Object.fromEntries(history.map((value, i) => [first + i, value])), ...row.population};
  return [name, {...row, population}];
}));

const historicSources = archive.sources.map(s => ({...s, name: s.start === 1970
  ? "Census July 1970 county estimates, summed by state"
  : `Census intercensal estimates · ${s.start}–${s.end}`}));
const currentSource = {
  start: 2020, end: 2025, name: "Census population estimates · Vintage 2025",
  url: "https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/totals/co-est2025-alldata.csv",
};
export const populationSources = [...historicSources, currentSource];
export const populationYears = Array.from({length: currentSource.end - historicSources[0].start + 1}, (_, i) => currentSource.end - i);
export const populationCoverage = "July estimates begin in 1900 for the contiguous states and DC, and in 1950 for Alaska and Hawaii. The latest year is " + currentSource.end + ".";
export const populationPrecision = "Through 1969 the Census published these estimates to the nearest thousand. Smaller changes can appear flat.";
export const populationReleaseNote = "This period spans Census releases. Differences across a release boundary can include revisions to the estimates.";
export function populationSourceFor(year: number) {
  return populationSources.find(s => year >= s.start && year <= s.end);
}

export function populationHistoryPath(slug: string, year: number) {
  return `/${slug}?populationYear=${year}#population-history`;
}
