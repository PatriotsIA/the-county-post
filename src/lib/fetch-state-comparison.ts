import type { ChatLink } from "./fetch-chat-context";
import { asksForLowerFigure, comparisonRank, placeCorrection, removalName, type ResultRank } from "./fetch-comparison-followup";
import { asksForGDPPerPerson, perPersonGDP } from "./fetch-survey-measures";
import { getExactSearchState } from "../data/place-search";
import { states, type StateSite } from "../data/states";

import { explicitCounty, requestedPlace } from "./fetch-guide";

const incomePerPerson = /per (capita|person) income|income per (capita|person)/i;
export const countyCountQuestion = /\b(?:how many|more|most|fewest|number of|count of|fewer) counties\b|\bcounty counts?\b/i;
export const stateMeasures = [
  {
    key: "population",
    label: "Population",
    pattern:
      /\b(population|populations|populous|residents|(?:more|fewer|most|fewest) people|(?:people|folks) (?:live|reside)|pop growth)\b/i,
  },
  { key: "gdp", label: "GDP in current dollars", pattern: /\b(?:GDP|gross domestic product)\b/i },
  { key: "gdpPerCapita", label: "GDP per capita", pattern: perPersonGDP },
  { key: "violentCrime", countyAtlas: {domain: "public-safety", metric: "violent-crime-rate"}, label: "Reported violent crime rate", pattern: /\bviolent (?:offenses?|crime)\b/i },
  { key: "propertyCrime", countyAtlas: {domain: "public-safety", metric: "property-crime-rate"}, label: "Reported property crime rate", pattern: /\bproperty (?:offenses?|crime)\b/i },
  {
    key: "counties",
    label: "Counties in the directory",
    pattern: countyCountQuestion,
  },
  {
    key: "rent", countyAtlas: {domain: "housing", metric: "median-gross-rent"},
    label: "Median monthly gross rent",
    table: "B25064",
    pattern: /\b(rent|rents|renting|rental)\b/i,
  },
  { key: "perCapita", countyAtlas: {domain: "economy", metric: "per-capita-income"}, label: "Per capita income", table: "B19301", pattern: incomePerPerson },
  {
    key: "income", countyAtlas: {domain: "economy", metric: "median-household-income"},
    label: "Median household income",
    table: "B19013",
    pattern: /household income|famil(?:y|ies) (?:earn|income)|how much .*earn|\bincomes?\b/i,
  },
  {
    key: "homeValue", countyAtlas: {domain: "housing", metric: "median-home-value"},
    label: "Median owner-occupied home value",
    table: "B25077",
    pattern: /(?:home|house|housing|property) (?:values?|prices?|costs?)|cost of (?:a )?(?:home|house)/i,
  },
  {
    key: "age", countyAtlas: {domain: "demographics", metric: "median-age"},
    label: "Median age",
    table: "B01002",
    pattern: /\b(age|ages|older|younger|oldest|youngest)\b/i,
  },
  { key: "households", countyAtlas: {domain: "demographics", metric: "households"}, label: "Households", table: "B11001", pattern: /\bhouseholds\b|household count/i },
] as const;
export type StateMeasure = (typeof stateMeasures)[number]["key"];
export type Comparison = {
  places: StateSite[];
  metrics: StateMeasure[];
  years: number[];
  guidance?: string;
  surveyPeriod?: boolean;
  changeUnit?: "amount" | "percent";
  changeBasis?: "annual" | "yearly" | "peak" | "everyYear" | "anyYear";
  editingStates?: boolean;
  rank?: "low" | "high";
  sort?: "low" | "high";
};
const names = states.flatMap((s) => [s.name, s.abbr]).sort((a, b) => b.length - a.length);
const ambiguous = new Set([
  "in",
  "or",
  "me",
  "hi",
  "ok",
  "id",
  "ar",
  "la",
  "ma",
  "oh",
  "de",
  "ne",
  "al",
  "pa",
  "ms",
  "md",
  "co",
]);
const stateToken = new RegExp("\\b(?:" + names.join("|") + ")\\b", "gi");
const followingState = new RegExp("^\\s+(?:(?:the )?state of )?(?:" + names.join("|") + ")\\b", "i");
function stateMentions(text: string) {
  return [...text.matchAll(stateToken)].flatMap(match => {
    const name = match[0];
    const before = text.slice(0, match.index);
    const after = text.slice(match.index! + name.length);
    if (name.length === 2) {
      if (name !== name.toUpperCase() && ambiguous.has(name.toLowerCase())) return [];
      if (!before.trim() && /^(?:hi|oh|ok)$/i.test(name) && /^[,! ]+\s*(?:what|how|could|can|please|show|tell|give)\b/i.test(after)) return [];
      if (/^me$/i.test(name) && /\b(?:show|tell|give|find|get)\s+$/i.test(before)) return [];
      if (/^in$/i.test(name) && !/\b(?:in|of|for|compare|with|versus|and|from|to)\s+$/i.test(before) && (followingState.test(after) || /^\s+(?:the\b|(?:1[789]|20)\d{2}\b)/i.test(after))) return [];
      if (/^or$/i.test(name) && followingState.test(after) && !/\b(?:compare|in|and|with|versus|vs)\s*$/i.test(before)) return [];
    }
    const state = getExactSearchState(name);
    return state ? [{state, index: match.index!, name}] : [];
  });
}

