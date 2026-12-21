import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

test("provides an installable Ancient Rhythm app manifest", async () => {
  const manifest = JSON.parse(await read("public/manifest.webmanifest"));
  assert.equal(manifest.name, "Ancient Rhythm — The Living Sanctuary");
  assert.equal(manifest.short_name, "Ancient Rhythm");
  assert.equal(manifest.start_url, "./sanctuary.html?source=installed");
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.theme_color, "#020105");
  assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192" && icon.type === "image/png"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "512x512" && icon.type === "image/png"));
  assert.ok(manifest.icons.some((icon) => icon.purpose === "maskable"));
  await access(new URL("public/icons/ancient-rhythm-192.png", root));
  await access(new URL("public/icons/ancient-rhythm-512.png", root));
});

test("phone app icons are real PNGs at their declared sizes", async () => {
  for (const size of [192, 512]) {
    const bytes = await readFile(new URL("public/icons/ancient-rhythm-" + size + ".png", root));
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.equal(bytes.readUInt32BE(16), size);
    assert.equal(bytes.readUInt32BE(20), size);
  }
});

test("sanctuary page references the PWA manifest and provides install guidance", async () => {
  const html = await read("sanctuary.html");
  assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
  assert.match(html, /rel="apple-touch-icon"/);
  assert.match(html, /id="install-app"/);
  assert.match(html, /id="install-dialog"/);
  assert.match(html, /Add to Home Screen/);
  assert.match(html, /Open as Web App/);
  assert.match(html, /Install app/);
  assert.match(html, /not automatically synchronized to other devices/);
  assert.match(html, /initPwaInstall\(\)/);
});

test("install helper supports browser install prompts and platform instructions", async () => {
  const script = await read("src/pwa-install.js");
  assert.match(script, /beforeinstallprompt/);
  assert.match(script, /appinstalled/);
  assert.match(script, /isAppleMobile/);
  assert.match(script, /isAndroid/);
  assert.match(script, /navigator\.serviceWorker\.register/);
  assert.match(script, /installPrompt\.prompt\(\)/);
});

test("service worker caches only first-party app shell and leaves private data and live APIs uncached", async () => {
  const worker = await read("public/sw.js");
  assert.match(worker, /sanctuary\.html/);
  assert.match(worker, /legacy\/index\.html/);
  assert.match(worker, /offline\.html/);
  assert.match(worker, /request\.method !== "GET"/);
  assert.match(worker, /url\.origin !== self\.location\.origin/);
  assert.match(worker, /startsWith\(APP_SCOPE\)/);
  assert.doesNotMatch(worker, /localStorage|sessionStorage|indexedDB|nasa|gaia|api\.nasa\.gov|gea\.esac\.esa\.int/i);
});

test("offline page explains which online services need a connection", async () => {
  const page = await read("public/offline.html");
  assert.match(page, /NASA lunar imagery/);
  assert.match(page, /not cloud-synced/);
  assert.match(page, /sanctuary\.html/);
});
