import { historicGDPRequest } from "./county-gdp-history";
import { economicObservation, formatMetricValue, type CountyEconomicMetric } from "./county-economy-api";
import type { ContentResult } from "./fetch-content";

const subjects = {
  "unemployment-rate": "Unemployment rate",
  "median-household-income": "Median household income",
  "per-capita-personal-income": "Per capita personal income",
  "real-gross-domestic-product": "Real GDP",
  "gross-domestic-product": "GDP",
};

export function economicKey(question: string): CountyEconomicMetric["key"] {
  if (/unemployment/i.test(question)) return "unemployment-rate";
  if (/per.capita|per person/i.test(question) && /income/i.test(question)) return "per-capita-personal-income";
  if (/household income/i.test(question)) return "median-household-income";
  if (/\breal\b|inflation.adjusted|chained (?:2017 )?(?:U\.S\. )?dollars/i.test(question)) return "real-gross-domestic-product";
  return "gross-domestic-product";
}

const yearsQuestion = /^(?:(?:which|what) years? (?:do you have|can i (?:see|compare)|(?:are|is) (?:there|available|published))|(?:show|list)(?: me)? (?:the )?(?:available|published) years)[.?!]*$/i;
const yearReply = /^(?:(?:(?:and )?(?:what|how) about|what (?:was|is|were) (?:that|it|the (?:figure|rate|value))|and|compare|show me) )?(?:in |for |between |from |since )?(?:19|20)\d{2}(?:(?:\s*,\s*(?:and )?|\s*[-–]\s*|\s+(?:and|to|through|versus|vs\.?)\s+)(?:19|20)\d{2})*[.?!]*$/i;
const recentYears = /\b(?:past|last) (\d{1,2}|two|three|four|five|six|seven|eight|nine|ten) years\b/i;
const changeReply = /^(?:how (?:much )?(?:did|has) (?:it|that|the (?:figure|rate|value)) (?:change[d]?|grow(?:n)?|grew|rise(?:n)?|fall(?:en)?|increase[d]?|decrease[d]?)|what(?:[’']s| is| was) the (?:difference|change))(?: (?:from|between|since|in) .+)?[.?!]*$/i;

export function economicFollowup(reply: string, previous: string) {
  const key = economicKey(previous);
  const subject = subjects[key] + (key.endsWith("domestic-product") && historicGDPRequest(previous) ? " BEA history" : "");
  if (/^(?:and |(?:what|how) about )?(?:this|last) year[.?!]*$/i.test(reply)) return subject + " " + reply;
  if (yearsQuestion.test(reply)) return "Available years for " + subject;
  if (/^(?:(?:and|what about|show me|use) (?:the )?)?(?:latest|most recent)(?: (?:figure|year|value))?[.?!]*$/i.test(reply))
    return subject + " latest";
  if (yearReply.test(reply) || recentYears.exec(reply)?.[0].toLowerCase() === reply.toLowerCase())
    return subject + " " + reply;
  if (changeReply.test(reply)) {
    const tail = reply.match(/\b(?:from|between|since|in) (.+)/i)?.[1];
    if (tail && !yearReply.test(tail)) return;
    // When no dates were restated, retain the endpoints of the displayed answer.
    const periodText = tail ? reply : previous.replace(/chained 2017 (?:U\.S\. )?dollars/gi, "");
    const periods = periodText.match(/\b(?:since )?(?:19|20)\d{2}\b|\b(?:this|last) year\b/gi) || [];
    return subject + " change " + periods.join(" and ");
  }
}

function reportingYears(text: string, available: string[], wantsChange: boolean) {
  const latest = available.at(-1)!;
  const calendarYear = new Date().getFullYear();
  const dated = text.replace(/\b(?:last|this) year\b/gi, phrase =>
    String(calendarYear - (phrase.toLowerCase() === "last year" ? 1 : 0)));
  const years = [...new Set(dated.match(/\b(?:1[789]|20)\d{2}\b/g) || [])].sort();
  const window = recentYears.exec(text);
  if (!years.length && window) {
    const words = ["two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
    const length = /^\d/.test(window[1]) ? Number(window[1]) : words.indexOf(window[1].toLowerCase()) + 2;
    if (length > 0) return Array.from({length}, (_, i) => String(Number(latest) - length + 1 + i));
  }
  if (!years.length) return wantsChange ? available.slice(-2) : [latest];
  if (years.length === 1) {
    if (/\bsince\b/i.test(text) && years[0] < latest) return [years[0], latest];
    return years;
  }
  if (years.length === 2 && /year[- ]by[- ]year|each year|every year|\bthrough\b/i.test(text)) {
    const [from, to] = years.map(Number);
    return Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
  }
  return years;
}

function economicChange(metric: CountyEconomicMetric, subject: string, start: number, end: number) {
  const delta = end - start;
  if (delta === 0) return "the published figure stayed the same.";
  const magnitude = Math.abs(delta);
  const direction = delta > 0 ? "increased" : "decreased";
  if (metric.valueKind === "percent") {
    const points = Number(magnitude.toFixed(3));
    return subject + " " + direction + " by " + points + (points === 1 ? " percentage point." : " percentage points.");
  }
  const relative = start > 0
    ? " (" + (magnitude / start).toLocaleString("en-US", { style: "percent", maximumFractionDigits: 2 }) + ")"
    : "";
  return subject + " " + direction + " by " + formatMetricValue(metric, magnitude) + relative + ".";
}

export function economicAnswer(question: string, county: string, metric: CountyEconomicMetric, publisher = metric.source + " via FRED"): ContentResult {
  const key = metric.key;
  const subject = subjects[key];
  const observations = [...(metric.observations || []), metric.previous, metric.latest];
  const available = [...new Set(observations.flatMap(point =>
    point?.date && Number.isFinite(point.value) ? [point.date.slice(0, 4)] : []))].sort();
  const links = [{ title: metric.seriesId, url: metric.seriesUrl, credit: publisher }];
  const credit = publisher + " · " + metric.seriesId;
  if (!available.length) return { outcome: "empty", lines: ["The county economic feed has no published figure for this measure."], links };
  const yearsLine = "Available years for " + subject + " in " + county + ": " + available.join(", ") + ".";
  const common = { links, targetId: "econ-" + key };
  if (/available years for|(?:what|which) years (?:do you have|can i (?:see|compare)|.*(?:available|published))|(?:list|show) (?:the )?available years/i.test(question))
    return { ...common, availableYears: available, lines: [yearsLine, "Choose or type a year, or ask how it changed between two years."], recordNotes: [credit] };

  const periodText = question.replace(/chained 2017 (?:U\.S\. )?dollars/gi, "");
  const wantsChange = /\b(?:chang(?:e|ed)|grow(?:th|n)?|grew|increased?|decreased?|declined?|rise|rose|fall|fell|difference|gain|drop)\b/i.test(question);
  const years = reportingYears(periodText, available, wantsChange);
  const points = years.map(year => economicObservation(metric, year));
  const isGDP = key.endsWith("domestic-product");
  const basis = key === "real-gross-domestic-product" ? "chained 2017 dollars" : "current dollars";
  const lines = years.flatMap((year, i) => {
    const point = points[i];
    if (!point && years.length > 12) return [];
    if (!point) return "This series has no published observation for " + year + " in the county feed.";
    const value = formatMetricValue(metric, point.value);
    return isGDP ? county + "’s " + (key === "real-gross-domestic-product" ? "real GDP" : "GDP") + " was " + value + " in " + year + " (" + basis + ")."
      : (metric.label || subject) + " · " + value + " · " + year;
  });
  if (recentYears.test(question) && !/\b(?:19|20)\d{2}\b/.test(periodText))
    lines.unshift("The latest year published for this series is " + available.at(-1) + ". I used the reporting years ending there.");
  const first = points[0], last = points.at(-1);
  if (years.length >= 2 && first && last) {
    lines.push("From " + years[0] + " to " + years.at(-1) + ", " + economicChange(metric, subject, first.value, last.value));
  } else if (wantsChange && years.length === 1 && first) {
    lines.push("A change needs two reporting years. " + yearsLine);
  }
  const shown = years.filter((_, i) => points[i]);
  if (shown.length < years.length) {
    if (years.length > 12) lines.push("Some requested years have no published observation in this county feed.");
    lines.push(yearsLine);
  }
  if (isGDP && shown.length) lines.push("This figure covers the whole county. City and metro-area GDP use different boundaries.");
  if (years.length === 1 && !/\b(?:19|20)\d{2}\b/.test(periodText) && /history|historical|over time/i.test(question)) {
    for (const year of available.filter(y => y !== years[0]).slice(-5)) {
      lines.push(year + " · " + formatMetricValue(metric, economicObservation(metric, year)!.value));
      shown.push(year);
    }
  }
  return { ...common, lines, outcome: !shown.length ? "empty" : points.some(p => !p) ? "partial" : "answer",
    targetId: shown.length ? common.targetId : undefined,
    availableYears: shown.length < years.length ? available : undefined,
    recordNotes: [[credit, shown.sort().join(", "), metric.units && "Source units: " + metric.units].filter(Boolean).join(" · ")] };
}