export function namedStates(text: string) {
  return [...new Set(stateMentions(text).map(m => m.state))];
}

const unsupportedMeasure = /\b(unemployment|inflation|poverty|homeownership|broadband|uninsured|disability|school enrollment|commute|vacancy|labor force|traffic deaths|tax(?:es)?|voter turnout|(?:average|mean) (?:\w+ ){0,2}(?:rent|income|age|prices?|value)|household size|cost of living|land area|density|weather)\b/i;
const stateAddition = /^(?:please )?(?:add|include|and|also compare|(?:how (?:does|did|do) (?:it|that|this|they|those) compare|compare (?:it|that|this|them)) (?:to|with|against)|(?:compared? (?:to|with)|versus|vs\.?))\s+/i;
export function addedStates(text: string) {
  const rest = text.replace(stateAddition, "").replace(/(?:\s+(?:in|for) (?:1[789]|20)\d{2})?[.!?]*$/, "");
  return stateAddition.test(text) && (getExactSearchState(rest) || explicitStateList(rest));
}
function stateOnlyReply(text: string) {
  return getExactSearchState(text.replace(/^(?:(?:what|how) about|just|only|now|and|in|for)\s+/i, "")
    .replace(/\s+(?:in |for )?(?:1[789]|20)\d{2}(?=[?.!]*$)/i, "")
    .replace(/\s+(?:instead|only|please)(?=[?.!]*$)/i, "").replace(/[.?!]+$/, ""));
}

