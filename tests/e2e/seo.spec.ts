import { expect, test } from "@playwright/test";

/**
 * SEO regressions are silent: nothing looks broken in the browser when a page
 * loses its canonical or starts reporting the wrong title. These lock in the
 * signals that took the most work to get right.
 */

async function readHead(page: import("@playwright/test").Page) {
  return page.evaluate(() => ({
    title: document.title,
    titleCount: document.querySelectorAll("title").length,
    description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
    descriptionCount: document.querySelectorAll('meta[name="description"]').length,
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
    canonicalCount: document.querySelectorAll('link[rel="canonical"]').length,
    robots: document.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "",
    ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute("content") ?? "",
    ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute("content") ?? "",
    staleDefaults: document.querySelectorAll("[data-seo-default]").length,
    jsonLdTypes: [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((node) => {
      const parsed = JSON.parse(node.textContent || "{}");
      return (parsed["@graph"] ?? [parsed]).map((entry: { "@type": string }) => entry["@type"]);
    }),
  }));
}

test("every route carries exactly one title, description, and canonical", async ({ page }) => {
  const routes = ["/", "/states", "/texas", "/texas/lubbock", "/texas/lubbock/weather", "/topics/economy-markets"];

  for (const route of routes) {
    await page.goto(route);
    // index.html's defaults stay until the route's Seo mounts; judge the route's own tags.
    await expect(page.locator("[data-seo-default]"), `${route} static defaults removed`).toHaveCount(0);
    const meta = await readHead(page);

    expect(meta.titleCount, `${route} title count`).toBe(1);
    expect(meta.descriptionCount, `${route} description count`).toBe(1);
    expect(meta.canonicalCount, `${route} canonical count`).toBe(1);
    expect(meta.description.length, `${route} description length`).toBeGreaterThan(50);
    expect(meta.description.length, `${route} description length`).toBeLessThanOrEqual(160);
    expect(meta.canonical, `${route} canonical host`).toBe(`https://thecountypost.com${route === "/" ? "/" : route}`);
    expect(meta.ogImage, `${route} og:image`).toBe("https://thecountypost.com/social-card.jpg");
    // index.html ships default tags for crawlers that do not run JavaScript;
    // they must be stripped once React renders the real ones.
    expect(meta.staleDefaults, `${route} leftover static defaults`).toBe(0);
  }
});

test("titles are page-specific and name the county before the masthead", async ({ page }) => {
  // Regression: an imperative `document.title = ...` effect in App used to run
  // after render and overwrite the <title> React hoists from <Seo>, leaving
  // every page reporting either the masthead or a bare county name.
  await page.goto("/texas/lubbock");
  await expect(page).toHaveTitle("Lubbock County, Texas News | The County Post");

  await page.goto("/texas/lubbock/weather");
  await expect(page).toHaveTitle("Lubbock County, Texas Weather | The County Post");

  await page.goto("/");
  await expect(page).toHaveTitle("The County Post — Local News for Every U.S. County");
});

test("utility routes are noindex and content routes are indexable", async ({ page }) => {
  await page.goto("/texas/lubbock/submit");
  expect((await readHead(page)).robots).toBe("noindex, follow");

  await page.goto("/texas/lubbock/classifieds");
  expect((await readHead(page)).robots).toBe("noindex, follow");

  await page.goto("/texas/lubbock");
  expect((await readHead(page)).robots).toContain("index, follow");
});

test("structured data describes each page kind", async ({ page }) => {
  await page.goto("/");
  expect((await readHead(page)).jsonLdTypes).toEqual(expect.arrayContaining(["NewsMediaOrganization", "WebSite"]));

  await page.goto("/texas/lubbock");
  expect((await readHead(page)).jsonLdTypes).toEqual(expect.arrayContaining(["CollectionPage", "AdministrativeArea"]));

  await page.goto("/texas/lubbock/data/demographics");
  expect((await readHead(page)).jsonLdTypes).toEqual(expect.arrayContaining(["Dataset", "BreadcrumbList"]));

  await page.goto("/op-eds/the-data-centers-and-the-rest-of-us");
  expect((await readHead(page)).jsonLdTypes).toEqual(expect.arrayContaining(["NewsArticle", "BreadcrumbList"]));
});

test("counties are reachable by crawlable links, not only by search", async ({ page }) => {
  // Google discovers pages by following <a href>. Before the state county index
  // existed, no anchor on the site pointed at any of the 3,143 county desks —
  // they were reachable only by typing into a search box, which a crawler
  // cannot do.
  await page.goto("/states");
  await expect(page.locator('a[href="/texas"]').first()).toBeVisible();

  await page.goto("/texas");
  const countyLinks = page.locator(".county-index-list a");
  await expect(countyLinks).toHaveCount(254);
  await expect(page.locator('.county-index-list a[href="/texas/lubbock"]')).toHaveCount(1);

  await page.goto("/delaware");
  await expect(page.locator(".county-index-list a")).toHaveCount(3);
});

test("breadcrumbs render the United States to county hierarchy", async ({ page }) => {
  await page.goto("/texas/lubbock/weather");
  const crumbs = page.locator(".breadcrumbs li");
  await expect(crumbs).toHaveCount(4);
  await expect(crumbs.nth(0)).toHaveText("United States");
  await expect(crumbs.nth(1)).toHaveText("Texas");
  await expect(crumbs.nth(2)).toHaveText("Lubbock County");
  await expect(crumbs.nth(3)).toHaveText("Weather");

  // Each crumb above the leaf is a real link, not styled text.
  await expect(crumbs.nth(1).locator("a")).toHaveAttribute("href", "/texas");

  // The front page has no trail to draw.
  await page.goto("/");
  await expect(page.locator(".breadcrumbs")).toHaveCount(0);
});

test("aggregated stories credit the original publisher, not The County Post", async ({ page }) => {
  // A stubbed feed with a known publisher, so the assertion is about how the
  // card presents attribution rather than about whichever story is live.
  // Scoped to the feeds endpoint only: a catch-all on /v1/** would hand this
  // payload to the weather, atlas, and markets calls too and crash the page.
  await page.route("http://localhost:8787/v1/feeds/**", async (route) => {
    const items = [
      {
        id: "wire-1",
        title: "Gold gains as markets await key US inflation data",
        link: "https://www.reuters.com/markets/gold-gains-2026-08-10/",
        source: "Reuters",
        publishedAt: "2026-08-10T14:00:00Z",
        description: "Bullion edged higher ahead of the consumer price index release.",
        categories: ["Markets"],
      },
    ];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        scope: {},
        topic: "opinion",
        items,
        meta: { count: items.length, sourcesUsed: ["test"], fetchedAt: new Date().toISOString(), cacheTtlSeconds: 300 },
      }),
    });
  });

  // The national desk applies no county locality filter, so the stub survives
  // to the render and the assertion is about presentation only.
  await page.goto("/op-eds");
  const section = page.locator("section", { has: page.getByRole("heading", { name: "National opinion", exact: true }) });
  const stories = section.locator(".feed-card:not(.feed-ad-card)");

  // The County Post's own op-ed is pinned first and labelled as original work.
  const original = stories.first();
  await expect(original.locator(".feed-publisher")).toHaveText("The County Post \u00b7 Original reporting");
  await expect(original.locator(".feed-origin-link")).toContainText("Read the full story on The County Post");

  // A wire story names Reuters in the eyebrow, the placeholder thumbnail, and
  // the outbound link — never The County Post.
  const wire = stories.filter({ hasText: "Gold gains as markets await" }).first();
  await expect(wire.locator(".feed-publisher")).toHaveText("Reuters");
  await expect(wire.locator(".feed-meta")).toContainText("Published Aug 10, 2026");
  await expect(wire.locator(".feed-origin-link")).toHaveText(/View original story at Reuters/);
  await expect(wire.locator(".feed-source-mark")).toHaveText("Reuters");
  await expect(wire.locator(".feed-publisher")).not.toContainText("County Post");
});

