import { expect, test } from "@playwright/test";

test("published regions resolve to distinct county editions and expose missing geographies", async ({ page }) => {
  await page.goto("/robots.txt");
  const audit = await page.evaluate(async () => {
    const modulePath = "/src/lib/fetch-regions.ts";
    const {fetchRegions, findFetchRegions} = await import(modulePath) as typeof import("../../src/lib/fetch-regions");
    const comparisonModule = "/src/lib/fetch-county-comparison.ts";
    const {regionalCountyComparison} = await import(comparisonModule) as typeof import("../../src/lib/fetch-county-comparison");
    const covered = new Set<string>(), texas = new Set<string>(), ny = new Set<string>(), missing = new Set<string>();
    const errors: string[] = [];
    let metros = 0;
    for (const [id, r] of fetchRegions) {
      const ids = r.counties.map(c => c.fips);
      if (new Set(ids).size !== ids.length || (!ids.length && !r.missing?.length) || !r.source || !r.url.startsWith("https://")) errors.push(id);
      if (r.counties.length >= 2) {
        const first = r.counties[0], last = r.counties[r.counties.length - 1];
        const prompt = "Compare GDP for " + first.displayName + ", " + first.state.abbr + " and " +
          last.displayName + ", " + last.state.abbr + " in the " + r.name + " in 2023";
        const match = findFetchRegions(prompt);
        const query = match && regionalCountyComparison(match.comparisonText, r.counties);
        if (!match?.choices.includes(r) || match.pair || query?.slots.length !== 2 ||
            query.slots[0].county !== first || query.slots[1].county !== last || query.year !== "2023")
          errors.push(prompt);
      }
      if (id.startsWith("census-")) ids.forEach(fips => covered.add(fips));
      if (r.source.startsWith("Texas Comptroller")) ids.forEach(fips => texas.add(fips));
      if (id.startsWith("ny-")) ids.forEach(fips => ny.add(fips));
      if (id.startsWith("cbsa-")) {
        metros++;
        if (!findFetchRegions("What counties make up the " + r.name + "?")?.choices.includes(r)) errors.push(r.name);
        r.missing?.forEach(name => missing.add(name));
      }
    }
    return {errors,metros,covered:covered.size,tx:texas.size,ny:ny.size,missing:missing.size};
  });
  expect(audit).toEqual({errors:[],metros:925,covered:3143,tx:254,ny:62,missing:9});
});