// Give an exact state subject precedence over a homonymous town. Any other
// place words (e.g. Portland in Oregon or Kansas City) stay with the locality router.
export function stateFigureSubject(text: string) {
  const mentions = stateMentions(text);
  if (mentions.length !== 1) return false;
  const {index, name} = mentions[0];
  return plainFigureSubject(text.slice(0, index) + " " + text.slice(index + name.length).replace(/^['’]s\b/i, ""));
}

function plainFigureSubject(subject: string) {
  let rest = subject;
  if (!stateMeasures.some(m => m.pattern.test(rest)) && !unsupportedMeasure.test(rest)) return false;
  for (const m of stateMeasures) {
    // The income intent also accepts “how much … earn”; keep any location inside that phrase.
    rest = rest.replace(m.key === "income" ? /household income|incomes?|earn/gi : m.pattern, " ");
  }
  rest = rest.replace(unsupportedMeasure, " ");
  return !rest.replace(/\b(?:what|s|is|are|was|were|does|do|has|have|how|many|much|can|could|you|please|show|tell|give|me|the|a|an|its|of|from|for|in|at|on|as|and|about|here|my|this|state|statewide|people|there|live|median|monthly|gross|average|violent|property|rates?|statistics|latest|current|total|per|capita|person|population|percentage|percent|level|levels|access|between|to|through|(?:1[789]|20)\d{2})\b|[\s?!,.’'–—-]/gi, "");
}

function requestedMetrics(text: string): StateMeasure[] {
  const perCapita = incomePerPerson.test(text);
  const perPerson = asksForGDPPerPerson(text);
  return stateMeasures
    .filter(
      (m) => {
        if (m.key === "gdpPerCapita") return perPerson;
        if (m.key === "gdp" && perPerson) return false;
        if ((m.key === "violentCrime" || m.key === "propertyCrime") && /\bcrime\b/i.test(text)) {
          const specific = /\b(violent|property)\b/i.test(text);
          return !specific || (m.key === "violentCrime" ? /\bviolent\b/i : /\bproperty\b/i).test(text);
        }
        return m.pattern.test(text) && !(m.key === "income" && perCapita && !/household income/i.test(text));
      },
    )
    .map((m) => m.key);
}

function stateMeasureLimitation(text: string, metrics: StateMeasure[]) {
  const unsupportedGDP = metrics.some(m => m === "gdp" || m === "gdpPerCapita") &&
    /\b(?:real|inflation.adjusted|chained|deflator|growth|grew|share|combined|sum)\b/i.test(text);
  const unsupportedCrime = /\b(?:murder|homicide|burglary|theft|arrests?)\b/i.test(text) ||
    (metrics.some(m => m === "violentCrime" || m === "propertyCrime") && /\b(?:how many|counts?|total)\b/i.test(text));
  if (unsupportedGDP) return "The statewide GDP series gives annual output in current dollars. Ask for GDP or GDP per capita for a particular year.";
  if (unsupportedCrime) return "The statewide release provides violent and property offense rates per 100,000 reporting population for 2025. You can ask for either rate.";
}

// Only inherit a reporting year when the reader explicitly continues the conversation
// and the remainder is a whole place. Other desks can still answer their own questions.
export function scopedMeasureReply(text: string) {
  const reply = /^(?:what|how) about (.+?)(?: (?:in|for) ((?:1[789]|20)\d{2}))?[?!.]*$/i.exec(text);
  if (!reply) return;
  const metricFirst = /^(.+?) (?:in|of|for) (.+)$/i.exec(reply[1]);
  const placeFirst = !metricFirst && /^(.+?)[’']s (.+)$/i.exec(reply[1]);
  const subject = metricFirst?.[1] || (placeFirst && placeFirst[2]);
  const place = metricFirst?.[2] || (placeFirst && placeFirst[1]);
  if (!subject || !place || /\b(?:latest|current year|states?|counties)\b/i.test(subject) || unsupportedMeasure.test(subject) || !plainFigureSubject(subject)) return;
  const metrics = requestedMetrics(subject);
  if (metrics.length === 1 && !stateMeasureLimitation(subject, metrics)) return {metric: metrics[0], place, year: reply[2]};
}

export function isSingleStateAnswer(query: Comparison) {
  return query.places.length === 1 && !query.editingStates;
}

function replacementStateList(text: string) {
  const list = /^(?:(?:what|how) about|(?:show (?:me )?)?(?:just|only)|narrow (?:it|that|them|the list) (?:down )?to) (.+?)(?:\s+(?:in|for) (?:1[789]|20)\d{2})?[?.!]*$/i.exec(text)?.[1];
  if (!list) return false;
  const [match] = list.matchAll(stateList);
  return match?.[0] === list && namedStates(list).length > 1;
}

export function oneStateFigure(query: Comparison) {
  return query.metrics.length === 1 && (query.years.length <= 1 || !!query.surveyPeriod &&
    stateMeasures.some(m => m.key === query.metrics[0] && "table" in m));
}

function changePeriod(text: string, previous: number[] = []) {
  const requested = (text.match(/\b(?:1[789]|20)\d{2}\b/g) || []).map(Number);
  const years = requested.length ? requested : previous;
  if (years.length !== 1) return years.length ? [...years].sort((a, b) => a - b) : [2020, 2025];
  const [year] = years;
  return /\b(?:since|from) (?:1[789]|20)\d{2}\b/i.test(text) ? [year, 2025] : [year - 1, year];
}

// An annual rate summarizes the endpoints. A year-by-year request asks for the observations in between.
function changeTiming(text: string) {
  const compound = /\b(?:compound(?:ed)? annual growth rate|CAGR)\b/i;
  if (compound.test(text)) return {basis: "annual" as const, rate: true, text: text.replace(compound, "growth rate")};
  const phrases = [
    ["annual", /\b(?:on average (?:per|each|every|a) year|(?:each|every|per|a) year on average|average (?:annual(?:ized)?|yearly)|annualized|per year|annually|annual|on average)\b/i],
    ["yearly", /\b(?:year[- ]by[- ]year|each year|every year|year[- ]over[- ]year|yearly)\b/i],
    [undefined, /\b(?:overall|cumulative|(?:for|over) the (?:whole|full|entire) period)\b/i],
  ] as const;
  for (const [basis, phrase] of phrases) {
    if (phrase.test(text)) return {basis, rate: false, text: text.replace(phrase, " ").replace(/\s+/g, " ").trim()};
  }
}

const everyYear = /\b(?:every (?:single )?year|each year)\b/i;
const anyYear = /\b(?:ever|in any (?:single )?year|in any of (?:those|the) years|were there any years(?: (?:when|where|that|in which))?)\b/i;

function yearlyDirection(subject: string) {
  const basis = everyYear.test(subject) ? "everyYear" : anyYear.test(subject) ? "anyYear" : undefined;
  if (!basis) return;
  const predicate = subject.replace(basis === "everyYear" ? everyYear : anyYear, " ")
    .replace(/['’]s\s+(?=population|gdp)/g, "").replace(/\s+/g, " ").trim()
    .replace(/^(?:did|has|have|which states?|which of (?:those|these) states)\b\s*/, "")
    .replace(/^(?:the |its |their )?(?:gdp|population|it|they)\b\s*/, "");
  if (/^(?:grow|grew|grown|rise|rose|risen|go up|went up|gone up|increase[ds]?|gain(?:ed)? (?:residents|people))$/.test(predicate))
    return {basis, rank:"high"} as const;
  if (/^(?:fall|fell|fallen|go down|went down|gone down|shrink|shrank|shrunk|decline[ds]?|decrease[ds]?|drop(?:ped)?|lose (?:residents|people)|lost (?:residents|people))$/.test(predicate))
    return {basis, rank:"low"} as const;
}

export function stateChangeQuestion(text: string, prior?: Comparison, edition?: StateSite): (Comparison & {realGDP?: boolean}) | undefined {
  if (everyYear.test(text)) {
    const direction = stateChangeIntent(text, prior, edition);
    if (direction?.changeBasis === "everyYear") return direction;
  }
  const timing = changeTiming(text);
  if (!timing) return stateChangeIntent(text, prior, edition);
  const reply = timing.text.trim().replace(/[?.!,]+$/, "").trim();
  const basisReply = /^(?:and|instead|please|(?:what|how) about(?: that)?|(?:what (?:is|was)|how much (?:is|was)) (?:that|it)|(?:can you )?show(?: me)?(?: (?:that|it|the (?:changes?|growth|figures|numbers)))?|break (?:it|that) down)?$/i;
  const measureReply = /^(?:(?:what(?:['’]s| is| was)|show(?: me)?) )?(?:the )?(?:growth rate|change)(?: instead)?$/i;
  if (prior?.changeUnit && (basisReply.test(reply) || measureReply.test(reply)))
    return {...prior, changeBasis: timing.basis, changeUnit: timing.rate || /growth rate/i.test(reply) ? "percent" : prior.changeUnit, guidance: undefined};
  const change = stateChangeIntent(timing.text, prior, edition);
  if (!change) return;
  const asksForYear = /^(?:(?:in )?(?:which|what) year|when)\b/i.test(text);
  return {...change, changeBasis: asksForYear && change.changeBasis === "peak" ? "peak" : timing.basis,
    changeUnit: timing.rate ? "percent" : change.changeUnit};
}

// Match whole change questions so a city, county, region, or other
// measure mentioned alongside a state stays with its own data desk.
function stateChangeIntent(text: string, prior?: Comparison, edition?: StateSite): (Comparison & {realGDP?: boolean}) | undefined {
  if (prior?.changeBasis === "peak" && /^(?:(?:what|how) about |and )(?:the )?(?:biggest|largest|greatest) (?:drop|decline|loss|gain|increase|jump)[?.!]*$/i.test(text))
    text = text.replace(/^(?:(?:what|how) about |and )/i, "Which year had ");
  const previous = prior?.metrics.length === 1 ? prior.metrics[0] : undefined;
  const gdpContext = previous === "gdp" || previous === "gdpPerCapita";
  const unitReply = prior?.changeUnit && /^(?:(?:what|how) about |and |show (?:me )?)?(?:by |in |as a |as )?(percent(?:age)?|dollars?|dollar amount|number of (?:people|residents)|number|residents|people)(?: instead)?[?.!]*$/i.exec(text);
  if (unitReply) {
    const unit = unitReply[1].toLowerCase();
    if (unit.startsWith("percent") || (gdpContext ? unit.startsWith("dollar") : !unit.startsWith("dollar")))
      return {...prior, changeUnit: unit.startsWith("percent") ? "percent" : "amount", guidance: undefined};
  }
  if (prior?.changeUnit && gdpContext) {
    const measure = /^(?:(?:what|how) about |show (?:me )?)?(?:(?:gdp )?per (capita|person|resident)|(total gdp))(?: instead)?[?!.,]*$/i.exec(text);
    if (measure) return {...prior, metrics: [measure[1] ? "gdpPerCapita" : "gdp"], guidance: undefined};
  }
  const periodReply = prior?.changeUnit && /^(?:(?:what|how) about |and )?(?:(?:from|between|in|since|for) )?(?:1[789]|20)\d{2}(?:\s*(?:[-–—]|to|through|and)\s*(?:1[789]|20)\d{2})?(?: instead)?[?.!]*$/i.test(text);
  if (periodReply) return {...prior, years: changePeriod(text), guidance: undefined};
  const adjusted = /\b(?:real|inflation[- ]adjusted|adjusted for inflation|after inflation|constant[- ]dollars?|chained(?:[- ]dollars?)?)\b/i;
  if (prior?.changeUnit && gdpContext && /^(?:(?:what|how) about |(?:can you )?adjust (?:it |that )?for )?(?:real gdp|inflation|after inflation|adjusted for inflation|inflation[- ]adjusted)(?: instead)?[?.!]*$/i.test(text))
    return {...prior, realGDP: true};
  if (!everyYear.test(text) && !anyYear.test(text) && !/\b(?:grew|growth|grow(?:ing)?|shrank|shrink|fell|fall|declined|gained|gain|add(?:ed)?|lose|lost|loss|jump|increase(?:d)?|decrease(?:d)?|decline|drop(?:ped)?|change(?:d)?)\b/i.test(text)) return;
  if (edition) text = text.replace(/\b(?:my|our|this) state\b/gi, edition.name)
    .replace(/\bhere\s+(?=in )/gi, "").replace(/\bhere\b/gi, "in " + edition.name);
  const explicitGDP = /\b(?:gdp|gross domestic product|economy|economies|economic growth)\b/i.test(text);
  const explicitPopulation = /\b(?:population|people|residents)\b/i.test(text);
  const metric = explicitGDP ? (/\bper (?:capita|person|resident)\b/i.test(text) ? "gdpPerCapita" : "gdp")
    : explicitPopulation ? "population" : previous;
  if (metric !== "population" && metric !== "gdp" && metric !== "gdpPerCapita") return;
  const economic = metric !== "population";
  const mentions = stateMentions(text);
  let subject = text.toLowerCase();
  for (const mention of [...mentions].reverse()) {
    subject = subject.slice(0, mention.index) + " PLACE " + subject.slice(mention.index + mention.name.length);
  }
  subject = subject.replace(/\s+/g, " ");
  const national = /\b(?:(?:(?:across|among|in|of) )?all (?:the |50 )?states(?: and PLACE)?|nationwide|(?:in|across) (?:the )?(?:country|nation|United States|U\.?S\.?))(?=\W|$)/i;
  const explicitNational = national.test(subject);
  // Remove only whole location lists and year expressions. Other words such
  // as “metro”, “county”, “jobs”, or “moved from” keep their original meaning.
  const wording = subject.replace(national, " ")
    .replace(/\b(?:(?:between|from|in)\s+)?(?:1[789]|20)\d{2}\s*(?:[-–—]|to|through|and)\s*(?:1[789]|20)\d{2}\b/gi, " ")
    .replace(/\b(?:in|since|from|for) (?:1[789]|20)\d{2}\b|\bthat year\b/gi, " ")
    .replace(/\b(?:(?:of|among|between|in)\s+)?PLACE\b(?:\s*(?:,\s*(?:and |or )?|and |or |versus |vs\.? |&)PLACE\b)*/g, " ")
    .replace(/[,.?!:]+/g, " ").trim().replace(/\s+/g, " ").toLowerCase();
  const action = wording.replace(/^(?:which|what|whose|who)\b(?: of (?:them|these states|those states)| (?:state(?:['’]s)?|one))?\s*/, "");
  const economicAction = action.replace(/\b(?:in )?(?:constant|chained)[- ]dollars?\b|\b(?:in )?current dollars\b/g, " ")
    .replace(adjusted, " ").replace(/\b(?:nominal|current[- ]dollar)\b/g, " ")
    .replace(/\b(?:gdp|gross domestic product|economy|economies|economic)(?: per (?:capita|person|resident))?\b/g, "gdp")
    .replace(/['’]s\s+gdp/g, "gdp").replace(/\s+/g, " ").trim();
  const inDollars = /\b(?:in dollars?|by dollar amount|dollar (?:increase|gain|decline|loss|change))\b/.test(economicAction);
  const growth = economicAction.replace(/ (?:in dollars|by dollar amount|by percentage|as a percentage)$/, "");
  const economicChange = /^(?:(?:had|has|saw|recorded) (?:the )?(?:fastest|faster|highest|higher|largest|larger|biggest|greatest) (?:dollar |percentage )?(?:gdp (?:growth(?: rate)?|gain|increase|decline|drop|loss)|(?:increase|decline|drop|gain|growth|loss)(?: in gdp)?)|(?:gdp )?(?:grew|shrank|declined|increased) (?:the )?(?:fastest|faster|most|more)|(?:how much did (?:the )?gdp (?:grow|change|increase|decrease)|how did (?:the )?gdp change)|(?:compare |show )?gdp (?:change|growth)(?: rate)?|(?:(?:was|is) (?:the )?)?(?:(?:change|growth rate) (?:of|in) gdp|gdp growth rate))$/.test(growth);
  const count = /^(?:added|gained|lost) (?:the )?(?:most|more) (?:people|residents|population)(?: by percentage)?$/.test(action);
  const rate = /^(?:(?:grew|shrank|declined) (?:the )?(?:fastest|faster)(?: in population)?|(?:had|has|saw|recorded) (?:the )?(?:fastest|highest|largest|biggest) (?:population growth(?: rate)?|percentage (?:growth|increase|decline|drop|loss)(?: in population)?)|(?:is|was) (?:the )?fastest[- ]growing state by population)$/.test(action);
  const gainOrLoss = /^(?:had|has|saw|recorded) (?:the )?(?:largest|biggest|greatest) (?:population (?:gain|loss)|(?:gain|loss) in population)$/.test(action);
  const populationChange = /^(?:how much did (?:the )?population (?:grow|change)|(?:(?:was|is) (?:the )?)?(?:(?:change|growth rate) (?:of|in) population|population growth rate))$/.test(action);
  // The question asks for a year within each selected place. Match the whole
  // subject after place and period removal so county or article requests keep their scope.
  const yearSubject = (economic ? economicAction : action).replace(/^(?:in )?(?:what|which) year\b|^when\b/, "year")
    .replace(/['’]s population/g, "population").replace(/ (?:in dollars|by percentage|as a percentage)$/, "");
  const directionSubject = economic ? wording.replace(adjusted, "").replace(/\b(?:gdp|gross domestic product|economy)(?: per (?:capita|person|resident))?\b/g, "gdp") : wording;
  const direction = yearlyDirection(directionSubject);
  const peakVerb = /^year (?:did )?(?:(?:the )?(?:gdp|population|it) )?(?:grow|grew|increase[ds]?|shrank|shrink|fall|fell|decline[ds]?|drop(?:ped)?) (?:the )?(?:most|fastest)$/.test(yearSubject);
  const peakCount = /^year (?:did )?(?:it )?(?:lose|lost|gain|gained|add|added) (?:the )?most (?:people|residents)$/.test(yearSubject);
  const peakNoun = /^year (?:had|saw|recorded) (?:the )?(?:biggest|largest|greatest|fastest) (?:percentage |dollar )?(?:(?:gdp|population) )?(?:increase|gain|jump|growth|growth rate|drop|decline|loss)(?: in (?:gdp|population))?$/.test(yearSubject);
  const peak = (peakVerb || peakNoun || peakCount) && (economic || !inDollars);
  if (!direction && !peak && (economic ? !economicChange : !count && !rate && !gainOrLoss && !populationChange)) return;
  const named = [...new Set(mentions.map(m => m.state))];
  // A national aggregate is a different series from 50 separate state answers.
  if (direction && explicitNational && !/\b(?:all (?:the |50 )?states|which states)\b/i.test(subject)) return;
  const asksForStates = direction ? /\bwhich states?\b/i.test(subject) : /\bstates?\b/i.test(subject);
  const nationwide = explicitNational || (!named.length && asksForStates && (!prior || prior.places.length < 2));
  const places = nationwide ? states.filter(s => s.abbr !== "DC" || named.includes(s)) : named.length ? named : prior?.places ?? ((peak || direction) && edition ? [edition] : undefined);
  if (!places?.length) return;
  const retainPeriod = prior && (metric === previous || prior.changeUnit) && !explicitNational && (!named.length || prior.changeUnit);
  const period = changePeriod(text, retainPeriod ? prior.years : []);
  if (direction) return {places, metrics:[metric], years:period, rank:direction.rank, changeBasis:direction.basis,
    changeUnit:previous === metric ? prior?.changeUnit ?? "amount" : "amount", realGDP:economic && adjusted.test(text)};
  const rank = /\b(?:lose|lost|loss|shrank|shrink|fell|fall|decline[ds]?|drop(?:ped)?|decrease[ds]?)\b/.test(action) ? "low" : "high";
  if (peak) {
    const explicitRate = /\b(?:fastest|percentage|growth rate)\b/.test(action);
    const previousUnit = previous === metric && (!named.length || !explicitGDP && !explicitPopulation) ? prior?.changeUnit : undefined;
    const changeUnit = inDollars || peakCount ? "amount" : explicitRate ? "percent" : previousUnit ?? "amount";
    return {places, years: period, metrics: [metric], rank, changeBasis: "peak", changeUnit, realGDP: economic && adjusted.test(text)};
  }
  const percentage = economic ? !inDollars && /\b(?:growth|fastest|faster|percentage)\b/.test(economicAction)
    : rate || /\b(?:percentage|growth rate)\b/.test(action);
  return {places, years: period, metrics: [metric], rank, changeBasis: retainPeriod && (prior.changeBasis === "annual" || prior.changeBasis === "yearly") && (!named.length || !explicitGDP && !explicitPopulation) ? prior.changeBasis : undefined, realGDP: economic && adjusted.test(text), changeUnit: percentage ? "percent" : "amount"};
}

// Use the destinations and rank flags captured with the answer the reader saw.
export function stateResultDestination(query: Comparison, target: ResultRank | number, links: ChatLink[]): StateSite | StateSite[] | string {
  if (!query.changeUnit && !oneStateFigure(query)) return "Which measure and year should I use to find that state?";
  if (!query.changeUnit && target === "fastest") return "These figures rank levels. To compare growth, ask how population changed between two years.";
  const byPath = new Map(query.places.map(state => ["/" + state.slug, state]));
  const rows = links.flatMap(link => {
    const state = byPath.get(link.href);
    if (!state || !link.result) return [];
    byPath.delete(link.href);
    return [{state, flags: link.result}];
  });
  if (byPath.size || !rows.length) return "The ranking is unavailable in that answer. Check the figures below, then ask again.";
  if (typeof target === "number") {
    const row = rows.at(target);
    if (!row) return "That position is outside the list of states in this answer.";
    return row.flags.includes("available") ? row.state : "That state has no figure for the requested period.";
  }
  if (query.changeBasis === "everyYear" || query.changeBasis === "anyYear")
    return "These answers check the direction of change in each state. Name a state to open its edition, or ask which state grew fastest.";
  const matches = rows.filter(row => row.flags.includes(target) && row.flags.includes("available"));
  if (matches.length === 1 && rows.every(row => row.flags.includes("available"))) return matches[0].state;
  if (matches.length > 1 && rows.every(row => row.flags.includes("available"))) return matches.map(row => row.state);
  if (query.changeUnit) {
    if (rows.every(row => row.flags.includes("available"))) return "No selected state recorded that kind of change during this period.";
    return query.changeBasis === "peak" ? "A yearly ranking needs a comparable change for every year and state in the question."
      : "A growth ranking needs figures for every selected state at both ends of the period.";
  }
  return "A ranking needs a published figure for every state in the comparison for the same period.";
}

export function stateScopeFollowup(text: string) {
  return stateOnlyReply(text) || addedStates(text) || replacementStateList(text);
}

const stateList = new RegExp(
  "\\b(?:" +
    names.join("|") +
    ")(?:\\s*(?:,\\s*(?:(?:and|or)\\s+)?|;|&|\\b(?:and|or|versus|vs\\.?|with|than|against)\\s+)(?:" +
    names.join("|") +
    ")\\b)+",
  "gi",
);
const everyState = /\b(?:all (?:the |50 )?states|every state)\b/i;

export function explicitStateList(text: string) {
  if (everyState.test(text)) return true;
  const total = namedStates(text).length;
  return (
    total > 1 &&
    [...text.matchAll(stateList)].some(
      (m) =>
        namedStates(m[0]).length === total &&
        !/,\s*$/.test(text.slice(0, m.index)) &&
        !/^\s+(?:city|county|parish|borough)\b/i.test(text.slice(m.index + m[0].length)),
    )
  );
}

const nationalScope = /\b(?:in|across|of) (?:the )?(?:country|nation|United States|U\.?S\.?(?:A\.?)?)(?=\W|$)|\bnationwide\b/i;
export function nationalStateRanking(text: string, prior?: Comparison) {
  if (!/\b(?:which|what) (?:U\.?S\.? )?state (?:has|had|is|was) (?:the )?(?:highest|lowest|largest|smallest|most|fewest|cheapest)\b/i.test(text)) return false;
  if (namedStates(text).length || (!countyCountQuestion.test(text) && /\b(?:county|counties|city|cities)\b/i.test(text))) return false;
  if (!stateMeasures.some(m => m.pattern.test(text)) && !/\bcrime\b/i.test(text)) return false;
  const subject = text.replace(nationalScope, "").replace(/\b(?:in|for|of) (?:1[789]|20)\d{2}\b/gi, "");
  if (/\b(?:in|among|within|across|of|between)\b/i.test(subject)) return false;
  return nationalScope.test(text) || (prior?.places.length ?? 0) < 2;
}

export function comparisonQuestion(
  text: string,
  prior?: Comparison,
  edition?: StateSite,
): Comparison | undefined {
  const correction = placeCorrection(text);
  if (prior && correction) {
    const from = correction.from && getExactSearchState(correction.from);
    const to = getExactSearchState(correction.to);
    if (!correction.from && to && isSingleStateAnswer(prior)) return {...prior, places: [to], guidance: undefined};
    if (!from || !to || !prior.places.includes(from))
      return { ...prior, guidance: "Which state should I replace? Type “replace Texas with Iowa,” for example, or “just Iowa” to see one state." };
    if (from !== to && prior.places.includes(to))
      return { ...prior, guidance: "That state is already in your comparison." };
    return { ...prior, places: prior.places.map(s => s === from ? to : s), guidance: undefined };
  }
  const remove = prior && removalName(text);
  if (remove && prior) {
    const state = getExactSearchState(remove);
    if (state && prior.places.includes(state))
      return { ...prior, places: prior.places.filter((p) => p !== state), guidance: undefined };
    return { ...prior, guidance: "Choose a selected state to remove, or type its full name after “remove”." };
  }
  const rank = prior && comparisonRank(text, stateMeasures);
  if (/^(?:please )?(?:open|go to|take me to|navigate to|find articles)\b/i.test(text)) return;
  if (/\b(county|parish|borough)\b/i.test(text) && !/county counts?/i.test(text)) return;
  const nationwide = nationalStateRanking(text, prior);
  const named = everyState.test(text) || nationwide
    ? states.filter((s) => s.abbr !== "DC" || /\b(?:DC|District of Columbia)\b/i.test(text))
    : namedStates(text);
  const localReference = /\b(?:my state|our state|this state|here)\b/i.test(text);
  const asksCompare = /\b(compar(?:e|ing|ison)|versus|vs\.?|side by side|difference between|than)\b/i.test(text);
  const refersToEdition = !!edition && /\b(?:my|this|our) state\b/i.test(text);
  let places = named;
  if (edition && named.length && asksCompare && localReference && !named.includes(edition)) {
    places = [edition, ...named];
  } else if (edition && !named.length && (refersToEdition || !prior?.places.length)) {
    places = [edition];
  }
  if (named.length === 1 && !stateFigureSubject(text) && explicitCounty(text)) return;
  if (!named.length && (edition || prior) && !refersToEdition && requestedPlace(text)) return;
  const metrics = requestedMetrics(text);
  let years = [...new Set((text.match(/\b(?:1[789]|20)\d{2}\b/g) || []).map(Number))];
  const growth =
    /growth|grew|grown|change(?:d)? (?:in population|since|from)|population change/i.test(text) &&
    metrics.includes("population");
  const singleSurveyPeriod = /2020\s*[-–—]\s*2024|2020 (?:to|through) 2024 (?:ACS|survey|five.year)/i.test(
    text,
  );
  if (growth && years.length < 2) years = [...new Set([years[0] || 2020, 2025])];
  const latest = /^(?:(?:what|how) about |show (?:me )?)?(?:the )?(?:latest|current|most recent|newest|now)(?: (?:available )?(?:year|figures?|numbers?|data))?[.?!]*$/i.test(text);
  const adding = stateAddition.test(text) && !/\binstead\b/i.test(text);
  const replying = !!stateOnlyReply(text) || replacementStateList(text) || (refersToEdition && /^(?:(?:what|how) about )?(?:my|this|our) state[.?!]*$/i.test(text));
  const followup = prior && !/\b(weather|forecast|news|open|take me|stories|tour|help)\b/i.test(text) &&
    (latest || adding || replying || (!named.length && !asksCompare && (rank || metrics.length || years.length || /\b(?:arrests?|murder|homicide|burglary|theft)\b/i.test(text))));
  const numeric = /\b(higher|lower|more|less|fewer|bigger|larger|smaller|highest|lowest)\b/i.test(text);
  const limitation = stateMeasureLimitation(text, metrics);
  const unsupported = unsupportedMeasure.test(text) || !!limitation;
  if (
    !asksCompare &&
    !(places.length && (metrics.length || (unsupported && named.length && !/weather/i.test(text)))) &&
    !(named.length > 1 && numeric) &&
    !followup
  )
    return;
  if (/\b(news|stories|articles|coverage|forecasts?|notices)\b/i.test(text)) return;
  if (!places.length && !prior && !/\bstates?\b/i.test(text)) return;
  const surveyTrend =
    stateMeasures.some(m => "table" in m && metrics.includes(m.key)) &&
    /\b(growth|grew|grown|changed|trend|history|gone up|risen|increased|decreased|over time)\b/i.test(text);
  const keepChange = followup && (!metrics.length || metrics.length === 1 && metrics[0] === prior.metrics[0]) &&
    !latest && (!years.length || years.length === 2) && !rank && !unsupported;
  return {
    changeUnit: keepChange ? prior.changeUnit : undefined,
    changeBasis: keepChange ? prior.changeBasis : undefined,
    sort: followup ? prior.sort : undefined,
    rank: rank || (asksForLowerFigure(text) ? "low" : followup ? prior.rank : undefined),
    surveyPeriod: singleSurveyPeriod || (followup && !latest && !years.length && prior?.surveyPeriod) || false,
    editingStates: /^compare (?:the )?states[?!.]*$/i.test(text) || (followup && !named.length && prior.editingStates) || undefined,
    places: followup && adding
      ? [...new Set([...prior.places, ...places])]
      : places.length ? places : prior?.places || [],
    metrics: unsupported ? [] : metrics.length ? metrics : followup ? prior.metrics : [],
    years: years.length ? years : followup && !latest ? prior.years : [],
    guidance: limitation ?? (unsupported
      ? places.length === 1
        ? `Fetch has no statewide figure for that measure in ${places[0].name}. You can ask for statewide population, GDP or median rent, or name a county to check its data.`
        : "The state measures available here are listed below. Pick one, or open a state edition for its coverage."
      : surveyTrend
        ? "For survey measures Fetch has one five-year estimate, covering 2020–2024. A change over time needs estimates from more than one period."
        : undefined),
  };
}
