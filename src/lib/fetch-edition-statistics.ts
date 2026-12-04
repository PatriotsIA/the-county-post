import { getExactSearchState } from "../data/place-search";
import type { CountySite } from "../data/counties";
import type { StateSite } from "../data/states";
import { countyMatches, formalCountyReference, namesCounty, normalizeEditionQuestion } from "./fetch-guide";

export const editionDetails = ["crime", "violentCrime", "propertyCrime", "gdp", "gdpPerCapita"] as const;
export type EditionStatistics = { county?: CountySite; state?: StateSite; year?: string; detail?: (typeof editionDetails)[number]; matches?: CountySite[] };

const topic = "(?:stats|statistics|facts|figures|numbers|demographics|overview|snapshot|profile)";
const prefix = new RegExp("^(?:(?:please|can you|could you) )?(?:(?:give|show|tell) me |what are |what['’]s |get )?(?:(?:some|the|a|an|key|quick|basic|latest|current|county|state|regional) )*" + topic + "\\b(?: (?:about|on|for|of|in))?\\s*(.*)$", "i");
const suffix = new RegExp("^(.+?)(?:[’']s)?\\s+" + topic + "$", "i");

const stateMeasure = "(?:(?:nominal |current-dollar )?(?:gdp|gross domestic product)(?: per (?:capita|person))?|(?:(?:violent|property) )?crime(?: statistics| stats| rates?)?)";
const metricThenPlace = new RegExp("^(" + stateMeasure + ")(?: (?:of|in|for) (.+))?$", "i");
const placeThenMetric = new RegExp("^(.+?)(?:[’']s)? (" + stateMeasure + ")$", "i");

function stateSubject(place?: string) {
  return place ? getExactSearchState(place.replace(/(?:,?\s+the state|\s+state)$/i, "")) : undefined;
}

export function overviewPlaces(question: string) {
  const subject = question.replace(/^(?:(?:can|could) you |please )?(?:(?:give|show|tell) me |what (?:are|is) )?(?:the )?/i, "");
  return (prefix.exec(question) || suffix.exec(subject) || /^tell me (?:more )?about (.+)$/i.exec(question)
    || /^what(?:['’]s| is) (.+?) like$/i.exec(question) || /^how (?:big|large) is (.+)$/i.exec(question))?.[1];
}

export function editionStatisticsQuestion(text: string, home?: CountySite, state?: StateSite, prior?: EditionStatistics, measureScope?: Pick<EditionStatistics, "state" | "year">): EditionStatistics | undefined {
  const years = text.match(/\b(?:1[789]|20)\d{2}\b/g) || [];
  if (years.length > 1) return;
  const year = years[0];
  const question = normalizeEditionQuestion(text).replace(/(?:\b(?:in|for|from|just)\s+)?\b(?:1[789]|20)\d{2}\b/ig, "")
    .replace(/[?.!]+$/g, "").replace(/,?\s*please\s*$/i, "").trim();
  const namedOverview = /^(?:(?:please )?(?:show|tell|give) me (?:the )?data (?:for|on|about|in) (.+)|(.+?)(?:[’']s)? (?:state )?data)$/i.exec(question);
  const dataState = stateSubject(namedOverview?.[1] || namedOverview?.[2]);
  if (dataState) return {state: dataState, year};
  // Resolve a whole statewide subject before a town sharing the state's name.
  const subject = question.replace(/^(?:(?:what(?:['’]s| is| are| was| were| about)|how about|show me|tell me) )?(?:the )?/i, "");
  const metricFirst = metricThenPlace.exec(subject);
  const placeFirst = metricFirst ? null : placeThenMetric.exec(subject);
  if (metricFirst || placeFirst) {
    const metric = metricFirst?.[1] || placeFirst![2];
    const place = metricFirst?.[2] || placeFirst?.[1];
    const scope = place ? (/^(?:my|our|this) state$/i.test(place) ? home?.state || state : stateSubject(place)) : prior?.state || measureScope?.state;
    const detail = /violent/i.test(metric) ? "violentCrime" : /property/i.test(metric) ? "propertyCrime"
      : /crime/i.test(metric) ? "crime" : /per (?:capita|person)/i.test(metric) ? "gdpPerCapita" : "gdp";
    if (!place && detail === "gdp" && prior?.county) return {...prior, year: year || prior.year};
    if (scope && (place || !prior?.county)) return {state: scope, detail, year: year || (!place ? prior?.year || measureScope?.year : undefined)};
  }
  const explicit = overviewPlaces(question);
  if (explicit == null && !prior) return;
  const place = (explicit ?? question.replace(/^(?:(?:what|how) about|now|just|only|and|in|for)\b/i, "")).trim()
    .replace(/^(?:the )?state of |^the /i, "").replace(/[, ]+$/, "");
  const preferred = (explicit == null && (prior?.county?.state || prior?.state)) || home?.state || state;
  // A named measure starts a new answer. Let the state measure renderer keep
  // the state and year without carrying the previous overview's detail into it.
  if (prior?.state && !prior.county && explicit == null && /^population$/i.test(place)) return;
  if (!place || /^(?:here|this edition|my edition|latest|population|gdp)$/i.test(place)) {
    const target = /^(?:here|this edition|my edition)$/i.test(place) ? {county: home, state} : prior || {county: home, state};
    return {...target, year: year || (/latest/i.test(question) ? undefined : target.year)};
  }
  if (/^(?:my|this|our) county$/i.test(place)) return {county: home, year};
  if (/^(?:my|this|our) state$/i.test(place)) return {state: home?.state || state, detail: explicit == null ? prior?.detail : undefined, year: year || (explicit == null ? prior?.year : undefined)};

  const namedState = stateSubject(place.replace(/^(?:the one )?in /i, ""));
  if (prior?.matches?.length && namedState && explicit == null) {
    const matches = prior.matches.filter(c => c.state === namedState);
    return matches.length === 1 ? {county: matches[0], detail: prior.detail, year: year || prior.year} : prior;
  }
  if (namedState) return {state: namedState, detail: explicit == null ? prior?.detail : undefined, year: year || (!explicit ? prior?.year : undefined)};
  const matches = countyMatches(formalCountyReference(place)?.place || place).filter(c => namesCounty(place, c));
  if (!matches.length) return;
  const scoped = matches.filter(c => c.state === preferred);
  const local = matches.length === 1 ? matches[0] : scoped.length === 1 ? scoped[0] : undefined;
  const detail = explicit == null && (prior?.detail === "gdp" || prior?.detail === "gdpPerCapita") ? prior.detail : undefined;
  return {county: local, matches: local ? undefined : matches, detail, year: year || (!explicit ? prior?.year : undefined)};
}
