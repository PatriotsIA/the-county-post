import { getExactSearchState } from "../data/place-search";
import type { ComparisonPlace } from "./fetch-county-comparison";
import { namesCounty } from "./fetch-guide";
import type { ChatLink } from "./fetch-chat-context";

export const rankQuestions = {
  low: "Open the lowest result",
  high: "Open the highest result",
  winner: "Open the winner",
  fastest: "Open the fastest-growing county",
};
export type ResultRank = keyof typeof rankQuestions;

export type ResultChoices = { reason: "tie" | "name"; places: ComparisonPlace[]; savedLinks?: ChatLink[] };

export function matchesResultName(place: ComparisonPlace, name: string) {
  return "fips" in place ? namesCounty(name, place) : getExactSearchState(name) === place;
}

// Short replies only select from the list in the active clarification.
export function resultChoiceReply(text: string, choices: ResultChoices) {
  const reply = text.trim().replace(/[.!?]+$/, "").replace(/[, ]+please$/i, "").trim();
  const command = reply.replace(/^(?:please )?(?:open|take me to|go to|bring me to) /i, "");
  const selection = command.replace(/^(?:option|choice|number)\s+#?/i, "").replace(/^#/, "");
  if (/^0+$/.test(selection)) return [];
  const ordinal = requestedResult("open " + selection);
  if (typeof ordinal === "number") {
    const place = choices.places.at(ordinal);
    return place ? [place] : [];
  }
  const name = command.replace(/^(?:the (?:one|county|place) (?:in|from)|in)\s+/i, "").replace(/^the (.+) one$/i, "$1");
  const state = getExactSearchState(name);
  if (state) {
    const matches = choices.places.filter(place => ("fips" in place ? place.state : place) === state);
    if (matches.length || command === reply) return matches;
  }
  const matches = choices.places.filter(place => matchesResultName(place, name));
  if (matches.length) return matches;
}

export function acceptsComparisonOffer(text: string) {
  return /^(?:(?:yes|yep|yeah|ok(?:ay)?|sure)(?:[, ]+(?:please|use (?:it|that)|go ahead))?|use (?:that|it)(?: instead)?|go ahead)[.!?]*$/i.test(text.trim());
}

export function asksForLowerFigure(text: string) {
  if (/\b(?:cheaper|cheapest|fewest|lowest|smallest|lower|smaller)(?=\s*[,?!]|$|\s+(?:in|among|between|than|for)\b)/i.test(text)) return true;
  return /\b(?:has|had|is|was|are|were|with|the)\s+(?:(?:a|the)\s+)?(?:lowest|lower|smallest|smaller|fewest|fewer|least|cheapest|cheaper)\b/i.test(
    text,
  );
}

// Recognize a short follow-up only when its subject is fully accounted for.
export function comparisonRank(text: string, measures: readonly { pattern: RegExp }[]) {
  let rest = text.toLowerCase().trim();
  const lead =
    /^(?:and )?(?:which(?: (?:one|place|state|county|of (?:them|these)))?|who|where) (?:is|has|had|was|has got) (?:the )?(highest|higher|largest|larger|most|lowest|lower|smallest|smaller|fewest|least|cheapest|cheaper)\b/.exec(
      rest,
    );
  if (!lead) return;
  rest = rest.slice(lead[0].length);
  if (/^(?:most|fewest|fewer)$/.test(lead[1])) rest = rest.replace(/^ (?:people|residents)\b/, " ");
  for (const measure of measures) rest = rest.replace(measure.pattern, " ");
  rest = rest.replace(/\b(?:in|for) (?:19|20)\d{2}\b|\b(?:value|figure|one|please)\b|[?.!,]/g, "").trim();
  if (!rest) return asksForLowerFigure(lead[0]) ? "low" : "high";
}

export function removalName(text: string) {
  return /^(?:please )?(?:remove|drop|leave out)\s+(.+?)(?: from (?:the|this|our) (?:comparison|list))?[.?!]*$/i.exec(
    text.trim(),
  )?.[1];
}

export function placeCorrection(text: string) {
  const swap = /^replace (.+?) with (.+?)[.!?]*$/i.exec(text);
  if (swap) return { from: swap[1], to: swap[2] };
  const fix = /^(?:no[, ]+)?(?:i meant|change (?:it|that|the place) to) (.+?)[.!?]*$/i.exec(text);
  if (fix) return { from: undefined, to: fix[1] };
}

export function requestedPercentGap(question: string) {
  const match = /^(?:and )?(?:how much (higher|lower|more|less)(?: (?:is|was) (?:that|it))? (?:in percent(?:age terms)?|as a percentage)|(?:what|how many) percent (higher|lower|more|less)(?: (?:is|was) (?:that|it))?)[?!.]*$/i.exec(question);
  if (match) return /lower|less/i.test(match[1] || match[2]) ? "lower" : "higher";
}

type GapFigure = { name: string; value: number; text: string };
export function percentGapAnswer(direction: "higher" | "lower", a: GapFigure, b: GapFigure) {
  const [lower, higher] = a.value <= b.value ? [a, b] : [b, a];
  const [base, other] = direction === "higher" ? [lower, higher] : [higher, lower];
  if (base.value <= 0) return "The baseline for " + base.name + " is zero or negative, so a relative percentage would be misleading.";
  const percent = Math.abs(other.value - base.value) / base.value * 100;
  const formatted = percent.toLocaleString("en-US", {maximumFractionDigits: 2});
  const answer = percent === 0 ? "The percentage difference is 0%." :
    other.name + " is " + (formatted === "0" ? "less than 0.01" : formatted) + "% " + direction + " than " + base.name + ".";
  return answer + " The baseline is " + base.name + " (" + base.text + ").";
}

export function relativeYearRequest(question: string) {
  const match = /^(?:(compare (?:that|this|it|them)(?: (?:with|to|against))?|(?:what|how) about|and|show(?: me)?|in)\s+)?(?:the |a |one )?(previous year|prior year|following year|next year|year (?:before|earlier|after|later))(?: instead)?[?!.]*$/i.exec(question);
  if (match) return {offset: /before|earlier|previous|prior/i.test(match[2]) ? -1 : 1, both: /^compare/i.test(match[1] || "")};
}

export function requestedSort(question: string, trend = false) {
  const text = question.trim().toLowerCase().replace(/[.?!]+$/, "").replace(/,? please$/, "");
  const match = /^(?:please )?(?:sort|rank|order|list|put|show) (?:them |these |the (?:states|counties|places|results) )?(?:in order |by (?:rent|price|value) )?(?:from )?(.+)$/.exec(text);
  let order = match?.[1] || text;
  if (trend) {
    if (/^by (?:growth|change)$/.test(order)) return "high";
    order = order.replace(/^by (?:growth|change)[, ]+/, "").replace(/^(highest|lowest) change first$/, "$1 first");
  }
  if (/^(?:(?:low|lowest|smallest|cheapest) to (?:high|highest|largest|most expensive)|(?:lowest|smallest|cheapest) first|ascending)$/.test(order)) return "low";
  if (/^(?:(?:high|highest|largest|most expensive) to (?:low|lowest|smallest|cheapest)|(?:highest|largest|most expensive) first|descending)$/.test(order)) return "high";
}

const ordinals = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];

