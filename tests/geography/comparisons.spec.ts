import { expect, test } from "@playwright/test";
import { counties } from "../../src/data/counties";
import { states } from "../../src/data/states";
import crime from "../../src/data/county-crime.json" with { type: "json" };
import census from "../../src/data/fetch-state-census.json" with { type: "json" };

const records: Record<string, { violent: number; year: number; source: string } | null> = crime.counties;
const distance = Math.floor(counties.length / 3);

test.describe.configure({ mode: "parallel" });

for (const state of states) {
  test("compare named counties and read their published violent crime figures in " + state.name, async ({ page, baseURL }) => {
    const local = counties.filter(c => c.state === state);
    test.setTimeout(60_000 + local.length * 2000);
    // The published county crime records ship with the edition. Exercise them
    // with the remote Atlas unavailable, including records with no observation.
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      return url.origin === new URL(baseURL!).origin && !url.pathname.startsWith("/v1/") &&
        !["image", "media", "font"].includes(route.request().resourceType()) ? route.continue() : route.abort();
    });
    await page.goto("/" + state.slug);
    await page.getByRole("button", { name: "Ask Fetch", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Ask Fetch" });
    const input = dialog.getByRole("textbox", { name: "Ask Fetch a question" });
    const result = dialog.locator("a[data-fetch-result]");
    const stateGroup = [0, 17, 34].map(d => states[(states.indexOf(state) + d) % states.length]);
    await input.fill("Compare the 2023 population of " + stateGroup.map(s => s.name).join(" and "));
    await input.press("Enter");
    await expect(dialog.locator("dt")).toHaveText(stateGroup.map(s => s.name));
    await expect(dialog.locator("dd")).toHaveText(stateGroup.map(s =>
      census[s.name as keyof typeof census].population["2023"].toLocaleString("en-US")));
    for (const s of stateGroup)
      await expect(dialog.getByRole("link", { name: "Open the " + s.name + " edition" })).toHaveAttribute("href", "/" + s.slug);
    async function compare(question: string, group: typeof counties) {
      await input.fill(question);
      await input.press("Enter");
      await expect(result, question).toHaveCount(group.length);
      for (const c of group) {
        const row = dialog.getByRole("region", { name: c.displayName + ", " + c.state.abbr, exact: true });
        const link = row.locator("a[data-fetch-result]");
        await expect(link, question).toHaveAttribute("href", "/" + c.state.slug + "/" + c.slug + "/data/public-safety");
        const record = records[c.fips];
        if (record) {
          const unit = ["ct", "returnA"].includes(record.source) ? "residents" : "reporting population";
          await expect(row.locator("strong")).toHaveText(record.violent.toLocaleString("en-US") + " per 100,000 " + unit);
          await expect(row).toContainText(String(record.year));
          await expect(link).toHaveAttribute("data-fetch-target", "atlas-violent-crime-rate");
        } else {
          await expect(row.locator("strong")).toHaveText("No published figure.");
          await expect(link).not.toHaveAttribute("data-fetch-target");
        }
      }
    }
    for (let start = 0; start < local.length; start += 3) {
      const group = local.slice(Math.min(start, Math.max(local.length - 3, 0)), start + 3);
      if (group.length >= 2) {
        const sharedNoun = [["County", "counties"], ["Parish", "parishes"], ["Borough", "boroughs"], ["Census Area", "census areas"]]
          .find(([noun]) => group.every(c => c.displayName === c.name + " " + noun));
        const names = sharedNoun
          ? group.slice(0, -1).map(c => c.name).join(", ") + " and " + group.at(-1)!.name + " " + sharedNoun[1] + " in " + state.name
          : group.map(c => c.displayName).join(" and ") + ", all in " + state.name;
        await compare("Compare violent crime rates for " + names, group);
      }
      // Repeat from this state edition with the other two destinations out of state.
      const offset = counties.indexOf(local[start]);
      const cross = [0, distance, 2 * distance].map(d => counties[(offset + d) % counties.length]);
      await compare("Compare violent crime rates for " + cross.map(c => c.displayName + ", " + c.state.abbr).join(" versus "), cross);
    }
  });
}
