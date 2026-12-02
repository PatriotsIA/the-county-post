import { counties, type CountySite } from "../data/counties";
import { states, type StateSite } from "../data/states";
import definitions from "../data/fetch-named-region-counties.json";
import metroAreas from "../data/fetch-metro-areas.json";

export type FetchRegion = {
  id: string; name: string; source: string; url: string; counties: CountySite[]; missing?: string[]; note?: string; wholeStates?: boolean; statisticFips?: string[];
};
const normalize = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, " ").trim();
const byFips = new Map(counties.map(c => [c.fips, c]));
export const fetchRegions = new Map<string, FetchRegion>();
const names = new Map<string, FetchRegion[]>();
let longest = 0;
function register(region: FetchRegion, aliases: string[]) {
  fetchRegions.set(region.id, region);
  for (const alias of new Set(aliases.map(normalize))) {
    longest = Math.max(longest, alias.split(" ").length);
    const existing = names.get(alias) || [];
    existing.push(region);
    names.set(alias, existing);
  }
}
const byIds = (ids: string[]) => ids.flatMap(id => byFips.get(id) || []);
const census = "https://www.census.gov/programs-surveys/popest/guidance-geographies/terms-and-definitions.html";
const divisions: [string, string, string][] = [
  ["Northeast", "New England", "CT ME MA NH RI VT"], ["Northeast", "Middle Atlantic", "NJ NY PA"],
  ["Midwest", "East North Central", "IL IN MI OH WI"], ["Midwest", "West North Central", "IA KS MN MO NE ND SD"],
  ["South", "South Atlantic", "DE DC FL GA MD NC SC VA WV"], ["South", "East South Central", "AL KY MS TN"],
  ["South", "West South Central", "AR LA OK TX"], ["West", "Mountain", "AZ CO ID MT NV NM UT WY"],
  ["West", "Pacific", "AK CA HI OR WA"],
];
function censusRegion(name: string, kind: string, abbreviations: string) {
  const members = counties.filter(c => abbreviations.split(" ").includes(c.state.abbr));
  const aliases = [name + " " + kind, "the " + name, name + " states", name + " census " + kind];
  aliases.push(name);
  if (name === "Middle Atlantic") aliases.push("Mid Atlantic", "Midatlantic");
  register({id: "census-" + normalize(name).replaceAll(" ", "-"), name, counties: members, wholeStates: true, source: "U.S. Census Bureau · " + kind, url: census}, aliases);
}
for (const [, name, abbr] of divisions) censusRegion(name, "division", abbr);
for (const parent of new Set(divisions.map(row => row[0])))
  censusRegion(parent, "region", divisions.filter(row => row[0] === parent).map(row => row[2]).join(" "));

// New England has identical membership in the Census and BEA classifications.
for (const [name, abbr] of [
  ["Great Lakes", "IL IN MI OH WI"], ["Mideast", "DE DC MD NJ NY PA"], ["Plains", "IA KS MN MO NE ND SD"],
  ["Southeast", "AL AR FL GA KY LA MS NC SC TN VA WV"], ["Southwest", "AZ NM OK TX"],
  ["Rocky Mountain", "CO ID MT UT WY"], ["Far West", "AK CA HI NV OR WA"],
]) {
  const codes = abbr.split(" ");
  const aliases = [name + " region", "the " + name, name + " states"];
  if (name !== "Plains") aliases.push(name);
  register({id: "bea-" + normalize(name).replaceAll(" ", "-"), name, wholeStates: true, counties: counties.filter(c => codes.includes(c.state.abbr)),
    source: "U.S. Bureau of Economic Analysis · economic region", url: "https://www.bea.gov/news/stgdppi-release-additional-information",
    note: "This economic region includes all county editions in " + states.filter(s => codes.includes(s.abbr)).map(s => s.name).join(", ") + "."}, aliases);
}

