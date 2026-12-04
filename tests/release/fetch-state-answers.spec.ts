import { expect, test, type Page } from "@playwright/test";
import { stateChangeQuestion, type Comparison } from "../../src/lib/fetch-state-comparison";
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

test("plain-language narrowing keeps the statistic and year, then opens the lowest state", async ({page}) => {
  const {ask, dialog} = await chat(page, "/texas/potter");
  await ask("Which state has the highest GDP per capita in the country in 2023?");
  await expect(dialog.getByText(/Highest: New York/)).toBeVisible();
  await ask("Just New York and New Jersey");
  await expect(dialog.locator("dt")).toHaveText(["New York", "New Jersey"]);
  await expect(dialog.getByText(/2023 · current dollars per resident/)).toBeVisible();
  await ask("Sort them from lowest to highest");
  await expect(dialog.locator("dt")).toHaveText(["New Jersey", "New York"]);
  await ask("Take me to the state with the lowest figure");
  await expect(page).toHaveURL(/\/new-jersey$/);
});

test("a tied winner asks for a state, accepts an ordinal and keeps the reader in the chat until resolved", async ({page}) => {
  const {ask, dialog} = await chat(page, "/ohio");
  await ask("Compare county counts in Alabama, Florida, and Vermont");
  await expect(dialog.locator("dd")).toHaveText(["67", "67", "14"]);
  await ask("Open the winner");
  await expect(dialog.getByText(/Alabama and Florida are tied/)).toBeVisible();
  await ask("third");
  await expect(dialog.getByText(/Which tied state should I open/)).toBeVisible();
  await ask("the second one");
  await expect(page).toHaveURL(/\/florida$/);
});

test("missing crime rates and ambiguous measures never navigate to an unrelated winner", async ({page}) => {
  const {ask, dialog} = await chat(page, "/oregon");
  await ask("Compare property crime rates in Maine and Alaska in 2022");
  await expect(dialog.locator("dd")).toHaveText(["Unavailable", "Unavailable"]);
  await ask("Open the winner");
  await expect(dialog.getByText(/ranking needs a published figure for every state/)).toBeVisible();
  await ask("What about 2025?");
  await ask("Open the highest state");
  await expect(page).toHaveURL(/\/alaska$/);
  await page.getByRole("button", {name:"Ask Fetch",exact:true}).click();
  await ask("Compare population and rent in Vermont and Texas");
  await ask("Open the winner");
  await expect(dialog.getByText(/Which measure and year/)).toBeVisible();
  await expect(page).toHaveURL(/\/alaska$/);
});

test("a saved state comparison opens ordinal results in the reader's last displayed order", async ({page, context}) => {
  const {ask, dialog} = await chat(page, "/");
  await ask("Compare population in Oregon, Maine and Ohio in 2023");
  await ask("Sort the states from highest to lowest");
  await expect(dialog.locator("dt")).toHaveText(["Ohio", "Oregon", "Maine"]);
  await dialog.getByRole("button", {name:"Past chats"}).click();
  await expect(dialog.getByRole("button", {name:"Compare population in Oregon, Maine and Ohio in 2023", exact:true})).toBeVisible();
  await page.close();
  const other = await context.newPage();
  const restored = await chat(other, "/texas");
  await restored.dialog.getByRole("button", {name:"Continue last chat"}).click();
  await restored.ask("Open the second result");
  await expect(other).toHaveURL(/\/oregon$/);
});

test("switching from states to a county keeps GDP per capita or the requested offense rate and year", async ({page}) => {
  const {ask, dialog} = await chat(page, "/maine");
  await ask("Compare GDP per capita in Texas and California in 2023");
  await ask("What about Potter County, Texas?");
  await expect(dialog.getByRole("heading", {name:"Potter County, TX"})).toBeVisible();
  await expect(dialog.getByText(/GDP per capita, 2023.*95,877 per resident/)).toBeVisible();
  await ask("Compare property crime rates in Georgia and Florida in 2022");
  await ask("What about Potter County, Texas?");
  await expect(dialog.getByText(/No observation for 2022/)).toBeVisible();
  await ask("Compare property crime rates in Georgia and Florida in 2025");
  await ask("What about Potter County, Texas?");
  await expect(dialog.getByText(/Reported property crime rate.*2,308.1 per 100,000/)).toBeVisible();
});

test("a nationwide sort orders all fifty state rows and opens the last state in that order", async ({page}) => {
  const {ask, dialog} = await chat(page, "/ohio");
  await ask("Which state has the highest population in the country in 2023?");
  await ask("Sort the states from highest to lowest");
  const ordered = states.filter(s => s.abbr !== "DC").sort((a, b) =>
    stateData[b.name].population[2023] - stateData[a.name].population[2023]);
  await expect(dialog.locator("dt:visible")).toHaveText(ordered.map(s => s.name));
  await expect(dialog.locator("dd:visible")).toHaveText(ordered.map(s => stateData[s.name].population[2023].toLocaleString("en-US")));
  await ask("Open the last state");
  await expect(page).toHaveURL("/" + ordered.at(-1)!.slug);
});