test("a search-query 'source' never reaches the card as a byline", async ({ page }) => {
  // Aggregator feeds sometimes report the query that produced them in the
  // source field. It used to slip through because isAggregatorSource looked for
  // "bing news" while the feed says "BingNews", and the whole query was printed
  // where the publisher belongs.
  await page.route("http://localhost:8787/v1/feeds/**", async (route) => {
    const items = [
      {
        id: "garbled-1",
        title: "Potter County sheriff: threat to Bushland ISD was a TikTok trend",
        link: "https://www.newschannel10.com/2026/09/03/potter-county-sheriff/",
        source: '("Potter County" "Texas") (local news OR community news) - BingNews',
        publishedAt: "2026-09-03T12:00:00Z",
        description: "Deputies traced the threat to a viral video.",
        categories: ["Local News"],
      },
    ];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        scope: {},
        topic: "opinion",
        items,
        meta: { count: items.length, sourcesUsed: ["test"], fetchedAt: new Date().toISOString(), cacheTtlSeconds: 300 },
      }),
    });
  });

  await page.goto("/op-eds");
  const card = page.locator(".feed-card", { hasText: "Potter County sheriff" }).first();
  await expect(card).toBeVisible();

  // Falls back to the article's own host rather than the query.
  await expect(card.locator(".feed-publisher")).toHaveText("newschannel10.com");
  await expect(card.locator(".feed-source-mark")).toHaveText("newschannel10.com");
  await expect(card.locator(".feed-origin-link")).toHaveText(/View original story at newschannel10\.com/);

  const rendered = (await card.textContent()) ?? "";
  expect(rendered).not.toContain("BingNews");
  expect(rendered).not.toContain("local news OR community news");
});


