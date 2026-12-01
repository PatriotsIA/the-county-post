import { expect, test } from "@playwright/test";

const fixture = {
  currency: "USD", unit: "troy oz", priceType: "spot", updatedAt: "2026-10-01T17:59:00Z",
  fetchedAt: "2026-10-01T18:00:00Z", nextRefreshAt: "2026-10-01T18:01:00Z",
  provider: { name: "Gold-API.com", url: "https://gold-api.com" },
  items: [
    { key: "gold", label: "Gold", price: 3000, previousPrice: 2900, quotedAt: "2026-10-01T17:59:00Z", previousQuotedAt: "2026-10-01T17:58:00Z" },
    { key: "silver", label: "Silver", price: 30, previousPrice: 30, quotedAt: "2026-10-01T17:59:01Z", previousQuotedAt: "2026-10-01T17:58:01Z" },
    { key: "platinum", label: "Platinum", price: 1000, previousPrice: 1020, quotedAt: "2026-10-01T17:59:02Z", previousQuotedAt: "2026-10-01T17:58:02Z" },
    { key: "palladium", label: "Palladium", price: 900, quotedAt: "2026-10-01T17:59:03Z" },
  ],
};

const tickerScriptUrl = "https://widgets.tradingview-widget.com/w/en/tv-ticker-tape.js";
const tickerModule = 'customElements.define("tv-ticker-tape", class extends HTMLElement {});';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-01T18:00:00Z"));
  await page.route("https://**", route => route.abort());
  await page.route("http://localhost:8787/**", route => route.fulfill({ status: 503, json: { error: "Not in fixture" } }));
  await page.route("http://localhost:8787/v1/markets/metals", route => route.fulfill({ json: fixture }));
});

