import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { counties } from "../../src/data/counties";

test.beforeEach(async ({ page }) => {
  await page.route("**/*", (r) =>
    ["localhost", "127.0.0.1"].includes(new URL(r.request().url()).hostname) ? r.continue() : r.abort(),
  );
});

async function start(page: Page, path = "/") {
  await page.goto(path);
  await page.getByRole("button", { name: "Ask Fetch" }).click();
  return page.getByRole("dialog", { name: "Ask Fetch" });
}
async function ask(page: Page, question: string) {
  const input = page.getByRole("textbox", { name: "Ask Fetch a question" });
  await input.fill(question);
  await input.press("Enter");
}

async function economy(page: Page) {
  await page.route("**/v1/counties/*/*/economic-data", (r) => {
    const slug = new URL(r.request().url()).pathname.split("/")[4];
    const potter = slug === "potter";
    const fips = { potter: "48375", randall: "48381", king: "48269", lubbock: "48303" }[slug] || "";
    return r.fulfill({
      json: {
        county: { fips },
        metrics: [
          {
            key: "gross-domestic-product",
            frequency: "Annual",
            valueKind: "currency-thousands",
            units: "Thousands of dollars",
            latest: { date: potter ? "2024-01-01" : "2023-01-01", value: potter ? 4000 : 3000 },
            observations: [{ date: "2020-01-01", value: potter ? 1200 : 2000 }],
            source: "BEA",
            seriesId: "GDP" + fips,
            seriesUrl: "https://fred.stlouisfed.org/series/GDP" + fips,
          },
        ],
      },
    });
  });
}

test("compares a shared state and year, preserves both counties and explains mismatched dates", async ({
  page,
}) => {
  await economy(page);
  const d = await start(page);
  await ask(page, "Compare GDP in Potter and Randall counties in Texas in 2020");
  await expect(d.getByText(/Randall County, TX has the higher published figure by \$800,000/)).toBeVisible();
  await expect(
    d.getByRole("region", { name: "Potter County, TX" }).getByRole("link", { name: "BEA via FRED" }),
  ).toHaveAttribute("href", /GDP48375$/);
  const extraRequests: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/economic-data")) extraRequests.push(r.url());
  });
  await ask(page, "What about 2023?");
  await expect(d.getByText("No published figure for 2023.")).toBeVisible();
  await ask(page, "And in 1990?");
  await expect(d.getByText("No published figure for 1990.")).toHaveCount(2);
  await ask(page, "Latest");
  await expect(d.getByText(/direct difference is unavailable/)).toBeVisible();
  await expect(d.getByText(/higher published figure/)).toHaveCount(0);
  await ask(page, "Sort highest first");
  await expect(d.getByText(/full ordering needs comparable figures/)).toBeVisible();
  await ask(page, "Open the highest one");
  await expect(d.getByText(/need a displayed, comparable result/)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  expect(extraRequests).toEqual([]);
  await ask(page, "Show weather in Seattle, WA");
  await expect(d.getByRole("link", { name: "Open full weather report" })).toHaveAttribute(
    "href",
    "/washington/king/weather",
  );
});

test("resolves ambiguous counties by state, keeps cross-state qualifiers, and preserves missing records", async ({
  page,
}) => {
  const asked: string[] = [];
  await page.route("**/v1/counties/*/*/atlas/housing", (r) => {
    const path = new URL(r.request().url()).pathname;
    asked.push(path);
    const state = path.split("/")[3],
      slug = path.split("/")[4];
    const fips =
      state === "oregon" ? "41067" : state === "utah" ? "49053" : slug === "randall" ? "48381" : "42105";
    if (state === "utah") return r.fulfill({ status: 503, body: "unavailable" });
    return r.fulfill({
      json: {
        county: { fips, slug, stateSlug: state },
        domain: { slug: "housing" },
        meta: { version: "1", cacheTtlSeconds: 60 },
        metrics: [
          {
            key: "median-gross-rent",
            value: slug === "randall" ? 1210 : 1200,
            valueKind: "currency",
            unit: "Dollars",
            date: "2024-12-31",
            vintage: "2024 ACS 5-year",
            marginOfError: 30,
            suppressed: state === "pennsylvania",
            source: { name: "Census", id: "acs", url: "https://www.census.gov/" },
          },
        ],
      },
    });
  });
  const d = await start(page);
  await ask(page, "Which county has higher rent, Potter or Randall?");
  await expect(d.getByRole("combobox")).toHaveCount(0);
  await expect(d.getByRole("region", { name: "Randall County, TX" })).toContainText("$1,210");
  expect(asked).toEqual(["/v1/counties/texas/randall/atlas/housing"]);
  await ask(page, "Pennsylvania");
  await expect(d.getByRole("region", { name: "Potter County, PA" })).toContainText("Suppressed");
  await expect(d.getByRole("region", { name: "Randall County, TX" })).toContainText("Margin of error ±$30");
  await expect(d.getByText(/higher published figure/)).toHaveCount(0);
  await ask(page, "Compare rent in Washington County, OR and Randall County, TX");
  await expect(
    d.getByText(/higher published figure by \$10. The published margins of error overlap/),
  ).toBeVisible();
  await ask(page, "Is the difference reliable?");
  await expect(d.getByRole("region", { name: "Randall County, TX" })).toContainText("$1,180 to $1,240");
  await ask(page, "Compare rent in Washington County, OR and Washington County, UT");
  await expect(d.getByRole("region", { name: "Washington County, OR" })).toContainText("$1,200");
  await expect(d.getByRole("region", { name: "Washington County, UT" })).toContainText(
    "temporarily unavailable",
  );
  await expect(d.getByRole("link", { name: "Open Washington County data" }).last()).toHaveAttribute(
    "href",
    "/utah/washington/data/housing",
  );
});