test("a shared-name county clarification keeps GDP per capita and the selected year", async ({page}) => {
  const {ask, dialog} = await chat(page, "/ohio");
  await ask("Compare GDP per capita in Texas and California in 2023");
  await ask("What about Potter County?");
  await expect(dialog.getByText(/Which state is Potter County in/)).toBeVisible();
  await ask("Texas");
  await expect(dialog.getByText(/GDP per capita, 2023.*95,877 per resident/)).toBeVisible();
});

test("relative years step from the reported year and a requested comparison shows both years", async ({page}) => {
  const {ask, dialog} = await chat(page, "/texas/potter");
  await ask("Compare population in Oregon and Maine in 2022");
  await ask("And the following year?");
  await expect(dialog.getByText("July 1, 2023", {exact:true})).toBeVisible();
  const values = (year: number) => ["Oregon", "Maine"].map(state => stateData[state].population[year].toLocaleString("en-US"));
  await expect(dialog.locator("dd")).toHaveText(values(2023));
  await ask("Compare that with the previous year");
  await expect(dialog.locator("dd")).toHaveText([...values(2022), ...values(2023)]);
  await ask("The year before?");
  await expect(dialog.getByText(/Which year should I start from/)).toBeVisible();
  await ask("2020");
  await ask("One year earlier");
  await expect(dialog.getByText("July 1, 2019")).toBeVisible();
  await expect(dialog.locator("dd")).toHaveText(["4,215,959", "1,357,523"]);
});

test("a saved implicit year follows the original answer from a different edition", async ({page, context}) => {
  const {ask, dialog} = await chat(page, "/");
  await ask("Compare GDP per capita in Texas and New York");
  await expect(dialog.getByText(/2025 · current dollars per resident/)).toBeVisible();
  await dialog.getByRole("button", {name:"Past chats"}).click();
  await expect(dialog.getByRole("button", {name:"Compare GDP per capita in Texas and New York", exact:true})).toBeVisible();
  await page.close();
  const next = await context.newPage();
  const restored = await chat(next, "/maine");
  await restored.dialog.getByRole("button", {name:"Continue last chat"}).click();
  await restored.ask("What about the year before?");
  await expect(restored.dialog.getByText(/2024 · current dollars per resident/)).toBeVisible();
  await expect(restored.dialog.locator("dt")).toHaveText(["Texas", "New York"]);
});

test("percentage follow-ups identify the baseline in either direction and handle equal or missing figures", async ({page}) => {
  const {ask, dialog} = await chat(page, "/maine");
  await ask("Compare median rent in Florida and Georgia");
  await ask("What percent higher is that?");
  await expect(dialog.getByText("Florida is 19.81% higher than Georgia. The baseline is Georgia ($1,393).")).toBeVisible();
  await ask("How much lower in percent?");
  await expect(dialog.getByText("Georgia is 16.54% lower than Florida. The baseline is Florida ($1,669).")).toBeVisible();
  await ask("Compare county counts in Alabama and Florida");
  await ask("What percent higher?");
  await expect(dialog.getByText(/percentage difference is 0%/)).toBeVisible();
  await ask("Compare violent crime rates in Georgia and Florida in 2023");
  await ask("What percent lower?");
  await expect(dialog.getByText(/needs a published figure for both states/)).toBeVisible();
  await ask("Add Nevada");
  await ask("What percent higher?");
  await expect(dialog.getByText(/Name two states/)).toBeVisible();
});

test("changing the measure and the place keeps the year unless the reader supplies another", async ({page}) => {
  const {ask, dialog, single} = await chat(page, "/ohio");
  await ask("Compare population in Utah and Arizona in 2023");
  await ask("What about GDP in Maine?");
  await single("Maine");
  await expect(dialog.getByText(/GDP, 2023.*92,208,903,000/)).toBeVisible();
  await ask("What about population in Potter County, Texas?");
  await expect(dialog.getByText("115,291 residents")).toBeVisible();
  await ask("And the following year?");
  await expect(dialog.getByText(/July 2024/).first()).toBeVisible();
  await ask("Compare GDP per capita in Texas and California in 2023");
  await ask("What about property crime in Potter County, Texas in 2025?");
  await expect(dialog.getByText(/Reported property crime rate.*2,308.1 per 100,000/)).toBeVisible();
  await ask("Compare population in Texas and Oklahoma in 2023");
  await ask("What about GDP per capita in Potter County?");
  await expect(dialog.getByText(/Which state is Potter County in/)).toBeVisible();
  await ask("Texas");
  await expect(dialog.getByText(/GDP per capita, 2023.*95,877 per resident/)).toBeVisible();
});

