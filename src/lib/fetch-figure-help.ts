export const figureTopics = ["sources", "median", "margin", "points", "reliability", "cause", "calculation"] as const;
export type FigureTopic = typeof figureTopics[number];

export const figureQuestions: Record<FigureTopic, string> = {
  sources: "Where did these figures come from?",
  calculation: "How did you calculate the total?",
  cause: "What explains this difference?",
  median: "What does median mean?",
  margin: "What does margin of error mean?",
  points: "What are percentage points?",
  reliability: "How reliable is this comparison?",
};

export const figureExplanations: Record<FigureTopic, string> = {
  sources: "Each result below identifies its source and reporting period when available. Open the source to check the original figures.",
  calculation: "Fetch checks each county’s annual GDP series and reporting year, converts the figures to current U.S. dollars, and adds the unrounded amounts. The county records below show the inputs.",
  cause: "These records measure the selected places. They don’t establish what caused a difference or change.",
  median: "The median is the middle value when the observations are sorted. For median rent, half the rental homes covered by the estimate have rent at or below that amount and half at or above it.",
  margin: "The ± sign shows how much a survey estimate can vary because it comes from a sample. For example, an estimate of $1,000 with a margin of ±$30 has a range of $970 to $1,030.",
  points: "Percentage points measure the gap between two percentages. If 80% of households in one county have internet and 85% in another do, the difference is 5 percentage points.",
  reliability: "Check that both figures cover the same period and population. For survey estimates, look for the ± margin. If the ranges overlap, the ranking alone gives limited evidence of a difference. Check any coverage notes beside the figures.",
};

// Match a complete follow-up so a new question about a named place or news source
// can still go through the normal edition search.
const sourceQuestions = [
  /^where (?:did|does) (?:that|this|the) (?:number|figure|price|quote|estimate) come from$/,
  /^where did you get (?:that|this|the) (?:number|figure|price|quote|estimate)$/,
  /^sources?(?: and dates)?$/,
  /^(?:what(?:'s| is| are)|show(?: me)?|check) (?:the |your |these )?sources?(?: (?:of|for) (?:these|those|the) (?:figures|numbers|data))?$/,
  /^where (?:did|do) (?:these|those|the) (?:numbers|figures|data) come from$/,
  /^where (?:did|do) you get (?:these|those|the|your) (?:numbers|figures|data)(?: from)?$/,
  /^where can i (?:check|verify|find) (?:these|those|the) (?:figures|numbers|sources|data)$/,
];
const reliabilityQuestions = [
  /^how (?:reliable|accurate) (?:is|are) (?:this|that|these|those|the) (?:comparison|difference|figures|numbers|estimates)$/,
  /^is (?:the|this|that) (?:difference|comparison) (?:reliable|significant)$/,
  /^can i trust (?:these|those|the) (?:figures|numbers|estimates)$/,
];

// Used only after resolving a comparison and its named places. A question
// about why a record is missing is a coverage question, not a causal claim.
export function asksForCause(question: string) {
  return /^(?:why\b|what (?:caused|causes|explains|drove|drives|led to|accounts for)\b)/i.test(question.trim()) &&
    !/\b(?:unavailable|missing|no data|no records?|suppressed|different years)\b/i.test(question);
}

export function requestedFigureHelp(question: string): FigureTopic | undefined {
  const text = question.toLowerCase().trim().replace(/’/g, "'").replace(/[?!.]+$/, "")
    .replace(/^(?:(?:can|could) you )?(?:please )?/, "");
  if (/^(?:why(?: is that| is it (?:higher|lower)| did (?:that|it) (?:happen|change))?|(?:what (?:caused|explains|drove|accounts for)|why is there) (?:it|that|(?:this|that|the|a) (?:gap|difference|change|increase|decrease|decline)))$/.test(text)) return "cause";
  if (/^(?:show (?:me )?(?:the |your )?(?:math|calculation)|how (?:did you (?:calculate|get)|was) (?:that|this|it|the total|that total)(?: calculated)?)$/.test(text)) return "calculation";
  if (sourceQuestions.some(pattern => pattern.test(text))) return "sources";
  if (reliabilityQuestions.some(pattern => pattern.test(text))) return "reliability";
  const term = /^(?:(?:what (?:does|do|is|are)|what's|explain) (?:a |the )?)?(median|margins? of error|percentage points?)(?: mean)?$/.exec(text)?.[1];
  if (term === "median") return "median";
  if (term?.startsWith("margin")) return "margin";
  if (term?.startsWith("percentage")) return "points";
}

export function asksAboutRecord(question: string) {
  return requestedFigureHelp(question) === "sources" ||
    /^(?:as of (?:when|what date)|how (?:old|recent) (?:is|are) (?:that|this|these|those)(?: (?:data|numbers|price|estimate|figures?))?|what (?:year|date) (?:is|was) (?:that|this)(?: (?:from|for))?|what (?:are the units|does (?:that unit|cwt|hundredweight) mean)|is (?:that|this|it) per (?:head|hundred(?:weight| pounds)|100 (?:lb|pounds))(?: or per (?:head|hundred(?:weight| pounds)|100 (?:lb|pounds)))?)[?.!]*$/i.test(question.trim());
}
