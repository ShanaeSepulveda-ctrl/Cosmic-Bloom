/**
 * Gaia DR4 catalogue access.
 *
 * Preferred source: a first-party snapshot refreshed from the official ESA
 * Gaia Archive. A direct TAP query and a device-local copy remain as backups.
 */
const GAIA_TAP_SYNC = "https://gea.esac.esa.int/tap-server/tap/sync";
const CACHE_VERSION = 1;
const BASE_URL = import.meta.env?.BASE_URL ?? "/";
export const GAIA_DR4_CACHE_KEY = "cosmic-bloom-gaia-dr4-sample-v1";
export const GAIA_SNAPSHOT_URL = BASE_URL + "data/gaia-dr4-sample.json";

const ADQL = [
  "SELECT TOP 1800",
  "  source_id, ra, dec, pmra, pmdec, phot_g_mean_mag, bp_rp",
  "FROM gaiadr4.gaia_source",
  "WHERE",
  "  random_index < 100000",
  "  AND ra IS NOT NULL",
  "  AND dec IS NOT NULL",
  "  AND phot_g_mean_mag IS NOT NULL",
  "  AND phot_g_mean_mag < 14",
  "ORDER BY random_index"
].join("\n");

export const GAIA_DR4_METADATA = {
  release: "Gaia DR4",
  table: "gaiadr4.gaia_source",
  referenceEpoch: "J2017.5",
  archive: "European Space Agency Gaia Archive",
  tapEndpoint: GAIA_TAP_SYNC,
  snapshotUrl: GAIA_SNAPSHOT_URL,
  adql: ADQL,
  sampleDescription:
    "Up to 1,800 bright sources selected from Gaia DR4 random_index < 100,000. This is an illustrative sample, not a complete or statistically uniform sky census."
};

/**
 * ESA TAP FORMAT=json responses use { metadata: [...], data: [[...], ...] }.
 * Accept that native structure and an array-of-objects for test/legacy clients.
 */
export function parseGaiaTapPayload(payload) {
  if (Array.isArray(payload)) return payload;

  if (
    !payload ||
    !Array.isArray(payload.metadata) ||
    !Array.isArray(payload.data)
  ) {
    throw new Error("Gaia Archive returned an unexpected table format.");
  }

  const columnNames = payload.metadata.map((column) => column?.name);
  if (!columnNames.length || columnNames.some((name) => typeof name !== "string" || !name)) {
    throw new Error("Gaia Archive returned invalid column metadata.");
  }

  return payload.data
    .filter((row) => Array.isArray(row))
    .map((row) => Object.fromEntries(
      columnNames.map((name, index) => [name, row[index]])
    ));
}

export async function fetchGaiaSnapshot({ signal, fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== "function") {
    throw new Error("This browser does not provide the fetch API.");
  }

  const response = await fetchImpl(GAIA_SNAPSHOT_URL, {
    method: "GET",
    credentials: "same-origin",
    cache: "no-cache",
    signal
  });

  if (!response.ok) {
    throw new Error("The published Gaia snapshot returned HTTP " + response.status + ".");
  }

  const payload = await response.json();
  if (
    !payload ||
    payload.release !== "Gaia DR4" ||
    payload.table !== "gaiadr4.gaia_source" ||
    !Array.isArray(payload.stars)
  ) {
    throw new Error("The published Gaia snapshot has an unexpected data format.");
  }

  const stars = payload.stars.map(normalizeCachedRow).filter(Boolean).slice(0, 1800);
  if (!stars.length) {
    throw new Error("The published Gaia snapshot contains no usable catalogue rows.");
  }

  return {
    stars,
    retrievedAt: typeof payload.retrievedAt === "string" ? payload.retrievedAt : null
  };
}

export async function fetchGaiaDR4({ signal, fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== "function") {
    throw new Error("This browser does not provide the fetch API.");
  }

  const params = new URLSearchParams({
    REQUEST: "doQuery",
    LANG: "ADQL",
    FORMAT: "json",
    QUERY: ADQL
  });

  const response = await fetchImpl(GAIA_TAP_SYNC, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
    },
    body: params.toString(),
    mode: "cors",
    credentials: "omit",
    signal
  });

  if (!response.ok) {
    throw new Error("Gaia Archive returned HTTP " + response.status + ".");
  }

  const payload = await response.json();
  const stars = parseGaiaTapPayload(payload)
    .map(normalizeArchiveRow)
    .filter(Boolean);

  if (!stars.length) {
    throw new Error("Gaia Archive returned no usable catalogue rows.");
  }

  return stars.slice(0, 1800);
}