for (const [slug, definition] of Object.entries(definitions.texas)) {
  const name = definition.label.includes("Texas") ? definition.label : "Texas " + definition.label;
  const aliases = [name, definition.label.replace(/ Texas$/, "") + " Texas"];
  if (slug === "south") aliases.push("southern Texas");
  register({id: "tx-" + slug, name, counties: byIds(definition.members), source: "Texas Comptroller · 2024 economic region",
    url: "https://comptroller.texas.gov/economy/economic-data/regions/2024/" + slug + ".php"}, aliases);
}
function localRegion(id: string, name: string, state: string, members: string, source: string, url: string, aliases: string[]) {
  const wanted = members.split("|");
  register({id, name, source, url, counties: counties.filter(c => c.state.abbr === state && wanted.includes(c.name))}, [name, ...aliases]);
}
localRegion("tx-panhandle", "Texas Panhandle", "TX", "Armstrong|Briscoe|Carson|Castro|Childress|Collingsworth|Dallam|Deaf Smith|Donley|Gray|Hall|Hansford|Hartley|Hemphill|Hutchinson|Lipscomb|Moore|Ochiltree|Oldham|Parmer|Potter|Randall|Roberts|Sherman|Swisher|Wheeler",
  "Panhandle Regional Planning Commission", "https://theprpc.org/Directory/default.html", ["the Panhandle", "Panhandle region", "Panhandle of Texas"]);
localRegion("ok-panhandle", "Oklahoma Panhandle", "OK", "Beaver|Cimarron|Texas",
  "Oklahoma Historical Society", "https://www.okhistory.org/publications/enc/entry?entry=TE021", ["the Panhandle", "Panhandle region", "Panhandle of Oklahoma"]);
localRegion("fl-panhandle", "Florida Panhandle", "FL", "Bay|Calhoun|Escambia|Franklin|Gadsden|Gulf|Holmes|Jackson|Jefferson|Leon|Liberty|Okaloosa|Santa Rosa|Wakulla|Walton|Washington",
  "University of Florida IFAS · Northwest Extension District", "https://blogs.ifas.ufl.edu/news/2023/09/05/dillard-named-interim-uf-ifas-northwest-extension-district-director/", ["the Panhandle", "Panhandle region", "Panhandle of Florida"]);
localRegion("id-panhandle", "Idaho Panhandle", "ID", "Benewah|Bonner|Boundary|Kootenai|Shoshone",
  "Panhandle Health District · service area", "https://panhandlehealthdistrict.org/", ["the Panhandle", "Panhandle region", "Panhandle of Idaho"]);
localRegion("tx-valley", "Rio Grande Valley", "TX", "Cameron|Hidalgo|Starr|Willacy",
  "Rio Grande Valley Metropolitan Planning Organization", "https://www.rgvmpo.org/home/showpublisheddocument/710/637985956078900000", ["Lower Rio Grande Valley", "RGV"]);
localRegion("ca-bay", "San Francisco Bay Area", "CA", "Alameda|Contra Costa|Marin|Napa|San Francisco|San Mateo|Santa Clara|Solano|Sonoma",
  "Metropolitan Transportation Commission", "https://mtc.ca.gov/about-mtc/what-mtc", ["SF Bay Area", "the Bay Area"]);
localRegion("ca-scag", "Southern California (SCAG planning area)", "CA", "Imperial|Los Angeles|Orange|Riverside|San Bernardino|Ventura",
  "Southern California Association of Governments · six-county planning area", "https://scag.ca.gov/sites/default/files/2026-02/26-426-STNBLT-0060-Regional-Resilience-Toolkit-Feb-2026-Final.pdf#page=12", ["Southern California", "SoCal", "SCAG region"]);
register({id: "pacific-northwest", name: "Pacific Northwest", wholeStates: true, counties: counties.filter(c => ["ID", "OR", "WA"].includes(c.state.abbr)),
  source: "U.S. EPA · Pacific Northwest stream assessment region", url: "https://www.epa.gov/system/files/documents/2025-01/method-development_pacific-northwest.pdf",
  note: "This definition uses the state boundaries of Idaho, Oregon and Washington."}, ["Pacific Northwest", "PNW"]);
