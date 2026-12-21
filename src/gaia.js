/**
 * Gaia DR4 TAP client.
 *
 * The archive is queried using ADQL over the ESA Gaia Archive TAP service.
 * The returned positions are catalogue measurements at Gaia DR4 reference
 * epoch J2017.5. This client intentionally requests only a small sample.
 *
 * Source documentation:
 * https://gea.esac.esa.int/archive/documentation/GDR4/
 */
const GAIA_TAP_SYNC = 'https://gea.esac.esa.int/tap-server/tap/sync';

const ADQL = `
SELECT TOP 1800
  source_id,
  ra,
  dec,
  parallax,
  pmra,
  pmdec,
  phot_g_mean_mag,
  bp_rp,
  radial_velocity
FROM gaiadr4.gaia_source
WHERE
  ra IS NOT NULL
  AND dec IS NOT NULL
  AND phot_g_mean_mag IS NOT NULL
  AND phot_g_mean_mag < 14
ORDER BY phot_g_mean_mag ASC
`;

export async function fetchGaiaDR4({ signal } = {}) {
  const params = new URLSearchParams({
    REQUEST: 'doQuery',
    LANG: 'ADQL',
    FORMAT: 'json',
    QUERY: ADQL
  });

  const response = await fetch(GAIA_TAP_SYNC, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: params.toString(),
    signal
  });

  if (!response.ok) {
    throw new Error(`Gaia Archive returned HTTP ${response.status}`);
  }

  const payload = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error('Gaia Archive response was not the expected JSON table format.');
  }

  return payload
    .filter((row) => Number.isFinite(Number(row.ra)) && Number.isFinite(Number(row.dec)))
    .map((row) => ({
      sourceId: String(row.source_id),
      ra: Number(row.ra),
      dec: Number(row.dec),
      parallaxMas: finiteOrNull(row.parallax),
      pmraMasYr: finiteOrNull(row.pmra),
      pmdecMasYr: finiteOrNull(row.pmdec),
      gMagnitude: finiteOrNull(row.phot_g_mean_mag),
      bpMinusRp: finiteOrNull(row.bp_rp),
      radialVelocityKmS: finiteOrNull(row.radial_velocity)
    }));
}

function finiteOrNull(value) {
  const number = Number(value);
  return value === null || value === undefined || !Number.isFinite(number) ? null : number;
}

export const GAIA_DR4_METADATA = {
  release: 'Gaia DR4',
  table: 'gaiadr4.gaia_source',
  referenceEpoch: 'J2017.5',
  archive: 'European Space Agency Gaia Archive',
  tapEndpoint: GAIA_TAP_SYNC,
  adql: ADQL.trim()
};
