import { Fragment } from "react";
import { populationPrecision, populationReleaseNote, populationSources } from "../lib/fetch-state-data";

export function StatePopulationSources({from, to = from}: {from: number; to?: number}) {
  const sources = populationSources.filter(s => s.start <= to && s.end >= from);
  return <>
    {sources.map((s, i) => <Fragment key={s.url}>{i > 0 && " · "}<a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></Fragment>)}
    {sources.length > 0 && from <= 1969 && <small> {populationPrecision}</small>}
    {sources.length > 1 && <small> {populationReleaseNote}</small>}
  </>;
}
