import { test, expect } from "@playwright/test";

test("regional membership, source boundaries and ranked county figures work from another edition", async ({page}) => {
  await page.route("**/v1/counties/*/*/economic-data", route => {
    const id = new URL(route.request().url()).pathname.split("/")[4];
    const fips = {beaver:"40007", cimarron:"40025", texas:"40139"}[id];
    return route.fulfill({json:{county:{fips},metrics:[{key:"gross-domestic-product", source:"BEA", seriesUrl:"https://fred.stlouisfed.org/",units:"Dollars",frequency:"Annual",valueKind:"currency",
      latest:{date:"2023-01-01", value:id === "texas" ? 3000 : 1000},observations:[]}]}});
  });
  await page.goto("/oregon");
  await page.getByRole("button",{name:"Ask Fetch",exact:true}).click();
  const d = page.getByRole("dialog");
  const ask = async (q: string) => {const input = d.getByRole("textbox",{name:"Ask Fetch a question"}); await input.fill(q); await input.press("Enter");};
  await ask("Which counties make up the Texas Panhandle?");
  await expect(d.getByText(/26 county editions/)).toBeVisible();
  await expect(d.getByRole("link",{name:"Panhandle Regional Planning Commission"})).toHaveAttribute("href", /theprpc/);
  await expect(d.getByRole("link",{name:"Potter County, TX"})).toBeVisible();
  await expect(d.getByRole("link",{name:"Lubbock County, TX"})).toHaveCount(0);
  await ask("Is Lubbock County in the Texas Panhandle?");
  await expect(d.getByText(/Lubbock County, TX falls outside/)).toBeVisible();
  await ask("Which counties are in the South Texas region?");
  await expect(d.getByText(/28 county editions/)).toBeVisible();
  await expect(d.getByRole("link",{name:"Hidalgo County, TX"})).toBeVisible();
  await ask("Is the Rio Grande Valley part of South Texas?");
  await expect(d.getByText("All 4 county editions in Rio Grande Valley are also in South Texas.")).toBeVisible();
  await d.getByRole("button",{name:"In both regions (4)"}).click();
  await expect(d.getByRole("link",{name:"Starr County, TX"})).toBeVisible();
  await ask("Compare the median rent of South Texas and the Texas Panhandle");
  await expect(d.getByText(/Averaging the county medians/)).toBeVisible();
  await expect(d.getByRole("button", {name: "See county figures for Texas Panhandle"})).toBeVisible();
  await ask("What counties are in the Panhandle?");
  await expect(d.getByRole("heading",{name:"Which region do you mean?"})).toBeVisible();
  await ask("Oklahoma");
  await expect(d.getByText(/3 county editions in this definition/)).toBeVisible();
  await ask("Which county has the highest GDP in 2023?");
  await expect(d.locator("a[data-fetch-result]")).toHaveCount(3);
  await expect(d.getByText(/Highest published figure: Texas County, OK/)).toBeVisible();
  await expect(d.getByRole("region",{name:"Texas County, OK"})).toContainText("$3,000");
});

test("national regions narrow by state and preserve cross-state metros and Connecticut boundaries", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button",{name:"Ask Fetch",exact:true}).click();
  const d=page.getByRole("dialog");
  async function ask(q:string){const input=d.getByRole("textbox",{name:"Ask Fetch a question"});await input.fill(q);await input.press("Enter");}
  await ask("What counties are in the Portland metro area?");
  await expect(d.getByRole("button",{name:/Portland-South Portland, ME/})).toBeVisible();
  await ask("Oregon");
  await expect(d.getByRole("link",{name:"Clark County, WA"})).toBeVisible();
  await ask("What counties are in the Hartford metro area?");
  await expect(d.getByText(/Capitol Planning Region/)).toBeVisible();
  await expect(d.getByRole("link",{name:"Hartford County, CT"})).toHaveCount(0);
  await ask("Which counties in Appalachia are in Maryland?");
  await expect(d.getByText(/431 county editions/)).toBeVisible();
  await expect(d.getByRole("link",{name:"Garrett County, MD"})).toBeVisible();
  await expect(d.getByRole("link",{name:"Wise County, VA"})).toHaveCount(0);
  await ask("What counties are in New England?");
  await ask("Vermont");
  await expect(d.getByText("14 county editions in VT.")).toBeVisible();
  await d.getByRole("link",{name:"Addison County, VT"}).click();
  await expect(page).toHaveURL(/\/vermont\/addison$/);
});