export async function loadGaiaDR4({ signal, fetchImpl, storage } = {}) {
  const cached = readCachedGaiaDR4({ storage });
  let snapshotError = null;

  try {
    const snapshot = await fetchGaiaSnapshot({ signal, fetchImpl });
    const cachedAt = snapshot.retrievedAt || new Date().toISOString();
    const cacheSaved = writeCachedGaiaDR4(snapshot.stars, { storage, cachedAt });

    return {
      stars: snapshot.stars,
      source: "snapshot",
      cachedAt,
      cacheSaved,
      error: null
    };
  } catch (error) {
    snapshotError = error;
  }

  try {
    const stars = await fetchGaiaDR4({ signal, fetchImpl });
    const cachedAt = new Date().toISOString();
    const cacheSaved = writeCachedGaiaDR4(stars, { storage, cachedAt });

    return { stars, source: "live", cachedAt, cacheSaved, error: null };
  } catch (error) {
    if (cached) {
      return {
        stars: cached.stars,
        source: "cache",
        cachedAt: cached.cachedAt,
        cacheSaved: true,
        error,
        snapshotError
      };
    }
    throw error;
  }
}

export function readCachedGaiaDR4({ storage } = {}) {
  const store = resolveStorage(storage);
  if (!store) return null;

  try {
    const cached = JSON.parse(store.getItem(GAIA_DR4_CACHE_KEY) || "null");
    if (
      cached?.version !== CACHE_VERSION ||
      cached?.release !== "Gaia DR4" ||
      !Array.isArray(cached.stars)
    ) {
      return null;
    }

    const stars = cached.stars.map(normalizeCachedRow).filter(Boolean).slice(0, 1800);
    if (!stars.length) return null;

    return {
      stars,
      cachedAt: typeof cached.cachedAt === "string" ? cached.cachedAt : null
    };
  } catch {
    return null;
  }
}

export function writeCachedGaiaDR4(stars, { storage, cachedAt = new Date().toISOString() } = {}) {
  const store = resolveStorage(storage);
  if (!store || !Array.isArray(stars) || !stars.length) return false;

  const safeStars = stars.map(normalizeCachedRow).filter(Boolean).slice(0, 1800);
  if (!safeStars.length) return false;

  try {
    store.setItem(
      GAIA_DR4_CACHE_KEY,
      JSON.stringify({
        version: CACHE_VERSION,
        release: "Gaia DR4",
        cachedAt,
        stars: safeStars
      })
    );
    return true;
  } catch {
    return false;
  }
}

function normalizeArchiveRow(row) {
  if (!row || typeof row !== "object") return null;

  const ra = finiteOrNull(row.ra);
  const dec = finiteOrNull(row.dec);
  if (ra === null || dec === null || ra < 0 || ra > 360 || dec < -90 || dec > 90) {
    return null;
  }

  return {
    sourceId: String(row.source_id ?? row.sourceId ?? ""),
    ra,
    dec,
    pmraMasYr: finiteOrNull(row.pmra ?? row.pmraMasYr),
    pmdecMasYr: finiteOrNull(row.pmdec ?? row.pmdecMasYr),
    gMagnitude: finiteOrNull(row.phot_g_mean_mag ?? row.gMagnitude),
    bpMinusRp: finiteOrNull(row.bp_rp ?? row.bpMinusRp)
  };
}

function normalizeCachedRow(row) {
  if (!row || typeof row !== "object") return null;

  const ra = finiteOrNull(row.ra);
  const dec = finiteOrNull(row.dec);
  if (ra === null || dec === null || ra < 0 || ra > 360 || dec < -90 || dec > 90) {
    return null;
  }

  return {
    sourceId: String(row.sourceId ?? ""),
    ra,
    dec,
    pmraMasYr: finiteOrNull(row.pmraMasYr),
    pmdecMasYr: finiteOrNull(row.pmdecMasYr),
    gMagnitude: finiteOrNull(row.gMagnitude),
    bpMinusRp: finiteOrNull(row.bpMinusRp)
  };
}

function finiteOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function resolveStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}
