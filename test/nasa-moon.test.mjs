import test from "node:test";
import assert from "node:assert/strict";
import { fetchNasaMoon, nasaDialAMoonRequest, nasaAnnualMoonFrame } from "../src/data/nasa-moon.js";

test("builds the NASA request using the selected UTC timestamp", () => {
  const result = nasaDialAMoonRequest(new Date("2026-12-21T19:55:00.000Z"));
  assert.equal(result.timestamp, "2026-12-21T19:55");
  assert.equal(result.url, "https://svs.gsfc.nasa.gov/api/dialamoon/2026-12-21T19:55");
});

test("uses NASA's original image URL and returned lunar measurements", async () => {
  let requestedUrl = "";
  const moon = await fetchNasaMoon(
    new Date("2027-01-01T08:42:00.000Z"),
    async (url) => {
      requestedUrl = url;
      return {
        ok: true,
        json: async () => ({
          image: {
            url: "https://svs.gsfc.nasa.gov/vis/a000000/a005600/a005691/frames/730x730_1x1_30p/moon.0001.jpg",
            alt_text: "NASA Dial-A-Moon image"
          },
          time: "2027-01-01T09:00",
          phase: 91.4,
          age: 11.92,
          distance: 361045,
          diameter: 1985.1
        })
      };
    }
  );

  assert.equal(requestedUrl, "https://svs.gsfc.nasa.gov/api/dialamoon/2027-01-01T08:42");
  assert.equal(moon.phase, 91.4);
  assert.equal(moon.phaseName, "Waxing Gibbous");
  assert.equal(moon.age, 11.92);
  assert.equal(moon.distance, 361045);
  assert.match(moon.imageUrl, /^https:\/\/svs\.gsfc\.nasa\.gov\//);
});

test("never uses a third-party Moon image and falls back to a NASA frame", async () => {
  const moon = await fetchNasaMoon(new Date("2026-01-01T00:00:00Z"), async () => ({
    ok: true,
    json: async () => ({
      image: { url: "https://example.com/moon.jpg" },
      phase: 50,
      age: 7,
      distance: 380000,
      diameter: 1800
    })
  }));
  assert.equal(moon.source, "annual-nasa-frame");
  assert.match(moon.imageUrl, /^https:\/\/svs\.gsfc\.nasa\.gov\//);
  assert.doesNotMatch(moon.imageUrl, /example\.com/);
});

test("reports NASA service failures clearly", async () => {
  await assert.rejects(
    fetchNasaMoon(new Date("2028-01-01T00:00:00Z"), async () => ({ ok: false, status: 503 })),
    /NASA Dial-A-Moon request failed \(503\)/
  );
});

test("provides an original NASA yearly frame when browser API access is blocked", async () => {
  const date = new Date("2026-12-21T19:55:00.000Z");
  const frame = nasaAnnualMoonFrame(date);
  assert.equal(frame.year, 2026);
  assert.equal(frame.frame, 8517);
  assert.match(frame.imageUrl, /^https:\/\/svs\.gsfc\.nasa\.gov\/vis\/a000000\/a005500\/a005587\/frames\/730x730_1x1_30p\/moon\.8517\.jpg$/);

  const moon = await fetchNasaMoon(date, async () => {
    throw new TypeError("Cross-origin request blocked");
  });
  assert.equal(moon.source, "annual-nasa-frame");
  assert.equal(moon.measurementsAreApproximate, true);
  assert.equal(moon.imageUrl, frame.imageUrl);
  assert.ok(moon.phase >= 0 && moon.phase <= 100);
  assert.ok(moon.distance > 300000 && moon.distance < 410000);
});

test("uses NASA's 2027 annual visualization when available", () => {
  const frame = nasaAnnualMoonFrame(new Date("2027-01-01T00:00:00.000Z"));
  assert.equal(frame.year, 2027);
  assert.match(frame.imageUrl, /a005600\/a005691\/frames\/730x730_1x1_30p\/moon\.0001\.jpg$/);
});

test("does not invent an annual NASA image for an unsupported year", () => {
  assert.equal(nasaAnnualMoonFrame(new Date("2028-01-01T00:00:00.000Z")), null);
});

test("clamps the final 2026 frame to the last published hour", () => {
  const frame = nasaAnnualMoonFrame(new Date("2026-12-31T23:59:00.000Z"));
  assert.equal(frame.frame, 8760);
  assert.match(frame.imageUrl, /moon\\.8760\\.jpg$/);
});
