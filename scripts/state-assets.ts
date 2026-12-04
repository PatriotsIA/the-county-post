import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

type Election = { byFips: Record<string, unknown> };
type Turnout = { elections: Election[] };

function turnoutSlices(): Record<string, Turnout> {
  const dataset: Turnout = JSON.parse(readFileSync("public/data/turnout/latest.json", "utf8"));
  const empty = () => ({
    ...dataset,
    elections: dataset.elections.map(election => ({ ...election, byFips: {} as Record<string, unknown> })),
  });
  const states: Record<string, Turnout> = { empty: empty() };
  dataset.elections.forEach((election, index) => {
    for (const [fips, entry] of Object.entries(election.byFips)) {
      if (!/^\d{5}$/.test(fips)) throw new Error(`Invalid turnout county FIPS: ${fips}`);
      const state = states[fips.slice(0, 2)] ??= empty();
      state.elections[index].byFips[fips] = entry;
    }
  });
  return states;
}

type Geometry = { id: string; arcs: number[][] | number[][][] };
type Atlas = {
  transform: unknown;
  arcs: number[][][];
  objects: Record<"counties" | "states" | "nation", { geometries: Geometry[] }>;
};

function sliceMap(atlas: Atlas, counties: Geometry[], states: Geometry[], nation?: Geometry[]) {
  const arcs: number[][][] = [];
  const indices = new Map<number, number>();
  function remap(value: number | NestedArcs): number | NestedArcs {
    if (Array.isArray(value)) return value.map(remap);
    const index = value < 0 ? ~value : value;
    let local = indices.get(index);
    if (local === undefined) {
      if (!atlas.arcs[index]) throw new Error(`Missing arc ${index}`);
      local = arcs.push(atlas.arcs[index]) - 1;
      indices.set(index, local);
    }
    return value < 0 ? ~local : local;
  }
  const collection = (geometries: Geometry[]) => ({
    type: "GeometryCollection",
    geometries: geometries.map(g => ({ ...g, arcs: remap(g.arcs) })),
  });
  return {
    type: "Topology", transform: atlas.transform, arcs,
    objects: {
      counties: collection(counties),
      states: collection(states),
      ...(nation && { nation: collection(nation) }),
    },
  };
}

function mapSlices(): Record<string, unknown> {
  const atlas: Atlas = JSON.parse(readFileSync("public/data/counties-albers-10m.json", "utf8"));
  const maps: Record<string, unknown> = {
    national: sliceMap(atlas, [], atlas.objects.states.geometries, atlas.objects.nation.geometries),
  };
  for (const state of atlas.objects.states.geometries) {
    const prefix = String(state.id).padStart(2, "0");
    const counties = atlas.objects.counties.geometries.filter(g => String(g.id).padStart(5, "0").startsWith(prefix));
    maps[prefix] = sliceMap(atlas, counties, [state]);
  }
  return maps;
}

type NestedArcs = Array<number | NestedArcs>;

export function stateAssets(): Plugin {
  const files = new Map<string, string>();
  function urls(group: string, slices: Record<string, unknown>) {
    const entries = Object.entries(slices).map(([state, slice]) => {
      const body = JSON.stringify(slice);
      const hash = createHash("sha256").update(body).digest("hex").slice(0, 16);
      const url = `/data/${group}/${state}-${hash}.json`;
      files.set(url, body);
      return [state, url];
    });
    return JSON.stringify(Object.fromEntries(entries));
  }
  return {
    name: "state-assets",
    config: () => ({
      define: {
        "import.meta.env.TURNOUT_STATE_URLS": urls("turnout/states", turnoutSlices()),
        "import.meta.env.COUNTY_MAP_URLS": urls("maps/states", mapSlices()),
      },
    }),
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const body = files.get(req.url?.split("?")[0] ?? "");
        if (body === undefined) return next();
        res.setHeader("Content-Type", "application/json");
        res.end(body);
      });
    },
    generateBundle() {
      for (const [url, source] of files) {
        this.emitFile({ type: "asset", fileName: url.slice(1), source });
      }
    },
  };
}
