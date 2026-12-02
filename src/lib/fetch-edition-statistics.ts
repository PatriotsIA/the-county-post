import { getExactSearchState } from "../data/place-search";
import type { CountySite } from "../data/counties";
import type { StateSite } from "../data/states";
import { countyMatches, formalCountyReference, namesCounty, normalizeEditionQuestion } from "./fetch-guide";

export type EditionStatistics = { county?: CountySite; state?: StateSite; year?: string; matches?: CountySite[] };

const topic = "(?:stats|statistics|facts|figures|numbers|demographics|overview|snapshot|profile)";
const prefix = new RegExp("^(?:(?:please|can you|could you) )?(?:(?:give|show|tell) me |what are |what['’]s |get )?(?:(?:some|the|a|an|key|quick|basic|latest|current|county|state|regional) )*" + topic + "\\b(?: (?:about|on|for|of|in))?\\s*(.*)$", "i");
const suffix = new RegExp("^(.+?)(?:[’']s)?\\s+" + topic + "$", "i");

export function overviewPlaces(question: string) {
  return (prefix.exec(question) || suffix.exec(question) || /^tell me about (.+)$/i.exec(question))?.[1];
}

export function editionStatisticsQuestion(text: string, home?: CountySite, state?: StateSite, prior?: EditionStatistics): EditionStatistics | undefined {
  const years = text.match(/\b(?:19|20)\d{2}\b/g) || [];
  if (years.length > 1) return;
  const year = years[0];
  const question = normalizeEditionQuestion(text).replace(/(?:\b(?:in|for|from|just)\s+)?\b(?:19|20)\d{2}\b/ig, "")
    .replace(/[?.!]+$/g, "").replace(/,?\s*please\s*$/i, "").trim();
  const gdp = /^(?:(?:what(?:['’]s| is| was)|show me) )?(?:the )?(?:nominal |current.dollar )?(?:gdp|gross domestic product)(?: (?:of|in|for) (.+))?$/i.exec(question);
  if (gdp) {
    const scope = gdp[1] ? getExactSearchState(gdp[1]) : prior?.state;
    if (!gdp[1] && prior?.county) return {...prior, year: year || prior.year};
    if (scope) return {state: scope, year: year || (!gdp[1] ? prior?.year : undefined)};
  }
  const explicit = overviewPlaces(question);
  if (explicit == null && !prior) return;
  const place = (explicit ?? question.replace(/^(?:(?:what|how) about|now|just|only|and|in|for)\b/i, "")).trim()
    .replace(/^(?:the )?state of |^the /i, "").replace(/[, ]+$/, "");
  const preferred = (explicit == null && (prior?.county?.state || prior?.state)) || home?.state || state;
  if (!place || /^(?:here|this edition|my edition|latest|population|gdp)$/i.test(place)) {
    const target = /^(?:here|this edition|my edition)$/i.test(place) ? {county: home, state} : prior || {county: home, state};
    return {...target, year: year || (/latest/i.test(question) ? undefined : target.year)};
  }
  if (/^(?:my|this|our) county$/i.test(place)) return {county: home, year};
  if (/^(?:my|this|our) state$/i.test(place)) return {state: home?.state || state, year};

  const namedState = getExactSearchState(place.replace(/^(?:the one )?in /i, ""));
  if (prior?.matches?.length && namedState && explicit == null) {
    const matches = prior.matches.filter(c => c.state === namedState);
    return matches.length === 1 ? {county: matches[0], year: year || prior.year} : prior;
  }
  if (namedState) return {state: namedState, year: year || (!explicit ? prior?.year : undefined)};
  const matches = countyMatches(formalCountyReference(place)?.place || place).filter(c => namesCounty(place, c));
  if (!matches.length) return;
  const scoped = matches.filter(c => c.state === preferred);
  const local = matches.length === 1 ? matches[0] : scoped.length === 1 ? scoped[0] : undefined;
  return {county: local, matches: local ? undefined : matches, year: year || (!explicit ? prior?.year : undefined)};
}
