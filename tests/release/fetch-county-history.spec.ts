import { test, expect, type Page } from "@playwright/test";

async function chat(page: Page) {
  await page.goto("/");
  await page.getByRole("button", {name: "Ask Fetch", exact: true}).click();
  const dialog = page.getByRole("dialog");
  const input = dialog.getByRole("textbox", {name: "Ask Fetch a question"});
  return {dialog, ask: async (question: string) => {await input.fill(question); await input.press("Enter");}};
}

test("a dated county question opens the same estimate on the demographics dashboard", async ({page}) => {
  const {dialog, ask} = await chat(page);
  await ask("How many people lived in Potter County, Texas in 1970?");
  await expect(dialog).toContainText("90,818 residents");
  await expect(dialog.getByRole("link", {name:/Census population estimates/})).toHaveAttribute("href", /co-asr-7079.csv/);
  await dialog.locator('a[href*="populationYear=1970"]').click();
  const history = page.getByRole("region", {name:"County population history"});
  await expect(history.getByRole("row", {name:/1970 90,818/})).toBeVisible();
  await history.getByLabel("Decade").selectOption("1990");
  await expect(history.getByRole("row", {name:/1990 97,908/})).toBeVisible();
});

test("county population comparisons use all requested counties and both historical years", async ({page}) => {
  const {dialog, ask} = await chat(page);
  await ask("Compare the population of Potter, Randall and Lubbock counties in Texas in 2000");
  for (const [name,value] of [["Potter","113,762"],["Randall","104,609"],["Lubbock","243,109"]]) {
    const row = dialog.getByRole("region", {name:name + " County, TX"});
    await expect(row).toContainText(value);
    await expect(row).toContainText("July 1, 2000");
  }
  await ask("Which of these counties grew fastest from 1970 to 2019?");
  await expect(dialog).toContainText("Randall County had the largest increase");
  await expect(dialog).toContainText("139,000");
});

test("historical county estimates respect missing identifiers and survive an unavailable Atlas API", async ({page}) => {
  await page.route("**/v1/counties/**/atlas**", r => r.fulfill({status:503,body:"unavailable"}));
  const {dialog, ask} = await chat(page);
  await ask("What was the population of Hartford County, Connecticut in 2019?");
  await expect(dialog).toContainText("899,773 residents");
  await ask("What was the population of Broomfield County, Colorado in 1990?");
  await expect(dialog).toContainText("No July population estimate for 1990");
  await page.goto("/connecticut/hartford/data");
  await page.getByRole("link", {name:"Explore Hartford County population history"}).click();
  const history = page.getByRole("region", {name:"County population history"});
  await expect(history).toContainText("1970 through 2019");
  await expect(history).toContainText("Connecticut planning regions");
});

test("a single county change question uses the requested endpoints", async ({page}) => {
  const {ask, dialog} = await chat(page);
  await ask("How has the population of Potter County, Texas changed since 1970?");
  await expect(dialog).toContainText("Net change from 1970 to 2025 · +23,635 residents");
  await expect(dialog).toContainText("114,453 residents");
  await expect(dialog).toContainText("boundary changes or revisions");
  await ask("Did the population of Potter County, Texas grow every year from 2017 to 2019?");
  await expect(dialog).toContainText("No. Increases occurred in 0 of 2 comparable years.");
  await expect(dialog).toContainText("July 1, 2018 · 120,202 residents");
});

test("archived GDP distinguishes current dollars from inflation-adjusted dollars and opens the source table", async ({page}) => {
  await page.route("**/v1/counties/**/economic-data", r => r.fulfill({status:503,body:"unavailable"}));
  const {ask,dialog} = await chat(page);
  await ask("What was the GDP of Potter County, Texas in 2001?");
  await expect(dialog).toContainText("$4,907,737,000 in 2001 (current dollars)");
  await ask("What was the GDP of Maui County, Hawaii in 2001?");
  await expect(dialog).toContainText("BEA has no separate GDP series");
  await expect(dialog).not.toContainText("$0");
  await ask("What was the GDP of Potter County, Texas in 2001 in chained 2017 U.S. dollars?");
  await expect(dialog).toContainText("$6,931,519,000 in 2001 (chained 2017 dollars)");
  await expect(dialog).not.toContainText("in 2017 (chained");
  await dialog.locator('a[href*="gdpYear=2001"]').click();
  const table = page.getByRole("region",{name:"County GDP history"});
  await expect(table.getByRole("row",{name:/2001 \$4,907,737,000 \$6,931,519,000/})).toBeVisible();
  await expect(table.getByRole("link",{name:/BEA county GDP summary/})).toHaveAttribute("href", /CAGDP1.zip$/);
});

