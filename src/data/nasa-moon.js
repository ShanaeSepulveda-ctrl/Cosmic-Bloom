const NASA_DIAL_A_MOON_API = "https://svs.gsfc.nasa.gov/api/dialamoon/";
const NASA_IMAGE_HOST = "svs.gsfc.nasa.gov";
const SYNODIC_MONTH_DAYS = 29.530588853;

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

export function nasaDialAMoonRequest(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError("A valid date is required to request NASA lunar data.");
  }

  // NASA serves Dial-A-Moon data in UTC time increments. Round down to the
  // current UTC hour and send the unconverted UTC timestamp to the API.
  const utcHour = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    date.getUTCHours()
  );
  const timestamp = new Date(utcHour).toISOString().slice(0, 16);

  return {
    timestamp,
    url: NASA_DIAL_A_MOON_API + timestamp
  };
}

export async function fetchNasaMoon(date = new Date(), fetcher = globalThis.fetch) {
  if (typeof fetcher !== "function") {
    throw new TypeError("This browser does not support fetching NASA lunar data.");
  }

  const request = nasaDialAMoonRequest(date);
  const response = await fetcher(request.url, {
    headers: { Accept: "application/json" }
  });

  if (!response || !response.ok) {
    const status = response && Number.isFinite(response.status) ? response.status : "unknown";
    throw new Error("NASA Dial-A-Moon request failed (" + status + ").");
  }

  const data = await response.json();
  const imageUrl = data && data.image && data.image.url;

  if (typeof imageUrl !== "string") {
    throw new Error("NASA did not return a lunar image for this time.");
  }

  let parsedImageUrl;
  try {
    parsedImageUrl = new URL(imageUrl);
  } catch {
    throw new Error("NASA returned an invalid lunar image URL.");
  }

  // Only display the original NASA SVS image. Never substitute a generated,
  // emoji, or third-party moon illustration when the NASA image is missing.
  if (parsedImageUrl.protocol !== "https:" || parsedImageUrl.hostname !== NASA_IMAGE_HOST) {
    throw new Error("The lunar image did not come from NASA's Scientific Visualization Studio.");
  }

  const phase = Number(data.phase);
  const age = Number(data.age);
  const distance = Number(data.distance);
  const diameter = Number(data.diameter);

  if (![phase, age, distance, diameter].every(Number.isFinite)) {
    throw new Error("NASA returned incomplete lunar measurements.");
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
    diameter
  };
}