test("an edition can find its overlapping definitions, and a town keeps its weather desk", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button",{name:"Ask Fetch",exact:true}).click();
  const d=page.getByRole("dialog");
  const input=d.getByRole("textbox",{name:"Ask Fetch a question"});
  await input.fill("Which regions is Potter County, Texas in?");await input.press("Enter");
  await d.getByText(/Browse \d+ matching places/).click();
  await expect(d.getByRole("button",{name:"Texas Panhandle",exact:true})).toBeVisible();
  await expect(d.getByRole("button",{name:"Texas High Plains",exact:true})).toBeVisible();
  await input.fill("Weather in Panhandle, Texas?");await input.press("Enter");
  await expect(d.locator('a[href="/texas/carson/weather"]').first()).toBeVisible();
});

test("a region qualifies the named counties and a percentage follow-up keeps their year", async ({ page }) => {
  const values: Record<string, [string, number]> = {potter: ["48375", 150], randall: ["48381", 100], lubbock: ["48303", 200]};
  await page.route("**/v1/counties/*/*/economic-data", route => {
    const slug = new URL(route.request().url()).pathname.split("/")[4];
    const [fips, value] = values[slug] || ["", 1];
    return route.fulfill({json: {county: {fips}, metrics: [{key: "gross-domestic-product", source: "BEA", seriesUrl: "https://fred.stlouisfed.org/", units: "Dollars", frequency: "Annual", valueKind: "currency", latest: {date: "2023-01-01", value}, observations: []}]}});
  });
  await page.goto("/ohio");
  await page.getByRole("button", {name: "Ask Fetch", exact: true}).click();
  const d = page.getByRole("dialog");
  const input = d.getByRole("textbox", {name: "Ask Fetch a question"});
  async function ask(q: string) { await input.fill(q); await input.press("Enter"); }
  const rows = d.locator("a[data-fetch-result]");
  await ask("Compare GDP for Potter and Randall counties in the Texas Panhandle in 2023");
  await expect(rows).toHaveText(["Open Potter County data", "Open Randall County data"]);
  await ask("How much higher is that in percent?");
  await expect(d.getByText(/Potter County, TX is 50% higher than Randall County, TX/)).toBeVisible();
  await expect(d.getByRole("heading", {name: /GDP in current dollars · 2023/})).toBeVisible();
  await ask("What percent lower is it?");
  await expect(d.getByText(/Randall County, TX is 33.33% lower than Potter County, TX/)).toBeVisible();
  await ask("Which has the highest GDP, Potter, Randall or Lubbock counties in the Texas Panhandle in 2023?");
  await expect(rows).toHaveText(["Open Potter County data", "Open Randall County data", "Open Lubbock County data"]);
  await expect(d.getByText(/Lubbock County, TX falls outside this definition/)).toBeVisible();
  await d.getByRole("button", {name: /Compare only the 2 counties/}).click();
  await expect(rows).toHaveText(["Open Potter County data", "Open Randall County data"]);
  await ask("In the Texas Panhandle, compare GDP for Potter and Randall counties in 2023");
  await expect(rows).toHaveText(["Open Potter County data", "Open Randall County data"]);
  await ask("Compare GDP for Fictionville, Potter and Randall counties in the Texas Panhandle in 2023");
  await expect(d.getByText(/Which place did you mean by “Fictionville”/)).toBeVisible();
  await expect(rows).toHaveText(["Open Potter County data", "Open Randall County data"]);
  await expect(d.getByText(/highest published figure/i)).toHaveCount(0);
  await ask("Which counties are in the Texas Panhandle?");
  await ask("Compare GDP for Potter and Randall counties in 2023");
  await expect(rows).toHaveText(["Open Potter County data", "Open Randall County data"]);
});

