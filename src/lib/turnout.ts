type TurnoutEntry = {
  registeredVoters: number;
  ballotsCast: number;
};

type TurnoutElection = {
  id: string;
  year: number;
  electionLabel: string;
  electionType: string;
  updatedAt: string;
  source?: {
    name?: string;
    url?: string;
  };
  byFips: Record<string, TurnoutEntry>;
};

type TurnoutDataset = {
  schemaVersion: number;
  generatedAt: string;
  elections: TurnoutElection[];
};

const turnoutUrl = import.meta.env.VITE_TURNOUT_DATA_URL?.trim() || "/data/turnout/latest.json";
const turnoutCacheKey = "the-county-post.turnout.latest";
const stateUrls = import.meta.env.TURNOUT_STATE_URLS as Record<string, string>;
const requests = new Map<string, Promise<TurnoutDataset>>();

function isValidEntry(entry: unknown): entry is TurnoutEntry {
  if (!entry || typeof entry !== "object") return false;
  const candidate = entry as Partial<TurnoutEntry>;
  return (
    typeof candidate.registeredVoters === "number" &&
    Number.isFinite(candidate.registeredVoters) &&
    candidate.registeredVoters > 0 &&
    typeof candidate.ballotsCast === "number" &&
    Number.isFinite(candidate.ballotsCast) &&
    candidate.ballotsCast >= 0
  );
}

function isValidDataset(dataset: unknown): dataset is TurnoutDataset {
  if (!dataset || typeof dataset !== "object") return false;
  const candidate = dataset as Partial<TurnoutDataset>;
  if (typeof candidate.schemaVersion !== "number" || typeof candidate.generatedAt !== "string" || !Array.isArray(candidate.elections)) {
    return false;
  }

  return candidate.elections.every((election) => {
    if (!election || typeof election !== "object") return false;
    const candidateElection = election as Partial<TurnoutElection>;
    if (
      typeof candidateElection.id === "string" &&
      typeof candidateElection.year === "number" &&
      typeof candidateElection.electionLabel === "string" &&
      typeof candidateElection.electionType === "string" &&
      typeof candidateElection.updatedAt === "string" &&
      candidateElection.byFips
    ) {
      return Object.values(candidateElection.byFips).every(isValidEntry);
    }
    return false;
  });
}

function readCachedDataset(key: string): TurnoutDataset | null {
  try {
    const raw = window.localStorage.getItem(key);
    const dataset: unknown = raw && JSON.parse(raw);
    return isValidDataset(dataset) ? dataset : null;
  } catch {
    return null;
  }
}

function fetchDataset(url: string, key: string): Promise<TurnoutDataset> {
  const previous = requests.get(url);
  if (previous) return previous;
  const pending = fetch(url, { cache: url === turnoutUrl ? "no-cache" : "default" })
    .then(async response => {
      if (!response.ok) throw new Error(`Turnout fetch failed: ${response.status}`);
      const dataset: unknown = await response.json();
      if (!isValidDataset(dataset)) throw new Error("Turnout payload schema mismatch.");
      try {
        window.localStorage.setItem(key, JSON.stringify(dataset));
      } catch {
        // Storage can be disabled or full; the downloaded data is still usable.
      }
      return dataset;
    })
    .catch(error => {
      requests.delete(url);
      throw error;
    });
  requests.set(url, pending);
  return pending;
}

async function loadTurnoutDataset(state?: string): Promise<TurnoutDataset> {
  const key = `${turnoutCacheKey}.${state && stateUrls[state] ? state : "empty"}`;
  const useSlice = state && turnoutUrl === "/data/turnout/latest.json";
  if (useSlice) {
    try {
      return await fetchDataset(stateUrls[state] ?? stateUrls.empty, key);
    } catch {
      // Older bundles can outlive their versioned assets during a release.
    }
  }
  try {
    return await fetchDataset(turnoutUrl, turnoutCacheKey);
  } catch (error) {
    const cached = (useSlice && readCachedDataset(key)) || readCachedDataset(turnoutCacheKey);
    if (cached) return cached;
    throw error;
  }
}

export type CountyTurnoutSummary = {
  electionId: string;
  year: number;
  registeredVoters: number;
  ballotsCast: number;
  turnoutPct: number;
  electionLabel: string;
};

export async function getCountyTurnoutHistoryByFips(fips: string): Promise<CountyTurnoutSummary[]> {
  const dataset = await loadTurnoutDataset(fips.slice(0, 2));
  return dataset.elections
    .flatMap((election) => {
      const entry = election.byFips[fips];
      if (!entry || entry.registeredVoters <= 0) return [];
      return [{
        electionId: election.id,
        year: election.year,
        registeredVoters: entry.registeredVoters,
        ballotsCast: entry.ballotsCast,
        turnoutPct: Math.min(100, (entry.ballotsCast / entry.registeredVoters) * 100),
        electionLabel: election.electionLabel,
      }];
    })
    .sort((a, b) => b.year - a.year);
}
