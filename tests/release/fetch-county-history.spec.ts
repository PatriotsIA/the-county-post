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
