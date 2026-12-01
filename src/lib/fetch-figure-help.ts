export const figureTopics = ["sources", "median", "margin", "points", "reliability"] as const;
export type FigureTopic = typeof figureTopics[number];

export const figureQuestions: Record<FigureTopic, string> = {
  sources: "Where did these figures come from?",
  median: "What does median mean?",
  margin: "What does margin of error mean?",
  points: "What are percentage points?",
  reliability: "How reliable is this comparison?",
};

export const figureExplanations: Record<FigureTopic, string> = {
  sources: "Each result below identifies its source and reporting period when available. Open the source to check the original figures.",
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

export function requestedFigureHelp(question: string): FigureTopic | undefined {
  const text = question.toLowerCase().trim().replace(/’/g, "'").replace(/[?!.]+$/, "")
    .replace(/^(?:(?:can|could) you )?(?:please )?/, "");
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