test("short replies narrow the metro and complete a county's reverse region lookup", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button", {name:"Ask Fetch", exact:true}).click();
  const d = page.getByRole("dialog");
  const input = d.getByRole("textbox", {name:"Ask Fetch a question"});
  async function ask(q: string) { await input.fill(q); await input.press("Enter"); }
  await ask("Which counties are in the Seattle metro area?");
  await ask("Just King and Pierce counties, please");
  await expect(d.getByRole("region", {name:"Comparison overview"})).toContainText("Pierce County, WA");
  await expect(d.getByRole("combobox")).toHaveCount(0);
  await ask("What regions is Washington County in?");
  await expect(d.getByRole("heading", {name:/Which state is Washington County/})).toBeVisible();
  await ask("The one in Oregon");
  await expect(d.getByRole("heading", {name:"Regions containing Washington County, OR"})).toBeVisible();
  await expect(d.getByText(/Portland-Vancouver-Hillsboro/).first()).toBeVisible();
});

test("regional GDP uses all county observations for one year and preserves the operation on follow-ups", async ({ page }) => {
  const counties: Record<string, [string, number]> = {
    cameron: ["48061", 1234], hidalgo: ["48215", 2345], starr: ["48427", 3456], willacy: ["48489", 4567],
  };
  await page.route("**/v1/counties/*/*/economic-data", route => {
    const slug = new URL(route.request().url()).pathname.split("/")[4];
    const [fips, value] = counties[slug];
    const latestYear = slug === "willacy" ? 2023 : 2024;
    const metric = { key: "gross-domestic-product", source: "U.S. Bureau of Economic Analysis", seriesId: "GDPALL" + fips,
      seriesUrl: "https://fred.stlouisfed.org/series/GDPALL" + fips, units: "Thousands of U.S. Dollars", frequency: "Annual",
      valueKind: "currency-thousands", latest: { date: latestYear + "-01-01", value },
      observations: [{date: "2023-01-01", value}, {date: "2022-01-01", value: 0}] };
    return route.fulfill({ json: {county: {fips}, metrics: [metric]} });
  });
  await page.goto("/ohio");
  await page.getByRole("button", {name:"Ask Fetch", exact:true}).click();
  const d = page.getByRole("dialog");
  async function ask(q: string) { const input = d.getByRole("textbox", {name:"Ask Fetch a question"}); await input.fill(q); await input.press("Enter"); }
  const answer = d.getByText(/^Combined GDP for/);
  await ask("What was the GDP of the Rio Grande Valley in 2023?");
  await expect(answer).toContainText("4 counties in 2023 was $11,602,000");
  await ask("How did you calculate the total?");
  await expect(d.getByText(/adds the unrounded amounts/)).toBeVisible();
  const ledger = d.getByRole("region", {name: "Sources for GDP in current dollars in 2023"});
  await expect(ledger.getByRole("listitem")).toHaveCount(4);
  await expect(ledger.getByRole("listitem").filter({hasText:"Cameron County"})).toContainText("$1,234,000");
  await expect(ledger.getByRole("link")).toHaveCount(4);
  await expect(answer).toContainText("$11,602,000");
  await ask("What about 2022?");
  await expect(answer).toContainText("4 counties in 2022 was $0");
  await ask("What was the total GDP of the Rio Grande Valley?");
  await expect(d.getByText(/^Combined GDP needs one reporting year/)).toContainText("2023 — Willacy County, TX");
  await d.getByRole("button", {name: "Compare all places in 2023"}).click();
  await expect(answer).toContainText("$11,602,000");
  await ask("What about 2024?");
  await expect(d.getByText(/^Combined GDP is unavailable/)).toContainText("Willacy County, TX");
  await expect(answer).toHaveCount(0);
  await ask("What is the combined GDP of Fictionville, Cameron and Starr counties in Texas in 2023?");
  await expect(d.getByText(/Which place did you mean by “Fictionville”/)).toBeVisible();
  await expect(answer).toHaveCount(0);
  await ask("What's the total GDP of the Rio Grande Valley excluding Cameron?");
  await expect(d.getByText(/To exclude a county/)).toBeVisible();
  await ask("Which counties are in the Rio Grande Valley?");
  await ask("Show the combined GDP for those four counties in 2023");
  await expect(answer).toContainText("4 counties in 2023 was $11,602,000");
  await ask("Which has the highest total GDP, Cameron or Starr counties in Texas in 2023?");
  await expect(answer).toHaveCount(0);
  await d.getByRole("button", {name:"Show combined GDP"}).click();
  await expect(answer).toContainText("2 counties in 2023 was $4,690,000");
  await ask("Leave out Starr");
  await expect(answer).toContainText("1 county in 2023 was $1,234,000");
  await expect(d.getByText(/For each missing place/)).toHaveCount(0);
  await ask("Remove Cameron");
  await expect(d.getByText(/at least one county/)).toBeVisible();
  await expect(answer).toContainText("1 county in 2023 was $1,234,000");
  await ask("What was the combined real GDP of the Rio Grande Valley in 2023?");
  await expect(d.getByText(/Chained-dollar county figures/)).toBeVisible();
});

