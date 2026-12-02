import { expect, test, type Page } from "@playwright/test";
import { states } from "../../src/data/states";
import census from "../../src/data/fetch-state-census.json" with { type: "json" };

const stateData: Record<string, {population: Record<number, number>}> = census;

async function chat(page: Page, path: string) {
  await page.goto(path);
  await page.getByRole("button", {name: "Ask Fetch", exact: true}).click();
  const dialog = page.getByRole("dialog");
  const input = dialog.getByRole("textbox", {name: "Ask Fetch a question"});
  async function ask(question: string) {
    await input.fill(question);
    await input.press("Enter");
  }
  async function single(name: string) {
    await expect(dialog.getByRole("heading", {name, exact: true})).toBeVisible();
    await expect(dialog.locator("select")).toHaveCount(0);
    await expect(dialog.getByRole("heading", {name: "Compare states", exact: true})).toHaveCount(0);
  }
  return {dialog, ask, single};
}

test("each statewide population question replaces the last state and year", async ({page}) => {
  test.setTimeout(120_000);
  const {ask, single, dialog} = await chat(page, "/texas/potter");
  for (const state of states) {
    for (const [question, year] of [
      [`What is the population of ${state.name} in 2023?`, 2023],
      [`SHOW ME THE POPULATION IN ${state.abbr}`, 2025],
    ] as const) {
      await ask(question);
      await single(state.name);
      await expect(dialog.locator("dt")).toHaveText([state.name]);
      await expect(dialog.locator("dd")).toHaveText(stateData[state.name].population[year].toLocaleString("en-US"));
    }
  }
});

test("spoken narrowing, additions and local references preserve the intended state and measure", async ({page}) => {
  const {ask, single, dialog} = await chat(page, "/ohio");
  await ask("Compare rent in Texas and Oklahoma");
  await expect(dialog.locator("dt")).toHaveText(["Texas", "Oklahoma"]);
  await ask("Just Iowa");
  await single("Iowa");
  await expect(dialog.getByRole("heading", {name: "Median monthly gross rent"})).toBeVisible();
  await ask("What about Idaho?");
  await single("Idaho");
  await ask("Compare that with Montana");
  await expect(dialog.locator("dt")).toHaveText(["Idaho", "Montana"]);
  await ask("What’s the population here in Texas?");
  await single("Texas");
  await ask("What's the population of my state?");
  await single("Ohio");
  await ask("Compare IN and OR by population");
  await expect(dialog.locator("dt")).toHaveText(["Indiana", "Oregon"]);
  await ask("What was the population of IN in 2023?");
  await single("Indiana");
  await ask("Ohio instead");
  await single("Ohio");
  await expect(dialog.getByText("July 1, 2023")).toBeVisible();
  await ask("OK, show me the population in Utah");
  await single("Utah");
  await ask("How many counties are in Georgia?");
  await single("Georgia");
  await expect(dialog.locator("dd")).toHaveText("159");
});

test("a named state escapes the county picker and returns the requested statewide records", async ({page}) => {
  const {ask, single, dialog} = await chat(page, "/");
  await ask("Weather in Texas");
  await expect(dialog.getByText(/Which county/).first()).toBeVisible();
  await ask("Show me Texas statistics");
  await single("Texas");
  await ask("What is Florida’s GDP?");
  await single("Florida");
  await expect(dialog.getByText("GDP, 2025", {exact: true})).toBeVisible();
  await ask("What about the GDP per capita of Texas in 2023?");
  await single("Texas");
  await expect(dialog.getByText("GDP per capita, 2023", {exact:true})).toBeVisible();
  await ask("What is the poverty rate in Maine?");
  await single("Maine");
  await expect(dialog.getByText(/statewide figure for that measure/)).toBeVisible();
  await ask("What are the crime statistics for Alaska?");
  await single("Alaska");
  await expect(dialog.getByText(/violent offenses and .* property offenses per 100,000/)).toBeVisible();
  await ask("What about 2022?");
  await expect(dialog.getByText(/A rate for 2022 is unavailable/)).toBeVisible();
  await ask("Show me the data for California");
  await single("California");
  await expect(dialog.getByRole("link", {name: "Open the California edition"})).toBeVisible();
  await ask("Compared to Oregon?");
  await expect(dialog.getByRole("region", {name: "Comparison overview"})).toContainText("Oregon");
  await expect(dialog.getByRole("region", {name: "Comparison overview"})).toContainText("California");
});