test("a five-year estimate explains its period and a new standalone question uses its own year", async ({page}) => {
  const {ask, dialog, single} = await chat(page, "/georgia");
  await ask("Compare rent in Texas and Oklahoma");
  await ask("What about the previous year?");
  await expect(dialog.getByText(/Survey figures cover a five-year period/)).toBeVisible();
  await expect(dialog.getByText("2020–2024 survey estimate")).toBeVisible();
  await ask("Compare population in Oregon and Maine in 2022");
  await ask("What is the GDP of Alaska?");
  await single("Alaska");
  await expect(dialog.getByText("GDP, 2025", {exact:true})).toBeVisible();
  await ask("The year before");
  await expect(dialog.getByText("GDP, 2024", {exact:true})).toBeVisible();
});

test("nationwide growth ranks every state by net residents or percent using the July endpoints", async ({page}) => {
  const {ask, dialog} = await chat(page, "/texas/potter");
  await ask("Which state gained the most residents from 2020 to 2025?");
  const answer = dialog.getByRole("region", {name: "Population change ranking"});
  await expect(answer).toContainText("Texas had the largest increase (2,471,926 residents)");
  const ranked = states.filter(s => s.abbr !== "DC").map(s => {
    const pop = stateData[s.name].population;
    return {name: s.name, start: pop[2020], end: pop[2025], delta: pop[2025] - pop[2020], percent: 100 * (pop[2025] - pop[2020]) / pop[2020]};
  });
  await answer.getByText("Changes for all 50 states").click();
  ranked.sort((a,b) => b.delta - a.delta);
  await expect(answer.locator("dt:visible")).toHaveText(ranked.map(r => r.name));
  await expect(answer.locator("dd small")).toHaveText(ranked.map(r => "2020 · " + r.start.toLocaleString("en-US") + " → 2025 · " + r.end.toLocaleString("en-US")));
  await ask("By percentage instead");
  await expect(answer).toContainText("Idaho had the largest percentage increase (9.76%)");
  ranked.sort((a,b) => b.percent - a.percent);
  await expect(answer.locator("dt")).toHaveText(ranked.map(r => r.name));
  await ask("Just Idaho, Texas and California");
  await expect(answer.locator("dt")).toHaveText(["Idaho","Texas","California"]);
  await ask("Which added the most residents?");
  await expect(answer.locator("dt")).toHaveText(["Texas","Idaho","California"]);
  await ask("Open the fastest-growing state");
  await expect(page).toHaveURL("/idaho");
});

test("a decline keeps its two years and a state with no loss never wins", async ({page}) => {
  const {ask, dialog} = await chat(page, "/ohio");
  await ask("Which lost the most residents, California or New York, from 2020 to 2023?");
  const answer = dialog.getByRole("region", {name: "Population change ranking"});
  await expect(answer).toContainText("California had the largest decrease (346,141 residents)");
  await ask("What about 2021 to 2022?");
  await expect(answer.getByRole("heading")).toHaveText("Population change, 2021–2022");
  await expect(answer.locator("dt")).toHaveText(["New York","California"]);
  await ask("What about in 2023 instead?");
  await expect(answer.getByRole("heading")).toHaveText("Population change, 2022–2023");
  await ask("Just Texas and Idaho");
  await expect(answer).toContainText("None of the selected states lost residents");
  await ask("Open the winner");
  await expect(dialog.getByText(/No selected state recorded that kind/)).toBeVisible();
  await expect(page).toHaveURL("/ohio");
  await ask("Which grew fastest from 2018 to 2022?");
  await expect(answer).toContainText("Idaho had the largest percentage increase");
  await ask("Which grew fastest from 1899 to 2022?");
  await expect(answer).toContainText(/needs population figures for every selected state/);
  await ask("Open the fastest-growing state");
  await expect(page).toHaveURL("/ohio");
  await ask("Which grew fastest from 2020 to 2022?");
  await ask("Open the fastest-growing state");
  await expect(page).toHaveURL("/idaho");
});