test("editions and ITM tools share the same spot prices and browser cache", async ({ page }) => {
  await page.route(tickerScriptUrl, route => route.fulfill({ contentType: "application/javascript", body: tickerModule }));
  let requests = 0;
  page.on("request", request => { if (request.url().includes("/markets/metals")) requests++; });
  for (const path of ["/", "/texas", "/texas/randall"]) {
    await page.goto(path);
    // The Market desk starts collapsed on every page.
    await page.getByRole('button', { name: /Market desk/ }).click();
    await expect(page.locator('.nav a[href="/itm-trading"]')).toHaveText("ITM Trading");
    await expect(page.locator('.metals-desk-link')).toHaveAttribute("href", "/itm-trading");
    await expect(page.getByRole('complementary', { name: 'Metal spot prices', exact: true })).toBeVisible();
    await expect(page.locator('.metals-spot-quotes li').first()).toContainText('$3,000.00');
    await expect(page.locator('.metals-spot-quotes li')).toHaveCount(4);
    await expect(page.locator('.metals-spot-quotes a[href="/itm-trading"]')).toHaveCount(4);
    await expect(page.locator('.precious-metals-ticker tv-ticker-tape')).toHaveCount(0);
    // The ticker runs in its own frame, so TradingView's layout work stays out of the page.
    await expect(page.locator('tv-ticker-tape')).toHaveCount(0);
    await expect(page.frameLocator('.market-ticker-frame').locator('tv-ticker-tape')).toHaveCount(1);
  }
  expect(requests).toBe(3);
  await page.locator('.metals-spot-quotes a').first().click();
  await expect(page.getByRole("heading", { level: 1, name: "ITM Trading", exact: true })).toBeVisible();
  await expect(page.locator('.masthead-stage')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Primary navigation', exact: true })).toBeVisible();
  await expect(page.locator('.nav a[href="/itm-trading"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('navigation', { name: 'National pages', exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'National pages', exact: true }).getByRole('link', { name: 'Elections', exact: true })).toHaveAttribute('href', '/topics/elections-transparency');
  await expect(page.getByRole("article", { name: "Gold spot price", exact: true })).toContainText("$3,000.00");
  expect(requests).toBe(3);
  await expect(page.locator('.market-panel')).toBeVisible();
  await expect(page.getByRole('button', { name: /Market desk/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.metals-spot-quotes li').first()).toContainText('$3,000.00');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://thecountypost.com/itm-trading");
  await expect(page).toHaveTitle("ITM Trading & Metal Prices | The County Post");
  await expect(page.locator('.itm-disclosure').first()).toContainText("ITM Trading is a sponsor of The County Post");
  await expect(page.locator('.itm-role')).toHaveText("Senior Analyst · ITM Trading");
  await expect(page.locator('.itm-contact-details')).toContainText("ITM office hours: Monday–Friday, 10am - 7pm EST (7am - 4pm PST).");
  await expect(page.locator('#stan-roberts').getByRole("link", { name: "623-208-7493", exact: true })).toHaveAttribute("href", "tel:+16232087493");
  await expect(page.getByRole("link", { name: "stanr@itmtrading.com", exact: true })).toHaveAttribute("href", "mailto:stanr@itmtrading.com?subject=The%20County%20Post%20inquiry");
  for (const [name, email] of [["Fernando Grijalva", "fernando@itmtrading.com"], ["Keely Caul", "keelyc@itmtrading.com"], ["Nate Batiste", "nathanb@itmtrading.com"]]) {
    await expect(page.locator('.itm-team-grid li').filter({ hasText: name }).getByRole('link', { name: email, exact: true })).toHaveAttribute('href', `mailto:${email}?subject=The%20County%20Post%20inquiry`);
  }
  await expect(page.getByRole("link", { name: "Book 30 minutes with Stan" })).toHaveAttribute("href", "https://calendly.com/stanr-pt_i/30min?utm_source=countypost");
  const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() || "{}");
  expect(graph["@graph"][0].sponsor.name).toBe("ITM Trading");
  expect(graph["@graph"][0].about.name).toBe("Stan Roberts");
  await page.locator('.itm-hero').screenshot({ path: "test-results/itm-hero-desktop.png" });
  await page.locator('.itm-tracker').screenshot({ path: "test-results/itm-tracker-desktop.png" });
});

test("mobile defers both feeds and metals remain available during a TradingView outage", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.route(tickerScriptUrl, route => route.abort());
  let scriptRequests = 0, metalsRequests = 0;
  page.on('request', request => {
    if (request.url().startsWith(tickerScriptUrl)) scriptRequests++;
    if (request.url().includes('/markets/metals')) metalsRequests++;
  });
  await page.goto('/texas/randall');
  const toggle = page.getByRole('button', { name: /Market desk/ });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(scriptRequests).toBe(0);
  expect(metalsRequests).toBe(0);
  await toggle.click();
  await expect(page.locator('.metals-spot-quotes li').first()).toContainText('$3,000.00');
  await expect(page.getByRole('status').filter({ hasText: /^Market prices unavailable\.$/ })).toBeVisible();
  expect(scriptRequests).toBe(1);
  expect(metalsRequests).toBe(1);
  await toggle.click();
  await page.route(`${tickerScriptUrl}*`, route => route.fulfill({ contentType: 'application/javascript', body: tickerModule }));
  await toggle.click();
  await expect(page.frameLocator('.market-ticker-frame').locator('tv-ticker-tape')).toHaveCount(1);
  expect(scriptRequests).toBe(2);
  expect(metalsRequests).toBe(1);
  await toggle.click();
  await expect(page.locator('.market-ticker-frame')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("spot comparisons and fine-metal unit calculations use verified values", async ({ page }) => {
  await page.goto("/itm-trading");
  const gold = page.getByRole("article", { name: "Gold spot price", exact: true });
  await expect(gold).toContainText("+$100.00 (+3.45%)");
  await expect(gold).toContainText("Oct 1, 2026");
  await expect(page.locator('.itm-provenance')).toContainText("Oct 1, 2026");
  await expect(page.locator('.itm-ratio')).toContainText("100.00 : 1");
  await expect(page.getByRole("article", { name: "Platinum spot price" })).toContainText("−$20.00 (-1.96%)");
  await expect(page.getByRole("article", { name: "Palladium spot price" })).toContainText("Change unavailable");
  await page.getByLabel("Quantity (troy oz)").fill("2");
  await expect(page.locator('.itm-estimate strong')).toHaveText("$6,000.00");
  await expect(page.getByLabel("Purity (%)")).toHaveCount(0);
  await page.getByRole("combobox", { name: "Price unit", exact: true }).selectOption("g");
  await expect(gold.locator('.itm-price')).toHaveText("$96.45");
  await page.getByLabel("Quantity (g)").fill("31.1034768");
  await expect(page.locator('.itm-estimate strong')).toHaveText("$3,000.00");
  await page.getByRole("combobox", { name: "Metal", exact: true }).selectOption("silver");
  await expect(page.locator('.itm-estimate strong')).toHaveText("$30.00");
  await page.getByRole("combobox", { name: "Price unit", exact: true }).selectOption("kg");
  await page.getByLabel("Quantity (kg)").fill("1");
  await expect(page.locator('.itm-estimate strong')).toHaveText("$964.52");
  await page.getByLabel("Quantity (kg)").fill("0");
  await expect(page.locator('.itm-estimate strong')).toHaveText("Unavailable");
  await expect(page.getByRole("status").filter({ hasText: "Enter a quantity" })).toBeVisible();
});

test("a failed refresh retains dated values and retry recovers", async ({ page }) => {
  await page.goto("/itm-trading");
  await expect(page.locator('.itm-price').first()).toHaveText("$3,000.00");
  await page.clock.setFixedTime(new Date("2026-10-01T18:00:16Z"));
  await page.route("**/v1/markets/metals", route => route.fulfill({ status: 503 }));
  await page.getByRole("button", { name: "Refresh prices", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "last available spot quotes" })).toBeVisible();
  await expect(page.locator('.itm-price').first()).toHaveText("$3,000.00");
  await expect(page.locator('.itm-fixing').first()).toContainText("Oct 1, 2026");
  await page.route("**/v1/markets/metals", route => route.fulfill({ json: fixture }));
  await page.getByRole("button", { name: "Refresh prices", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "last available spot quotes" })).toHaveCount(0);
});

test("malformed data never becomes a price or a calculation", async ({ page }) => {
  await page.route("**/v1/markets/metals", route => route.fulfill({ json: { ...fixture, items: [{ key: "gold", price: -1 }] } }));
  await page.goto("/itm-trading");
  await expect(page.getByRole("alert")).toContainText("Prices are unavailable");
  await expect(page.locator('.itm-price').first()).toHaveText("Unavailable");
  await expect(page.locator('.itm-estimate strong')).toHaveText("Unavailable");
  await expect(page.getByRole("link", { name: "Book 30 minutes with Stan" })).toBeAttached();
});

test("refresh clicks reuse the cached spot snapshot instead of multiplying requests", async ({ page }) => {
  let requests = 0;
  page.on("request", request => { if (request.url().includes("/markets/metals")) requests++; });
  await page.goto("/itm-trading");
  await expect(page.locator(".itm-price").first()).toHaveText("$3,000.00");
  for (let i = 0; i < 5; i++) await page.getByRole("button", { name: "Refresh prices", exact: true }).click();
  expect(requests).toBe(1);
  await page.clock.setFixedTime(new Date("2026-10-01T18:00:16Z"));
  await page.getByRole("button", { name: "Refresh prices", exact: true }).click();
  await expect.poll(() => requests).toBe(2);
});

test("legacy benchmarks and expired spot quotes never power the calculator", async ({ page }) => {
  for (const data of [
    { ...fixture, priceType: undefined },
    { ...fixture, items: fixture.items.map(item => ({ ...item, quotedAt: "2026-09-20T18:00:00Z" })) },
  ]) {
    await page.route("**/v1/markets/metals", route => route.fulfill({ json: data }));
    await page.goto("/itm-trading");
    await expect(page.getByRole("alert")).toContainText("Prices are unavailable");
    await expect(page.locator(".itm-estimate strong")).toHaveText("Unavailable");
  }
});

test("the phone layout shows sponsor contacts and flags older or stale spot quotes", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const old = { ...fixture, stale: true, items: fixture.items.map(item => ({ ...item, quotedAt: "2026-09-29T15:00:00Z" })) };
  await page.route("**/v1/markets/metals", route => route.fulfill({ json: old }));
  await page.goto("/itm-trading");
  await expect(page.locator('.itm-fixing').first()).toContainText("Older quote");
  const marketToggle = page.getByRole('button', { name: /Market desk/ });
  await expect(marketToggle).toHaveAttribute('aria-expanded', 'false');
  await marketToggle.click();
  await expect(page.locator('.metals-spot-quotes li')).toHaveCount(4);
  await marketToggle.click();
  await expect(page.locator('.masthead-stage')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'National pages', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  const primaryNav = page.getByRole('navigation', { name: 'Primary navigation', exact: true });
  await expect(primaryNav).toBeVisible();
  await expect(primaryNav.getByRole('link', { name: 'Front Page', exact: true })).toHaveAttribute('href', '/');
  await primaryNav.getByRole('link', { name: 'ITM Trading', exact: true }).click();
  await expect(primaryNav).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "last available spot quotes" })).toBeAttached();
  await expect(page.locator('.itm-hero-brand img')).toBeVisible();
  expect(await page.locator('.itm-hero-brand img').evaluate(async (image: HTMLImageElement) => { await image.decode(); return image.naturalWidth > 0; })).toBe(true);
  await page.locator('.itm-hero').screenshot({ path: "test-results/itm-hero-mobile.png" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("link", { name: "Meet Stan Roberts", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Stan Roberts", exact: true })).toBeInViewport();
  await expect(page.getByRole("link", { name: "Book 30 minutes with Stan" })).toBeVisible();
  await page.locator('#stan-roberts').screenshot({ path: "test-results/itm-contact-mobile.png" });
});

test("ITM videos are hidden for now: the landing page invites readers to contact Stan, with a button to his contacts", async ({ page }) => {
  await page.goto("/itm-trading");
  await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(0);
  await expect(page.locator("#itm-videos")).toContainText("Contact Stan and his team for highly educational, informational videos.");
  await expect(page.locator('a[href*="itmtrading.com/blog"]')).toHaveCount(0);
  await page.locator("#itm-videos").getByRole("link", { name: "Contact Stan", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Stan Roberts", exact: true })).toBeInViewport();
  for (const path of ["/topics/economy-markets", "/texas/economy-markets", "/texas/randall/economy-markets"]) {
    await page.goto(path);
    await expect(page.locator("h1, h2").first()).toBeAttached();
    await expect(page.locator('iframe[src*="youtube"]'), path).toHaveCount(0);
    await expect(page.getByText("ITM Trading video desk"), path).toHaveCount(0);
  }
});


test("Stan's contact areas put red text links before blue call links across screen sizes", async ({ page }) => {
  for (const width of [1280, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/itm-trading");
    const groups = page.locator(".itm-contact-actions");
    await expect(groups).toHaveCount(2);
    for (const group of await groups.all()) {
      const text = group.getByRole("link", { name: "Text Stan", exact: true });
      const call = group.getByRole("link", { name: "Call Stan", exact: true });
      await expect(group.locator("a").first()).toHaveAttribute("href", "sms:+16232087493");
      await expect(text).toHaveAttribute("href", "sms:+16232087493");
      await expect(call).toHaveAttribute("href", "tel:+16232087493");
      await expect(text).toHaveCSS("background-color", "rgb(168, 25, 29)");
      await expect(call).toHaveCSS("background-color", "rgb(18, 60, 115)");
      await text.focus();
      await expect(text).toBeFocused();
      await expect(text).toHaveCSS("outline-style", "solid");
      const bounds = await group.boundingBox();
      for (const link of [text, call]) {
        const box = await link.boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(44);
        expect(box!.x).toBeGreaterThanOrEqual(bounds!.x);
        expect(box!.x + box!.width).toBeLessThanOrEqual(bounds!.x + bounds!.width + 1);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator("#stan-roberts").screenshot({ path: `test-results/itm-color-contact-${width}.png` });
    await page.locator("#itm-videos").screenshot({ path: `test-results/itm-color-education-${width}.png` });
  }
});

test("Stan's op-ed section contains only his articles, newest first, on desktop and mobile", async ({ page }) => {
  const titles = [
    "This billionaire bought Nvidia in anticipation of Jensen Huang’s return — and warns the S&P 500 could fall by a third",
    "Biggest Single Day Wipeout in U.S. Stock Market History (Over $2 Trillion Lost in first hour of trading)",
    "Is the Global AI Bubble Popping?",
  ];
  const paths = ["/op-eds/jim-mellon-nvidia-sp-500", "/op-eds/stock-market-wipeout-ai-debt", "/op-eds/is-the-global-ai-bubble-popping"];
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/itm-trading#stan-op-eds");
    const section = page.getByRole("region", { name: "Op-eds by Stan Roberts", exact: true });
    await expect(section.getByRole("heading", { level: 2 })).toBeInViewport();
    await page.goto("/itm-trading");
    await page.getByRole("navigation", { name: "ITM Trading page sections" }).getByRole("link", { name: "Stan’s Op-Eds", exact: true }).click();
    await expect(page).toHaveURL(/#stan-op-eds$/);
    await expect(section.getByRole("heading", { level: 2 })).toBeInViewport();
    await expect(section.getByRole("listitem")).toHaveCount(titles.length);
    await expect(section.getByRole("heading", { level: 3 })).toHaveText(titles);
    await expect(section.locator("time")).toHaveText(["November 30, 2026", "November 5, 2026", "November 2, 2026"]);
    for (let index = 0; index < paths.length; index++) {
      await expect(section.getByRole("link").nth(index)).toHaveAttribute("href", paths[index]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await section.screenshot({ path: `test-results/itm-stan-op-eds-${width}.png` });
    const index = width === 1280 ? 0 : 1;
    await section.getByRole("link").nth(index).click();
    await expect(page).toHaveURL(new RegExp(`${paths[index]}$`));
    await expect(page.getByRole("heading", { level: 1, name: titles[index], exact: true })).toBeVisible();
    await expect(page.locator(".editorial-op-ed-byline")).toHaveText(index === 0
      ? "Submitted by Stan Roberts, ITM Trading · Reporting by Jules Rimmer, MarketWatch"
      : "By Stan Roberts, ITM Trading");
  }
});

test("ITM resources keep readers with Stan while inquiry pages are deferred", async ({ page }) => {
  await page.goto("/itm-trading");
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole("link", { name: "View ITM’s analyst directory" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Meet the team at ITM Trading" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Explore gold & silver" })).toHaveCount(0);
    await expect(page.locator(".itm-page form")).toHaveCount(0);
    const strategy = page.getByRole("link", { name: /Learn about ITM’s approach/ });
    await expect(strategy).toHaveAttribute("href", "#stan-roberts");
    const image = strategy.getByRole("img");
    await image.scrollIntoViewIfNeeded();
    await image.evaluate((element: HTMLImageElement) => element.decode());
    expect(await image.evaluate((element: HTMLImageElement) => [element.naturalWidth, element.naturalHeight])).toEqual([719, 719]);
    await strategy.click();
    await expect(page).toHaveURL(/#stan-roberts$/);
    await expect(page.getByRole("heading", { name: "Stan Roberts", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /Ask Stan about a product quote/ })).toHaveAttribute("href", "#stan-roberts");
    const ira = page.getByRole("link", { name: /Precious-metals IRAs.*Ask Stan about IRAs/ });
    await expect(ira).toHaveAttribute("href", "#stan-roberts");
    await expect(ira.getByRole("listitem")).toHaveText([
      "Rolling Over Retirement Accounts to Precious Metals IRAs",
      "Benefits/Advantages of Holding Physical Metals",
      "Different Types of Metals",
      "Metals as Wealth Insurance",
      "Strategic Options in Metals",
      "How to Liquidate",
    ]);
    await expect(page.getByRole("link", { name: /company profile/ })).toHaveCount(0);
    await expect(page.locator('.itm-page a[href*="itmtrading.com/about"], .itm-page a[href*="itmtrading.com/ira"]')).toHaveCount(0);
    await expect(page.locator(".itm-team-grid .itm-small")).toHaveText(Array(3).fill("Senior Analyst · ITM Trading"));
    await expect(page.locator(".itm-team-grid img")).toHaveCount(0);
    await expect(page.locator(".itm-page-note")).toContainText("Educational information, prices, and product values are subject to change. Contact Stan at ITM Trading for current terms and quotes.");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator(".itm-resource-grid").screenshot({ path: `test-results/itm-resources-${width}.png` });
  }
});
