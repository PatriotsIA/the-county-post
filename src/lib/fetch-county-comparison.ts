import { archivedGDPMetric, countyGDPRelease } from "./county-gdp-history";
import { availablePopulationYears, countyPopulation, countyPopulationSource, firstPopulationYear, populationWindow } from "./county-population-history";
import { asksForGDPPerPerson, meanCommute, rentBurden, surveyMeasures, relatedSurveyMeasure, perPersonGDP, perPersonGDPMessage } from "./fetch-survey-measures";
import { acceptsComparisonOffer, asksForLowerFigure, comparisonRank, trendReply, placeCorrection, removalName } from "./fetch-comparison-followup";
import { stateData, populationSourceFor, populationPrecision } from "./fetch-state-data";
import { countyCountQuestion, stateMeasures, type Comparison } from "./fetch-state-comparison";
import { countyCrimeMeasures, countyCrimeMeasure } from "./county-crime-measures";
import type { ChatLink } from "./fetch-chat-context";
import type { AnswerRequest } from "./fetch-content";
import { findCityReference, isOregonQualifier, type CityArea } from "./fetch-city";
import { countyJurisdictionNames } from "../data/county-geography";
import { counties, getCountiesForState, type CountySite } from "../data/counties";
import { getExactSearchState } from "../data/place-search";
import { states, type StateSite } from "../data/states";
import { fetchGuideAtlasDomain } from "./fetch-atlas";
import type { CountyAtlasDomain } from "./county-atlas-api";
import { atlasMetricVintage, formatAtlasValue } from "./county-atlas-format";
import {
  economicObservation,
  fetchCountyEconomicData,
  type CountyEconomicMetric,
} from "./county-economy-api";

type Measure = {
  key: string;
  label: string;
  pattern: RegExp;
} & ({ domain: CountyAtlasDomain } | { series: CountyEconomicMetric["key"] });

const personalIncome = /\b(?:per[- ](?:capita|person) (?:personal )?income|(?:personal )?income per[- ](?:capita|person))\b/i;

export const countyMeasures: Measure[] = [
  ...countyCrimeMeasures,
  ...surveyMeasures,
  {
    key: "gdp",
    label: "GDP in current dollars",
    pattern: /\b(?:total )?gdps?\b|gross domestic products?/i,
    series: "gross-domestic-product",
  },
  {
    key: "real-gdp",
    label: "Real GDP in chained 2017 dollars",
    pattern: /\breal (?:gdp|gross domestic product)|inflation.adjusted (?:gdp|gross domestic product)|(?:gdp|gross domestic product) in chained (?:2017 )?(?:U\.S\. )?dollars/i,
    series: "real-gross-domestic-product",
  },
  {
    key: "unemployment",
    label: "Unemployment rate",
    pattern: /\bunemployment(?: rates?)?\b/i,
    series: "unemployment-rate",
  },
  {
    key: "income",
    label: "Median household income",
    pattern: /\b(?:median )?household incomes?\b|(?:^|(?<=compare )|(?<=and )|(?<=, ))incomes?(?=\s*(?:$|[?.!,;]|\b(?:in|of|for|across|between|and|versus|vs)\b))/i,
    series: "median-household-income",
  },
  {
    key: "personal-income",
    label: "Per capita personal income",
    pattern: personalIncome,
    series: "per-capita-personal-income",
  },
  {
    key: "population",
    label: "Population",
    pattern: /\bpopulations?|\b(?:more|fewer|most|fewest) (?:people|residents)\b/i,
    domain: "demographics",
  },
  {
    key: "median-gross-rent",
    label: "Median monthly gross rent",
    pattern: /\b(?:median (?:monthly )?(?:gross )?)?rents?\b/i,
    domain: "housing",
  },
  {
    key: "median-home-value",
    label: "Median home value",
    pattern: /\b(?:median )?(?:home|house) values?\b/i,
    domain: "housing",
  },
];

export type ComparisonPlace = CountySite | StateSite;
export type CountySlot = {
  county?: CountySite;
  state?: StateSite;
  statewide?: StateSite;
  candidates?: CountySite[];
  name?: string;
};
export const placeKey = (place: ComparisonPlace) => ("fips" in place ? place.fips : place.slug);
export const placeLabel = (place: ComparisonPlace) =>
  "fips" in place ? place.displayName + ", " + place.state.abbr : place.name;
export const comparisonPath = (place: ComparisonPlace, measure: Measure) => "fips" in place
  ? "/" + place.state.slug + "/" + place.slug + ("domain" in measure ? "/data/" + measure.domain : "/economic-data")
  : "/" + place.slug;