test("Texas mailer op-ed keeps the author's emphasis without literal asterisks", async ({ page }) => {
  const path = "/op-eds/texas-parents-deserve-answers-about-the-transgender-mailer";
  const title = "Texas Parents Deserve Answers About the Transgender Mailer";
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
  await expect(page.locator(".editorial-op-ed-byline")).toHaveText("By Kristin Griswold, The County Post");
  const paragraphs = page.locator(".editorial-op-ed-body > p:not(.editorial-op-ed-author)");
  await expect(paragraphs).toHaveCount(25);
  await expect(paragraphs.last()).toHaveText("Texas parents should demand nothing less.");
  await expect(page.locator(".editorial-op-ed-body strong")).toHaveText([
    "Who sent it, and why?",
    "protecting children and respecting parents does not require denying that transgender young people exist.",
    "find out who did it.",
    "We need to know who is talking to us.",
  ]);
  await expect(page.locator(".editorial-op-ed-body")).not.toContainText("**");
  const head = await readHead(page);
  expect(head.canonical).toBe(`https://thecountypost.com${path}`);
  const article = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes => nodes.flatMap(node => JSON.parse(node.textContent || "{}")["@graph"] || []).find(entry => entry["@type"] === "NewsArticle"));
  expect(article.author.name).toBe("Kristin Griswold");
  expect(article.articleBody).toBe((await paragraphs.allTextContents()).join("\n\n"));
  await expect(page.locator(".breadcrumbs li").last()).toHaveText(title);
});

test("millennial op-ed preserves the full contribution and confirmed author metadata", async ({ page }) => {
  const path = "/op-eds/the-millennial-generation-has-a-voice-are-we-using-it";
  const title = "The Millennial Generation Has a Voice. Are We Using It?";
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
  await expect(page.locator(".editorial-op-ed-byline")).toHaveText("By Kristin Griswold, The County Post");
  await expect(page.locator(".editorial-op-ed-author")).toHaveText("Kristin Griswold is a contributor to The County Post. The views expressed in this column are those of the author.");
  const paragraphs = page.locator(".editorial-op-ed-body > p:not(.editorial-op-ed-author)");
  await expect(paragraphs).toHaveCount(45);
  await expect(paragraphs.first()).toContainText("Millennials have spent much of their adult lives navigating extraordinary change.");
  await expect(paragraphs.last()).toHaveText("Our generation has found its voice. Now we must decide how to use it.");
  const head = await readHead(page);
  expect(head.canonical).toBe(`https://thecountypost.com${path}`);
  expect(head.title).toContain(title);
  expect(head.robots).not.toContain("noindex");
  const article = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes => nodes.flatMap(node => JSON.parse(node.textContent || "{}")["@graph"] || []).find(entry => entry["@type"] === "NewsArticle"));
  expect(article.author.name).toBe("Kristin Griswold");
  expect(article.articleBody).toBe((await paragraphs.allTextContents()).join("\n\n"));
  await expect(page.locator(".breadcrumbs li").last()).toHaveText(title);
  await expect(page.locator(".editorial-op-ed-body a[href^='mailto:']")).toHaveCount(0);
});

