import type { CountyAtlasDomain } from "./county-atlas-api";

// Keys match the county Atlas. Labels name the population and unit represented.
export const meanCommute = /\b(?:(?:mean|average) )?commut(?:e|ing) (?:time|duration)s?\b|\b(?:average|mean) commute\b|how long .* (?:get to work|commute)/i;

export const rentBurden = {
  key: "rent-cost-burden-rate", domain: "housing",
  label: "Renter households spending at least 35% of income on rent (%)",
  pattern: /\brent(?:al)? (?:cost )?burden(?: rate)?\b|\brent (?:relative to|as (?:a percentage|a share) of) (?:household )?income\b/i,
} as const;

export const surveyMeasures = [
  rentBurden,
  {
    key: "internet-subscription-rate", domain: "infrastructure",
    label: "Households with an internet subscription (%)",
    pattern: /\binternet subscriptions?(?: rates?)?\b|\bsubscribed to the internet\b/i,
  },
  {
    key: "uninsured-rate", domain: "health",
    label: "Residents without health insurance (%)",
    pattern: /\buninsured\b|\bwithout (?:health |medical )?(?:insurance|coverage)\b|\black(?:s|ing)? health insurance\b/i,
  },
  {
    key: "mean-commute", domain: "jobs-business",
    label: "Mean commute time (minutes)",
    pattern: meanCommute,
  },
  {
    key: "no-vehicle-households-rate", domain: "infrastructure",
    label: "Households without a vehicle (%)",
    pattern: /\bwithout (?:a )?(?:vehicle|car)\b|\bno vehicle available\b/i,
  },
  {
    key: "work-from-home-rate", domain: "infrastructure",
    label: "Workers who work from home (%)",
    pattern: /\bwork(?:s|ing|ed)? from home\b|\bremote workers?\b/i,
  },
  {
    key: "median-real-estate-taxes", domain: "government-finance",
    label: "Median annual real-estate taxes paid by homeowners",
    pattern: /\b(?:property|real[- ]estate) tax(?:es)?\b/i,
  },
  {
    key: "bachelors-rate", domain: "education",
    label: "Adults 25 and older with a bachelor’s degree or higher (%)",
    pattern: /\bbachelor(?:['’]s|s)?(?: degree)?\b/i,
  },
  {
    key: "high-school-graduate-rate", domain: "education",
    label: "Adults 25 and older with a high school credential (%)",
    pattern: /\bhigh school (?:credential|diploma|graduate or higher)\b/i,
  },
  {
    key: "poverty-rate", domain: "economy",
    label: "Residents below the poverty threshold (%)",
    pattern: /\bpoverty (?:rates?|line|threshold)\b|\b(?:in|below) poverty\b/i,
  },
  {
    key: "homeownership-rate", domain: "housing",
    label: "Owner-occupied share of occupied homes (%)",
    pattern: /\bhome[- ]?ownership(?: rates?)?\b/i,
  },
] satisfies { key: string; domain: CountyAtlasDomain; label: string; pattern: RegExp }[];

export const perPersonGDP = /\b(?:gdp|gross domestic product)\s+per[- ](?:person|capita|resident)\b|\bper[- ](?:capita|person|resident)\s+(?:real )?(?:gdp|gross domestic product)\b/i;
export function asksForGDPPerPerson(text: string) {
  return perPersonGDP.test(text) || (/\b(?:gdp|gross domestic product)\b/i.test(text) &&
    /\bper[- ](?:person|capita|resident)\b/i.test(text) && !/\bincome\b/i.test(text));
}
export const perPersonGDPMessage = "The county economic desk publishes total GDP. It has no GDP-per-person series.";

// Offer a related published measure explicitly when it answers a different question.
const alternatives = [
  {
    pattern: /\bbroadband\b|\binternet (?:access|availability|coverage)\b/i, key: "internet-subscription-rate",
    message: "The county desk reports the percentage of households with any internet subscription. It does not break out broadband subscriptions or service availability.",
  },
  {
    pattern: /\bcollege graduation\b/i, key: "bachelors-rate",
    message: "The education desk reports the share of adults 25 and older with a bachelor’s degree or higher. It has no graduation rate for a class of college students.",
  },
  {
    pattern: /\bhigh school graduation\b/i, key: "high-school-graduate-rate",
    message: "The education desk reports the share of adults 25 and older with a high school credential. It has no graduation rate for a class of students.",
  },
  {
    pattern: /\b(?:property|real[- ]estate) tax rates?\b/i, key: "median-real-estate-taxes",
    message: "The county desk reports the median annual tax bill paid by homeowners. It has no property-tax rate for this comparison.",
  },
];

export function relatedSurveyMeasure(text: string): { key: string; pattern: RegExp; message: string } | undefined {
  const option = alternatives.find(o => o.pattern.test(text));
  if (option) return option;
  if (/\bhow many\b|\bnumber of\b|\bcount of\b/i.test(text)) {
    const measure = surveyMeasures.find(m => m.key.endsWith("-rate") && m.pattern.test(text));
    if (measure) return { key: measure.key, pattern: measure.pattern, message: "You asked for a count. The county desk publishes a percentage for this measure." };
  }
}