export function linkedComparisonResults(places: ComparisonPlace[], measure: Measure, links: ChatLink[]) {
  const byPath = new Map(places.map(place => [comparisonPath(place, measure), place]));
  return links.flatMap(link => {
    // Chats saved before ranking metadata was added still have the data links in display order.
    const path = link.href.split(/[?#]/, 1)[0];
    const place = byPath.get(path);
    if (!place || (!link.result && !/^Open .+(?: data| edition)$/.test(link.label))) return [];
    byPath.delete(path);
    return [{ place, link }];
  });
}

export type CountyComparison = {
  slots: CountySlot[];
  totalGDP?: boolean;
  criteria?: { measure: Measure; direction?: "lower" | "higher" }[];
  measure?: Measure;
  year?: string;
  trend?: { annual?: boolean; from?: string; to?: string; direction?: "increase" | "decline"; amount?: boolean; least?: boolean };
  rank?: "low" | "high";
  sort?: "low" | "high";
  guidance?: string;
  alternative?: Measure;
};

const normalize = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const aliases = new Map<string, CountySite[]>();
for (const c of counties) {
  for (const name of new Set([...countyJurisdictionNames(c), c.name].map(normalize))) {
    const entries = aliases.get(name) || [];
    entries.push(c);
    aliases.set(name, entries);
  }
}
const stateSuffix = new RegExp(
  "^(?:\\s*,\\s*|\\s+(?:in\\s+)?)(" +
    states
      .flatMap((s) => [s.name, s.abbr])
      .sort((a, b) => b.length - a.length)
      .join("|") +
    ")\\b",
  "i",
);

const jurisdictionPlurals: Record<string, string> = {
  counties: "county", parishes: "parish", boroughs: "borough",
  municipalities: "municipality", "census areas": "census area",
};
const pluralJurisdiction = /\b(counties|parishes|boroughs|municipalities|census areas)\b/gi;

function countyReference(part: string, side: "left" | "right" | "either", home?: CountySite) {
  const current = /\b(?:my|our|this) county\b/i.exec(part);
  if (home && current) return { matches: [home], state: home.state, start: current.index };
  let best:
    { matches: CountySite[]; state?: StateSite; start: number; end: number; explicit: boolean } | undefined;
  const words = [...part.matchAll(/[\p{L}\d'’.-]+/gu)];
  for (let start = 0; start < words.length; start++) {
    for (let size = Math.min(7, words.length - start); size > 0; size--) {
      const last = words[start + size - 1];
      const end = last.index + last[0].length;
      const phrase = part.slice(words[start].index, end);
      const name = normalize(phrase).replace(pluralJurisdiction, noun => jurisdictionPlurals[noun]);
      const matches = aliases.get(name);
      if (!matches) continue;
      const rest = part.slice(end);
      // A lowercase preposition after a name is not Indiana or Oregon.
      const suffix = rest.match(stateSuffix);
      const state =
        suffix && !/^\s+(in|or|me|hi|ok|id)$/.test(suffix[0]) ? getExactSearchState(suffix[1]) : undefined;
      const explicit = /\b(?:county|parish|city|borough|municipality|census area)\b/.test(name);
      const adjacent =
        (side !== "left" && start === 0) ||
        (side !== "right" && !rest.slice(state ? suffix![0].length : 0).trim());
      if (!explicit && !adjacent) continue;
      if (
        !best ||
        (explicit && !best.explicit) ||
        (side === "left" && explicit === best.explicit && words[start].index >= best.end)
      )
        best = {
          matches,
          state,
          start: words[start].index,
          end: end + (state ? suffix![0].length : 0),
          explicit,
        };
      break;
    }
  }
  return best;
}

function resolveSlot(ref: { matches: CountySite[]; state?: StateSite }, shared?: StateSite): CountySlot {
  const state = ref.state || shared;
  const matches = state ? ref.matches.filter((c) => c.state.slug === state.slug) : ref.matches;
  if (matches.length === 1) return { county: matches[0], state: matches[0].state };
  return { state, candidates: matches.length ? matches : undefined };
}

export const countyJurisdictionWord =
  /\b(?:county|counties|parish(?:es)?|boroughs?|municipalit(?:y|ies)|census areas?|city and borough)\b/i;
// A conjunction inside a published jurisdiction name belongs to that name.
const compoundNames = new RegExp(
  "\\b(?:" +
    [...aliases.keys()]
      .filter((name) => /\band\b/.test(name))
      .sort((a, b) => b.length - a.length)
      .join("|") +
    ")\\b",
  "gi",
);
const cityJurisdictions = new RegExp(
  "\\b(?:" +
    [...aliases.keys()].filter((name) => name.startsWith("city of ") || name.endsWith(" city")).join("|") +
    ")\\b",
  "gi",
);
const asksComparison = /\b(?:compar(?:ed?|ing|ison)|versus|vs|rank(?:ing)?|difference between)\b/i;
const changeQuestion =
  /\b(?:growth|change(?:d)? (?:since|from|over|between|faster)|going (?:up|down)|ris(?:ing|en)|grew|grown|growing|increas(?:e|ed|ing)|decreas(?:e|ed|ing)|declin(?:e|ed|ing)|falling|fell|dropp(?:ed|ing))\b/i;
const asksRelative =
  /\b(?:higher|lower|more|fewer|larger|smaller|cheaper|greater|faster|fastest|slower|highest|lowest|most|fewest|largest|smallest|cheapest)\b/i;
const separator = /,|[;&]|\b(?:and|or|vs\.?|versus|with|than|to|against|plus)(?=\s)/gi;
const stateName = new RegExp(
  "\\b(" +
    states
      .flatMap((s) => [s.name, s.abbr])
      .sort((a, b) => b.length - a.length)
      .join("|") +
    ")\\b",
  "gi",
);

function standaloneState(part: string) {
  if (countyJurisdictionWord.test(part) || /\bcity\b/i.test(part)) return;
  const match = [...part.matchAll(stateName)].find(
    (m) =>
      (m[0].length > 2 || m[0] === m[0].toUpperCase()) &&
      (m.index === 0 || m.index + m[0].length === part.length),
  );
  return match && getExactSearchState(match[0]);
}

const countyGroup = /\b(?:all (?:the )?counties|every county) (?:in|of)\s+/i;

function comparisonListContext(text: string) {
  // Interpret the measure, rank and year from the full question, but keep a
  // trailing question (“..., who has more people?”) out of the place list.
  const leading = /^in\b/i.test(text) && text.slice(2).match(stateSuffix);
  let statedRegion = leading ? getExactSearchState(leading[1]) : undefined;
  if (leading) text = text.slice(2 + leading[0].length).replace(/^[,\s]+/, "");
  const trailingQuestion = /(?:,\s*|\s+)(?:who|which(?: (?:one|county|place))?|where) (?:has|had|is|was|earns?)\b/i.exec(text);
  if (trailingQuestion && /[,;&]|\b(?:and|or|versus|vs)\b/i.test(text.slice(0, trailingQuestion.index))) {
    const tail = text.slice(trailingQuestion.index + trailingQuestion[0].length);
    if (!/\b(?:than|among|between|compared?|versus|across|counties|county)\b/i.test(tail)) {
      const qualifier = [...tail.matchAll(stateName)].find(m => /\bin\s+$/i.test(tail.slice(0, m.index)));
      if (qualifier) statedRegion = getExactSearchState(qualifier[0]);
      text = text.slice(0, trailingQuestion.index);
    }
  }
  // A heading or postscript can supply one state for an entire list.
  const heading = text.match(/^([^:]+):\s*(.+)$/);
  const headingState = heading && [...heading[1].matchAll(stateName)].find(match => {
    const before = heading[1].slice(0, match.index);
    const after = heading[1].slice(match.index + match[0].length);
    return /\bcounties (?:in|of)\s+$/i.test(before) || /^\s+counties\b/i.test(after);
  });
  const prefixState = headingState && getExactSearchState(headingState[0]);
  if (heading) {
    const introduction = /\b(?:compared? (?:to|with)|with|against|versus)\s+(?:(?:these|the|following|other|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+)*counties\b/i.exec(heading[1]);
    if (introduction) text = heading[1].slice(0, introduction.index) + " and " + heading[2];
    else if (prefixState || (!countyJurisdictionWord.test(heading[1]) && countyMeasures.some(m => m.pattern.test(heading[1]))))
      text = heading[2];
  }
  const trailingState = /,?\s+(?:all|both) in\b/i.exec(text);
  const suffix = trailingState && text.slice(trailingState.index + trailingState[0].length).match(stateSuffix);
  const listState = suffix && getExactSearchState(suffix[1]);
  if (trailingState && listState) {
    const end = trailingState.index + trailingState[0].length + suffix[0].length;
    text = text.slice(0, trailingState.index) + text.slice(end);
  }
  return { text, listRegion: listState || prefixState || statedRegion };
}

function listSlots(question: string, home?: CountySite, region?: StateSite): CountySlot[] {
  const { text, listRegion } = comparisonListContext(question);
  const pluralStates = new Set([...text.matchAll(pluralJurisdiction)].flatMap(m => {
    const suffix = text.slice(m.index + m[0].length).match(stateSuffix);
    return suffix ? [getExactSearchState(suffix[1])] : [];
  }));
  const groupQualifier = pluralStates.size === 1 ? [...pluralStates][0] : undefined;
  const parts: string[] = [];
  const compounds = [...text.matchAll(compoundNames)];
  let start = 0;
  for (const split of text.matchAll(separator)) {
    if (compounds.some((m) => m.index <= split.index && split.index < m.index + m[0].length)) continue;
    if (split[0] === "OR" && isOregonQualifier(text, split.index)) continue;
    const part = text.slice(start, split.index).trim();
    if (split[0] === ",") {
      const suffix = text.slice(split.index).match(stateSuffix);
      const county = suffix && countyReference(part, "left", home);
      // “La Paz” and “De Baca” start with postal abbreviations. Read the
      // complete name before attaching LA or DE to the preceding county.
      const nextWords = suffix ? normalize(text.slice(split.index + 1)).split(" ", 7) : [];
      const startsCounty = suffix && nextWords.some((_, index) => {
        const name = nextWords.slice(0, index + 1).join(" ");
        return name.length > suffix[1].length &&
          aliases.get(name)?.some(c => !groupQualifier || c.state === groupQualifier);
      });
      // Keep the comma in "Washington County, OR", but split "Potter County, Texas County".
      if (
        suffix &&
        (county || /\b(?:county|counties|parish|borough)$/i.test(part)) &&
        !county?.state &&
        !startsCounty &&
        !(groupQualifier && !countyJurisdictionWord.test(part) &&
          aliases.get(normalize(suffix[1]))?.some(c => c.state === groupQualifier)) &&
        !countyGroup.test(part) &&
        (!standaloneState(part) || (/District of Columbia$/i.test(part) && /^,\s*DC$/i.test(suffix[0]))) &&
        !/^\s+(?:county|counties|parish|borough)\b/i.test(text.slice(split.index + suffix[0].length))
      )
        continue;
    }
    if (part) parts.push(part);
    start = split.index + split[0].length;
  }
  const last = text.slice(start).trim();
  if (last) parts.push(last);
  const parsed = parts.map((raw) => {
    const part = raw.replace(/[?!.]+$/, "").trim();
    if (/^(?:by|for|on)\s/i.test(part) && countyMeasures.some(m => m.pattern.test(part)) && !countyJurisdictionWord.test(part))
      return {};
    if (/^(?:(?:two|three|four|five|six|seven|eight|nine|ten|\d+) )?(?:other|more) counties\b/i.test(part))
      return { unnamed: true };
    const group = countyGroup.exec(part);
    if (group) {
      const rest = part.slice(group.index + group[0].length);
      const name = [...rest.matchAll(stateName)].find((m) => m.index === 0);
      if (name) return { countyGroup: getExactSearchState(name[0]) };
    }
    // "Person" in the metric "GDP per person" is not Person County, NC.
    // Keep offsets intact so an actual county elsewhere in the clause is retained.
    const mask = (match: string) => " ".repeat(match.length);
    const placeText = part.replace(perPersonGDP, mask).replace(personalIncome, mask);
    const ref = countyReference(placeText, "either", home);
    // An unknown county followed by its state still needs its own correction slot.
    const jurisdiction = /\b(?:county|parish|borough|municipality|census area)\b/i.exec(part);
    if (jurisdiction && (!ref || ref.start > jurisdiction.index) && jurisdiction.index > 0) {
      const end = jurisdiction.index + jurisdiction[0].length;
      const name = part
        .slice(0, end)
        .split(/\b(?:compare|between|in|of|for)\s+|:\s*/i)
        .at(-1)!
        .trim();
      if (name && !/^(?:which|what|my|our|this|a|the|these)\b/i.test(name)) {
        const suffix = part.slice(end).match(stateSuffix);
        return { name, state: suffix ? getExactSearchState(suffix[1]) : undefined };
      }
    }
    const statewide = !ref?.state && standaloneState(part);
    if (statewide) return { statewide, ref };
    if (ref) return { ref, name: part.slice(ref.start, "end" in ref ? ref.end : undefined) };
    // Keep a named but unmatched list member available for correction.
    if (
      (countyJurisdictionWord.test(part) && !/^(?:compare|which|between|what|is|where|who)\b/i.test(part)) ||
      (parts.length > 1 &&
        /^[\p{L}'’-]+(?:\s+[\p{L}'’-]+){0,3}$/u.test(part) &&
        !/\b(?:compar\w*|counties|rent|income|population|gdp|latest|which|higher|lower|year|growth|figure|add)\b/i.test(
          part,
        ))
    )
      return { name: part };
    return {};
  });
  const qualifiers = new Set(parsed.flatMap((p) => p.ref?.state || []));
  const shared = qualifiers.size === 1 ? [...qualifiers][0] : undefined;
  // A trailing “counties in Texas” qualifies the preceding names in that group.
  const groups: ({ state: StateSite; noun: string } | undefined)[] = [];
  let group: (typeof groups)[number];
  for (let i = parsed.length - 1; i >= 0; i--) {
    const p = parsed[i];
    if (p.ref?.state || (p.statewide && !p.ref)) {
      const noun = [...parts[i].matchAll(pluralJurisdiction)].at(-1)?.[0].toLowerCase();
      group = noun && p.ref?.state ? { state: p.ref.state, noun: jurisdictionPlurals[noun] } : undefined;
    }
    groups[i] = group;
  }
  let expandingStates = false;
  return parsed.flatMap((p, i): CountySlot[] => {
    const groupState = p.countyGroup || (expandingStates && p.statewide);
    expandingStates = !!groupState;
    if (groupState)
      return getCountiesForState(groupState.slug).map((county) => ({ county, state: groupState }));
    // Washington can be a state or a county in a list such as “Washington and Orange counties in Florida”.
    const countyRegion = groups[i]?.state || listRegion;
    if (p.statewide && !p.ref?.matches.some(c => c.state === countyRegion))
      return [{ state: p.statewide, statewide: p.statewide }];
    if (p.unnamed) return [{ state: countyRegion || shared || region }];
    if (!p.ref) return p.name ? [{ name: p.name, state: p.state || countyRegion || region }] : [];
    const hint = [shared, region].find((s) => s && p.ref!.matches.some((c) => c.state === s));
    const slot = resolveSlot(p.ref, countyRegion || hint);
    // In “Baltimore and Calvert counties in Maryland”, the shared noun
    // distinguishes Baltimore County from the independent city of Baltimore.
    const noun = groups[i]?.noun;
    if (noun && slot.candidates?.length) {
      const matches = slot.candidates.filter(c => normalize(c.displayName).endsWith(" " + noun));
      if (matches.length === 1) return [{ county: matches[0], state: matches[0].state, name: p.name }];
    }
    return [{ ...slot, name: p.name }];
  });
}

function uniqueSlots(slots: CountySlot[]) {
  const seen = new Set<string>();
  return slots.filter((slot) => {
    const place = slot.county || slot.statewide;
    if (!place) return true;
    const key = placeKey(place);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Read only a named list here. Whole-region questions use the region directory.
export function regionalCountyComparison(text: string, members: CountySite[]) {
  if (!/[,;&]|\b(?:and|or|versus|vs|against|than)\b/i.test(text)) return;
  const question = text.replace(/(?:,?\s+please)?[?!.]*$/i, "").replace(/^(?:just|only)\s+/i, "");
  const states = new Set(members.map(c => c.state));
  const edition = states.size === 1 ? members[0].state : undefined;
  const measure = countyMeasures.some(m => m.pattern.test(question));
  const choosingPlaces = /^(?:just|only)\b/i.test(text) || countyReference(question, "right")?.start === 0;
  if (!measure && !asksComparison.test(question) && !choosingPlaces) return;
  // Separate the subject from a list so an unfamiliar first name still has a
  // correction slot. Keep the original question for its measure and year.
  let names = question.replace(/\s+in (?:1[789]|20)\d{2}\s*$/i, "").trim();
  const prefix = /^(.*?\b(?:among|between|for|of)\s+|[^,]+,\s*)/i.exec(names);
  if (prefix && countyMeasures.some(m => m.pattern.test(prefix[1])) &&
      !countyJurisdictionWord.test(prefix[1].replace(/^(?:which|what) county\b/i, "")) &&
      !countyReference(prefix[1].replace(/,\s*$/, ""), "left"))
    names = names.slice(prefix[0].length);
  names = names.replace(/^compare\s+/i, "");
  const slots = listSlots(names, undefined, edition);
  if (slots.length < 2 || !slots.some(s => s.county || s.candidates?.length || s.name && countyJurisdictionWord.test(s.name))) return;
  const scoped = slots.map(slot => {
    const included = slot.candidates?.filter(c => members.includes(c));
    if (included?.length === 1) return { county: included[0], state: included[0].state };
    return included?.length ? { ...slot, candidates: included } : slot;
  });
  const query = countyComparisonQuestion("Compare counties by " + question, undefined, undefined, edition);
  if (query) return { ...query, totalGDP: asksForGDPTotal(question) && !query.criteria && !query.trend, slots: uniqueSlots(scoped) };
}

export function asksForGDPTotal(text: string) {
  if (!/\b(?:gdp|gross domestic product)\b/i.test(text) || asksForGDPPerPerson(text) ||
      /\b(?:rank|highest|lowest|higher|lower|largest|smallest|by county|each county|difference|versus|vs|growth|change)\b/i.test(text)) return false;
  return /\b(?:combined|together|altogether|sum|added together)\b/i.test(text) ||
    /\btotal\b/i.test(text) && !asksComparison.test(text);
}

export function countyComparisonQuestion(
  text: string,
  prior?: CountyComparison,
  home?: CountySite,
  edition?: StateSite,
  areaContext?: { area: CityArea; question: string },
  answer?: AnswerRequest,
): CountyComparison | undefined {
  if (
    /\b(?:find|show|search|read|open)\b.*\b(?:articles?|stories|headlines?|coverage|feeds?)\b|\b(?:articles?|stories|headlines?|coverage) (?:about|on|comparing)\b/i.test(
      text,
    )
  )
    return;
  if (prior?.alternative && acceptsComparisonOffer(text)) {
    return { ...prior, measure: prior.alternative, alternative: undefined, criteria: undefined, guidance: undefined };
  }
  if (prior?.alternative && /^no(?:[, ]+(?:thanks|thank you))?[.!?]*$/i.test(text.trim())) {
    return { ...prior, alternative: undefined, guidance: "I kept your places. Which measure would you like to compare instead?" };
  }
  const totalGDP = asksForGDPTotal(text);
  const reply = text.trim().replace(/[.!?]+$/, "").replace(/^(?:and |please )/i, "");
  const replyYear = / (?:in|for) ((?:1[789]|20)\d{2})$/i.exec(reply);
  const operation = replyYear ? reply.slice(0, replyYear.index) : reply;
  const totalReply = /^add (?:those|these|them|the figures)(?: all)? (?:together|up)$/i.test(operation) ||
    /^(?:(?:what(?:['’]s| is| was)|show(?: me)?) )?(?:their |the )?(?:combined (?:real )?gdp|total(?: (?:real )?gdp)?)(?: (?:of|for) (?:them|those counties|these counties))?$/i.test(operation);
  if (prior && totalReply && ["gdp", "real-gdp"].includes(prior.measure?.key || "") && !prior.criteria) {
    const measure = /real gdp/i.test(text) ? countyMeasures.find(m => m.key === "real-gdp") : prior.measure;
    return { ...prior, measure, totalGDP: true, trend: undefined, year: replyYear?.[1] || prior.year, guidance: undefined };
  }
  const region = home?.state || edition;
  const correction = placeCorrection(text);
  if (prior && correction) {
    const target = correction.to.replace(/\s+in\s+/i, ", ");
    const slots = listSlots(target);
    const replacement = slots.length === 1 ? slots[0] : undefined;
    const name = correction.from?.replace(/\s+in\s+/i, " ");
    const indices = prior.slots.flatMap((slot, i) => {
      const place = slot.county || slot.statewide;
      const same = name
        ? place &&
          [
            place.name,
            placeLabel(place),
            slot.county?.displayName,
            slot.county && slot.county.displayName + " " + slot.county.state.name,
          ].some((n) => n && normalize(n) === normalize(name))
        : slot.county && slot.county.name === replacement?.county?.name;
      return same ? [i] : [];
    });
    if (indices.length !== 1 || !replacement || (!replacement.county && !replacement.statewide))
      return { ...prior, guidance: "Choose Change place beside the selection you want to correct." };
    const revised = prior.slots.map((slot, i) => (i === indices[0] ? replacement : slot));
    if (uniqueSlots(revised).length !== revised.length)
      return { ...prior, guidance: "That place is already in this comparison." };
    return { ...prior, slots: revised, guidance: undefined };
  }
  const remove = prior && removalName(text);
  if (prior && remove) {
    const name = normalize(remove).replace(/ in /g, " ");
    const matches = prior.slots.filter((slot) => {
      const c = slot.county;
      const names = c
        ? [
            c.fips,
            ...[c.name, c.displayName].flatMap((n) => [n, n + " " + c.state.abbr, n + " " + c.state.name]),
          ]
        : slot.statewide
          ? [slot.statewide.name, slot.statewide.abbr]
          : [slot.name || ""];
      return names.some((n) => normalize(n) === name);
    });
    if (matches.length !== 1)
      return {
        ...prior,
        guidance: matches.length
          ? "That name matches more than one selection. Include the state when you remove a county."
          : "Choose a selected place to remove, or type its full name and state after “remove”.",
      };
    const slots = prior.slots.filter((s) => s !== matches[0]);
    if (!slots.length && prior.totalGDP)
      return { ...prior, guidance: "The GDP total needs at least one county. Add another county before removing the last one." };
    if (slots.length < 2 && !prior.totalGDP) slots.push({ state: region });
    return { ...prior, slots, guidance: undefined };
  }
  const rank = prior && comparisonRank(text, countyMeasures);
  const sameArea =
    !!areaContext &&
    !/\b(?:in|than|and|or|versus|vs)\b/i.test(text) &&
    /^(?:compare (?:these|both|the) counties|which (?:county|one) (?:is|has) (?:higher|lower|more|fewer) [\w ]+)[.?!]*$/i.test(
      text.trim(),
    );
  const fromAnswer =
    answer?.county && (answer.kind === "gdp" || answer.kind === "data")
      ? text.match(/^compare(?: (?:that|this|it))? (?:with|to) (.+?)[.?!]*$/i)
      : undefined;
  const carried = fromAnswer && answer?.county;
  const subject = carried
    ? (answer?.atlasChoice?.label || "") + " " + answer!.question
    : sameArea && /^compare /i.test(text)
      ? areaContext.question
      : text;
  const realGDP = countyMeasures.find((m) => m.key === "real-gdp")!.pattern.test(subject);
  const crime = countyCrimeMeasure(subject);
  const requested = countyMeasures.filter((m) =>
    "domain" in m && m.domain === "public-safety"
      ? m.key === crime?.key
      : m.pattern.test(m.key === rentBurden.key ? subject : subject.replace(rentBurden.pattern, " ")) && !(m.key === "gdp" && realGDP),
  );
  const alternative = asksForGDPPerPerson(subject)
    ? { key: realGDP ? "real-gdp" : "gdp", pattern: perPersonGDP, message: perPersonGDPMessage }
    : relatedSurveyMeasure(subject);
  const than = text.match(/\bthan (.+?)(?=\s+(?:among|across|using|in (?:1[789]|20)\d{2})\b|[?!]|$)/i);
  if (than && !alternative && requested.length > 1) {
    const baseline = listSlots(than[1], home, region);
    const clauses = text.slice(0, than.index).split(/\band\b/i);
    const criteria = requested.map((measure) => {
      const clause = clauses.find((part) => measure.pattern.test(part)) || "";
      const direction = /\b(lower|less|cheaper|smaller|fewer)\b/i.test(clause)
        ? ("lower" as const)
        : /\b(higher|more|greater|larger)\b/i.test(clause)
          ? ("higher" as const)
          : undefined;
      return { measure, direction };
    });
    if (baseline.length === 1 && criteria.every((c) => c.direction)) {
      const among = text.match(/\b(?:among|across|using) (.+?)(?:[?!]|$)/i);
      const candidates = among ? listSlots(among[1], home, baseline[0].state || region) : prior?.slots || [];
      return {
        slots: uniqueSlots([...baseline, ...candidates]),
        measure: requested[0],
        criteria,
        year: text.match(/\b(?:1[789]|20)\d{2}\b/)?.[0] || prior?.year,
      };
    }
  }
  const periodYears = (question: string) => question.replace(/chained 2017 (?:U\.S\. )?dollars/gi, "").match(/\b(?:1[789]|20)\d{2}\b/g);
  const population = (requested.length ? requested[0] : prior?.measure)?.key === "population";
  const window = population ? populationWindow(text) : undefined;
  const placeQuestion = window ? text.replace(window.phrase, " ").trim() : text;
  const questionYears = periodYears(text);
  const years = window ? [...new Set([String(window.start), String(window.end)])]
    : [...new Set(questionYears || periodYears(subject) || [])];
  const windowReply = window && /^(?:(?:what|how) about|and|compare them|show me)?[?.! ]*$/i.test(placeQuestion);
  const followTrend = !!prior?.measure && !prior.criteria && (windowReply || trendReply(placeQuestion));
  const trend = (window && years.length > 1) || changeQuestion.test(subject) || followTrend || (!!carried && /\bsince (?:1[789]|20)\d{2}\b/i.test(subject));
  const add = prior && text.match(/^(?:please )?(?:add|include|also compare|and)\s+(.+?)[?!.]*$/i);
  let added: CountySlot[] | undefined;
  if (add) {
    const regions = new Set(prior.slots.map((s) => s.state).filter(Boolean));
    const extra = listSlots(add[1], home, regions.size === 1 ? [...regions][0] : region);
    if (
      extra.some(
        (s) => s.county || s.statewide || s.candidates?.length || (s.name && countyJurisdictionWord.test(s.name)),
      )
    )
      added = uniqueSlots([...prior.slots, ...extra]);
  }
  const hasCounty = countyJurisdictionWord.test(text) || (text.match(cityJurisdictions)?.length || 0) >= 2;
  const shorthand = (!!alternative || requested.length > 0) && (asksRelative.test(text) || /\ball in\b/i.test(text));
  const totalPlaces = totalGDP && /\b(?:gdp|gross domestic product)\s+(?:of|for|in|across)\s+(.+)$/i.exec(text);
  const listText = totalPlaces ? totalPlaces[1].replace(/\s+(?:in|for) (?:1[789]|20)\d{2}[?!. ]*$/i, "") : placeQuestion;
  const potentialList =
    (hasCounty || totalGDP || asksComparison.test(text) || shorthand) &&
    (asksComparison.test(text) || requested.length || asksRelative.test(text))
      ? listSlots(listText, home, region)
      : [];
  // A single county with two economic reporting years is a time comparison.
  if (!carried && years.length >= 2 && requested.some(m => "series" in m) && potentialList.length === 1 && potentialList[0].county &&
      !/\b(?:another|other|more) count(?:y|ies)\b/i.test(text)) return;
  const namedList =
    potentialList.length >= 2 && potentialList.every((s) => s.county || s.statewide || s.candidates?.length);
  const isNew = !followTrend && (
    !!carried ||
    (totalGDP && potentialList.length >= 2) ||
    sameArea ||
    (namedList &&
      (asksComparison.test(text) ||
        countyGroup.test(text) ||
        /\b(?:and|or|than|between|against)\b|[,;].*[,;]/i.test(text)) &&
      !/\baccording to\b/i.test(text) &&
      (hasCounty ||
        ((potentialList.length >= 3 || shorthand || window) && potentialList.every((s) => s.county || s.candidates?.length))) &&
      !countyCountQuestion.test(text)) ||
    (hasCounty &&
      (asksComparison.test(text) ||
        (trend && /\b(?:and|or|than)\b/i.test(text)) ||
        (asksRelative.test(text) &&
          (/\bthan\b/i.test(text) ||
            (/^(?:which|where|who|does|is|between)\b/i.test(text) && /\b(?:or|and)\b|,/i.test(text))))) &&
      !countyCountQuestion.test(text)));
  if (!isNew && !added && !rank && !followTrend) {
    if (!prior) return;
    const reply = text.trim().replace(/[?!.]+$/, "");
    const allIn = /^(?:they(?:’re|'re| are) )?(?:both|all)(?: (?:are )?in)? (.+)$/i.exec(reply);
    const stateReply = getExactSearchState(allIn?.[1] || reply);
    const pending = prior.slots.filter(s => !s.county && !s.statewide);
    if (stateReply) {
      const matches = pending.filter(s => s.candidates?.some(c => c.state === stateReply));
      if (matches.length === 1 || (allIn && matches.length)) {
        return {
          ...prior, guidance: undefined,
          slots: prior.slots.map(s => matches.includes(s) ? resolveSlot({ matches: s.candidates!, state: stateReply }) : s),
        };
      }
      if (matches.length > 1)
        return { ...prior, guidance: "Which county is in " + stateReply.name + "? Type its name and state, or say “all in " + stateReply.name + "”." };
    }
    if (pending.length === 1 && !pending[0].name && /[,;&]|\b(?:and|or)\b/i.test(reply)
      && !requested.length && !asksComparison.test(reply)) {
      const names = listSlots(reply, home, pending[0].state || region);
      if (names.length >= 2 && names.every(s => s.county || s.candidates?.length))
        return { ...prior, guidance: undefined, slots: uniqueSlots(prior.slots.flatMap(s => s === pending[0] ? names : [s])) };
    }
    if (pending.length) {
      const ref = countyReference(reply, "either");
      if (ref && "end" in ref && ref.start === 0 && ref.end === reply.length) {
        const replacement = resolveSlot(ref, pending.length === 1 ? pending[0].state : undefined);
        const county = replacement.county;
        const matches = county && pending.filter(s => s.candidates?.includes(county));
        const target = matches?.length === 1 ? matches[0] : pending.length === 1 ? pending[0] : undefined;
        if (county && target && !prior.slots.some(s => s.county === county))
          return { ...prior, guidance: undefined, slots: prior.slots.map(s => s === target ? replacement : s) };
      }
    }
    let remainder = text.replace(/^(?:(?:now|please) )?(?:compare|show(?: me)?|switch to|use)\s+/i, "").replace(
      /^(?:which (?:one|county) (?:has|is) (?:the )?(?:higher|lower|larger|smaller) )/i,
      "",
    );
    if (alternative) remainder = remainder.replace(alternative.pattern, " ");
    for (const measure of requested) remainder = remainder.replace(measure.pattern, " ");
    remainder = remainder.replace(/\b(?:mean|average|growth)\b/gi, " ");
    remainder = remainder
      .replace(/\b(?:1[789]|20)\d{2}\b/g, " ")
      .replace(/\b(?:and|what|how|about|in|for|the|year|instead|latest|figure|please)\b|[?.!,]/gi, " ")
      .trim();
    if (remainder || (!alternative && !requested.length && !years.length && !/\blatest\b/i.test(text))) return;
  }
  const base: CountyComparison =
    isNew && !added
      ? { slots: [{ state: home?.state || edition }, { state: home?.state || edition }] }
      : { ...prior! };
  if (!base.alternative || alternative || requested.length) {
    base.guidance = undefined;
    base.alternative = undefined;
  }
  base.rank = rank || (asksForLowerFigure(text) ? "low" : undefined);
  if (added) base.slots = added;
  else if (carried && fromAnswer) {
    const targets = listSlots(fromAnswer[1], home, carried.state);
    base.slots = uniqueSlots([{ county: carried, state: carried.state }, ...targets]);
    if (base.slots.length < 2) base.slots.push({ state: carried.state });
  } else if (isNew) {
    const slots = sameArea ? [] : potentialList;
    const city = slots.length < 2 && /\bcounties\b/i.test(text) ? findCityReference(text, region) : undefined;
    const area = sameArea ? areaContext.area : city?.places.length === 1 ? city.places[0] : undefined;
    if (area && area.counties.length >= 2) {
      base.slots = area.counties.map((county) => ({ county, state: county.state }));
    } else if (slots.length) {
      base.slots = uniqueSlots(slots);
      if (base.slots.length < 2) base.slots.push({ state: region });
    } else if (home && /^compare (?:two )?counties[.!?]*$/i.test(text.trim())) {
      base.slots[0] = { county: home, state: home.state };
    }
  }
  if (alternative) {
    base.measure = undefined;
    base.criteria = undefined;
    base.guidance = alternative.message;
    base.alternative = countyMeasures.find(m => m.key === alternative.key);
  } else if (/\b(?:mean|averag(?:e|es))\b/i.test(text.replace(meanCommute, ""))) {
    base.measure = undefined;
    base.guidance = "Choose one of the listed measures to compare these places.";
  } else if (requested.length) {
    base.criteria = requested.length > 1 ? requested.map(measure => ({measure})) : undefined;
    base.measure = requested[0];
    if (base.trend && prior?.measure?.key !== base.measure.key)
      base.trend = { from: base.trend.from, to: base.trend.to };
    if (requested.includes(rentBurden) && /relative to|share of|percentage of/i.test(subject))
      base.guidance = "The housing desk measures rent burden. A lower percentage means fewer renter households spend at least 35% of income on rent.";
  }
  if (trend || (years.length === 2 && base.measure && !base.criteria)) {
    const sorted = years.sort();
    const previous = base.trend;
    const direction = /\b(?:drop(?:ped)?|fell|falling|declin(?:e|ed|ing)|decreas(?:e|ed|ing)|going down)\b/i.test(subject)
      ? "decline" : /\b(?:gained|grew|grow(?:th|ing|n)?|increas(?:e|ed|ing)|rose|rising|going up)\b/i.test(subject)
        ? "increase" : previous?.direction;
    base.trend = {
      annual: population && (!!window || (!sorted.length && previous?.annual)) || undefined,
      from: sorted[0] ?? previous?.from,
      to: sorted.length ? sorted[1] : previous?.to,
      direction,
      least: /\b(?:least|less|smallest)\b/i.test(subject) ? true
        : /\b(?:largest|larger|biggest|greatest|more|most|faster|fastest)\b/i.test(subject) ? false : previous?.least,
      amount: /\b(?:in dollars|dollar (?:increase|change|growth|decline)|by (?:dollar )?amount)\b/i.test(subject)
        ? true : /\b(?:percent(?:age)?|faster|fastest)\b/i.test(subject) ? false : previous?.amount,
    };
    base.sort = undefined;
    base.year = undefined;
    if (sorted.length > 2) {
      base.trend = undefined;
      base.measure = undefined;
      base.guidance = "Choose a start year and an end year for a change comparison.";
    }
  } else if (years.length > 1) {
    base.year = undefined;
    base.measure = undefined;
    base.guidance = "Compare one year at a time. Choose a measure, then enter the year you want.";
  } else if (years.length || /\blatest\b/i.test(text)) {
    base.year = years[0];
    base.trend = undefined;
  }
  if (base.criteria && (base.trend || !base.measure)) {
    base.criteria = undefined;
    base.measure = undefined;
    base.guidance ||= "Choose one measure for a comparison across years.";
  }
  if (totalGDP) base.totalGDP = true;
  else if (rank || asksRelative.test(text) || asksComparison.test(text) && !added) base.totalGDP = undefined;
  if (base.criteria || base.trend || !["gdp", "real-gdp"].includes(base.measure?.key || "")) base.totalGDP = undefined;
  return base;
}

export type CountyFigure = {
  text: string;
  period?: string;
  value?: number;
  basis?: string;
  countyGDP?: boolean;
  note?: string;
  source?: string;
  url?: string;
  kind?: "currency" | "number" | "percent" | "duration";
  unit?: string;
  margin?: number;
  coverage?: number;
};

export type CountySeries = { years: string[]; figure: (year?: string) => CountyFigure };
const missing = (year?: string): CountyFigure => ({
  text: year ? `No published figure for ${year}.` : "No published figure.",
});
function availableYears(dates: (string | undefined)[]) {
  return [...new Set(dates.flatMap((d) => d?.match(/^(?:1[789]|20)\d{2}\b/)?.[0] || []))];
}

export async function countySeries(
  county: CountySite,
  measure: Measure,
  signal: AbortSignal,
): Promise<CountySeries> {
  if (measure.key === "population") {
    const row = await countyPopulation(county.fips);
    signal.throwIfAborted();
    const years = availablePopulationYears(row).map(String);
    return {years, figure(year = years.at(-1)) {
      const y = Number(year);
      const value = row[y - firstPopulationYear];
      if (value == null) return missing(year);
      const source = countyPopulationSource(county.fips, y)!;
      return {value, text: value.toLocaleString("en-US"), period: "July 1, " + year,
        kind: "number", basis: "Census July resident estimate|" + year, source: source.name, url: source.url};
    }};
  }
  if ("series" in measure) {
    const data = await fetchCountyEconomicData(county.state.slug, county.slug, signal);
    if (data.county?.fips !== county.fips) throw new Error("County mismatch");
    const metric = data.metrics.find((m) => m.key === measure.series);
    if (!metric) return { years: [], figure: missing };
    const credit = { source: metric.source + " via FRED", url: metric.seriesUrl };
    return {
      years: availableYears([
        metric.latest?.date,
        metric.previous?.date,
        ...(metric.observations || []).map((o) => o.date),
      ]),
      figure(year) {
        const point = economicObservation(metric, year);
        if (!point) return { ...missing(year), ...credit };
        const kind = metric.valueKind === "percent" ? "percent" : "currency";
        const value = point.value * (metric.valueKind === "currency-thousands" ? 1000 : 1);
        return {
          countyGDP: metric.seriesId === "GDPALL" + county.fips && metric.frequency === "Annual" &&
            /^\d{4}-01-01$/.test(point.date) && metric.source === "U.S. Bureau of Economic Analysis" &&
            ((metric.units === "Thousands of U.S. Dollars" && metric.valueKind === "currency-thousands") ||
             (metric.units === "U.S. Dollars" && metric.valueKind === "currency")),
          text: formatAtlasValue(value, kind),
          value,
          kind,
          period: point.date.slice(0, 4),
          basis:
            metric.source &&
            metric.units &&
            [metric.key, metric.source, metric.units, metric.frequency, point.date].join("|"),
          ...credit,
        };
      },
    };
  }
  const doc = await fetchGuideAtlasDomain(county, measure.domain, signal);
  if (doc.county?.fips !== county.fips || doc.domain?.slug !== measure.domain)
    throw new Error("County desk mismatch");
  const m = doc.metrics.find((m) => m.key === measure.key);
  if (!m) return { years: [], figure: missing };
  const credit = { source: m.source.name, url: m.source.url };
  const latestYear = m.date?.slice(0, 4) || m.vintage?.match(/^(\d{4})(?:$| ACS\b)/i)?.[1];
  return {
    years: availableYears([latestYear, ...(m.suppressed ? [] : m.observations || []).map((o) => o.date)]),
    figure(year) {
      if (m.suppressed && (!year || latestYear === year))
        return { text: "Suppressed", period: atlasMetricVintage(m), note: m.suppressionReason, ...credit };
      if (m.suppressed) return { ...missing(year), ...credit };
      const latest = !year || latestYear === year;
      const observations = m.observations?.filter((o) => o.date.startsWith(year || "")) || [];
      const point = observations.length === 1 ? observations[0] : undefined;
      const value = latest ? m.value : point?.value;
      if (value === undefined || !Number.isFinite(value)) return { ...missing(year), ...credit };
      const period = latest ? atlasMetricVintage(m) : point!.date;
      const note = [
        latest &&
          m.marginOfError !== undefined &&
          `Margin of error ±${formatAtlasValue(m.marginOfError, m.valueKind, m.unit)}`,
        measure.domain === "public-safety" && m.description,
        m.modeledEstimate && "Modeled estimate",
        m.preliminary && "Preliminary",
      ]
        .filter(Boolean)
        .join(" · ");
      const kind =
        m.valueKind === "currency" || m.valueKind === "number" || m.valueKind === "percent" || m.valueKind === "duration"
          ? m.valueKind
          : undefined;
      return {
        text: formatAtlasValue(value, m.valueKind, m.unit),
        period,
        value,
        kind,
        unit: m.unit,
        margin: latest ? m.marginOfError : undefined,
        coverage: measure.domain === "public-safety" ? m.coveragePercent : undefined,
        basis:
          kind &&
          (latest ? m.vintage || m.date : point?.date) &&
          m.source.id &&
          m.unit &&
          [m.key, m.source.id, m.valueKind, m.unit, period, latest ? m.date : point?.date].join("|"),
        note,
        ...credit,
      };
    },
  };
}

const statewideMeasures: Partial<Record<string, "population" | "income" | "rent" | "homeValue">> = {
  population: "population",
  income: "income",
  "median-gross-rent": "rent",
  "median-home-value": "homeValue",
};

export function addCountiesToStateComparison(
  question: string,
  prior: Comparison,
): CountyComparison | undefined {
  if (!/^(?:please )?(?:add|and|include|also compare)\b/i.test(question) || !countyJurisdictionWord.test(question))
    return;
  const measure =
    prior.metrics.length === 1
      ? countyMeasures.find((m) => statewideMeasures[m.key] === prior.metrics[0])
      : undefined;
  return {
    slots: prior.places.map((state) => ({ state, statewide: state })),
    measure,
    year: prior.years.length === 1 ? String(prior.years[0]) : undefined,
  };
}

// Mixed selections use the same statewide snapshot as the state comparison desk.
export function comparisonSeries(
  place: ComparisonPlace,
  measure: Measure,
  signal: AbortSignal,
  archiveGDP = false,
): Promise<CountySeries> {
  if ("fips" in place && archiveGDP && (measure.key === "gdp" || measure.key === "real-gdp")) {
    return archivedGDPMetric(place.fips, measure.key === "real-gdp").then(metric => {
      signal.throwIfAborted();
      if (!metric) return {years: [], figure: missing};
      const years = metric.observations.map(o => o.date.slice(0,4));
      return {years, figure(year = years.at(-1)) {
        const value = economicObservation(metric, year)?.value;
        if (value == null) return missing(year);
        return {value, text: value.toLocaleString("en-US", {style:"currency", currency:"USD", maximumFractionDigits:0}),
          period: year + (measure.key === "real-gdp" ? " · chained 2017 dollars" : " · current dollars"),
          kind: "currency" as const, basis: "CAGDP1|" + countyGDPRelease.date + "|" + metric.units + "|" + year,
          source:"BEA county GDP summary · " + countyGDPRelease.date, url:countyGDPRelease.url, countyGDP: measure.key === "gdp"};
      }};
    });
  }
  if ("fips" in place) return countySeries(place, measure, signal);
  const metric = statewideMeasures[measure.key];
  const row = stateData[place.name];
  if (!row || !metric)
    return Promise.resolve({
      years: [],
      figure: () => ({ text: "No statewide figure for this measure in Fetch." }),
    });
  const years = metric === "population" ? Object.keys(row.population).sort() : ["2024"];
  return Promise.resolve({
    years,
    figure(year = years.at(-1)) {
      if (!year || !years.includes(year)) return missing(year);
      if (metric === "population") {
        const value = row.population[year];
        const source = populationSourceFor(Number(year))!;
        return {
          text: formatAtlasValue(value, "number"),
          value,
          kind: "number",
          period: "July 1, " + year,
          basis: "Census July resident estimate|" + year,
          note: Number(year) <= 1969 ? populationPrecision : undefined,
          source: source.name,
          url: source.url,
        };
      }
      const [value, margin] = row[metric];
      const descriptor = stateMeasures.find((m) => m.key === metric)!;
      const table = "table" in descriptor ? descriptor.table : "";
      return {
        text: formatAtlasValue(value, "currency"),
        value,
        margin,
        kind: "currency",
        note: "Margin of error ±" + formatAtlasValue(margin, "currency"),
        period: "2020–2024 survey estimate",
        basis: [measure.key, "census-acs", "currency", "Dollars", "2024 ACS 5-year", "2024-12-31"].join("|"),
        source: "Census survey table " + table,
        url: "https://data.census.gov/table/ACSDT5Y2024." + table,
      };
    },
  });
}