export function requestedResult(question: string): number | ResultRank | {name: string} | undefined {
  const destination = /^(?:please )?(?:take me to|open|go to|bring me to) (?:the )?(.+?)[.!?]*$/i.exec(question.trim())?.[1].toLowerCase();
  if (!destination) return;
  if (/^(?:winner|winning (?:state|county)|leading result)$/.test(destination)) return "winner";
  if (/^(?:(?:one|state|county|place) that grew (?:the )?fastest|fastest[- ]growing (?:one|state|county|place))$/.test(destination)) return "fastest";
  const extreme = /^(?:state|county|one|place) with the (highest|lowest)(?: (?:figure|value|result))?$/.exec(destination);
  if (extreme) return extreme[1] === "highest" ? "high" : "low";
  const part = /^(?:(?:state|result) (?:number )?)?([a-z]+|most expensive|\d+(?:st|nd|rd|th)?)(?: one| result| state| county| place)?$/.exec(destination)?.[1];
  if (!part) return {name: destination};
  if (part === "last") return -1;
  if (["cheapest", "lowest", "smallest"].includes(part)) return "low";
  if (["highest", "largest", "most expensive"].includes(part)) return "high";
  const position = ordinals.indexOf(part);
  if (position >= 0) return position;
  if (/^[1-9]\d*(?:st|nd|rd|th)?$/.test(part)) return parseInt(part, 10) - 1;
  return {name: destination};
}

// A trend reply may reuse the displayed places only when the whole question
// describes a change, its unit and/or its reporting years.
export function trendReply(text: string) {
  const reply = text.trim().toLowerCase().replace(/[.!?]+$/, "");
  const period = /(?:^|\s)(?:(?:(?:from|between|in) )?(?:19|20)\d{2} (?:to|and|through) (?:19|20)\d{2}|since (?:19|20)\d{2})$/.exec(reply);
  const subject = (period ? reply.slice(0, period.index) : reply).trim();
  if (period && /^(?:what about|how about|and|compare them|how did they compare)?$/.test(subject)) return true;
  if (/^(?:and )?(?:in dollars|as a percentage|by percentage)$/.test(subject)) return true;
  const phrasing = subject.replace(/^which of (?:these|those|the selected) (?:counties|places)\b/, "which county").replace(/ (?:in dollars|by (?:dollar )?amount|as a percentage)$/, "");
  return /^(?:who|which(?: (?:one|county|place))?) (?:grew|gained|increased|rose|fell|dropped|declined) (?:the )?(?:more|most|less|least|faster|fastest)$/.test(phrasing)
    || /^which (?:one|place|county) had the (?:largest|biggest|greatest|smallest) (?:dollar |percentage )?(?:increase|decline|drop|growth)$/.test(phrasing)
    || /^(?:how (?:much )?did (?:they|each(?: county)?|those counties) change|(?:compare |show )?(?:the )?(?:change|growth))$/.test(phrasing);
}
