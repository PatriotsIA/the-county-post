import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

function read(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

const source = read("dist/data/turnout/latest.json");
const states = new Set(source.elections.flatMap(e => Object.keys(e.byFips).map(fips => fips.slice(0, 2))));
const slices = readdirSync("dist/data/turnout/states");
assert.equal(slices.length, states.size + 1);
for (const file of slices) {
  const state = file.split("-")[0];
  assert.ok(state === "empty" || states.delete(state));
  const elections = source.elections.map(e => ({
    ...e, byFips: Object.fromEntries(Object.entries(e.byFips).filter(([fips]) => fips.startsWith(state))),
  }));
  assert.deepEqual(read(`dist/data/turnout/states/${file}`), { ...source, elections });
}
assert.equal(states.size, 0);
console.log(`Verified ${slices.length} turnout files against the national source.`);

const atlas = read("dist/data/counties-albers-10m.json");
const mapFiles = readdirSync("dist/data/maps/states");
assert.equal(mapFiles.length, atlas.objects.states.geometries.length + 1);
function expand(geometry, topology) {
  function coordinates(value) {
    if (Array.isArray(value)) return value.map(coordinates);
    const arc = topology.arcs[value < 0 ? ~value : value];
    assert.ok(arc);
    return [value < 0, arc];
  }
  return { ...geometry, arcs: coordinates(geometry.arcs) };
}
for (const state of atlas.objects.states.geometries) {
  const prefix = String(state.id).padStart(2, "0");
  const file = mapFiles.find(name => name.startsWith(prefix + "-"));
  assert.ok(file);
  const shard = read(`dist/data/maps/states/${file}`);
  assert.deepEqual(shard.transform, atlas.transform);
  const counties = atlas.objects.counties.geometries.filter(g => String(g.id).padStart(5, "0").startsWith(prefix));
  for (const [name, expected] of [["counties", counties], ["states", [state]]]) {
    assert.deepEqual(shard.objects[name].geometries.map(g => expand(g, shard)), expected.map(g => expand(g, atlas)));
  }
}
const nationalFile = mapFiles.find(name => name.startsWith("national-"));
assert.ok(nationalFile);
const national = read(`dist/data/maps/states/${nationalFile}`);
assert.deepEqual(national.transform, atlas.transform);
assert.deepEqual(national.objects.counties.geometries, []);
for (const key of ["states", "nation"]) {
  assert.deepEqual(national.objects[key].geometries.map(g => expand(g, national)),
    atlas.objects[key].geometries.map(g => expand(g, atlas)));
}
console.log(`Verified state and national geometry, order and arc direction in all ${mapFiles.length} map files.`);