test("County edition pickers and city follow-ups carry the correct county and year", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await economy(page);
  const d = await start(page, "/texas/potter");
  await d.getByRole("button", { name: "Compare counties", exact: true }).click();
  await d.getByText("Edit comparison", {exact:true}).click();
  await expect(d.getByRole("button", { name: "Change place 1 · Potter County, TX" })).toBeVisible();
  await d.getByRole("combobox", { name: "County 2", exact: true }).selectOption("48381");
  await d.getByRole("combobox", { name: "Measure", exact: true }).selectOption("gdp");
  await expect(d.getByText(/direct difference is unavailable/)).toBeVisible();
  expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await ask(page, "What was GDP in Amarillo, Texas in 2020?");
  await d.getByRole("button", { name: "Compare these counties" }).click();
  await expect(d.getByText(/higher published figure by \$800,000/)).toBeVisible();
  await ask(page, "What was GDP in Randall County, Texas in 2020?");
  await ask(page, "Compare that with Potter County, Texas");
  await expect(d.getByRole("region", { name: "Randall County, TX" })).toBeVisible();
  await expect(d.getByText(/higher published figure by \$800,000/)).toBeVisible();
  await ask(page, "Compare GDP in Potter, Randall and King counties in Texas");
  await expect(d.getByRole("region", { name: "King County, TX" })).toContainText("$3M");
  await ask(page, "And in 2020?");
  await expect(d.getByText(/Highest published figure: Randall County, TX.*King County, TX/)).toBeVisible();
  await ask(page, "Add Lubbock County, Texas");
  await expect(d.getByRole("region", { name: "Lubbock County, TX" })).toContainText("$2M");
  await expect(d.getByRole("heading", {name: /GDP in current dollars · 2020/})).toBeVisible();
  if (!(await d.getByRole("button", { name: "Change place 2 · Randall County, TX" }).isVisible())) await d.getByText("Edit comparison", {exact: true}).click();
  await d.getByRole("button", { name: "Change place 2 · Randall County, TX" }).click();
  await d.getByRole("button", { name: "Remove place 2", exact: true }).click();
  await expect(d.getByRole("region", { name: "Randall County, TX" })).toHaveCount(0);
  await expect(d.getByRole("region", { name: "King County, TX" })).toBeVisible();
  await expect(d.getByText(/higher published figure/)).toHaveCount(0);
});

test("county comparisons preserve compound borough names and distinguish independent cities", async ({
  page,
}) => {
  const d = await start(page);
  for (const [question, first, second] of [
    [
      "Compare population in Lake and Peninsula Borough and Denali Borough, AK",
      "Lake and Peninsula Borough, AK",
      "Denali Borough, AK",
    ],
    [
      "Compare rent in Juneau City and Borough and Anchorage Municipality, AK",
      "Juneau City and Borough, AK",
      "Anchorage Municipality, AK",
    ],
    [
      "Compare Newport News City and Richmond City, VA by population",
      "Newport News City, VA",
      "Richmond City, VA",
    ],
  ]) {
    await ask(page, question);
    await expect(d.getByRole("region", { name: first })).toBeVisible();
    await expect(d.getByRole("region", { name: second })).toBeVisible();
  }
});

test("shared jurisdiction names retain all three places in a typed comparison", async ({ page }) => {
  const d = await start(page);
  for (const [places, paths] of [
    ["Dallas, DeKalb and Elmore counties in Alabama", ["alabama/dallas", "alabama/dekalb", "alabama/elmore"]],
    ["Curry, De Baca and Doña Ana counties in New Mexico", ["new-mexico/curry", "new-mexico/de-baca", "new-mexico/do-a-ana"]],
    ["Fairfax City, Fairfax and Richmond counties in Virginia", ["virginia/fairfax-city", "virginia/fairfax", "virginia/richmond"]],
    ["Acadia, Allen and Ascension parishes in Louisiana", ["louisiana/acadia", "louisiana/allen", "louisiana/ascension"]],
    ["Northwest Arctic, Petersburg and Sitka boroughs in Alaska", ["alaska/northwest-arctic", "alaska/petersburg", "alaska/sitka"]],
  ] as const) {
    await ask(page, "Compare GDP for " + places);
    const links = d.locator("a[data-fetch-result]");
    await expect(links).toHaveCount(3);
    for (const [i, path] of paths.entries())
      await expect(links.nth(i)).toHaveAttribute("href", "/" + path + "/economic-data");
  }
  await ask(page, "Compare violent crime rates for Acadia, Allen and Ascension parishes in Louisiana");
  await expect(d.locator("a[data-fetch-result]")).toHaveText([
    "Open Acadia Parish data", "Open Allen Parish data", "Open Ascension Parish data",
  ]);
});

test("mixed comparisons keep statewide totals and every county even when a source lacks a measure", async ({
  page,
}) => {
  await economy(page);
  const d = await start(page);
  await ask(page, "Compare GDP in Potter County, TX, Randall County, TX and the state of Oklahoma in 2020");
  await expect(d.getByRole("heading", { name: "Compare states and counties" })).toBeVisible();
  await expect(d.getByRole("region", { name: "Potter County, TX" })).toContainText("$1.2M");
  await expect(d.getByRole("region", { name: "Randall County, TX" })).toContainText("$2M");
  await expect(d.getByRole("region", { name: "Oklahoma", exact: true })).toContainText("No statewide figure");
  await ask(page, "What about population in 2025?");
  await expect(d.getByRole("region", { name: "Oklahoma", exact: true })).toContainText("July 1, 2025");
  await d.getByText("Edit comparison", {exact: true}).click();
  await d.getByRole("button", { name: "Add another place" }).click();
  await d.getByRole("combobox", { name: "State 4", exact: true }).selectOption("kansas");
  await d.getByRole("combobox", { name: "County 4", exact: true }).selectOption("statewide");
  await expect(d.getByRole("region", { name: "Kansas", exact: true })).toContainText(
    "Census population estimates",
  );
});

test("state lists can grow by prompt or picker, and a long pasted list reaches its last state", async ({
  page,
}) => {
  const d = await start(page);
  await ask(page, "Compare population in Texas, Oklahoma and Kansas");
  await expect(d.locator("dt")).toHaveText(["Texas", "Oklahoma", "Kansas"]);
  await ask(page, "Add New Mexico and Colorado");
  await expect(d.locator("dt")).toHaveText(["Texas", "Oklahoma", "Kansas", "New Mexico", "Colorado"]);
  await d.getByText("Edit state comparison", {exact:true}).click();
  await d.getByRole("combobox", { name: "Add a state", exact: true }).selectOption("nebraska");
  await expect(d.locator("dt").last()).toHaveText("Nebraska");
  await d.getByRole("combobox", { name: "State 3", exact: true }).selectOption("");
  await expect(d.locator("dt")).toHaveText(["Texas", "Oklahoma", "New Mexico", "Colorado", "Nebraska"]);
  const names = await d
    .getByRole("combobox", { name: "State 1", exact: true })
    .locator("option")
    .allTextContents();
  await ask(page, "Compare population in " + names.slice(1).join(", "));
  await expect(d.locator("dt")).toHaveText(names.slice(1));
});