for (const [name, members] of [
  ["Western New York", "Allegany|Cattaraugus|Chautauqua|Erie|Niagara"],
  ["Finger Lakes", "Genesee|Livingston|Monroe|Ontario|Orleans|Seneca|Wayne|Wyoming|Yates"],
  ["Southern Tier", "Broome|Chemung|Chenango|Delaware|Schuyler|Steuben|Tioga|Tompkins"],
  ["Central New York", "Cayuga|Cortland|Madison|Onondaga|Oswego"],
  ["Mohawk Valley", "Fulton|Herkimer|Montgomery|Oneida|Otsego|Schoharie"],
  ["North Country", "Clinton|Essex|Franklin|Hamilton|Jefferson|Lewis|St. Lawrence"],
  ["Capital Region", "Albany|Columbia|Greene|Saratoga|Schenectady|Rensselaer|Warren|Washington"],
  ["Mid-Hudson", "Dutchess|Orange|Putnam|Rockland|Sullivan|Ulster|Westchester"],
  ["New York City", "Bronx|Kings|New York|Queens|Richmond"], ["Long Island", "Nassau|Suffolk"],
]) {
  // Keep the ordinary city and other states' capital regions available to the existing place finder.
  const qualified = ["New York City", "Capital Region", "North Country"].includes(name) ? name + " economic region" : name;
  localRegion("ny-" + normalize(name).replaceAll(" ", "-"), qualified, "NY", members,
    "New York Empire State Development · economic region", "https://www.esd.ny.gov/sites/default/files/media/document/Pre-Qualified-Legal-Counsel-RFQ-2025-FINAL.pdf#page=32",
    [name + " region", name + " New York", "New York " + name]);
}
register({id: "appalachia", name: "Appalachia", counties: byIds(definitions.appalachia), source: "Appalachian Regional Commission",
  url: "https://www.arc.gov/Appalachian-counties-served-by-arc/", note: "ARC counts 423 counties. This directory also lists the eight Virginia independent cities ARC groups with surrounding counties."}, ["Appalachia", "Appalachian region"]);

for (const [code, area] of Object.entries(metroAreas)) {
  const [title, abbr] = area.title.split(", ");
  const cities = title.split("-");
  const kind = area.micro ? "micropolitan" : "metropolitan";
  const variants = new Set([title, ...cities, ...(cities.length > 1 ? [cities.slice(0, 2).join(" ")] : [])]);
  const aliases: string[] = [];
  for (const name of variants) {
    for (const suffix of [kind + " statistical area", kind + " area", "metro area", "metro", ...(area.micro ? ["micro area"] : [])]) {
      aliases.push(name + " " + suffix);
      // State-qualified names distinguish metros with the same principal city.
      for (const key of abbr.split("-")) {
        const state = states.find(s => s.abbr === key);
        aliases.push(name + " " + key + " " + suffix, name + " " + (state?.name || key) + " " + suffix);
      }
    }
    aliases.push("greater " + name);
  }
  const missing = "planningRegions" in area ? area.planningRegions : undefined;
  register({id: "cbsa-" + code, name: area.title + " " + kind + " area", counties: byIds(area.members),
    source: "U.S. Census Bureau · July 2023 OMB delineation",
    url: "https://www.census.gov/geographies/reference-files/time-series/demo/metro-micro/delineation-files.html",
    statisticFips: area.members, missing}, [...aliases, area.title + " " + kind + " area"]);
}

export function regionsInState(state: StateSite) {
  return [...fetchRegions.values()].filter(r => r.counties.some(c => c.state === state) ||
    (state.abbr === "CT" && r.missing?.length)).map(r => r.id);
}

