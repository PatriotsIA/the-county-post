# Fetch reader testing, November 30, 2026

A private Chromium session on the national edition submitted 58 messages in 43 conversations on the team preview, then replayed the same conversations on build 4. The two school-board searches each included “Who published the first story?”, giving 57 distinct messages. Each conversation started afresh, and each follow-up ran in the same chat as its preceding question. The figures and headlines below reflect this session.

## Findings

- The earlier preview responded to a Potter County GDP-per-person question with the county’s $59,196 personal income figure. The updated preview explains which GDP series is published. When the reader asks for total GDP, Fetch returns $11.4 billion for 2024 and links to the series. [Potter County economic records](https://d2vo13idhuovzg.cloudfront.net/v1/counties/texas/potter/economic-data)
- The earlier preview lost all four counties when the reader switched from GDP to rent. The new answer preserves the counties and 2020, identifies missing rent figures and offers the year shared by the published records. A separate question about which county was cheaper returned Potter at $1,022 and Randall at $1,170 in the 2024 five-year estimates. [Potter County housing records](https://d2vo13idhuovzg.cloudfront.net/v1/counties/texas/potter/atlas/housing) · [Randall County housing records](https://d2vo13idhuovzg.cloudfront.net/v1/counties/texas/randall/atlas/housing)
- Rent, commute, work-from-home and health insurance questions show the units and survey years. Requests for broadband coverage, a tax rate or a head count offer the closest published measure and explain the difference. All 26 county figures checked across 12 measures matched the separately retrieved County Post API records at the displayed precision.
- The earlier school-board searches surfaced a College Board story. The new search recognizes school boards and district trustees. A fixture with local trustees, the College Board and a state education board checks the distinction even when the live feeds have no match.
- A lack of meeting notices, school closure reports, hourly forecasts or crime records limits what Fetch can answer. An empty feed is particularly important for school closures, where a reader needs a district announcement before acting.

## Questions and results

The last column quotes short excerpts of the revised preview’s answers. A missing figure or an unavailable feed remains visible. A successful routing check alone does not establish that the source covers every place or day.

| Reader question or follow-up | Finding | Preview answer excerpt |
| --- | --- | --- |
| Between Randall, Potter, and Lubbock counties in Texas, which has the highest GDP? | Ranked all three counties by 2024 GDP. | GDP in current dollars · Highest published figure: Lubbock County, TX ($19.8B). Lowest: Randall County, TX ($6.1B). |
| What about 2020? | Retained all three and used 2020 GDP. | GDP in current dollars · 2020 · Highest published figure: Lubbock County, TX ($15.1B). Lowest: Randall County, TX ($4.4B). |
| Add Harris County | Added Harris to the same 2020 comparison. | GDP in current dollars · 2020 · Highest published figure: Harris County, TX ($389.5B). Lowest: Randall County, TX ($4.4B). |
| Now compare rent | Changed the measure while keeping all four counties and 2020. Offered the year shared by the rent data. | Median monthly gross rent · 2020 · Compare all places in 2024 |
| Which is cheapest? | Kept all four counties. The requested year lacked rent figures, so the reader can choose a common year. | Median monthly gross rent · 2020 · Compare all places in 2024 |
| Between Randall, Potter, and Lubbock counties in Texas, which has the highest broadband subscription rate? | Explained the subscription measure and offered it for all three counties. | The county desk reports the percentage of households with any internet subscription. It does not break out broadband subscriptions or service availability. · Compare Households with an internet subscription (%) |
| What about internet subscriptions? | Used the three previously named counties and showed subscription percentages. | Households with an internet subscription (%) · Highest published figure: Randall County, TX (91.6%). Lowest: Potter County, TX (86.4%). The leading estimate’s margin of error overlaps another place’s estimate. |
| Between Potter and Randall counties in Texas, which has the highest GDP per person? | Explained the missing per-person series and offered total GDP for the same two counties. | The county economic desk publishes total GDP. It has no GDP-per-person series. · Compare GDP in current dollars |
| Compare total GDP instead | Compared total GDP after the reader accepted the alternative. | GDP in current dollars · Potter County, TX has the higher published figure by $5.3B. |
| Which has the highest share of people without health insurance, Potter County in Texas or Lubbock County in Texas? | Compared the share uninsured in both counties, with margins and source. | Residents without health insurance (%) · Potter County, TX has the higher published figure by 5.44 percentage points. |
| Compare how many people are uninsured in Potter and Randall counties in Texas | Explained that the source publishes percentages and offered that comparison. | You asked for a count. The county desk publishes a percentage for this measure. · Compare Residents without health insurance (%) |
| Compare average commute time in Potter, Randall and Lubbock counties in Texas | Showed mean commute time in minutes for all three counties. | Mean commute time (minutes) · Highest published figure: Potter County, TX (21 minutes). Lowest: Lubbock County, TX (17.2 minutes). The leading estimate’s margin of error overlaps another place’s estimate. |
| Compare households without a car in Potter and Randall counties in Texas | Returned the share of households without a vehicle for both counties. | Households without a vehicle (%) · Potter County, TX has the higher published figure by 4.45 percentage points. |
| Compare property taxes in Potter and Randall counties in Texas | Compared annual median homeowner tax bills in dollars. | Median annual real-estate taxes paid by homeowners · Randall County, TX has the higher published figure by $1,465. |
| Compare the percentage who work from home in Potter and Randall counties in Texas | Compared worker percentages and flagged overlapping margins. | Workers who work from home (%) · Randall County, TX has the higher published figure by 1.55 percentage points. The published margins of error overlap. |
| Compare college graduation rates in Potter and Randall counties in Texas | Offered adult degree attainment and explained the difference from a graduation rate. | The education desk reports the share of adults 25 and older with a bachelor’s degree or higher. It has no graduation rate for a class of college students. · Compare Adults 25 and older with a bachelor’s degree or higher (%) |
| Compare median home values in Fairfax County, Virginia and Montgomery County, Maryland | Kept the Virginia and Maryland counties and compared their home values. | Median home value · Fairfax County, VA has the higher published figure by $92,500. |
| Compare Texas and Oklahoma by population | Used statewide population estimates with a date and source. | Texas has the higher figure. The published estimates differ by 27,586,533. |
| Add New Mexico | Added New Mexico to the original two states. | Highest: Texas (31,709,821). Lowest: New Mexico (2,125,498). |
| Which has the fewest people? | Identified New Mexico as having the fewest residents. | Lowest: New Mexico (2,125,498). Highest: Texas (31,709,821). |
| What's the weather in Amarillo, Texas? | Resolved Amarillo to both Potter and Randall and labeled the county forecasts. | Amarillo spans 2 counties. Each result below covers its whole county. You can type a county name at any time. · 48°F · Clear · Amarillo, Amarillo International Airport · Nov 30, 7:55 PM CST |
| What about Saturday morning? | Retained both counties and explained the hourly forecast gap for the requested period. | Potter County, TX · The hourly forecast is unavailable for Saturday, Dec 5 morning. · Randall County, TX · The hourly forecast is unavailable for Saturday, Dec 5 morning. |
| Will it rain tomorrow in King County, Washington? | Showed the requested county forecast and precipitation chance. | Tuesday — 46°F · Light Rain · 87% chance of precipitation · Tuesday Night — 36°F · Slight Chance Light Rain then Mostly Cloudy · 19% chance of precipitation |
| Find school board stories in Potter County, Texas | Checked for local board or district trustee reporting. Some sources were unavailable. | Potter County, TX · I couldn’t check all the feeds. Try again shortly. |
| Who published the first story? | Explained that the previous search had returned no stories. | The previous search returned no stories to open or identify. Try another subject or ask for local headlines. |
| What's happening in local news in Lubbock County, Texas? | Returned local headlines with publisher links and a feed coverage notice. | Lubbock seeks input on new cultural arts district features - EverythingLubbock.com · EverythingLubbock.com · Nov 30, 2026 |
| Are there any upcoming meetings in Randall County, Texas? | Listed relevant official notice sources and reported the lack of a matching notice. | I found no matching official notice in the records I could read. · Randall County public notice board |
| What are 500 pound steers selling for? | Returned the steer weight band, market, unit, price and report date. | Steers 500–549 lb · $467.17 per 100 lb (cwt) · Oklahoma National Stockyards Market · 11/30/2026 · Some USDA market reports are unavailable. |
| What's the price of gold today? | Returned the metal, unit, quote time and provider. | Gold · $3629.77 per troy oz · 11/30/2026, 8:33:31 PM · Gold-API.com |
| Show me the stock price of AAPL | Resolved AAPL to the Apple quote with the TradingView link and delay notice. | Exchange quotes may be delayed. · Apple · AAPL · Apple on TradingView |
| Where can I post a used tractor for sale in Potter County, Texas? | Linked to the Potter County classifieds destination. | Open Classifieds · Potter County |
| How do I use Fetch? | Started the Fetch tutorial on its first lesson. | How To Use Fetch · 1 of 7 · Ask your first question |
| Compare rent in Washington County and Randall County | Kept Randall and asked which Washington County the reader meant. | For each missing place, type its name and state or use the choices below. · Median monthly gross rent |
| Oregon | Resolved the one ambiguous county and compared it with Randall. | Median monthly gross rent · Washington County, OR has the higher published figure by $679. |
| Compare the crime rate in Amarillo, Texas and Lubbock, Texas | Compared the two city police jurisdictions with year and denominator. | Lubbock, TX had the higher reported index crime rate in 2025. Per 100,000 residents served, Lubbock reported 3,103.23 offenses and Amarillo, TX reported 3,006.43. |
| How many people live in Potter County, Pennsylvania? | Returned the Pennsylvania county’s population, source and vintage. | Population · 16,188 People · 2024 ACS 5-year · modeled estimate |
| Find the figures for high school graduation in Potter County, Texas | Explained the adult education measure and offered its data. | The education desk reports the share of adults 25 and older with a high school credential. It has no graduation rate for a class of students. · High school graduate or higher |
| Compare GDP per capita in Potter County, Texas, and King County, Washington | Kept counties in the correct states and offered total GDP. | The county economic desk publishes total GDP. It has no GDP-per-person series. · Compare GDP in current dollars |
| Nowhereville County in Texas compared to Randall County, Texas by GDP | Kept Randall’s result while asking about the unknown location. | For each missing place, type its name and state or use the choices below. · Randall County, TX · $6.1B · 2024 |
| Where is rent cheaper, Potter County in Texas or Randall County in Texas? | Named Potter as cheaper and showed both rents and the dollar difference. | Median monthly gross rent · Potter County, TX has the lower published figure by $148. |
| Compare rent in Potter, Randall and Lubbock counties in Texas for 2020 | Preserved the unavailable year and offered the common 2024 figures. | Median monthly gross rent · 2020 · Compare all places in 2024 |
| Latest | Returned the latest rent figures and flagged overlapping margins. | Median monthly gross rent · Highest published figure: Lubbock County, TX ($1,178). Lowest: Potter County, TX ($1,022). The leading estimate’s margin of error overlaps another place’s estimate. |
| Compare broadband coverage in Potter and Randall counties in Texas | Explained the difference between broadband coverage and all internet subscriptions. | The county desk reports the percentage of households with any internet subscription. It does not break out broadband subscriptions or service availability. · Compare Households with an internet subscription (%) |
| What about internet subscription rates? | Compared both counties after the reader selected subscriptions. | Households with an internet subscription (%) · Randall County, TX has the higher published figure by 5.23 percentage points. |
| What is GDP per person in Potter County, Texas? | Explained the unavailable GDP-per-person series. | The county economic desk publishes total GDP. It has no GDP-per-person series. · Ask for total GDP to see the county figure. |
| Show me total GDP instead | Returned Potter’s total GDP after the reader explicitly requested it. | Potter County’s GDP was $11.4B in 2024 (current dollars). · U.S. Bureau of Economic Analysis via FRED |
| What is the GDP of Potter County, Texas per capita? | Recognized the same GDP-per-capita request with the place in the middle. | The county economic desk publishes total GDP. It has no GDP-per-person series. · Ask for total GDP to see the county figure. |
| Compare the poverty rate of Harris and Travis counties in Texas | Showed poverty percentages for Harris and Travis. | Residents below the poverty threshold (%) · Harris County, TX has the higher published figure by 5.32 percentage points. |
| Compare homeownership rates in Lake County in Florida and Lake County in Illinois | Kept both Lake Counties and their state labels. | Owner-occupied share of occupied homes (%) · Lake County, FL has the higher published figure by 2.77 percentage points. |
| Compare how many people work from home in Potter and Randall counties in Texas | Offered the published worker percentage in response to a request for a count. | You asked for a count. The county desk publishes a percentage for this measure. · Compare Workers who work from home (%) |
| Which county has the lowest property tax rate, Potter or Randall counties in Texas? | Offered the median tax bill and explained the missing rate. | The county desk reports the median annual tax bill paid by homeowners. It has no property-tax rate for this comparison. · Compare Median annual real-estate taxes paid by homeowners |
| Show me school board stories in Randall County, Texas | Checked for district board or trustee coverage in Randall. | Randall County, TX · I couldn’t check all the feeds. Try again shortly. |
| Who published the first story? | Explained why the empty results had no publisher to identify. | The previous search returned no stories to open or identify. Try another subject or ask for local headlines. |
| Are schools closed in Potter County, Texas? | Searched closure reporting and directed the reader to the school district for confirmation. | Fetch can find published reports about school closures. Check your school district’s current announcements to confirm whether your school is open. · I couldn’t check all the feeds. Try again shortly. |
| What is the weather in Portland, Maine? | Resolved Portland, Maine to Cumberland County and showed the forecast and station. | Cumberland County, ME · 42°F · Mostly Cloudy · Auburn-Lewiston · Nov 30, 8:56 PM EST |
| How do I sign up for the Morning Post? | Linked to the Morning Post signup destination. | Open The Morning Post to choose an edition and sign up for the daily email. Look for “Morning Post” in the navigation, or open it here. |
| How do I find my past chats? | Opened browser chat history and explained local visibility in the empty state. | Past chats · Saved in this browser. Anyone using this browser profile can read them. |
| Can I compare reported violent crime in Benton County, Indiana and King County, Washington? | Displayed King County’s reported figure and labeled Benton County’s missing figure. | Benton County, IN · No published figure. · King County, WA · 351.3 per 100,000 reporting population · 2025 |

## Browser and release checks

The Fetch release suite passed 171 checks, 57 each on desktop Chromium, desktop Firefox and mobile WebKit. Three targeted scenarios also passed on all three browsers after adding explicit assertions for cheaper rent and GDP per capita with the place name in the middle. The production build and lint completed successfully.

The 51 state and DC briefing checks and 126 edition checks passed with controlled records. These cover all 3,143 county editions. The edition test now supplies a fresh navigation key when simulating a route change, matching how the site router starts a county session. Live data verification used the sample above.

The broader Chromium site run passed 232 of 236 checks on its first attempt. The visit-cutoff and featured-video size checks passed when rerun. Two pop-out video queue tests failed again. Both failures could also be reproduced on the earlier preview checkout, including an intermittent desktop queue selection failure.

## Checks to repeat with readers

Ask a first-time reader on a phone to find rent for three counties, switch to a year with data, and open one result. Observe whether they can describe the year and recognize the highlighted figure. Have a screen-reader user try the same sequence and listen for the selected county, measure and source. For school and meeting questions, check whether readers understand what an empty feed means and can find the appropriate authority.

## Follow-up usability session

A second pilot used a 390-pixel-wide Chromium viewport. It exercised 43 reader turns across 17 conversations. On the earlier preview, “Where did those numbers come from?” searched national news, “Yes please” lost the offered measure, and “Okay” after a suggested rent year navigated to Wagoner County, Oklahoma, the county containing the town of Okay.

| Reader task | Result on team preview build 5 using published records |
| --- | --- |
| Compare broadband availability, then say “Yes please” | Uses the offered internet-subscription measure for Potter, Randall and Lubbock. Asking for sources lists each county’s survey and period. |
| Ask for 2020 rent, then accept the suggested year with “Okay” | Shows the common 2024 figures for the same three counties. |
| Ask “What does margin of error mean?” after comparing rent | Explains the ± sign and shows the actual ranges. Potter’s $1,022 ±$28 spans $994 to $1,050. Randall’s $1,170 ±$34 spans $1,136 to $1,204. |
| Ask for the population source for Texas and Oklahoma, then add Kansas | Shows the Census population estimates and date, then adds Kansas to the original comparison. |
| Compare “rent and income,” then ask for sources | Returns median monthly gross rent and median household income for each county. The source view preserves separate records and dates for both measures. State comparisons identify each Census table. |
| Ask for “income per person” | Uses the per capita personal income series. Potter’s figure was $59,196 in 2024 and Randall’s was $63,345. |
| Say “No thanks” to an alternative, then ask for population | Preserves the two selected counties and compares their populations. |

The help menu offers the same follow-up questions by touch or keyboard. Source selection and returning to the figures preserve keyboard focus. Survey ranges use each record’s published margin of error. Source links and dates remain subject to availability in the underlying county record.

Build 5 passed all 43 reader-turn checks on the hosted preview. The final Fetch release bundle passed 174 checks across Chromium, Firefox and mobile WebKit without retries. A separate three-turn check distinguished the reply “Okay” from the explicit weather request for Okay, Oklahoma. The weather request reached Wagoner County. Keyboard checks at viewport widths of 320, 390 and 800 pixels opened the two Census tables for statewide rent and income in new tabs, returned focus to the help control and found no horizontal overflow in the results. These were browser checks. Physical-device and human screen-reader sessions remain open.

## December 1 follow-up on the team preview

Build 6 passed a 20-turn replay of the housing, navigation, weather, market and newsroom questions and all 43 earlier reader-turn checks. The following checks used the published data services.

| Reader task | Observed result |
| --- | --- |
| Compare Potter, Randall and Lubbock rents. Sort highest first, then ask for the cheapest. | The page opened Potter County and focused its $1,022 median gross rent. The marker appeared on the housing figure. |
| Ask how much the Potter–Randall gap amounts to per year. Then compare rent relative to income. | The two monthly rents differed by $148, or $1,776 over 12 months. The separate rent-burden estimates were 36.5% in Potter and 31.5% in Randall. Fetch explained the 35% threshold and flagged overlapping margins of error. |
| Sort two three-place comparisons and open the second result. Return to the results. | Multnomah, Wake, Fresno, Orleans Parish, Anchorage Municipality and Maui each matched their own published amount, source and survey period. Both destinations received keyboard focus and **Back to my results** restored the sorted list. |
| Ask whether the 500-pound steer quote is per head or per hundred pounds. | Fetch kept the auction, weight class, report date and quote. It explained that one hundredweight is 100 pounds of live weight. |
| Open the source explanation on a 320 by 500 pixel screen. | The source heading became visible and received keyboard focus. Closing it returned focus to the answer. Source links and keyboard controls also passed at widths of 320, 390 and 800 pixels. |

The geography suite passed all 177 checks using controlled responses. It exercised every one of the 3,143 county editions and the 51 state-level editions. The hosted data checks above independently sampled real records. A separate saved-chat check caught a refresh losing the single-answer source panel. The regression test opens a saved GDP answer, requests an update and checks that its original source, county and year are still displayed.

Build 7 (88fa0cf) passed the same 63 hosted reader-turn checks. Reopening from the Ohio edition restored the sorted Texas comparison. Refreshing the saved Potter County source answer also restored its source panel and original measure. All 186 release checks passed in Chromium, Firefox and mobile WebKit with retries disabled.

## December 1 economic history checks

Build 7 answered a King County GDP question about 2019 and 2024 with only the 2019 value. Asking “What years do you have?” after a Potter County GDP answer opened a news search. On build 8, the same questions returned both observations, their change, and the years available for the selected county series. A request for 1980 and 2024 identified the missing 1980 observation and showed the published 2024 figure.

The following build 8 results were checked against separate reads of the County Post economic API. The checks compared the displayed values and change, original series link and all selectable years. Dollar figures below use Fetch’s display precision. It calculates the changes before rounding.

| County and measure | 2020 | 2024 | Change |
| --- | ---: | ---: | ---: |
| Potter, TX · GDP in current dollars | $9.1B | $11.4B | +25.27% |
| King, WA · Real GDP in chained 2017 dollars | $326.8B | $409.2B | +25.19% |
| Orleans Parish, LA · Per capita personal income | $56,005 | $71,513 | +$15,508 |
| Fresno, CA · Median household income | $61,401 | $74,244 | +$12,843 |
| Wake, NC · Unemployment rate | 6.3% | 3.2% | −3.1 percentage points |

At 320 by 500 pixels, a browser check resumed a saved Texas comparison from the Louisiana edition, refreshed its two real GDP figures and selected 2024 with the keyboard. Opening the year list moved focus to the selector. Choosing a year returned focus to the answer heading.

All 19 new economic reader turns and 63 existing reader turns passed on hosted build 8 (79f7c92). All 177 geography checks passed using controlled responses. The final cross-browser release run passed 191 of 192 checks on its first attempt. The mobile WebKit backup-and-restore case hit its 30-second deadline during the concurrent geography run and passed three consecutive isolated runs at the same timeout. Physical phone and human screen-reader acceptance remain open.

## December 1 multi-county trend checks

On build 8, asking for GDP in three Texas counties in 2020 and 2024 opened the measure picker. Asking which county grew faster after a latest-GDP comparison opened a news search. In a comparison that did return growth, asking for its sources showed the latest observations alone.

The follow-up checks used the two reported values for each place to calculate changes independently. They also checked each county's source link for each year. The table shows 2020 to 2023. GDP and income columns use percentage growth. Unemployment uses the change in percentage points.

| Measure | Places in display order | Change in the same order |
| --- | --- | --- |
| GDP in current dollars | Potter, Randall and Lubbock, TX | +20.25%, +31.45%, +25.82% |
| Real GDP | Orleans Parish, LA, Wake, NC, and Fresno, CA | +8.02%, +21.20%, +7.71% |
| Median household income | Orleans Parish, LA, Wake, NC, and Fresno, CA | +3.92%, +16.13%, +16.07% |
| Per capita personal income | Potter, TX, Wake, NC, and Fresno, CA | +13.31%, +23.52%, +10.48% |
| Unemployment rate | Potter, Randall and Lubbock, TX | −2.5, −1.5, −2.5 points |

For 2020 to 2024, switching from percentage growth to dollars changed the GDP leader from Randall (+39.27%) to Potter (+$2.3B). At 320 by 500 pixels, a saved chat resumed from the Louisiana edition retained the Texas counties, both years and the dollar ranking. Asking for sources returned both reporting years. Switching to unemployment retained the places and dates and showed percentage points.

Hosted team-preview build 9 (d021fea) passed the five comparisons above and all 93 reader turns, including 11 multi-county trend questions, 19 economic history questions and 63 existing usability and navigation checks. The development browser suite passed 114 checks. The release suite passed all 198 checks across Chromium, Firefox and mobile WebKit with retries disabled. All 177 geography checks passed with controlled responses across the 3,143 county and 51 state-level editions. Physical phone and human screen-reader acceptance remain open.

## December 1 ranked destinations and historical figures

In build 9, “Take me to the winner” after a three-county GDP comparison searched Winner, South Dakota. “Open the second result” stayed in the chat and asked for one reporting period. Both prompts used the national edition.

The new destination checks start in the Ohio edition at a 320-pixel viewport. The expected leaders and values come from separate reads of the economic records for Potter, Randall and Lubbock counties. Each opening checks the destination county, series, selected years, values, keyboard focus and highlight. **Back to my results** returns to the displayed comparison.

| Reader action | Expected result for 2020 to 2023 |
| --- | --- |
| Rank the three Texas counties by GDP growth, then open the second result | Lubbock opens with GDP of $15.1B and $19B. |
| Ask for the winner by percentage growth | Randall opens with $4.4B and $5.8B, an increase of 31.45%. |
| Switch to dollars and open the winning county, then ask for the fastest-growing one | Lubbock leads in dollars. Randall leads in percentage growth. |
| Ask for the smallest dollar increase and open the winner | Randall opens with the same two GDP observations. |
| Compare unemployment declines and open the winner | Potter and Lubbock tie. Choosing Lubbock opens its 5.9% and 3.4% observations. |
| Request an unavailable starting year, then open the winner | Fetch keeps the available figures in chat and explains why it cannot select a leader. |
| Compare Washington County in Oregon and Texas, then say “Open Washington County” | Fetch offers both places. “Open Washington County in Texas” opens the Texas observations. |

A delayed-record test switches between two county pages while the second county’s economic response is pending. It checks that the previous county’s values disappear and that the selected years receive focus and the highlight when the correct record arrives. A separate browser check reloads a single-year link, confirms the historical value is still visible and checks the ordinary page without reporting-year parameters.

Hosted preview build 10 (913f934) passed the 14-turn ranked navigation session and the previous 93 reader turns. The same-name county, single-year bookmark and saved-chat destination checks also passed. Reopening a saved Ohio chat from Louisiana focused the original Potter County GDP observations of $9.1B in 2020 and $11.4B in 2024. The final release run passed all 204 tests across Chromium, Firefox and mobile WebKit with retries disabled. All 177 geography checks passed using controlled responses across 3,143 county and 51 state-level editions. Physical phone and human screen-reader acceptance remain open.

## December 1 short replies to county choices

On team-preview build 10, the Ohio edition correctly compared Washington County, Oregon and Washington County, Texas in 2020 and 2023. After “Open Washington County,” the reply “Texas” opened the state front page. “The second one” started a news search. A fully qualified county command worked.

The reader checks below use a 320-pixel viewport. Each successful economic destination is checked against the county’s own API response for both years. The checks also verify the county URL, selected measure, keyboard focus and return to the original comparison.

| County choices | Reader replies or actions | Expected destination |
| --- | --- | --- |
| Washington County in Oregon and Texas | “Texas,” “TX please,” “the second one” | Washington County, TX. GDP was $1.9B in 2020 and $3.1B in 2023. |
| Same two Washington counties | “The one in Oregon” | Washington County, OR. GDP was $50.3B and $60.6B. |
| Orange County in California and Florida | “Option 2” | Orange County, FL. GDP was $101.2B and $151.1B. |
| Same two Orange counties | Try Alaska, try option 3, then activate the first button by keyboard | Both invalid answers keep the choices open. The button opens California’s $268.8B and $333.1B observations. |
| Jefferson County in Kentucky and Alabama | “The Alabama one” and “1st” in separate chats | The Alabama reply opens $48.6B and $62.9B. The first choice opens Kentucky’s $59.8B and $76.2B. |
| Saved Washington County choice | Reopen from Louisiana and reply “TX” | Both original Texas GDP observations receive focus. |
| New question during a choice | Ask for Potter County, Texas weather | The weather answer opens in chat and the county choices disappear. |

A controlled tie test gives the second and third comparison results the same GDP growth rate. The two offered buttons are numbered 1 and 2. “The second one” opens the third county in the original comparison. Asking for sources instead dismisses the choices and keeps both years.

Hosted preview build 11 (64b569d) passed all ten reader scenarios above and the previous 107 reader turns. At widths of 320, 390 and 800 pixels, both choice buttons fit the viewport and measured 44 pixels high. Tab moved focus from the first to the second choice. Enter opened the selected county and focused the requested GDP observations. The release suite passed all 210 checks across Chromium, Firefox and mobile WebKit with retries disabled. All 177 geography checks passed using controlled responses across 3,143 county editions and 51 state-level editions.

One earlier development run timed out waiting for Fetch to reopen on the national edition after a county desk visit. The complete development rerun passed all 118 checks, and that same visit test passed on all three release browsers. Physical phone and human screen-reader acceptance remain open.

## December 1 navigation from saved comparisons

On build 11, a reader could reopen a three-county Texas GDP comparison from Louisiana and see its saved figures. Asking for the second result, the last result, the winner, the fastest-growing county or Potter County by name left the reader in Louisiana. The commands were searching the live comparison table while the saved transcript was on screen.

The new checks save the 2020–2023 comparison in Ohio, close that tab, resume the chat from Louisiana and follow each command as the first message after reopening. The saved growth order is Randall, Lubbock and Potter. The attempts check the destination county, measure, both reporting years, keyboard focus and the return to the comparison.

| Reader task | Expected result |
| --- | --- |
| Open the second or last saved result | Lubbock opens for second and Potter opens for last. |
| Open the winner or fastest-growing county | Both open Randall in the percentage-growth comparison. |
| Open Potter by name | Its economic page focuses the selected GDP observations. |
| Restore a 2020–2024 dollar-growth comparison in a fresh browser profile | The winner opens Potter ($9.1B to $11.4B). The fastest-growing county opens Randall ($4.4B to $6.1B). Both years are checked against separate reads of the county API. |
| Restore an older backup without ranking information | The last result still opens Randall. Asking for the winner explains the missing historical ranking. Choosing **Use updated ranking** opens Potter using the refreshed figures. |

A controlled test changes Potter’s published GDP after saving a comparison where Randall and Lubbock tied. Reopening the saved winner still offers Randall and Lubbock. Selecting Lubbock and reopening the chat a second time preserves the original list order for the next navigation request.

Team preview build 12 (`693c8fb`) passed the five saved-result commands, four backup scenarios and two housing journeys. “Take me to the cheapest one” opened Potter County’s $1,022 rent figure. “Open Oklahoma” from a mixed state-and-county comparison opened the state edition. Ten previous county-choice scenarios and 107 previous reader turns also passed on the hosted preview.

The development suite passed all 120 checks. The release suite passed all 216 checks across Chromium, Firefox and mobile WebKit. The geography suite passed all 177 checks using controlled responses across 3,143 county and 51 state-level editions. Hands-on testing with a physical phone and a screen-reader user remains open.

## December 1 nationwide comparison checks

The build 12 parser missed places in 75 of 9,381 generated three-place and two-place GDP questions. The questions covered every published county, explicit cross-state qualifiers and shared jurisdiction words. Some Alaska groups were exercised in more than one form. All 9,381 returned the intended measure and ordered county identifiers after the fixes.

| Reader wording | Expected behavior |
| --- | --- |
| Compare GDP for Dallas, DeKalb and Elmore counties in Alabama | Return three county rows. The ending of “Elmore” used to trigger the question about which state had more counties. |
| Compare GDP for Curry, De Baca and Doña Ana counties in New Mexico | Return all three counties. “De” belongs to De Baca, just as “La” belongs to La Paz in Arizona. |
| Compare GDP for Fairfax City, Fairfax and Richmond counties in Virginia | Keep the independent city and the two counties as three separate results. |
| Compare violent crime rates for Acadia, Allen and Ascension parishes in Louisiana | Open the three parish crime records. Check that the city comparison handler does not intercept the question. |
| Compare GDP for Northwest Arctic, Petersburg and Sitka boroughs in Alaska | Resolve each borough, including Sitka City and Borough. |

On team preview build 13, a live GDP comparison for every state and D.C. verified 150 figures against the county API, including each reporting year, source link and county destination. Kalawao County, Hawaii, and Roanoke County, Virginia, had no GDP series in their API responses. Fetch showed that gap for each county.

The hosted national geography check asked 1,063 within-state and 1,064 cross-state crime comparisons from the 51 state editions. It read 6,381 answer rows covering all 3,143 county editions. For all 3,107 counties with a violent crime record it verified the published rate, population denominator, reporting year and link to the measure. For the other 36 it verified the explicit missing figure and link to the county’s Public Safety desk. This check uses the records shipped with the site and deliberately disables the remote Atlas. It also checked every state and D.C. in three-state population questions against the 2023 Census snapshot and edition links.

The merged candidate passed all 228 geography checks and all 219 release checks across Chromium, Firefox and mobile WebKit, with retries disabled. The broader development run passed 248 of 253 on its first attempt. Two Fetch tests, two advertiser tests and a video-size check passed on a separate serial rerun. The video check had measured a 200-pixel frame as 199.999985 pixels. The hosted comparison checks passed on the first run.

## December 1 regional county boundaries

On preview build 13 the Texas Panhandle question returned news, South Texas opened the place picker, New England offered towns in Georgia and North Dakota, and a Seattle metro question searched the national feed. Team preview build 14 (`2ac80ce`) answers each with a sourced county directory.

On the hosted build, 925 metro and micro area questions matched the July 2023 OMB directory, with 1,835 county edition memberships and the nine Connecticut planning regions accounted for separately. A second reader kept the same chat open through 250 consecutive area questions. Both readers got the expected county lists. The catalog audit verified nationwide Census coverage for all 3,143 county editions, all 254 counties in the 12 Comptroller regions and all 62 counties in New York's economic regions.

A live 2023 GDP question returned all 26 Texas Panhandle rows. Each was checked against its county API series. Potter County led at $10.9 billion and Armstrong County had the smallest figure at $79.4 million. Fetch showed all four Rio Grande Valley counties inside South Texas, narrowed Appalachia to Maryland’s three counties and opened the Potter weather desk from a regional question. It offered published Texas alternatives for an unmapped regional name.

The merged preview candidate passed all 228 cross-browser release checks and all 228 nationwide geography checks with retries disabled. One development test for visit history passed on an isolated rerun. A separate initial hosted sweep was stopped after the bounded browser run verified all 925 areas.

## December 2 question and answer review

Two Chromium runs asked 21 questions across 15 fresh conversations on hosted preview build 14 from the Ohio edition. Follow-up turns stayed in their original conversation. These probes checked what the reader saw. They did not independently validate provider values or measure a general success rate.

| Reader task | Observed answer | Pass condition for a retest |
| --- | --- | --- |
| Compare 2023 GDP for Potter and Randall counties in the Texas Panhandle | Ranked all 26 counties, including Armstrong as the lowest. Explicitly naming both Texas counties without the region returned just the two requested figures. | Return the two named county records, source and year. |
| Rank Potter, Randall or Lubbock counties in the Texas Panhandle | Ranked the same 26 counties and omitted Lubbock. | Identify that Lubbock falls outside this definition. Offer the named three or the named two inside the boundary. |
| List the Texas Panhandle, then compare Potter and Randall for 2023 | Returned Randall and asked which state Potter was in. | Resolve both names inside the selected region. |
| List the Seattle metro area, then say “Just King and Pierce counties, please” | Searched the Ohio edition’s feeds. | Keep the two Washington counties selected for the next question. |
| Ask which regions Washington County belongs to, then say “The one in Oregon” | Switched to an Oregon edition search. The complete question with Oregon in the first turn returned five region names. | Return the same regions for either phrasing. |
| Ask for combined 2023 GDP after listing Rio Grande Valley counties, or explicitly name the four Texas counties | Both forms produced four county figures and a highest/lowest summary. | Give a sourced total from compatible, complete observations or explain why one is unavailable. |
| Compare median rent in South Texas and the Texas Panhandle | Displayed boundary overlap and no rent figures. | Show comparable published regional medians if available, or explain the limit and offer county rents. |
| After comparing Potter and Randall GDP, ask “How much higher is that in percent?” | Suggested Nez Perce County, Idaho. | Retain the two GDP records and year, calculate from unrounded values, and name the county used as the percentage baseline. |
| Ask what caused the 2023 GDP difference | Gave the dollar gap. | Distinguish the measured difference from a documented explanation and identify what evidence is available. |

Two controls exercised existing safeguards. A 2035 Potter GDP query identified the missing observation and listed published years. A request for GDP per person identified the missing series and offered total GDP for the same two counties.

The follow-up implementation retains the counties a reader names within a region, flags a named county outside the definition and offers to narrow the comparison. A misspelling can be corrected before Fetch ranks the places. Choosing the state for an ambiguous county resumes its region lookup. A percentage follow-up uses the two comparable observations and identifies the baseline for “higher” or “lower”. For two-region rent questions, Fetch explains the limits of county medians and offers the county records. Combined regional GDP and explanations of what caused a difference remain open.

Team staging build 16 (`6fef432`) returned just Potter and Randall when both were named inside the Texas Panhandle. The browser captured the underlying 2023 GDP records of $10,922,241,000 and $5,774,015,000 and independently verified the displayed 89.16% difference using Randall as the baseline. Adding Lubbock returned all three records and identified the boundary conflict from the national edition, Oregon, and Cumberland County, Maine. A saved Washington County clarification reopened on a different edition and accepted “The one in Oregon.”

The merged candidate passed all 234 release checks in desktop Chromium, desktop Firefox and mobile WebKit, and all 228 nationwide geography checks using controlled responses. A separate directory check tested a named pair for each of the 387 multi-county regional definitions. Additional percentage probes exercised ties, a zero baseline, missing data and incompatible years.

## Combined regional GDP on team staging

Build 17 (`591a97d`) calculated the Rio Grande Valley’s 2023 GDP from Cameron ($16,033,524,000), Hidalgo ($29,894,992,000), Starr ($1,581,475,000) and Willacy ($707,208,000). The browser independently summed the four economic API observations and checked the displayed $48,217,199,000. Asking by region, following its county directory and explicitly naming all four counties produced the same total. A 1901 request identified the missing observations.

Hosted checks also covered a single-county Oklahoma area, Connecticut’s incomplete boundary match, an Appalachia query large enough to require confirmation, and adding two Texas counties’ figures before reopening the saved comparison for another year. Controlled cases covered a zero total, incompatible years, an unknown county, a mismatched series identifier, and chained-dollar GDP. The regional catalog audit and all 51 state-edition comparison tests passed. The release suite passed 239 of 240 checks on the first run. The mobile WebKit saved-ranking check timed out waiting for the tie choices in a reopened chat and passed four consecutive isolated runs. The first-run timeout remains unexplained.
