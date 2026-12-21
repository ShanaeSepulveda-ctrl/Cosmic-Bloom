import test from "node:test";
import assert from "node:assert/strict";
import {
  fetchGaiaDR4,
  fetchGaiaSnapshot,
  loadGaiaDR4,
  readCachedGaiaDR4,
  writeCachedGaiaDR4,
  GAIA_DR4_CACHE_KEY,
  GAIA_DR4_METADATA
} from "../src/data/gaia.js";

const archiveRows = [
  {
    source_id: "1234567890123456789",
    ra: "12.5",
    dec: "-30.25",
    pmra: "4.2",
    pmdec: "-1.1",
    phot_g_mean_mag: "8.4",
    bp_rp: "0.72"
  },
  {
    source_id: "9876543210123456789",
    ra: "200.1",
    dec: "42.3",
    pmra: null,
    pmdec: null,
    phot_g_mean_mag: "11.2",
    bp_rp: null
  }
];

const snapshotPayload = {
  release: "Gaia DR4",
  table: "gaiadr4.gaia_source",
  referenceEpoch: "J2017.5",
  retrievedAt: "2026-12-21T12:00:00.000Z",
  stars: [
    {
      sourceId: "snapshot-star",
      ra: 12.5,
      dec: -30.25,
      pmraMasYr: 4.2,
      pmdecMasYr: -1.1,
      gMagnitude: 8.4,
      bpMinusRp: 0.72
    }
  ]
};

function makeStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    }
  };
}

test("queries a capped random subset without ordering the entire catalogue by magnitude", () => {
  assert.match(GAIA_DR4_METADATA.adql, /SELECT TOP 1800/i);
  assert.match(GAIA_DR4_METADATA.adql, /random_index\s*<\s*100000/i);
  assert.match(GAIA_DR4_METADATA.adql, /gaiadr4\.gaia_source/i);
  assert.match(GAIA_DR4_METADATA.adql, /phot_g_mean_mag\s*<\s*14/i);
  assert.match(GAIA_DR4_METADATA.adql, /ORDER\s+BY\s+random_index/i);
  assert.doesNotMatch(GAIA_DR4_METADATA.adql, /ORDER\s+BY\s+phot_g_mean_mag/i);
  assert.equal(GAIA_DR4_METADATA.referenceEpoch, "J2017.5");
});

test("loads a validated first-party Gaia snapshot and maps its sample", async () => {
  let requestedUrl = "";
  const result = await fetchGaiaSnapshot({
    fetchImpl: async (url, options) => {
      requestedUrl = url;
      assert.equal(options.method, "GET");
      assert.equal(options.credentials, "same-origin");
      return { ok: true, json: async () => snapshotPayload };
    }
  });

  assert.equal(requestedUrl, GAIA_DR4_METADATA.snapshotUrl);
  assert.equal(result.stars.length, 1);
  assert.equal(result.stars[0].sourceId, "snapshot-star");
  assert.equal(result.retrievedAt, "2026-12-21T12:00:00.000Z");
});

test("rejects a malformed or empty first-party Gaia snapshot", async () => {
  await assert.rejects(
    fetchGaiaSnapshot({
      fetchImpl: async () => ({ ok: true, json: async () => ({ release: "Gaia DR3" }) })
    }),
    /unexpected data format/
  );

  await assert.rejects(
    fetchGaiaSnapshot({
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ ...snapshotPayload, stars: [{ ra: null, dec: 20 }] })
      })
    }),
    /no usable catalogue rows/
  );
});

test("prefers the first-party snapshot and does not contact the external archive", async () => {
  let calls = 0;
  const storage = makeStorage();
  const result = await loadGaiaDR4({
    storage,
    fetchImpl: async () => {
      calls += 1;
      return { ok: true, json: async () => snapshotPayload };
    }
  });

  assert.equal(calls, 1);
  assert.equal(result.source, "snapshot");
  assert.equal(result.stars[0].sourceId, "snapshot-star");
  assert.equal(result.cachedAt, "2026-12-21T12:00:00.000Z");
  assert.equal(result.cacheSaved, true);
});