test("a saved growth ranking retains its unit, year and displayed order after sorting", async ({page,context}) => {
  const {ask, dialog} = await chat(page, "/");
  const question = "Compare population in Texas, California and Idaho in 2023";
  await ask(question);
  await ask("Which grew fastest that year?");
  const answer = dialog.getByRole("region", {name: "Population change ranking"});
  await expect(answer.getByRole("heading")).toHaveText("Population change, 2022–2023");
  await ask("Sort from lowest to highest");
  await expect(answer.locator("dt")).toHaveText(["California","Idaho","Texas"]);
  await dialog.getByRole("button", {name:"Past chats"}).click();
  await expect(dialog.getByRole("button",{name:question,exact:true})).toBeVisible();
  await page.close();
  const next = await context.newPage();
  const restored = await chat(next, "/maine");
  await restored.dialog.getByRole("button", {name:"Continue last chat"}).click();
  await restored.ask("Open the second state");
  await expect(next).toHaveURL("/idaho");
});

test("a national growth question includes DC on request and local statistics keep their geography", async ({page}) => {
  const {ask, dialog} = await chat(page, "/maine");
  await ask("Which state lost the most residents by percentage across all states and DC from 2020 to 2025?");
  const answer = dialog.getByRole("region", {name:"Population change ranking"});
  await expect(answer).toContainText("West Virginia had the largest percentage decrease (1.42%)");
  await answer.getByText("Changes for all 51 editions").click();
  await expect(answer.locator("dt")).toHaveCount(51);
  await expect(answer.getByRole("link", {name:"District of Columbia"})).toBeVisible();
  await ask("Tell me stats about the Texas Panhandle in 2023");
  await expect(dialog.getByRole("region", {name:"Regional statistics"})).toContainText("435,569 residents");
  await ask("Compare GDP per capita in Texas and New York in 2023");
  await expect(dialog.getByRole("heading", {name:"GDP per capita"})).toBeVisible();
  await expect(answer).toHaveCount(0);
});

test("state GDP growth uses the requested dollar or percentage basis and both per-capita denominators", async ({page}) => {
  const {ask, dialog} = await chat(page, "/texas/potter");
  await ask("Which state had the fastest GDP growth from 2020 to 2025?");
  const total = dialog.getByRole("region", {name:"GDP change ranking", exact:true});
  await expect(total).toContainText("Texas had the largest percentage increase (61.68%)");
  await ask("In dollars");
  await expect(total).toContainText("California had the largest increase ($1,221,196,202,000)");
  await ask("What about GDP per capita instead?");
  const local = dialog.getByRole("region", {name:"GDP per capita change ranking"});
  await expect(local).toContainText("Delaware had the largest increase ($35,435 per resident)");
  await expect(local.getByRole("link",{name:/BEA GDP/})).toHaveCount(1);
  await expect(local.getByRole("link",{name:/Census population/})).toHaveCount(1);
  await ask("By percentage instead");
  await expect(local).toContainText("Nevada had the largest percentage increase (52.49%)");
  await ask("Open the winner");
  await expect(page).toHaveURL("/nevada");
});

test("a reader can keep the GDP period, narrow the states, and ask for one state's change", async ({page}) => {
  const {ask, dialog} = await chat(page, "/ohio");
  await ask("Compare GDP in Texas, Idaho and California in 2020 and 2025");
  await ask("Which grew fastest?");
  const answer = dialog.getByRole("region", {name:"GDP change ranking"});
  await expect(answer.locator("dt")).toHaveText(["Texas","Idaho","California"]);
  await ask("Just Idaho and California");
  await expect(answer.locator("dt")).toHaveText(["Idaho","California"]);
  await ask("In dollars");
  await expect(answer.locator("dt")).toHaveText(["California","Idaho"]);
  await ask("How much did the economy grow here from 2020 to 2025?");
  await expect(answer.getByRole("heading")).toHaveText("GDP change, 2020–2025");
  await expect(answer.locator("dt")).toHaveText(["Ohio"]);
  await ask("How much did GDP grow in Texas from 2020 to 2025?");
  await expect(answer).toContainText("GDP in Texas increased by $1,118,725,147,000");
  await ask("What about 2024?");
  await expect(answer.getByRole("heading")).toHaveText("GDP change, 2023–2024");
  await expect(answer).toContainText("GDP in Texas increased by $127,507,031,000");
});

test("real GDP clarification keeps the states, period and per-capita measure across a saved chat", async ({page,context}) => {
  const {ask, dialog} = await chat(page, "/");
  const question = "Which state had the fastest real GDP per capita growth from 2020 to 2025?";
  await ask(question);
  await expect(dialog.getByText(/inflation-adjusted growth rate needs real GDP/)).toBeVisible();
  await expect(dialog.locator("dd")).toHaveCount(0);
  await dialog.getByRole("button",{name:"Past chats"}).click();
  await expect(dialog.getByRole("button",{name:question,exact:true})).toBeVisible();
  await page.close();
  const other = await context.newPage();
  const saved = await chat(other, "/maine");
  await saved.dialog.getByRole("button",{name:"Continue last chat"}).click();
  await saved.ask("Yes, please");
  await expect(saved.dialog.getByRole("region",{name:"GDP per capita change ranking"})).toContainText("Nevada had the largest percentage increase (52.49%)");
  await saved.ask("Adjust that for inflation");
  await expect(saved.dialog.getByRole("button",{name:"Use current dollars"})).toBeVisible();
  await saved.dialog.getByRole("button",{name:"Use current dollars"}).click();
  await expect(saved.dialog.getByRole("heading",{name:"GDP per capita change, 2020–2025"})).toBeVisible();
  await saved.ask("What about after inflation?");
  await saved.ask("No, thanks");
  await expect(saved.dialog.getByText(/another measure for the same states and years/)).toBeVisible();
  await expect(saved.dialog.getByRole("button",{name:"Use current dollars"})).toHaveCount(0);
});