test("Fiona op-ed publishes the submitted column without the pasted headline or citation label", async ({ page }) => {
  const path = "/op-eds/we-all-lost-something-when-fiona-the-hippo-died";
  const title = "We All Lost Something When Fiona the Hippo Died";
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
  await expect(page.locator(".editorial-op-ed-byline")).toHaveText("By Kristin Griswold, The County Post");
  await expect(page.locator(".editorial-op-ed-author")).toHaveText("Kristin Griswold is a contributor to The County Post. The views expressed in this column are those of the author.");
  const paragraphs = page.locator(".editorial-op-ed-body > p:not(.editorial-op-ed-author)");
  await expect(paragraphs).toHaveCount(14);
  await expect(paragraphs.first()).toContainText("Somehow, the death of a hippo can make a whole lot of people feel like they have lost a friend.");
  await expect(paragraphs.last()).toHaveText("And that is worth mourning.");
  await expect(page.locator(".editorial-op-ed-body")).not.toContainText("+1");
  await expect(page.locator(".editorial-op-ed-body")).not.toContainText(title);
  const head = await readHead(page);
  expect(head.canonical).toBe(`https://thecountypost.com${path}`);
  expect(head.title).toBe(`${title} | The County Post`);
  expect(head.robots).not.toContain("noindex");
  const article = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes => nodes.flatMap(node => JSON.parse(node.textContent || "{}")["@graph"] || []).find(entry => entry["@type"] === "NewsArticle"));
  expect(article.author.name).toBe("Kristin Griswold");
  expect(article.articleBody).toBe((await paragraphs.allTextContents()).join("\n\n"));
  await expect(page.locator(".editorial-op-ed-body a[href^='mailto:']")).toHaveCount(0);
});

for (const submission of [
  { slug: "is-the-global-ai-bubble-popping", title: "Is the Global AI Bubble Popping?", opening: "China may be the FIRST country to burst the AI bubble.", source: "https://www.reuters.com/world/china/china-ai-bubble-has-already-burst-2026-10-26/" },
  { slug: "stock-market-wipeout-ai-debt", title: "Biggest Single Day Wipeout in U.S. Stock Market History (Over $2 Trillion Lost in first hour of trading)", opening: "Biggest Single Day Wipeout in U.S. Stock Market History: $2.8 Trillion.", source: "https://x.com/macropaperr/status/2118440694738198547?s=19" },
]) {
test(`Stan's ${submission.slug} op-ed credits him and links both author buttons to ITM on desktop and mobile`, async ({ page }) => {
  await page.route("https://**", route => route.abort());
  await page.route("http://localhost:8787/**", route => route.fulfill({ status: 503, json: { error: "Not in fixture" } }));
  const path = `/op-eds/${submission.slug}`;
  const title = submission.title;
  const label = "Learn More About The Author Stan Roberts & ITM Trading";
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
    await expect(page.locator(".editorial-op-ed-byline")).toHaveText("By Stan Roberts, ITM Trading");
    const authorLinks = page.getByRole("link", { name: label, exact: true });
    await expect(authorLinks).toHaveCount(2);
    await expect(page.locator(".editorial-op-ed-header").getByRole("link", { name: label })).toHaveAttribute("href", "/itm-trading");
    await expect(page.locator(".editorial-op-ed-body > a:last-child")).toHaveText(label);
    const paragraphs = page.locator(".editorial-op-ed-body > p:not(.editorial-op-ed-author)");
    await expect(paragraphs.first()).toContainText(submission.opening);
    if (submission.slug === "is-the-global-ai-bubble-popping") {
      await expect(paragraphs.nth(11)).toHaveText("Contagion appears to be spreading, and the bubble is a lot larger than previous cycles.");
    } else {
      await expect(paragraphs.nth(12).getByRole("link", { name: "866-294-3487" })).toHaveAttribute("href", "tel:+18662943487");
      await expect(paragraphs.nth(12).getByRole("link", { name: "contact Stan online" })).toHaveAttribute("href", "https://learn.itmtrading.com/countypost");
    }
    await expect(paragraphs.last().getByRole("link")).toHaveAttribute("href", submission.source);
    await expect(page.locator(".editorial-op-ed-author")).toContainText("ITM Trading, a sponsor of The County Post");
    const head = await readHead(page);
    expect(head.canonical).toBe(`https://thecountypost.com${path}`);
    expect(head.title).toBe(`${title} | The County Post`);
    const article = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes => nodes.flatMap(node => JSON.parse(node.textContent || "{}")["@graph"] || []).find(entry => entry["@type"] === "NewsArticle"));
    expect(article.author.name).toBe("Stan Roberts");
    expect(article.articleBody).toBe((await paragraphs.allTextContents()).join("\n\n"));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.locator(".editorial-op-ed-header").screenshot({ path: `test-results/stan-${submission.slug}-${width}.png` });
    await authorLinks.nth(width === 1280 ? 0 : 1).click();
    await expect(page).toHaveURL(/\/itm-trading$/);
    await expect(page.locator(".itm-contact-details")).toContainText("10am - 7pm EST (7am - 4pm PST)");
  }
  await page.goto("/gop");
  await expect(page.locator(".editorial-op-ed-author-link")).toHaveCount(0);
});
}
