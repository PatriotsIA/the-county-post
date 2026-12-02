import { expect, test } from "@playwright/test";
import { counties, type CountySite } from "../../src/data/counties";
import { states } from "../../src/data/states";

test("three-place GDP questions resolve the intended editions across the whole directory", async ({ page }) => {
  const questions: { text: string; expected: string[] }[] = [];
  function add(text: string, row: CountySite[]) {
    questions.push({ text, expected: row.map(c => c.fips) });
  }
  function groupAt(group: CountySite[], start: number, step = 1) {
    return Array.from({ length: Math.min(3, group.length) }, (_, i) => group[(start + i * step) % group.length]);
  }
  function abbreviated(row: CountySite[], noun: string) {
    const names = row.slice(0, -1).map(c => c.name).join(", ") + " and " + row.at(-1)!.name;
    add("Compare GDP for " + names + " " + noun + " in " + row[0].state.name, row);
  }
  for (let i = 0; i < counties.length; i++) {
    const cross = groupAt(counties, i, Math.floor(counties.length / 3));
    add("Compare GDP for " + cross.map(c => c.displayName + ", " + c.state.abbr).join(" versus "), cross);
  }
  for (const state of states) {
    const local = counties.filter(c => c.state === state);
    if (local.length < 2) continue;
    for (let i = 0; i < local.length; i++) {
      const row = groupAt(local, i);
      add("Which has the highest GDP between " + row.map(c => c.displayName).join(" and ") + ", all in " + state.name + "?", row);
      if (row.every(c => c.displayName === c.name + " County")) abbreviated(row, "counties");
      if (row.every(c => c.displayName.endsWith(" Parish"))) abbreviated(row, "parishes");
    }
    for (const [kind, plural] of [["Borough", "boroughs"], ["Census Area", "census areas"], ["Municipality", "municipalities"]]) {
      const group = local.filter(c => c.displayName.endsWith(" " + kind));
      if (group.length >= 2)
        for (let i = 0; i < group.length; i++) abbreviated(groupAt(group, i), plural);
    }
  }
  // Exercise the comparison parser loaded by Vite in the reader's browser.
  // The built-site geography suite separately submits questions through chat and verifies the figures.
  await page.goto("/robots.txt");
  const errors = await page.evaluate(async questions => {
    const path = "/src/lib/fetch-county-comparison.ts";
    const { countyComparisonQuestion } = await import(path) as typeof import("../../src/lib/fetch-county-comparison");
    return questions.flatMap(({ text, expected }) => {
      const result = countyComparisonQuestion(text);
      const places = result?.slots.map(s => s.county?.fips);
      return result?.measure?.key === "gdp" && places?.length === expected.length && places.every((id, i) => id === expected[i])
        ? [] : [{ text, expected, places, measure: result?.measure?.key }];
    });
  }, questions);
  expect(errors).toEqual([]);
});