test("an absent GDP endpoint prevents ranking or winner navigation while published endpoints stay visible", async ({page}) => {
  const g = [...regional.areas["48000"].g] as (number | null)[];
  g[g.length - 1] = null;
  await page.route("**/*fetch-region-statistics*.json*", route => route.fulfill({json:{...regional,
    areas:{...regional.areas,"48000":{...regional.areas["48000"],g}}}}));
  const {ask,dialog} = await chat(page,"/maine");
  await ask("Compare GDP growth in Texas and California from 2020 to 2025");
  const result = dialog.getByRole("region",{name:"GDP change ranking"});
  await expect(result).toContainText("needs GDP figures for every selected state");
  await expect(result.locator("dd small")).toContainText(["$4,297,449,789,000","2025 · Unavailable"]);
  await expect(result.locator("[data-fetch-winner]")).toHaveCount(0);
  await ask("Open the winner");
  await expect(page).toHaveURL("/maine");
  await ask("What about 2020 to 2024?");
  await expect(result.locator("[data-fetch-winner]")).toHaveCount(1);
});

test("annual averages, actual yearly changes and full-period totals keep the geography and units", async ({page}) => {
  const {ask, dialog} = await chat(page, "/texas/potter");
  await ask("Which state had the fastest GDP growth from 2020 to 2025?");
  const answer = dialog.getByRole("region", {name:"GDP change ranking"});
  await expect(answer).toContainText("Texas had the largest percentage increase (61.68%)");
  await ask("What was that per year?");
  await expect(answer).toContainText("Texas had the largest percentage increase (10.09% per year)");
  await ask("In dollars");
  await expect(answer).toContainText("California had the largest increase ($244,239,240,400 per year)");
  await ask("Just Texas");
  await expect(answer).toContainText("GDP in Texas increased by $223,745,029,400 per year");
  await ask("Show me each year");
  const yearly = answer.getByRole("list", {name:"Texas yearly changes"});
  const dollars = (v: number) => "$" + v.toLocaleString("en-US");
  const tx = regional.areas["48000"].g;
  await expect(yearly.getByRole("listitem")).toHaveText(tx.slice(1).map((value, i) =>
    regional.years[i+1] + " · " + dollars(value*1000) + " · +" + dollars((value-tx[i])*1000)));
  await ask("Over the full period");
  await expect(yearly).toHaveCount(0);
  await expect(answer).toContainText("GDP in Texas increased by $1,118,725,147,000.");
  await expect(dialog.locator("select")).toHaveCount(0);
});

test("direct annual queries and a restored annual comparison retain their series and years", async ({page,context}) => {
  const {ask,dialog} = await chat(page,"/ohio");
  const firstQuestion = "What was the compound annual growth rate of GDP per capita in Texas from 2020 to 2025?";
  await ask(firstQuestion);
  const gdp = dialog.getByRole("region",{name:"GDP per capita change ranking"});
  const tx = regional.areas["48000"];
  const rate = 100 * ((tx.g[5]/tx.p[5]/(tx.g[0]/tx.p[0]))**0.2-1);
  await expect(gdp).toContainText(rate.toFixed(2) + "% per year");
  await expect(gdp.getByRole("link",{name:/Census population/})).toBeVisible();
  const question = "What was the average annual change in population in California from 2020 to 2023?";
  await ask(question);
  const pop = stateData.California.population;
  const average = ((pop[2020]-pop[2023])/3).toLocaleString("en-US",{maximumFractionDigits:2});
  await expect(dialog.getByRole("region",{name:"Population change ranking"})).toContainText(average+" residents per year");
  await dialog.getByRole("button",{name:"Past chats"}).click();
  await expect(dialog.getByRole("button",{name:firstQuestion,exact:true})).toBeVisible();
  await page.close();
  const restored = await chat(await context.newPage(),"/maine");
  await restored.dialog.getByRole("button",{name:"Continue last chat"}).click();
  await restored.ask("By percentage instead");
  const answer = restored.dialog.getByRole("region",{name:"Population change ranking"});
  await expect(answer.getByRole("heading")).toHaveText("Population average annual change, 2020–2023");
  await expect(answer).toContainText("Population in California decreased by");
  await expect(answer).toContainText("compound annual growth rate");
  await restored.ask("How much did GDP grow in Texas from 2020 to 2025?");
  await expect(restored.dialog.getByRole("region",{name:"GDP change ranking"})).toContainText("GDP in Texas increased by $1,118,725,147,000.");
});