test("fetches and maps catalogue measurements from the ESA TAP response", async () => {
  let requestedUrl = "";
  let requestOptions;

  const stars = await fetchGaiaDR4({
    fetchImpl: async (url, options) => {
      requestedUrl = url;
      requestOptions = options;
      return { ok: true, json: async () => archiveRows };
    }
  });

  assert.equal(requestedUrl, "https://gea.esac.esa.int/tap-server/tap/sync");
  assert.equal(requestOptions.method, "POST");
  assert.equal(requestOptions.credentials, "omit");
  const query = new URLSearchParams(requestOptions.body).get("QUERY");
  assert.match(query, /random_index\s*<\s*100000/i);

  assert.equal(stars.length, 2);
  assert.equal(stars[0].sourceId, "1234567890123456789");
  assert.equal(stars[0].ra, 12.5);
  assert.equal(stars[0].dec, -30.25);
  assert.equal(stars[0].gMagnitude, 8.4);
  assert.equal(stars[0].bpMinusRp, 0.72);
  assert.equal(stars[1].pmraMasYr, null);
  assert.equal(stars[1].bpMinusRp, null);
});

test("rejects an invalid or empty archive result", async () => {
  await assert.rejects(
    fetchGaiaDR4({
      fetchImpl: async () => ({ ok: true, json: async () => ({ rows: [] }) })
    }),
    /unexpected table format/
  );

  await assert.rejects(
    fetchGaiaDR4({
      fetchImpl: async () => ({
        ok: true,
        json: async () => [{ ra: null, dec: 20 }]
      })
    }),
    /no usable catalogue rows/
  );
});

test("stores and reads a validated local Gaia sample", () => {
  const storage = makeStorage();
  const stars = [{
    sourceId: "star-1",
    ra: 12.5,
    dec: -30.25,
    pmraMasYr: 4.2,
    pmdecMasYr: -1.1,
    gMagnitude: 8.4,
    bpMinusRp: 0.72
  }];

  assert.equal(writeCachedGaiaDR4(stars, {
    storage,
    cachedAt: "2026-12-21T12:00:00.000Z"
  }), true);

  const cached = readCachedGaiaDR4({ storage });
  assert.equal(cached.stars.length, 1);
  assert.equal(cached.stars[0].sourceId, "star-1");
  assert.equal(cached.cachedAt, "2026-12-21T12:00:00.000Z");
  assert.ok(storage.getItem(GAIA_DR4_CACHE_KEY));
});

test("uses a saved Gaia sample when both published snapshot and live archive fail", async () => {
  const storage = makeStorage();
  writeCachedGaiaDR4([{
    sourceId: "saved-star",
    ra: 44,
    dec: 15,
    pmraMasYr: 1,
    pmdecMasYr: 2,
    gMagnitude: 9.5,
    bpMinusRp: 0.6
  }], {
    storage,
    cachedAt: "2026-12-20T09:30:00.000Z"
  });

  const result = await loadGaiaDR4({
    storage,
    fetchImpl: async () => {
      throw new TypeError("Network unavailable");
    }
  });

  assert.equal(result.source, "cache");
  assert.equal(result.stars[0].sourceId, "saved-star");
  assert.equal(result.cachedAt, "2026-12-20T09:30:00.000Z");
  assert.ok(result.error instanceof TypeError);
  assert.ok(result.snapshotError instanceof TypeError);
});

test("does not fail when local browser storage is unavailable", async () => {
  let calls = 0;
  const result = await loadGaiaDR4({
    storage: null,
    fetchImpl: async () => {
      calls += 1;
      if (calls === 1) {
        return { ok: false, status: 404 };
      }
      return { ok: true, json: async () => archiveRows };
    }
  });

  assert.equal(result.source, "live");
  assert.equal(result.stars.length, 2);
  assert.equal(result.cacheSaved, false);
});

test("handles malformed local cache data without trusting it", () => {
  const storage = makeStorage();
  storage.setItem(GAIA_DR4_CACHE_KEY, "{not-json");
  assert.equal(readCachedGaiaDR4({ storage }), null);
});