test("a historic GDP comparison uses one BEA release across three counties", async ({page}) => {
  const {ask,dialog} = await chat(page);
  await ask("Compare GDP in Potter, Randall and Lubbock counties in Texas in 2001");
  for (const [name,amount] of [["Potter","$4,907,737,000"],["Randall","$1,645,195,000"],["Lubbock","$7,109,645,000"]]) {
    const row = dialog.getByRole("region",{name:name + " County, TX"});
    await expect(row).toContainText(amount);
    await expect(row.getByRole("link",{name:/BEA county GDP summary/})).toHaveAttribute("href", /CAGDP1.zip$/);
  }
  await ask("Open the highest one");
  await expect(page).toHaveURL(/texas\/lubbock\/economic-data\?gdpYear=2001#county-gdp-history/);
});

test("a shared state and a relative population window resolve together from a fresh chat and a county clarification", async ({page}) => {
  const {ask,dialog} = await chat(page);
  const exact = "compare the population between potter and randall counties in texas over the last 10 years";
  async function checkTexas() {
    await ask(exact);
    const table = dialog.getByRole("table", {name:"July 1 population estimates, 2016–2025"});
    await expect(table.getByRole("columnheader")).toHaveText(["Year","Potter County, TX","Randall County, TX"]);
    await expect(table.locator("tbody tr")).toHaveCount(10);
    await expect(table.getByRole("row",{name:"2016 121,847 133,297"})).toBeVisible();
    await expect(table.getByRole("row",{name:"2025 114,453 152,351"})).toBeVisible();
    await expect(dialog).toContainText("Randall County had the larger increase");
    await expect(dialog.getByRole("region",{name:"Potter County, TX"})).toContainText("-7,394 residents");
    await expect(dialog.getByRole("region",{name:"Randall County, TX"})).toContainText("+19,054 residents");
  }
  await checkTexas();
  await ask("What about the past five years?");
  await expect(dialog.getByRole("table",{name:"July 1 population estimates, 2021–2025"}).locator("tbody tr")).toHaveCount(5);
  await dialog.getByRole("button",{name:"Start over"}).click();
  await ask("Weather in Potter County");
  await expect(dialog).toContainText("Potter County, PA");
  await checkTexas();
  await ask("Tell me stats about Potter County");
  await expect(dialog).toContainText("Which state is Potter County in?");
  await checkTexas();
});

test("rolling county population ranges keep missing years and separately qualified states", async ({page}) => {
  const {ask,dialog} = await chat(page);
  await ask("Compare the population between Hartford County in Connecticut and Washington County in Oregon over the past decade");
  const table = dialog.getByRole("table",{name:"July 1 population estimates, 2016–2025"});
  await expect(table.getByRole("columnheader")).toHaveText(["Year","Hartford County, CT","Washington County, OR"]);
  await expect(table.getByRole("row",{name:/2019 899,773/})).toBeVisible();
  await expect(table.getByRole("row",{name:/2025 Unavailable [\d,]+/})).toBeVisible();
  await expect(dialog).not.toContainText("had the larger increase");
});

test("a single county and a larger group can read a dated population window", async ({page}) => {
  const {ask,dialog} = await chat(page);
  await ask("Show me the population of Potter County, Texas over the past ten years");
  await expect(dialog).toContainText("July 1, 2016 · 121,847 residents");
  await expect(dialog).toContainText("July 1, 2025 · 114,453 residents");
  await ask("Compare the population between Potter, Randall, Lubbock, Moore and Carson counties in Texas over the last five years ending in 2019");
  await expect(dialog.locator("a[data-fetch-result]")).toHaveCount(5);
  const county = dialog.getByRole("region",{name:"Potter County, TX"});
  await county.getByText("See annual population estimates").click();
  const table = county.getByRole("table",{name:"July 1 population estimates, 2015–2019"});
  await expect(table.locator("tbody tr")).toHaveCount(5);
  await expect(table.getByRole("row",{name:"2019 118,901"})).toBeVisible();
});