test("yearly figures expose gaps and percentage growth from zero stays unavailable", async ({page}) => {
  const g: (number | null)[] = [...regional.areas["48000"].g];
  g[0] = 0;
  g[2] = null;
  await page.route("**/*fetch-region-statistics*.json*", route => route.fulfill({json:{...regional,
    areas:{...regional.areas,"48000":{...regional.areas["48000"],g}}}}));
  const {ask,dialog} = await chat(page,"/maine");
  await ask("What was the CAGR of GDP in Texas from 2020 to 2025?");
  const answer = dialog.getByRole("region",{name:"GDP change ranking"});
  await expect(answer).toContainText("zero starting value");
  await expect(answer.locator("[data-fetch-winner]")).toHaveCount(0);
  await ask("Show me each year");
  const years = answer.getByRole("listitem");
  await expect(years).toHaveCount(5);
  await expect(years.nth(0)).toContainText("Unavailable");
  await expect(years.nth(1)).toHaveText("2022 · Unavailable · Unavailable");
  await expect(years.nth(2)).toHaveText(/2023 · \$[\d,]+ · Unavailable/);
  await expect(years.nth(3)).toHaveText(/2024 · \$[\d,]+ · \+[\d.]+%/);
});

test("a reader can find the biggest year in dollars, switch to the fastest percentage, and ask about losses", async ({page}) => {
  const {ask, dialog} = await chat(page, "/texas/potter");
  await ask("How much did GDP grow in Texas from 2020 to 2025?");
  const answer = dialog.getByRole("region", {name:"GDP change ranking"});
  await expect(answer).toContainText("GDP in Texas increased");
  await ask("Show me each year");
  await expect(answer.getByRole("listitem")).toHaveCount(5);
  await ask("Which year grew the most?");
  await expect(answer.locator("dd")).toHaveText("+$362,858,362,0002021–2022");
  await ask("Which year grew fastest?");
  await expect(answer.locator("dd")).toHaveText("+17.51%2020–2021");
  await ask("What about the biggest drop?");
  await expect(answer).toContainText("Texas recorded no yearly decline");
  await expect(answer.locator("[data-fetch-winner]")).toHaveCount(0);
  await ask("Show me each year");
  await expect(answer.getByRole("listitem")).toHaveCount(5);
  await expect(dialog.locator("select")).toHaveCount(0);
});

test("direct peak questions use both per-capita denominators and resume across state editions", async ({page,context}) => {
  const {ask,dialog} = await chat(page,"/maine");
  const question = "In which year did GDP per capita grow the fastest in Texas and Ohio from 2020 to 2025?";
  await ask(question);
  const answer = dialog.getByRole("region",{name:"GDP per capita change ranking"});
  const ranked = (["48000","39000"] as const).map(id => {
    const row = regional.areas[id];
    const levels = row.g.map((n,i) => n * 1000 / row.p[i]);
    const changes = levels.slice(1).map((n,i) => (n-levels[i])/levels[i]*100);
    const best = Math.max(...changes);
    const i = changes.indexOf(best);
    return {state:id === "48000" ? "Texas" : "Ohio",best,period:regional.years[i]+"–"+regional.years[i+1]};
  }).sort((a,b) => b.best-a.best);
  await expect(answer.locator("dt")).toHaveText(ranked.map(r => r.state));
  await expect(answer.locator("dd small")).toHaveText(ranked.map(r => r.period));
  await expect(answer.locator("dd")).toHaveText(ranked.map(r => "+"+r.best.toFixed(2)+"%"+r.period));
  await dialog.getByRole("button",{name:"Past chats"}).click();
  await expect(dialog.getByRole("button",{name:question,exact:true})).toBeVisible();
  await page.close();
  const nextPage = await context.newPage();
  const saved = await chat(nextPage, "/alaska");
  await saved.dialog.getByRole("button",{name:"Continue last chat"}).click();
  await saved.ask("In dollars");
  const restored = saved.dialog.getByRole("region",{name:"GDP per capita change ranking"});
  await expect(restored.getByRole("heading")).toHaveText("Largest one-year increase in GDP per capita, 2020–2025");
  const destination = await restored.locator("[data-fetch-winner]").getAttribute("href");
  await saved.ask("Open the winner");
  await expect(nextPage).toHaveURL(destination!);
});

