import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { counties } from "../../src/data/counties";
import { states } from "../../src/data/states";
import releases from "../../src/data/county-population-sources.json" with {type:"json"};

const end = releases.at(-1)!.end;
const years = Array.from({length:10}, (_, i) => end - 9 + i);

for (const state of states) {
  test("ten-year population comparisons cover every county in " + state.name, async ({page}) => {
    const local = counties.filter(c => c.state === state);
    test.setTimeout(30_000 + local.length * 1500);
    const readRows = (fips: string): Record<string, (number | null)[]> =>
      JSON.parse(readFileSync("src/data/county-population-history/" + fips.slice(0, 2) + ".json", "utf8"));
    const rows = readRows(local[0].fips);
    await page.goto("/");
    await page.getByRole("button", {name:"Ask Fetch", exact:true}).click();
    const dialog = page.getByRole("dialog");
    const input = dialog.getByRole("textbox", {name:"Ask Fetch a question"});
    for (let i = 0; i < local.length; i += 3) {
      const group = local.slice(Math.min(i, Math.max(0, local.length - 3)), i + 3);
      if (group.length === 1) {
        const neighbor = counties.find(c => c.fips === "24031")!;
        group.push(neighbor);
        Object.assign(rows, readRows(neighbor.fips));
      }
      const shared = [["County","counties"],["Parish","parishes"],["Borough","boroughs"],["Census Area","census areas"]]
        .find(([singular]) => group.every(c => c.displayName === c.name + " " + singular && c.state === state));
      const names = shared ? new Intl.ListFormat("en-US").format(group.map(c => c.name)) + " " + shared[1] + " in " + state.name
        : group.map(c => c.displayName + ", " + c.state.abbr).join(" and ");
      const question = "compare the population between " + names + " over the last 10 years";
      await input.fill(shared ? question.toLowerCase() : question);
      await input.press("Enter");
      const table = dialog.getByRole("table", {name:"July 1 population estimates, " + years[0] + "–" + end});
      await expect(table.getByRole("columnheader"), question).toHaveText(["Year", ...group.map(c => c.displayName + ", " + c.state.abbr)]);
      await expect(table.locator("tbody td"), question).toHaveText(years.flatMap(year =>
        group.map(c => rows[c.fips]?.[year - releases[0].start]?.toLocaleString("en-US") ?? "Unavailable")));
    }
  });
}