export function findFetchRegions(text: string) {
  if (/\bpanhandle legends\b/i.test(text) ||
      (/\b(?:university|college|school district)\b/i.test(text) && !/\b(?:metro|micro|metropolitan|micropolitan|greater)\b/i.test(text))) return;
  // A city followed by its postal state is an edition lookup, even if the city
  // shares a regional name (e.g. New England, ND or Appalachia, VA).
  const possibleCity = /\b(?:new england|appalachia|panhandle|west)\s*,\s*([a-z ]+)/i.exec(text);
  if (possibleCity && states.some(s => [s.abbr, s.name].some(name =>
    (possibleCity[1].trim().toLowerCase() + " ").startsWith(name.toLowerCase() + " ")))) return;
  const tokens = [...text.matchAll(/[\p{L}\p{M}\d]+/gu)];
  const words = tokens.map(token => normalize(token[0]));
  const spans: [number, number][] = [];
  const found = new Set<FetchRegion>();
  let terms = 0;
  let unambiguous = true;
  const remainder: string[] = [];
  for (let i = 0; i < words.length;) {
    // Give the full name after an article priority over a shorter Census region.
    if (words[i] === "the" && words.slice(i + 1, i + 1 + longest).some((_, k) => k > 0 && names.has(words.slice(i + 1, i + k + 2).join(" ")))) { i++; continue; }
    let end = Math.min(i + longest, words.length);
    while (end > i && !names.has(words.slice(i, end).join(" "))) end--;
    if (end === i) { remainder.push(words[i++]); continue; }
    const name = words.slice(i, end).join(" ");
    // A state after a national region can describe a different, substate
    // geography ("northeast Texas"). It needs its own published boundary.
    if (states.some(s => s.name.toLowerCase() === words.slice(end, end + s.name.split(" ").length).join(" ")) &&
        names.get(name)!.every(r => r.id.startsWith("census-") || r.id.startsWith("bea-"))) {
      remainder.push(words[i++]); continue;
    }
    const directional = /^(?:south|west|pacific|mountain|southeast|southwest)$/.test(name);
    if (directional && i > 0 && !["the", "in", "of", "for"].includes(words[i - 1])) { remainder.push(words[i++]); continue; }
    // “the South” by itself is regional. “the South Dakota edition” is not.
    if ((/^(?:(?:the )?(?:south|west|mountain|pacific|southeast|southwest|plains))$/.test(name) && words[end] && !/^(?:region|division|in|by|for|counties|and|or|has|have)$/.test(words[end]))
      || /^(?:county|parish|city)$/.test(words[end] || "")) { remainder.push(words[i++]); continue; }
    const mapped = names.get(name)!;
    let start = i;
    if (words[start - 1] === "the") start--;
    if (["in", "within", "across", "of"].includes(words[start - 1])) start--;
    spans.push([tokens[start].index, tokens[end - 1].index + tokens[end - 1][0].length]);
    terms++;
    if (mapped.length !== 1) unambiguous = false;
    for (const region of mapped) found.add(region);
    i = end;
  }
  if (!found.size) return;
  let choices = [...found];
  const tail = remainder.join(" ");
  // Preserve list commas, postal abbreviations and original county spellings.
  let comparisonText = text;
  for (const [start, end] of spans.reverse())
    comparisonText = comparisonText.slice(0, start) + " " + comparisonText.slice(end);
  comparisonText = comparisonText.replace(/^\s*[,;:]\s*|\s+([?!.])$/g, "$1").trim();
  const state = states.find(s => (" " + tail).endsWith(" in " + normalize(s.name)) || (" " + tail).endsWith(" in " + s.abbr.toLowerCase()));
  if (state && choices.length > 1) {
    const scoped = choices.filter(r => r.counties.some(c => c.state === state) || r.name.includes(", " + state.abbr + " "));
    if (scoped.length) return { choices: scoped, subject: tail, comparisonText, state: undefined, pair: false, namedList: false };
  }
  return { choices, subject: tail, comparisonText, state, namedList: unambiguous && choices.length > 1 && terms === choices.length, pair: terms === 2 && unambiguous && choices.length === 2 };
}

// Match the words left after removing the region name. Other subjects such as
// crime, rent, weather, and named comparison places keep their own handlers.
const overviewTopics = new Set(("stat stats statistics statistical data fact facts figure figures number numbers overview snapshot summary " +
  "profile information demographics population populations people residents latest current").split(" "));
const overviewPhrasing = new Set(("a an the its it this that and as at to of on in across from for about " +
  "what whats s is was are there how many much live living area region regional key quick basic general " +
  "some total overall whole entire important interesting main available just only year instead please tell give show can could you me i id like want see know get have with").split(" "));

export function regionOverviewRequest(text: string, mode: "overview" | "followup" | "comparison" = "overview") {
  const words = normalize(text.replace(/[’']/g, "")).split(" ").filter(Boolean);
  const years = words.filter(word => /^(?:19|20)\d{2}$/.test(word));
  const hasTopic = words.some(word => overviewTopics.has(word));
  const admitsGDP = mode !== "overview" || hasTopic;
  const supported = words.every(word => years.includes(word) || overviewTopics.has(word) || overviewPhrasing.has(word) ||
    (hasTopic && ["county", "counties", "all"].includes(word)) ||
    (admitsGDP && ["gdp", "gross", "domestic", "product", "combined"].includes(word)));
  return supported && years.length <= 1 && (mode !== "followup" || hasTopic || years.length > 0 || /\bgdp\b|gross domestic product/i.test(text));
}

export function regionMembershipRequest(text: string) {
  return /^(?:(?:(?:what|which|list|show)(?: me)?(?: the)? )?counties|county list)(?: (?:are|in|this|the|that|it|included|region|there|area|make|up|belong|to|those|these|please))*$/.test(text);
}