test("a county record with another series ID prevents a partial regional total", async ({page}) => {
  const fipsBySlug: Record<string, string> = {beaver:"40007", cimarron:"40025", texas:"40139"};
  await page.route("**/v1/counties/*/*/economic-data", route => {
    const slug = new URL(route.request().url()).pathname.split("/")[4];
    const fips = fipsBySlug[slug];
    return route.fulfill({json:{county:{fips},metrics:[{key:"gross-domestic-product",source:"U.S. Bureau of Economic Analysis",
      units:"U.S. Dollars",frequency:"Annual",valueKind:"currency", seriesId:"GDPALL" + (slug === "texas" ? "40007" : fips),
      latest:{date:"2023-01-01", value:100}, observations:[]}]}});
  });
  await page.goto("/");
  await page.getByRole("button",{name:"Ask Fetch",exact:true}).click();
  const d=page.getByRole("dialog"), input=d.getByRole("textbox",{name:"Ask Fetch a question"});
  await input.fill("What was the combined GDP of the Oklahoma Panhandle in 2023?");await input.press("Enter");
  await expect(d.getByText(/^Combined GDP is unavailable/)).toContainText("Texas County, OK");
  await expect(d.getByText(/^Combined GDP for/)).toHaveCount(0);
});

test("regional statistics answer directly and keep the boundary for typed follow-ups", async ({ page }) => {
  await page.goto("/ohio");
  await page.getByRole("button", { name: "Ask Fetch", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const answer = dialog.getByRole("region", { name: "Regional statistics" });
  async function ask(text: string) {
    const input = dialog.getByRole("textbox", { name: "Ask Fetch a question" });
    await input.fill(text);
    await input.press("Enter");
  }
  await ask("tell me stats about the Texas panhandle");
  await expect(answer).toContainText("26 counties");
  await expect(answer).toContainText("438,633 residents");
  await expect(answer).toContainText("Up 1,493 residents (0.34%)");
  await expect(answer).toContainText("$48,151,934,000 in current dollars");
  await expect(answer.getByRole("link")).toHaveCount(3);
  await expect(dialog.getByRole("combobox")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: /Change place|Add another place/ })).toHaveCount(0);
  await ask("The previous year?");
  await expect(answer).toContainText("26 counties · July 2024");
  await expect(answer).toContainText("437,140 residents");
  await ask("What about 2023?");
  await expect(answer).toContainText("435,569 residents");
  await ask("GDP?");
  await expect(answer).toContainText("$48,088,370,000");
  await ask("Just 2020, please");
  await expect(answer).toContainText("GDP, 2020");
  await expect(answer).not.toContainText("since July 2019");
  await ask("What about 2005?");
  await expect(answer).toContainText("410,669 residents");
  await expect(answer).toContainText("$20,274,392,000 in current dollars");
  await ask("Which counties are included?");
  await expect(dialog.getByRole("link", { name: "Potter County, TX" })).toBeVisible();
  await ask("Give me a regional overview of New England");
  await expect(answer).toContainText("GDP, 2025");
  await ask("Vermont");
  await expect(answer).toContainText("644,663 residents");
  await ask("Tell me about the Hartford metro area");
  await expect(answer).toContainText("1,171,426 residents");
  await expect(answer).toContainText("2 planning regions");
});