test("ties and missing middle years keep state and year winners honest", async ({page}) => {
  const areas = {...regional.areas, "48000":{...regional.areas["48000"],g:[10,20,18,28,29,30]},
    "39000":{...regional.areas["39000"],g:[10,15,null,35,40,45]}};
  await page.route("**/*fetch-region-statistics*.json*",r => r.fulfill({json:{...regional,areas}}));
  const {ask,dialog} = await chat(page,"/ohio");
  await ask("Which year had the biggest increase in GDP in Texas and Ohio from 2020 to 2025?");
  const answer = dialog.getByRole("region",{name:"GDP change ranking"});
  await expect(answer.locator("dd small")).toHaveText(["2020–2021 and 2022–2023","Incomplete yearly figures"]);
  await expect(answer.locator("[data-fetch-winner]")).toHaveCount(0);
  await ask("Open the winner");
  await expect(dialog).toContainText("a comparable change for every year and state");
  await expect(page).toHaveURL("/ohio");
  await ask("Just Texas");
  await expect(answer.locator("[data-fetch-winner]")).toHaveText("Texas");
  await ask("Which year had the biggest drop?");
  await expect(answer.locator("dd")).toHaveText("-$2,0002021–2022");
  await ask("When did California lose the most residents from 2020 to 2025?");
  const pop = dialog.getByRole("region",{name:"Population change ranking"});
  const counts = Object.values(stateData.California.population);
  const changes = counts.slice(1).map((value,i) => value-counts[i]);
  const i = changes.indexOf(Math.min(...changes));
  await expect(pop.locator("dd small")).toHaveText(regional.years[i]+"–"+regional.years[i+1]);
  await expect(pop.locator("dd")).toContainText(Math.min(...changes).toLocaleString("en-US")+" residents");
});

test("year questions with a county, region, news topic or different statistic keep their own subject", () => {
  const previous: Comparison = {places:[states.find(s => s.abbr === "TX")!], metrics:["gdp"],
    years:[2020,2025], changeUnit:"amount", changeBasis:"yearly"};
  for (const question of [
    "Did GDP in the United States rise every year from 2020 to 2025?",
    "Did GDP ever fall in Potter County, Texas?",
    "Did the population of the Texas Panhandle go up every year?",
    "Did the number of news articles in Texas grow every year?",
    "Which year had the biggest increase in GDP in Potter County, Texas?",
    "Which year had the biggest drop in GDP in the Texas Panhandle?",
    "Which year saw the biggest jump in news articles in Texas?",
    "When did the unemployment rate in Texas grow the most?",
    "Which year had the biggest increase in population in dollars in Ohio?",
  ]) expect(stateChangeQuestion(question,previous), question).toBeUndefined();
});

test("annual direction answers distinguish every from ever and keep states and units on follow-up", async ({page}) => {
  const {ask,dialog} = await chat(page,"/texas/potter");
  await ask("Compare GDP growth in Texas and California from 2020 to 2025");
  await expect(dialog.getByRole("region",{name:"GDP change ranking"})).toBeVisible();
  await ask("Did it go up every year?");
  const gdp = dialog.getByRole("region",{name:"GDP yearly direction"});
  await expect(gdp.locator("dt")).toHaveText(["Texas","California"]);
  await expect(gdp.locator("dd strong")).toHaveText(["Yes","Yes"]);
  await ask("Did it ever go down?");
  await expect(gdp.locator("dd strong")).toHaveText(["No","No"]);
  await ask("Show me each year");
  await expect(dialog.getByRole("list",{name:"Texas yearly changes"}).getByRole("listitem").first()).toContainText("%");
  await ask("Did the population in California grow every year from 2020 to 2025?");
  const population = dialog.getByRole("region",{name:"Population yearly direction"});
  await expect(population.locator("dd strong")).toHaveText("No");
  await expect(population).toContainText("Fell in 2021, 2022, and 2025.");
  await ask("Were there any years when it went down?");
  await expect(population.locator("dd strong")).toHaveText("Yes");
  await expect(population).toContainText("Rose in 2023 and 2024.");
  await expect(dialog.locator("select")).toHaveCount(0);
});