test("a third county keeps its own state, and correcting it leaves the other results in place", async ({
  page,
}) => {
  await economy(page);
  const d = await start(page);
  await ask(page, "Compare GDP in Potter County, TX, Missingplace County, TX, and King County, TX in 2020");
  await expect(d.getByText(/Which place did you mean by “Missingplace County”/)).toBeVisible();
  await expect(d.getByRole("region", { name: "King County, TX" })).toContainText("$2M");
  await d.getByText("Edit comparison", {exact:true}).click();
  await d.getByRole("combobox", { name: "County 2", exact: true }).selectOption("48381");
  await expect(d.getByText(/Highest published figure: Randall County, TX.*King County, TX/)).toBeVisible();
  await ask(page, "Compare GDP in Washington County, OR, Washington County, UT, and Washington County, PA");
  for (const abbr of ["OR", "UT", "PA"])
    await expect(d.getByRole("region", { name: "Washington County, " + abbr })).toBeVisible();
});

test("a county can join a statewide survey comparison, keeping a common period and source", async ({
  page,
}) => {
  await page.route("**/v1/counties/texas/potter/atlas/housing", (r) =>
    r.fulfill({
      json: {
        county: { fips: "48375" },
        domain: { slug: "housing" },
        meta: { cacheTtlSeconds: 60 },
        metrics: [
          {
            key: "median-gross-rent",
            value: 750,
            valueKind: "currency",
            unit: "Dollars",
            date: "2024-12-31",
            vintage: "2024 ACS 5-year",
            source: {
              name: "American Community Survey",
              id: "census-acs",
              url: "https://www.census.gov/programs-surveys/acs",
            },
          },
        ],
      },
    }),
  );
  const d = await start(page);
  await ask(page, "Compare rent in Texas and Oklahoma in 2024");
  await ask(page, "Add Potter County, TX");
  await expect(d.getByRole("region", { name: "Potter County, TX" })).toContainText("$750");
  await expect(d.getByText(/Highest published figure: Texas.*Lowest: Potter County, TX/)).toBeVisible();
  await ask(page, "Compare rent in Texas, Oklahoma, and Potter County, Texas");
  await expect(d.getByText(/Highest published figure: Texas.*Lowest: Potter County, TX/)).toBeVisible();
  await expect(d.getByRole("region", { name: "Oklahoma", exact: true })).toContainText(
    "2020–2024 survey estimate",
  );
});

test("a pasted comparison retains every county and county equivalent in directory order", async ({
  page,
}) => {
  const d = await start(page);
  const names = counties.map((c) => c.displayName + ", " + c.state.abbr);
  await ask(page, "Compare " + names.join(", "));
  const selections = d.locator(".fetch-state-pickers button");
  await expect(selections).toHaveCount(names.length);
  expect(await selections.allTextContents()).toEqual(names.map((name) => "Edit " + name));
});

test("spoken ranking, removal, and adding a county for a different year keep the comparison", async ({
  page,
}) => {
  await economy(page);
  const d = await start(page);
  await ask(page, "Compare GDP in Potter and Randall counties in Texas");
  await ask(page, "Add King County, Texas for 2020");
  await expect(d.getByRole("heading", {name: /GDP in current dollars · 2020/})).toBeVisible();
  await expect(d.getByRole("region", { name: "King County, TX" })).toContainText("$2M");
  await ask(page, "Which one has the lowest GDP?");
  await expect(d.getByText(/Lowest published figure: Potter County, TX/)).toBeVisible();
  await ask(page, "Remove Randall County");
  await expect(d.getByText(/Potter County, TX has the lower published figure by \$800,000/)).toBeVisible();
  await expect(d.getByRole("region", { name: "Randall County, TX" })).toHaveCount(0);
  await ask(page, "Compare population in Texas, Oklahoma and New Mexico");
  await ask(page, "Which has the most?");
  await expect(d.getByText(/Highest: Texas.*Lowest: New Mexico/)).toBeVisible();
  await ask(page, "Leave out Oklahoma");
  await expect(d.locator("dt")).toHaveText(["Texas", "New Mexico"]);
  await ask(page, "Which is smaller?");
  await expect(d.getByText(/New Mexico has the lower figure/)).toBeVisible();
});

test("removing a shared county name needs its state and leaves the other selections intact", async ({
  page,
}) => {
  const d = await start(page);
  await ask(page, "Compare GDP in Washington County UT and Washington County OR and Potter County TX");
  await ask(page, "Remove Washington County");
  await expect(d.getByText(/name matches more than one selection/)).toBeVisible();
  await expect(d.locator(".fetch-measure section")).toHaveCount(3);
  await ask(page, "Remove Washington County, UT");
  await expect(d.locator(".fetch-measure section")).toHaveCount(2);
  await expect(d.getByRole("region", { name: "Washington County, OR" })).toBeVisible();
});

test("spoken lists fetch every named county without asking the reader to select it", async ({ page }) => {
  await economy(page);
  const d = await start(page);
  const queries = [
    "Between Randall, Potter, and Lubbock counties in Texas who has the highest GDP or etc.",
    "Which of these Texas counties has the highest GDP: Randall, Potter, or Lubbock?",
    "What's Randall County in Texas's GDP compared to Potter and Lubbock counties in Texas?",
    "Compare GDP of Randall, Potter, and Lubbock, all in Texas",
  ];
  for (const question of queries) {
    await ask(page, question);
    for (const name of ["Randall", "Potter", "Lubbock"])
      await expect(d.getByRole("region", { name: name + " County, TX" })).toContainText("BEA via FRED");
    await expect(d.locator(".fetch-state-pickers select")).toHaveCount(0);
    await expect(d.locator(".fetch-measure section")).toHaveCount(3);
  }
  await ask(page, "And in 2020?");
  await expect(d.getByText(/Highest published figure: Randall County, TX.*Lubbock County, TX/)).toBeVisible();
});

