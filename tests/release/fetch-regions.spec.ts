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
  await expect(d.getByRole("button",{name:"Potter County, TX"})).toBeVisible();
  await expect(d.getByRole("button",{name:"Lubbock County, TX"})).toHaveCount(0);
  await ask("Is Lubbock County in the Texas Panhandle?");
  await expect(d.getByText(/Lubbock County, TX falls outside/)).toBeVisible();
  await ask("Which counties are in the South Texas region?");
  await expect(d.getByText(/28 county editions/)).toBeVisible();
  await expect(d.getByRole("button",{name:"Hidalgo County, TX"})).toBeVisible();
  await ask("Is the Rio Grande Valley part of South Texas?");
  await expect(d.getByText("All 4 county editions in Rio Grande Valley are also in South Texas.")).toBeVisible();
  await d.getByRole("button",{name:"In both regions (4)"}).click();
  await expect(d.getByRole("button",{name:"Starr County, TX"})).toBeVisible();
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
  await expect(d.getByRole("button",{name:"Clark County, WA"})).toBeVisible();
  await ask("What counties are in the Hartford metro area?");
  await expect(d.getByText(/Capitol Planning Region/)).toBeVisible();
  await expect(d.getByRole("button",{name:"Hartford County, CT"})).toHaveCount(0);
  await ask("Which counties in Appalachia are in Maryland?");
  await expect(d.getByText(/431 county editions/)).toBeVisible();
  await expect(d.getByRole("button",{name:"Garrett County, MD"})).toBeVisible();
  await expect(d.getByRole("button",{name:"Wise County, VA"})).toHaveCount(0);
  await ask("What counties are in New England?");
  await ask("Vermont");
  await expect(d.getByText("14 county editions in VT.")).toBeVisible();
  await d.getByRole("button",{name:"Addison County, VT"}).click();
  await expect(page).toHaveURL(/\/vermont\/addison$/);
});

test("an edition can find its overlapping definitions, and a town keeps its weather desk", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button",{name:"Ask Fetch",exact:true}).click();
  const d=page.getByRole("dialog");
  const input=d.getByRole("textbox",{name:"Ask Fetch a question"});
  await input.fill("Which regions is Potter County, Texas in?");await input.press("Enter");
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
  await expect(d.getByRole("button", {name:"Change place 1 · King County, WA"})).toBeVisible();
  await expect(d.getByRole("button", {name:"Change place 2 · Pierce County, WA"})).toBeVisible();
  await expect(d.getByRole("button", {name:/Change place .*Snohomish/})).toHaveCount(0);
  await ask("What regions is Washington County in?");
  await expect(d.getByRole("button", {name:"Washington County, OR"})).toBeVisible();
  await ask("The one in Oregon");
  await expect(d.getByRole("heading", {name:"Regions containing Washington County, OR"})).toBeVisible();
  await expect(d.getByRole("button", {name:/Portland-Vancouver-Hillsboro/})).toBeVisible();
});