test("a saved regional answer keeps its year and a missing GDP never becomes a partial total", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ask Fetch", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const input = dialog.getByRole("textbox", { name: "Ask Fetch a question" });
  const answer = dialog.getByRole("region", { name: "Regional statistics" });
  const question = "Texas Panhandle stats for 2024";
  await input.fill(question);
  await input.press("Enter");
  await expect(answer).toContainText("437,140 residents");
  await dialog.getByRole("button", { name: "Past chats" }).click();
  await expect(dialog.getByRole("button", { name: question, exact: true })).toBeVisible();
  await page.goto("/ohio");
  await page.getByRole("button", { name: "Ask Fetch", exact: true }).click();
  await dialog.getByRole("button", { name: "Continue last chat" }).click();
  await expect(dialog.locator(".fetch-saved-answer").last()).toContainText("$48,143,962,000");
  await input.fill("And population?");
  await input.press("Enter");
  await expect(answer).toContainText("437,140 residents");
  await input.fill("Tell me stats about Appalachia");
  await input.press("Enter");
  await expect(answer).toContainText("residents");
  await expect(answer).toContainText("BEA does not publish a separate GDP figure");
  await expect(answer).not.toContainText("$");
  await expect(dialog.getByRole("combobox")).toHaveCount(0);
});

test("state and county statistics answer directly across editions and keep typed clarifications", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button", {name:"Ask Fetch",exact:true}).click();
  const d = page.getByRole("dialog");
  const input = d.getByRole("textbox", {name:"Ask Fetch a question"});
  const answer = d.getByRole("region", {name:"Edition statistics"});
  async function ask(q:string) { await input.fill(q); await input.press("Enter"); }
  await ask("Tell me stats about Vermont");
  await expect(answer).toContainText("644,663 residents");
  await ask("What about 2023?");
  await expect(answer).toContainText("GDP, 2023");
  await ask("Stats for Potter County");
  await expect(d.getByText(/Which state is Potter County in/)).toBeVisible();
  await expect(d.getByRole("combobox")).toHaveCount(0);
  await ask("Pennsylvania");
  await expect(answer).toContainText("Potter County, PA");
  await expect(answer).toContainText("residents");
  await ask("Stats about Hartford County in Connecticut");
  await expect(answer).toContainText("899,498 residents on April 1");
  await ask("Compare Vermont and Texas");
  await expect(d.getByRole("region", {name:"Comparison overview"})).toContainText("644,663 residents");
  await expect(d.getByRole("combobox")).toHaveCount(0);
  await ask("Compare Potter County, TX and Randall County, TX");
  await expect(d.getByRole("region", {name:"Comparison overview"})).toContainText("Randall County, TX");
  await expect(d.getByRole("combobox")).toHaveCount(0);
  await ask("Which counties make up the Texas Panhandle?");
  await ask("What was the GDP of California in 2024?");
  await expect(answer).toContainText("California");
  await expect(answer).toContainText("GDP, 2024");
});

test("a statistics request for named regions answers each region and keeps their year", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button", {name:"Ask Fetch",exact:true}).click();
  const dialog = page.getByRole("dialog"), input = dialog.getByRole("textbox", {name:"Ask Fetch a question"});
  await input.fill("Compare stats for the Texas Panhandle, South Texas and the Rio Grande Valley"); await input.press("Enter");
  const list = dialog.getByRole("region", {name:"Regional comparison"});
  await expect(list.getByRole("heading")).toHaveText(["Texas Panhandle", "South Texas", "Rio Grande Valley"]);
  await input.fill("What about 2023?"); await input.press("Enter");
  await expect(list.getByText("GDP, 2023", {exact:true})).toHaveCount(3);
  await expect(dialog.getByRole("combobox")).toHaveCount(0);
});