test("compared-to keeps separate states and accepts a missing measure or county name in chat", async ({ page }) => {
  await economy(page);
  const d = await start(page, "/texas/potter");
  await ask(page, "Randall County in Texas compared to Washington County in Oregon and Potter County in Texas");
  await expect(d.getByRole("region", {name:"Comparison overview"})).toContainText("Washington County, OR");
  await expect(d.locator(".fetch-state-pickers select")).toHaveCount(0);
  await ask(page, "GDP in 2020");
  for (const name of ["Randall County, TX", "Washington County, OR", "Potter County, TX"])
    await expect(d.getByRole("region", { name })).toBeVisible();
  await ask(page, "Compare GDP of Randall County, TX, Missingplace County, TX, and Lubbock County, TX in 2020");
  await expect(d.getByRole("region", { name: "Randall County, TX" })).toContainText("$2M");
  await expect(d.getByText(/Which place did you mean by “Missingplace County”/)).toBeVisible();
  await ask(page, "Potter County in Texas");
  await expect(d.getByRole("region", { name: "Potter County, TX" })).toContainText("$1.2M");
  await expect(d.locator(".fetch-state-pickers select")).toHaveCount(0);
});

test("a reader can give the other counties in the same question or in a reply", async ({ page }) => {
  await economy(page);
  const d = await start(page);
  await ask(page, "How does Potter County, TX compare to these three other counties in Texas: Randall, Lubbock and King by GDP?");
  await expect(d.locator(".fetch-measure section")).toHaveCount(4);
  await expect(d.getByRole("region", { name: "Potter County, TX" })).toContainText("$4M");
  await ask(page, "Potter County, Texas compared to three other counties for GDP");
  await expect(d.getByRole("region", { name: "Potter County, TX" })).toContainText("$4M");
  await ask(page, "Randall, Lubbock and King counties in Texas");
  for (const name of ["Potter", "Randall", "Lubbock", "King"])
    await expect(d.getByRole("region", { name: name + " County, TX" })).toContainText("BEA via FRED");
  await expect(d.locator(".fetch-state-pickers select")).toHaveCount(0);
  await ask(page, "Which has the highest GDP between Orange, Washington, and Franklin counties in Florida?");
  for (const name of ["Orange", "Washington", "Franklin"])
    await expect(d.getByRole("region", { name: name + " County, FL" })).toBeVisible();
});

test("a named comparison offers the published alternative and keeps the reader’s places and year", async ({ page }) => {
  await economy(page);
  const d = await start(page);
  await ask(page, "Which has the highest GDP per person, Potter County in Texas or Randall County in Texas?");
  await expect(d.getByText(/no GDP-per-person series/)).toBeVisible();
  await expect(d.locator(".fetch-measure section")).toHaveCount(0);
  await ask(page, "Compare total GDP instead");
  await d.getByRole("button", { name: "Compare all places in 2020" }).click();
  await expect(d.getByText(/Randall County, TX has the higher published figure by \$800,000/)).toBeVisible();
  await ask(page, "Now compare rent");
  await expect(d.getByRole("heading", { name: "Median monthly gross rent · 2020" })).toBeVisible();
  await expect(d.getByRole("region", { name: "Potter County, TX" })).toBeVisible();
  await expect(d.getByRole("region", { name: "Randall County, TX" })).toBeVisible();
  await ask(page, "What's GDP per person in Potter County, Texas?");
  await expect(d.getByText(/no GDP-per-person series/)).toBeVisible();
  await expect(d.getByRole("region", { name: "Potter County, TX" })).toBeVisible();
  await ask(page, "What is the GDP of Potter County, Texas per capita?");
  await expect(d.getByText(/no GDP-per-person series/)).toBeVisible();
  await expect(d.getByText(/per capita personal income/i)).toHaveCount(0);
});

test("a broadband question offers internet subscriptions and compares only after acceptance", async ({ page }) => {
  await page.route("**/v1/counties/texas/*/atlas/infrastructure", route => {
    const potter = route.request().url().includes("/potter/");
    return route.fulfill({ json: {
      county: { fips: potter ? "48375" : "48381" }, domain: {slug:"infrastructure"},
      meta: {version:"1", cacheTtlSeconds:60}, metrics: [{
        key:"internet-subscription-rate", value:potter ? 84 : 90, unit:"Percent", valueKind:"percent",
        vintage:"2024 ACS 5-year", date:"2024-12-31", source:{name:"Census", id:"acs", url:"https://www.census.gov/"}
      }]
    } });
  });
  const d = await start(page);
  await ask(page, "Compare broadband subscription rates in Potter and Randall counties in Texas");
  await expect(d.getByText(/any internet subscription/)).toBeVisible();
  await d.getByRole("button", { name: "Compare Households with an internet subscription (%)" }).click();
  await expect(d.getByText(/Randall County, TX has the higher published figure by 6 percentage points/)).toBeVisible();
  await expect(d.getByRole("region", { name: "Potter County, TX" }).getByRole("link", { name: "Open Potter County data" }))
    .toHaveAttribute("href", "/texas/potter/data/infrastructure");
});