test("partial annual series can establish an exception while a missing interval can leave an answer unknown", async ({page}) => {
  const areas = {...regional.areas,"48000":{...regional.areas["48000"],g:[0,10,null,20,20,30]}};
  await page.route("**/*fetch-region-statistics*.json*",r => r.fulfill({json:{...regional,areas}}));
  const {ask,dialog} = await chat(page,"/maine");
  await ask("Did GDP in Texas rise every year from 2020 to 2025?");
  const answer = dialog.getByRole("region",{name:"GDP yearly direction"});
  await expect(answer.locator("dd strong")).toHaveText("No");
  await expect(answer).toContainText("Rose in 2021 and 2025.");
  await expect(answer).toContainText("Stayed the same in 2024.");
  await expect(answer).toContainText("Comparable figures for 3 of 5 yearly changes. Missing comparisons for 2022–2023.");
  await ask("Did it ever fall?");
  await expect(answer.locator("dd strong")).toHaveText("Unknown");
  await ask("Did it ever rise?");
  await expect(answer.locator("dd strong")).toHaveText("Yes");
  await ask("Did it fall each year?");
  await expect(answer.locator("dd strong")).toHaveText("No");
  await ask("What about 2021 to 2023?");
  await expect(answer.locator("dd strong")).toHaveText("Unknown");
  await expect(answer).toContainText("Comparable figures for 0 of 2 yearly changes. Missing comparisons for 2022–2023.");
  await ask("What about 2015 to 2027?");
  await expect(answer).toContainText("Missing comparisons for 2016–2020, 2022–2023, and 2026–2027.");
});

test("a saved per-capita direction check keeps its period and admits a new geography", async ({page,context}) => {
  const {ask,dialog} = await chat(page,"/alaska");
  const question = "Did GDP per capita in Texas ever decline from 2020 to 2023?";
  await ask(question);
  const answer = dialog.getByRole("region",{name:"GDP per capita yearly direction"});
  await expect(answer.locator("dd strong")).toHaveText("No");
  await expect(answer.getByRole("link",{name:/Census population/})).toBeVisible();
  await dialog.getByRole("button",{name:"Past chats"}).click();
  await expect(dialog.getByRole("button",{name:question,exact:true})).toBeVisible();
  await page.close();
  const next = await context.newPage();
  const saved = await chat(next,"/maine");
  await saved.dialog.getByRole("button",{name:"Continue last chat"}).click();
  await saved.ask("Just Ohio");
  const restored = saved.dialog.getByRole("region",{name:"GDP per capita yearly direction"});
  await expect(restored.getByRole("heading")).toHaveText("Did GDP per capita fall in any year from 2020 to 2023?");
  await expect(restored.locator("dt")).toHaveText("Ohio");
  await saved.ask("Open the first state");
  await expect(next).toHaveURL("/ohio");
});

test("Census history answers years across releases, early estimates, and territorial gaps", async ({page}) => {
  const {ask, dialog} = await chat(page, "/");
  await ask("Did the population in California grow every year from 2018 to 2025?");
  const answer = dialog.getByRole("region", {name: "Population yearly direction"});
  await expect(answer.locator("dd strong")).toHaveText("No");
  await expect(answer).toContainText("Rose in 2019, 2023, and 2024.");
  await expect(answer).toContainText("Fell in 2020, 2021, 2022, and 2025.");
  await expect(answer.getByRole("link", {name: /2010–2019/})).toBeVisible();
  await expect(answer.getByRole("link", {name: /Vintage 2025/})).toBeVisible();
  await ask("Show me each year");
  await expect(dialog.getByRole("listitem").filter({hasText:"2019 · 39,547,995 · +12,075 residents"})).toBeVisible();
  await expect(dialog.getByRole("listitem").filter({hasText:"2020 · 39,527,808 · -20,187 residents"})).toBeVisible();
  await ask("Compare population in California and Alaska in 1900");
  await expect(dialog.locator("dd")).toHaveText(["1,490,000", "Unavailable"]);
  await expect(dialog.getByText(/nearest thousand/)).toBeVisible();
  await ask("What about 1970?");
  await expect(dialog.locator("dd").first()).toHaveText("20,045,806");
  await expect(dialog.getByRole("link", {name: /summed by state/})).toBeVisible();
});

test("state editions publish the same historical estimates and Census source as Fetch", async ({page}) => {
  const {ask, dialog} = await chat(page, "/texas/potter");
  await ask("What was the population of California in 2019?");
  await expect(dialog.locator("dd")).toHaveText("39,547,995");
  await dialog.getByRole("link", {name:"Open California population history"}).click();
  await expect(page).toHaveURL("/california?populationYear=2019#population-history");
  await expect(page.getByLabel("Decade")).toHaveValue("2010");
  const section = page.locator("#population-history");
  await expect(section.getByRole("row", {name:"2019 39,547,995"})).toBeVisible();
  await expect(section.getByRole("link", {name:/Census intercensal estimates/})).toHaveAttribute("href", /nst-est2020int-pop.xlsx$/);
  await page.getByLabel("Decade").selectOption("1980");
  await expect(section.getByRole("row", {name:"1980 23,800,800"})).toBeVisible();
});
