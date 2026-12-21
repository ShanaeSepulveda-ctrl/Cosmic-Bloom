const NASA_DIAL_A_MOON_API = "https://svs.gsfc.nasa.gov/api/dialamoon/";
const NASA_IMAGE_HOST = "svs.gsfc.nasa.gov";
const NASA_YEARLY_VISUALIZATIONS = Object.freeze({
  2026: 5587,
  2027: 5691
});
const SYNODIC_MONTH_DAYS = 29.530588853;
const RAD = Math.PI / 180;
const DAY_MS = 86400000;

const PHASE_NAMES = [
  "New Moon",
  "Waxing Crescent",
  "First Quarter",
  "Waxing Gibbous",
  "Full Moon",
  "Waning Gibbous",
  "Last Quarter",
  "Waning Crescent"
];

function normalizeDegrees(value) {
  return ((value % 360) + 360) % 360;
}

function approximateMoon(date) {
  const T = (date.getTime() / DAY_MS + 2440587.5 - 2451545) / 36525;
  const sin = (angle) => Math.sin(angle * RAD);
  const cos = (angle) => Math.cos(angle * RAD);
  const L = 218.3164477 + 481267.88123421 * T;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const Mp = 134.9633964 + 477198.8675055 * T;
  const F = 93.272095 + 483202.0175233 * T;
  const longitude = normalizeDegrees(
    L + 6.289 * sin(Mp) + 1.274 * sin(2 * D - Mp) + 0.658 * sin(2 * D) +
    0.214 * sin(2 * Mp) - 0.186 * sin(M) - 0.114 * sin(2 * F)
  );
  const distance = 385001 - 20905 * cos(Mp) - 3699 * cos(2 * D - Mp) -
    2956 * cos(2 * D) - 570 * cos(2 * Mp);
  const solarLongitude = normalizeDegrees(
    280.46646 + 36000.76983 * T + 1.914602 * sin(M) + 0.019993 * sin(2 * M)
  );
  const elongation = normalizeDegrees(longitude - solarLongitude);
  const phase = (1 - Math.cos(elongation * RAD)) * 50;
  const age = elongation / 360 * SYNODIC_MONTH_DAYS;
  const diameter = 2 * Math.atan(1737.4 / distance) / RAD * 3600;
  const index = Math.round(age / SYNODIC_MONTH_DAYS * PHASE_NAMES.length) % PHASE_NAMES.length;
  return { phase, age, distance, diameter, phaseName: PHASE_NAMES[index] };
}

export function nasaDialAMoonRequest(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError("A valid date is required to request NASA lunar data.");
  }

  // NASA rounds this UTC timestamp to its closest available data point:
  // usually the nearest hour, or the nearest minute during an eclipse.
  const timestamp = date.toISOString().slice(0, 16);

  return {
    timestamp,
    url: NASA_DIAL_A_MOON_API + timestamp
  };
}

export function nasaAnnualMoonFrame(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError("A valid date is required to locate a NASA lunar frame.");
  }

  const year = date.getUTCFullYear();
  const id = NASA_YEARLY_VISUALIZATIONS[year];
  if (!id) return null;

  // The annual NASA SVS sets contain one full-resolution 730px frame per hour.
  const yearStart = Date.UTC(year, 0, 1);
  const hoursInYear = (Date.UTC(year + 1, 0, 1) - yearStart) / 3600000;
  const hour = Math.round((date.getTime() - yearStart) / 3600000);
  const frame = Math.min(hoursInYear, Math.max(1, hour + 1));
  const group = Math.floor(id / 100) * 100;
  const base = "https://" + NASA_IMAGE_HOST + "/vis/a000000/a00" + group + "/a00" + id + "/";
  const filename = "moon." + String(frame).padStart(4, "0") + ".jpg";

  return {
    imageUrl: base + "frames/730x730_1x1_30p/" + filename,
    visualizationUrl: "https://" + NASA_IMAGE_HOST + "/" + id + "/",
    year,
    frame
  };
}

function fallbackResult(date, reason) {
  const frame = nasaAnnualMoonFrame(date);
  if (!frame) {
    throw new Error(reason || "NASA Dial-A-Moon data is unavailable for this year.");
  }

  const frameDate = new Date(Date.UTC(frame.year, 0, 1) + (frame.frame - 1) * 3600000);
  return {
    ...approximateMoon(frameDate),
    imageUrl: frame.imageUrl,
    imageAlt: "NASA / GSFC Moon Phase and Libration image for " + frameDate.toISOString(),
    time: frameDate.toISOString().slice(0, 16),
    visualizationUrl: frame.visualizationUrl,
    source: "annual-nasa-frame",
    measurementsAreApproximate: true
  };
}

export async function fetchNasaMoon(date = new Date(), fetcher = globalThis.fetch) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError("A valid date is required to request NASA lunar data.");
  }
  if (typeof fetcher !== "function") {
    return fallbackResult(date, "This browser does not support fetching NASA lunar data.");
  }

  const request = nasaDialAMoonRequest(date);
  let response;
  try {
    response = await fetcher(request.url, {
      headers: { Accept: "application/json" }
    });
  } catch (error) {
    // The image is still fetched directly from NASA's annual SVS collection if
    // this browser blocks the cross-origin JSON request.
    return fallbackResult(date, error && error.message ? error.message : "NASA API request failed.");
  }

  if (!response || !response.ok) {
    const status = response && Number.isFinite(response.status) ? response.status : "unknown";
    return fallbackResult(date, "NASA Dial-A-Moon request failed (" + status + ").");
  }

  let data;
  try {
    data = await response.json();
  } catch {
    return fallbackResult(date, "NASA returned unreadable lunar data.");
  }
  const imageUrl = data && data.image && data.image.url;

  if (typeof imageUrl !== "string") {
    return fallbackResult(date, "NASA did not return a lunar image for this time.");
  }

  let parsedImageUrl;
  try {
    parsedImageUrl = new URL(imageUrl);
  } catch {
    return fallbackResult(date, "NASA returned an invalid lunar image URL.");
  }

  if (parsedImageUrl.protocol !== "https:" || parsedImageUrl.hostname !== NASA_IMAGE_HOST) {
    return fallbackResult(date, "NASA returned an image outside its Scientific Visualization Studio domain.");
  }

  const phase = Number(data.phase);
  const age = Number(data.age);
  const distance = Number(data.distance);
  const diameter = Number(data.diameter);

  if (![phase, age, distance, diameter].every(Number.isFinite)) {
    return fallbackResult(date, "NASA returned incomplete lunar measurements.");
  }

  const phaseIndex = Math.round((age / SYNODIC_MONTH_DAYS) * PHASE_NAMES.length) % PHASE_NAMES.length;

  return {
    imageUrl: parsedImageUrl.href,
    imageAlt: typeof data.image.alt_text === "string"
      ? data.image.alt_text
      : "NASA Dial-A-Moon image for " + (data.time || request.timestamp) + " UTC",
    time: typeof data.time === "string" ? data.time : request.timestamp,
    phase,
    phaseName: PHASE_NAMES[phaseIndex],
    age,
    distance,
    diameter,
    visualizationUrl: "https://" + NASA_IMAGE_HOST + "/gallery/moonphase/",
    source: "dial-a-moon-api",
    measurementsAreApproximate: false
  };
}