test("a short confirmation uses only the active offer, then source questions retain the selected places and year", async ({page}) => {
  await economy(page);
  const d = await start(page);
  const question = "Compare GDP per capita in Potter and Randall counties in Texas";
  await ask(page, question);
  await ask(page, "No thanks");
  await expect(d.getByText(/I kept your places/)).toBeVisible();
  await expect(d.getByRole("button", {name: "Compare GDP in current dollars"})).toHaveCount(0);
  await ask(page, question);
  await ask(page, "Sure, use that");
  await expect(d.getByRole("button", {name: "Compare all places in 2020"})).toBeVisible();
  await ask(page, "Yes please");
  await expect(d.getByRole("heading", {name: "GDP in current dollars · 2020"})).toBeVisible();
  await d.getByText("Help with these figures", {exact:true}).click();
  await d.getByRole("button", {name:"Where did these figures come from?"}).click();
  const sources = d.getByRole("region", {name:"Sources for GDP in current dollars"});
  await expect(sources.getByRole("link", {name:"BEA via FRED"})).toHaveCount(2);
  await expect(sources.locator("li").filter({hasText:"Potter County, TX"}).getByRole("link")).toHaveAttribute("href", /GDP48375$/);
  await expect(sources).toContainText("$1.2M · 2020");
  await d.getByRole("button", {name:"Show the figures again"}).click();
  await expect(d.getByText(/Randall County, TX has the higher published figure/)).toBeVisible();
  await expect(d.getByText("Help with these figures", {exact:true})).toBeFocused();
  await ask(page, "Okay");
  await expect(d.getByText(/You can ask for another measure/)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("sorts three places, handles tied values and opens a result in displayed order", async ({ page }) => {
  await economy(page);
  const d = await start(page);
  await ask(page, "Compare GDP in Potter, Randall and Lubbock counties in Texas in 2020");
  const results = d.locator("a[data-fetch-result]");
  const order = () => results.evaluateAll(links => links.map(a => a.getAttribute("data-fetch-result")));
  const potter = "Potter County, TX", randall = "Randall County, TX", lubbock = "Lubbock County, TX";
  await d.getByRole("button", {name: "Highest first"}).click();
  await expect.poll(order).toEqual([randall, lubbock, potter]);
  await ask(page, "Open the highest one");
  await expect(d.getByText(/These places tie.*Randall County, TX, Lubbock County, TX/)).toBeVisible();
  await ask(page, "Put them in order from cheapest to most expensive");
  await expect.poll(order).toEqual([potter, randall, lubbock]);
  await ask(page, "Open result number 3");
  await expect(page).toHaveURL(/\/texas\/lubbock\/economic-data/);
  await expect(d).toBeHidden();
});

test("a source follow-up keeps the specific economic observation and source link", async ({ page }) => {
  let requests = 0;
  await economy(page);
  page.on("request", request => { if (request.url().endsWith("/economic-data")) requests++; });
  const d = await start(page);
  await ask(page, "What was GDP in Potter County, Texas in 2020?");
  await expect(d.getByText(/GDP was.*1\.2M.*2020/)).toBeVisible();
  const original = requests;
  await ask(page, "Where did that figure come from?");
  const record = d.getByRole("region", {name: "Source, date and units"});
  await expect(record).toContainText("BEA via FRED · GDP48375 · 2020");
  await expect(record.getByRole("link")).toHaveAttribute("href", /GDP48375$/);
  await expect(d.getByText(/GDP was.*1\.2M.*2020/)).toBeVisible();
  await ask(page, "Back to the answer");
  await expect(record).toBeHidden();
  expect(requests).toBe(original);
  await d.getByRole("button", {name: "Source, date and units"}).click();
  await d.getByRole("button", {name: "Past chats"}).click();
  await d.getByRole("button", {name: "What was GDP in Potter County, Texas in 2020?", exact: true}).click();
  await d.getByRole("button", {name: "Check for updates"}).click();
  await expect(record).toContainText("BEA via FRED · GDP48375 · 2020");
});

test("a rent affordability follow-up compares the published burden for the same two places", async ({ page }) => {
  await page.route("**/v1/counties/texas/*/atlas/housing", r => {
    const potter = r.request().url().includes("/potter/");
    return r.fulfill({json: {
      county: { fips: potter ? "48375" : "48381" }, domain: { slug: "housing" }, meta: {cacheTtlSeconds: 60},
      metrics: [
        {key: "median-gross-rent", value: potter ? 800 : 900, unit: "Dollars", valueKind: "currency"},
        {key: "rent-cost-burden-rate", value: potter ? 39 : 30, unit: "Percent", valueKind: "percent"},
      ].map(metric => ({...metric, vintage: "2024 ACS 5-year", date: "2024-12-31", source: {id: "acs", name: "Census", url: "https://www.census.gov/"}})),
    }});
  });
  const d = await start(page);
  await ask(page, "Compare rent in Potter and Randall counties in Texas");
  await expect(d.getByText(/higher published figure by \$100/)).toBeVisible();
  await ask(page, "Which has the cheaper rent relative to income?");
  await expect(d.getByText(/housing desk measures rent burden/)).toBeVisible();
  await expect(d.getByText(/Randall County, TX has the lower published figure by 9 percentage points/)).toBeVisible();
  await expect(d.getByRole("region", {name: "Potter County, TX"})).toContainText("39%");
});

test("one county can compare economic years, find available years and move the question to another county", async ({page}) => {
  await economy(page);
  const d = await start(page);
  await ask(page, "Compare GDP in Potter County, Texas in 2020 and 2024");
  await expect(d.getByText(/GDP was \$1\.2M in 2020/)).toBeVisible();
  await expect(d.getByText(/GDP was \$4M in 2024/)).toBeVisible();
  await expect(d.getByText(/From 2020 to 2024, GDP increased by \$2\.8M \(233\.33%\)/)).toBeVisible();
  await d.getByRole("button", {name: "Show available years"}).click();
  await expect(d.getByText("Available years for GDP in Potter County: 2020, 2024.")).toBeVisible();
  const picker = d.getByRole("combobox", {name: "Reporting year"});
  const chooseYear = d.getByText("Choose a reporting year", {exact:true});
  await expect(chooseYear).toBeFocused();
  await chooseYear.click();
  await expect(picker.locator("option")).toHaveText(["Choose a year", "2020", "2024"]);
  await picker.selectOption("2020");
  await expect(d.getByText(/GDP was \$1\.2M in 2020/)).toBeVisible();
  await expect(d.getByRole("heading", {name:"County economic data"})).toBeFocused();
  await ask(page, "What was it in 2021?");
  await expect(d.getByText(/no published observation for 2021/)).toBeVisible();
  await ask(page, "How much did it grow since 2020?");
  await expect(d.getByText(/From 2020 to 2024, GDP increased/)).toBeVisible();
  await ask(page, "What about Randall County, Texas?");
  await expect(d.getByText(/From 2020 to 2023, GDP increased by \$1M \(50%\)/)).toBeVisible();
  await ask(page, "Where did that figure come from?");
  await expect(d.getByRole("region", {name: "Source, date and units"})).toContainText("GDP48381 · 2020, 2023");
  await ask(page, "What about 1980 and 2023?");
  await expect(d.getByText(/no published observation for 1980/)).toBeVisible();
  await expect(d.getByText(/Randall County’s GDP was \$3M in 2023/)).toBeVisible();
  await expect(d.getByText(/increased by/)).toHaveCount(0);
});

test("year-by-year economic answers preserve missing years, inflation basis and rate units", async ({page}) => {
  const metric = {
    units: "Thousands of chained 2017 U.S. dollars", valueKind: "currency-thousands",
    source: "BEA", seriesId: "REALGDP48375", seriesUrl: "https://fred.stlouisfed.org/series/REALGDP48375",
    key: "real-gross-domestic-product", latest: {date:"2024-01-01", value:1100},
    previous: {date:"2023-01-01", value:1050}, observations: [{date:"2020-01-01",value:1000}],
  };
  await page.route("**/v1/counties/texas/potter/economic-data", r => r.fulfill({json:{
    county: {fips:"48375"}, metrics: [metric, {...metric, key:"unemployment-rate", label:"Unemployment rate",
      units:"Percent", valueKind:"percent", latest:{date:"2021-01-01",value:4.7},
      previous:undefined, observations:[{date:"2020-01-01",value:5.9}]}],
  }}));
  const d = await start(page);
  await ask(page, "Show real GDP for Potter County, Texas in chained 2017 dollars from 2020 through 2024");
  await expect(d.getByText(/Potter County’s real GDP was \$1\.1M in 2024 \(chained 2017 dollars\)/)).toBeVisible();
  await expect(d.getByText(/no published observation for 202[12]/)).toHaveCount(2);
  await expect(d.getByText(/no published observation for 2017/)).toHaveCount(0);
  await expect(d.getByText(/real GDP was .* in 2023/)).toBeVisible();
  await ask(page, "Show real GDP over the past five years in Potter County, Texas");
  await expect(d.getByText(/latest year published for this series is 2024/)).toBeVisible();
  await expect(d.getByText(/From 2020 to 2024, Real GDP increased by/)).toBeVisible();
  await ask(page, "How much did unemployment change in Potter County, Texas from 2020 to 2021?");
  await expect(d.getByText(/decreased by 1.2 percentage points/)).toBeVisible();
  await ask(page, "Compare GDP in Potter and Randall counties in Texas in 2020");
  await expect(d.getByRole("heading", {name:"Compare counties",exact:true})).toBeVisible();
  await expect(d.getByRole("region", {name:"Randall County, TX"})).toBeVisible();
});

async function trendEconomy(page: Page, records: Record<string, [string, number, number]> = {
  potter: ["48375", 10000, 23000], randall: ["48381", 1000, 2500], lubbock: ["48303", 100, 90],
}) {
  await page.route("**/v1/counties/texas/*/economic-data", route => {
    const [fips, startValue, endValue] = records[new URL(route.request().url()).pathname.split("/")[4]];
    return route.fulfill({json: {county: {fips}, meta: {cacheTtlSeconds: 60}, metrics: [{
      key: "gross-domestic-product", label: "GDP", source: "BEA", frequency: "Annual", units: "Thousands of dollars",
      valueKind: "currency-thousands", seriesId: "GDP" + fips, seriesUrl: "https://fred.stlouisfed.org/series/GDP" + fips,
      latest: {date:"2025-01-01", value: 42},
      observations: [{date:"2020-01-01",value:startValue},{date:"2024-01-01",value:endValue}],
    }]}});
  });
}

test("two-year comparisons keep all counties and the source observations when the reader changes the question", async ({page}) => {
  await trendEconomy(page);
  const d = await start(page);
  await ask(page, "Compare GDP in Potter, Randall and Lubbock counties in Texas in 2020 and 2024");
  await expect(d.getByText(/Randall County had the largest increase/)).toBeVisible();
  await expect(d.getByRole("region", {name:"Potter County, TX"})).toContainText("+130%");
  await ask(page, "Which county grew the least?");
  await expect(d.getByText(/Potter County had the smallest increase/)).toBeVisible();
  await ask(page, "Which grew fastest?");
  await d.getByRole("button", {name:"Compare dollar changes"}).click();
  await expect(d.getByText(/Potter County had the largest increase.*dollars/)).toBeVisible();
  await expect(d.getByRole("region", {name:"Potter County, TX"})).toContainText("+$13M");
  await ask(page, "Which county dropped more?");
  await expect(d.getByText(/Lubbock County had the largest decline/)).toBeVisible();
  await expect(d.getByRole("region", {name:"Lubbock County, TX"})).toContainText("-$10,000");
  await ask(page, "Where did those figures come from?");
  await expect(d.getByRole("heading", {name:"GDP in current dollars · 2020"})).toBeVisible();
  await expect(d.getByRole("heading", {name:"GDP in current dollars · 2024"})).toBeVisible();
  await expect(d.getByRole("link", {name:"BEA via FRED"})).toHaveCount(6);
  await expect(d.getByText(/42,000/)).toHaveCount(0);
  await ask(page, "What about 1980 to 2024?");
  for (const county of ["Potter","Randall","Lubbock"]) {
    await expect(d.getByRole("region", {name:county+" County, TX"})).toContainText("No published figure for 1980.");
  }
  await expect(d.getByText(/had the largest/)).toHaveCount(0);
  await ask(page, "Which grew fastest from 2020 to 2024?");
  await expect(d.getByText(/Randall County had the largest increase/)).toBeVisible();
});

test("moving from one county to two keeps the years and shows a partial result without ranking", async ({page}) => {
  await economy(page);
  const d = await start(page);
  await ask(page, "What was GDP in Potter County, Texas in 2020 and 2024?");
  await ask(page, "Compare that with Randall County, Texas");
  await expect(d.getByRole("region", {name:"Potter County, TX"})).toContainText("+233.33%");
  await expect(d.getByRole("region", {name:"Randall County, TX"})).toContainText("No published figure for 2024.");
  await expect(d.getByText(/had the larger/)).toHaveCount(0);
  await d.getByRole("button", {name:"Compare latest figures"}).click();
  await expect(d.getByText(/direct difference is unavailable/)).toBeVisible();
});

test("trend navigation uses the displayed order, growth unit and reporting years", async ({page}) => {
  await trendEconomy(page);
  const d = await start(page);
  await ask(page, "Compare GDP in Potter, Randall and Lubbock counties in Texas in 2020 and 2024");
  await ask(page, "Rank them by growth");
  const results = d.locator("a[data-fetch-result]");
  await expect(results).toHaveText(["Open Randall County data","Open Potter County data","Open Lubbock County data"]);
  await expect(d.getByRole("region",{name:"Randall County, TX"})).toContainText("+150%");
  await ask(page, "Open the second result");
  const selected = page.getByRole("region", {name:"Selected reporting years for GDP"});
  await expect(page).toHaveURL(/\/texas\/potter\/economic-data\?/);
  await expect(selected).toBeFocused();
  await expect(selected.getByRole("listitem")).toHaveText(["2020 · $10M","2024 · $23M"]);
  await page.getByRole("button", {name:"Back to my results"}).click();
  await expect(results.first()).toHaveText("Open Randall County data");
  await d.getByRole("button",{name:"Compare dollar changes"}).click();
  await expect(results.first()).toHaveText("Open Potter County data");
  await ask(page, "Take me to the winner");
  await expect(selected).toBeFocused();
  await expect(selected).toContainText("2024 · $23M");
  await page.getByRole("button", {name:"Back to my results"}).click();
  let releaseRecord!: () => void;
  const waiting = new Promise<void>(resolve => { releaseRecord = resolve; });
  await page.route("**/v1/counties/texas/randall/economic-data", async route => {
    await waiting;
    await route.fallback();
  });
  await ask(page, "Open the county that grew fastest");
  try {
    await expect(page).toHaveURL(/\/texas\/randall\/economic-data\?/);
    await expect(page.locator(".economic-data-status")).toContainText("Loading economic indicators");
    await expect(selected).toHaveCount(0);
  } finally { releaseRecord(); }
  await expect(selected).toBeFocused();
  await expect(selected).toHaveClass(/fetch-arrival-target/);
  await expect(selected.getByRole("listitem")).toHaveText(["2020 · $1M","2024 · $2.5M"]);
});

test("opening a trend leader keeps tied or incomplete results in the chat", async ({page}) => {
  await trendEconomy(page, {
    potter:["48375",100,80], randall:["48381",1000,800], lubbock:["48303",100,99],
  });
  const d = await start(page);
  await ask(page, "Compare GDP in Potter, Randall and Lubbock counties in Texas in 2020 and 2024");
  await expect(d.getByText(/Potter County and Randall County tied for the largest decline/)).toBeVisible();
  await ask(page, "Open the winner");
  await expect(d.getByText(/These places tie.*Potter County, TX, Randall County, TX/)).toBeVisible();
  await ask(page, "Open Randall County in Texas");
  await expect(page).toHaveURL(/\/texas\/randall\/economic-data\?/);
  await expect(page.getByRole("region", {name:"Selected reporting years for GDP"})).toBeFocused();
  await page.getByRole("button", {name:"Back to my results"}).click();
  await ask(page, "Open the fastest-growing county");
  await expect(d.getByText(/no single ranked result/)).toBeVisible();
  await ask(page, "What about 1980 to 2024?");
  await expect(d.getByText(/needs two matching published periods/)).toBeVisible();
  await ask(page, "Take me to the winner");
  await expect(d.getByText(/no single ranked result/)).toBeVisible();
  await expect(d.getByRole("button", {name:"Highest change first"})).toHaveCount(0);
  await expect(page).toHaveURL(/\/texas\/randall\/economic-data\?/);
  await ask(page, "Open the last result");
  const selected = page.getByRole("region", {name:"Selected reporting years for GDP"});
  await expect(page).toHaveURL(/\/texas\/lubbock\/economic-data\?/);
  await expect(selected.getByRole("listitem")).toHaveText(["1980 · No published figure","2024 · $99K"]);
});

test("tied choices have their own numbering, accept a short reply and clear on a new question", async ({page}) => {
  await trendEconomy(page, {
    potter:["48375",1000,1100], randall:["48381",2000,3000], lubbock:["48303",100,150],
  });
  const d = await start(page);
  await ask(page, "Compare GDP in Potter, Randall and Lubbock counties in Texas in 2020 and 2024");
  await ask(page, "Open the winner");
  const choices = d.getByRole("group", {name:"Choose a comparison result"});
  const buttons = choices.getByRole("button");
  await expect(buttons).toHaveText(["1. Randall County, TX", "2. Lubbock County, TX"]);
  await expect(buttons.first()).toBeFocused();
  await ask(page, "Option 3");
  await expect(d.getByText("That choice isn’t on the list.")).toBeVisible();
  await ask(page, "Texas");
  await expect(buttons).toHaveCount(2);
  await ask(page, "the second one");
  await expect(page).toHaveURL(/\/texas\/lubbock\/economic-data\?/);
  await expect(page.getByRole("region", {name:"Selected reporting years for GDP"})).toBeFocused();
  await page.getByRole("button", {name:"Back to my results"}).click();
  await expect(choices).toHaveCount(0);
  await ask(page, "Open the winner");
  await expect(buttons).toHaveCount(2);
  await ask(page, "Where did those figures come from?");
  await expect(d.getByRole("region", {name:"Sources for GDP in current dollars in 2020"})).toBeVisible();
  await expect(choices).toHaveCount(0);
});

test("same-name county choices accept a state reply from a saved conversation", async ({page}) => {
  await page.route("**/v1/counties/*/washington/economic-data", route => {
    const texas = new URL(route.request().url()).pathname.includes("/texas/");
    return route.fulfill({json:{county:{fips:texas ? "48477" : "41067"},meta:{cacheTtlSeconds:60},metrics:[{
      key:"gross-domestic-product", label:"GDP", source:"BEA", units:"Dollars", frequency:"Annual", valueKind:"currency",
      latest:{date:"2024-01-01",value:texas ? 210 : 410}, observations:[{date:"2020-01-01",value:texas ? 200 : 400}],
    }]}});
  });
  const d = await start(page);
  await ask(page, "Compare GDP in Washington County, Oregon and Washington County, Texas in 2020 and 2024");
  await expect(d.getByRole("region", {name:"Washington County, OR"})).toContainText("$400");
  await ask(page, "Open Washington County");
  const choices = d.getByRole("group", {name:"Choose a comparison result"});
  await expect(choices.getByRole("button")).toHaveText(["1. Washington County, OR","2. Washington County, TX"]);
  await d.getByRole("button", {name:"Past chats",exact:true}).click();
  await d.getByRole("button", {name:"Save a backup"}).waitFor();
  await start(page, "/ohio");
  await d.getByRole("button", {name:"Continue last chat"}).click();
  await ask(page, "TX please");
  await expect(page).toHaveURL(/\/texas\/washington\/economic-data\?/);
  const years = page.getByRole("region", {name:"Selected reporting years for GDP"});
  await expect(years).toBeFocused();
  await expect(years.getByRole("listitem")).toHaveText(["2020 · $200","2024 · $210"]);
});

test("reopened rankings follow the saved order and keep a saved tie when newer data differs", async ({page}) => {
  const records: Record<string, [string, number, number]> = {
    potter:["48375",1000,1100], randall:["48381",2000,3000], lubbock:["48303",100,150],
  };
  await trendEconomy(page, records);
  const d = await start(page);
  await ask(page, "Compare GDP in Potter, Randall and Lubbock counties in Texas in 2020 and 2024");
  await ask(page, "Rank them by growth");
  await expect(d.locator("a[data-fetch-result]")).toHaveText(["Open Randall County data","Open Lubbock County data","Open Potter County data"]);
  await d.getByRole("button", {name:"Past chats",exact:true}).click();
  await d.getByRole("button", {name:"Save a backup"}).waitFor();
  records.potter[2] = 9000;
  await start(page, "/ohio");
  await d.getByRole("button", {name:"Continue last chat"}).click();
  await ask(page, "Open the winner");
  const choices = d.getByRole("group", {name:"Choose a comparison result"});
  await expect(choices.getByRole("button")).toHaveText(["1. Randall County, TX","2. Lubbock County, TX"]);
  await expect(choices).toContainText("saved comparison");
  await expect(d.getByText(/Potter County had the largest increase/)).toHaveCount(0);
  await ask(page, "second");
  await expect(page).toHaveURL(/\/texas\/lubbock\/economic-data\?/);
  await expect(page.getByRole("region", {name:"Selected reporting years for GDP"})).toBeFocused();
  // The navigation turn itself must carry the original comparison for the next visit.
  await start(page, "/texas");
  await d.getByRole("button", {name:"Continue last chat"}).click();
  await expect(d.locator(".fetch-saved-answer").last()).toContainText("Opened Lubbock County, TX");
  await ask(page, "Open the last result");
  await expect(page).toHaveURL(/\/texas\/potter\/economic-data\?/);
  await expect(page.getByRole("region", {name:"Selected reporting years for GDP"})).toContainText("$9M");
});

test("older comparison backups keep their destinations and explain when the ranking must be refreshed", async ({page}) => {
  await trendEconomy(page);
  const d = await start(page);
  const question = "Compare GDP in Potter, Randall and Lubbock counties in Texas in 2020 and 2024";
  await ask(page, question);
  await ask(page, "Rank them by growth");
  await expect(d.locator("a[data-fetch-result]").first()).toHaveText("Open Randall County data");
  await d.getByRole("button",{name:"Past chats",exact:true}).click();
  const download = page.waitForEvent("download");
  await d.getByRole("button",{name:"Save a backup"}).click();
  const backup = JSON.parse(await readFile((await (await download).path())!, "utf8"));
  const chat = backup.chats[0];
  for (const turn of chat.turns) for (const link of turn.links) delete link.result;
  await d.getByRole("button",{name:"Delete chat · " + question}).click();
  await d.getByRole("button",{name:"Confirm deletion"}).click();
  await d.getByLabel("Fetch backup file").setInputFiles({name:"older.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(backup))});
  await d.getByRole("button",{name:question,exact:true}).click();
  await ask(page, "Open the second result");
  await expect(page).toHaveURL(/\/texas\/potter\/economic-data\?/);
  await start(page, "/ohio");
  await d.getByRole("button",{name:"Continue last chat"}).click();
  await ask(page, "Open the winner");
  await expect(d.getByText(/This older chat saved the county links without their rankings/)).toBeVisible();
  await expect(d.getByText(/Randall County had the largest increase/)).toBeVisible();
  await d.getByRole("button", {name:"Use updated ranking"}).click();
  await expect(page).toHaveURL(/\/texas\/randall\/economic-data\?/);
});

test("causal questions retain the selected places, evidence and reporting year", async ({page}) => {
  await economy(page);
  const d = await start(page, "/ohio");
  const evidence = d.getByText(/don’t establish what caused/);
  await ask(page, "What caused the difference in 2020 GDP between Potter and Randall counties in Texas?");
  await expect(evidence).toBeVisible();
  await expect(d.getByText(/Randall County, TX has the higher published figure by \$800,000/)).toBeVisible();
  await ask(page, "Highest first");
  await expect(d.locator("a[data-fetch-result]")).toHaveText(["Open Randall County data", "Open Potter County data"]);
  await ask(page, "Lowest first, please");
  await expect(d.locator("a[data-fetch-result]")).toHaveText(["Open Potter County data", "Open Randall County data"]);
  await ask(page, "Why is that?");
  await d.getByRole("button", {name:"Check source records"}).click();
  const sources = d.getByRole("region", {name:"Sources for GDP in current dollars in 2020"});
  await expect(sources.getByRole("link")).toHaveCount(2);
  await ask(page, "Why is that?");
  await expect(evidence).toBeVisible();
  await ask(page, "Why is Randall's GDP higher?");
  await expect(evidence).toBeVisible();
  await d.getByRole("button", {name:"Compare population for these places"}).click();
  await expect(d.getByRole("heading", {name:"Population · 2020"})).toBeVisible();
  for (const place of ["Potter County, TX", "Randall County, TX"])
    await expect(d.getByRole("region", {name:place})).toBeVisible();
  await expect(evidence).toHaveCount(0);
  await ask(page, "Compare population in Texas and Oklahoma");
  await ask(page, "What drove that change?");
  await expect(evidence).toBeVisible();
  await expect(d.locator("dt")).toHaveText(["Texas","Oklahoma"]);
});
