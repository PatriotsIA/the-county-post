import { expect, test, type Page } from "@playwright/test";
import { states } from "../../src/data/states";
import { getCountiesForState } from "../../src/data/counties";
import regional from "../../src/data/fetch-region-statistics.json" with { type: "json" };
import crime from "../../src/data/county-crime.json" with { type: "json" };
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

test("a GDP comparison keeps the measure and year when a reader adds or narrows states", async ({page}) => {
  const {ask, dialog, single} = await chat(page, "/ohio");
  await ask("What was the population of Texas in 2023?");
  await ask("What about GDP per capita?");
  await single("Texas");
  await expect(dialog.getByText("GDP per capita, 2023", {exact:true})).toBeVisible();
  await ask("How does that compare with Oklahoma?");
  await expect(dialog.locator("dt")).toHaveText(["Texas", "Oklahoma"]);
  await expect(dialog.locator("dd")).toHaveText(["$87,196", "$62,636"]);
  await expect(dialog.getByRole("heading", {name:"GDP per capita"})).toBeVisible();
  await expect(dialog.getByText(/2023 · current dollars per resident/)).toBeVisible();
  await expect(dialog.getByRole("link", {name:/BEA GDP/})).toHaveAttribute("href", /bea.gov/);
  await expect(dialog.getByRole("link", {name:"Census population estimates"})).toHaveAttribute("href", /census.gov/);
  await ask("Add New York");
  await ask("Which had the lowest?");
  await expect(dialog.getByText(/Lowest: Oklahoma.*Highest: New York/)).toBeVisible();
  await ask("What about 2024?");
  await expect(dialog.locator("dt")).toHaveText(["Texas", "Oklahoma", "New York"]);
  await expect(dialog.getByText(/2024 · current dollars per resident/)).toBeVisible();
  await ask("Just Texas");
  await single("Texas");
  await expect(dialog.locator("dd")).toHaveText("$89,598");
  await ask("Compare GDP in Georgia and Florida");
  await expect(dialog.locator("dd")).toHaveText(["$936,086,701,000", "$1,805,620,176,000"]);
  await ask("Compare real GDP in Georgia and Florida");
  await expect(dialog.getByText(/GDP series gives annual output in current dollars/)).toBeVisible();
  await expect(dialog.locator("dd")).toHaveCount(0);
});

test("state crime comparisons keep the requested offense, units and reporting year", async ({page}) => {
  const {ask, dialog, single} = await chat(page, "/texas/potter");
  await ask("What is the violent crime rate in Alaska?");
  await single("Alaska");
  await ask("Compare that with Maine");
  await expect(dialog.locator("dt")).toHaveText(["Alaska", "Maine"]);
  await expect(dialog.locator("dd")).toHaveText(["735.9", "95.4"]);
  await expect(dialog.getByText(/2025 · offenses per 100,000 reporting population/)).toBeVisible();
  await ask("Compare property crime rates in Alaska and Maine in 2022");
  await expect(dialog.locator("dd")).toHaveText(["Unavailable", "Unavailable"]);
  await expect(dialog.getByText(/statewide crime release covers 2025/)).toBeVisible();
  await ask("What about 2025?");
  await expect(dialog.locator("dd")).toHaveText(["1,926.1", "961.7"]);
  await ask("Compare crime rates in Alaska and Maine");
  await expect(dialog.getByRole("heading", {name:"Reported property crime rate"})).toBeVisible();
  await expect(dialog.getByRole("heading", {name:"Reported violent crime rate"})).toBeVisible();
  await ask("Compare total violent crime counts in Alaska and Maine");
  await expect(dialog.getByText(/statewide release provides violent and property offense rates/)).toBeVisible();
  await expect(dialog.locator("dd")).toHaveCount(0);
});

test("a nationwide ranking shows the leaders first and lets readers inspect every state", async ({page}) => {
  const {ask, dialog} = await chat(page, "/texas/potter");
  await ask("Compare GDP in Georgia and Florida in 2023");
  await ask("Which state has the highest GDP per capita in the country?");
  await expect(dialog.getByText("Highest: New York ($123,273). Lowest: Mississippi ($55,117).")).toBeVisible();
  const list = dialog.getByText("Figures for all 50 states");
  await expect(list).toBeVisible();
  await expect(dialog.locator("select")).toHaveCount(0);
  await list.click();
  await expect(dialog.locator("dt:visible")).toHaveCount(50);
  await expect(dialog.getByRole("link", {name:"Mississippi", exact:true})).toHaveAttribute("href", "/mississippi");
  await ask("What about NY and NJ?");
  await expect(dialog.locator("dt")).toHaveText(["New York", "New Jersey"]);
  await expect(dialog.getByRole("heading", {name:"GDP per capita"})).toBeVisible();
  await ask("What about 2022?");
  await expect(dialog.locator("dd")).toHaveText(["$103,509", "$81,684"]);
  await ask("What about the latest year?");
  await expect(dialog.getByText(/2025 · current dollars per resident/)).toBeVisible();
});

test("a source question about a single state keeps its figure, date and both GDP-per-capita sources", async ({page}) => {
  const {ask, dialog} = await chat(page, "/");
  await ask("What’s the GDP per capita of Texas in 2023?");
  await ask("Where did that number come from?");
  const sources = dialog.getByRole("region", {name:"Sources for GDP per capita"});
  await expect(sources).toContainText("2023");
  await expect(sources).toContainText("Texas");
  await expect(sources.getByRole("link")).toHaveCount(2);
  await ask("Show the figures again");
  await expect(dialog.locator("dd")).toHaveText("$87,196");
});


test("all fifty states and DC show the sourced economic figures and property crime rates", async ({page}) => {
  const {ask, dialog} = await chat(page, "/");
  const areas: Record<string, {g: (number | null)[] | null}> = regional.areas;
  const crimeRates: Record<string, number[]> = crime.states;
  const index = regional.years.indexOf(2023);
  const dollars = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD", maximumFractionDigits: 0});
  await ask("Compare GDP per capita for all states and DC in 2023");
  await dialog.getByText("Figures for all 51 editions").click();
  await expect(dialog.locator("dt")).toHaveText(states.map(s => s.name));
  await expect(dialog.locator("dd")).toHaveText(states.map(s => {
    const id = getCountiesForState(s.slug)[0].fips.slice(0, 2) + "000";
    const thousands = areas[id].g?.[index];
    if (thousands == null) throw Error("Missing statewide GDP for " + s.name);
    return dollars.format(thousands * 1000 / stateData[s.name].population[2023]);
  }));
  await ask("Compare property crime rates for all states and DC in 2025");
  await expect(dialog.locator("dd")).toHaveText(states.map(s => crimeRates[s.abbr][1].toLocaleString("en-US")));
});
