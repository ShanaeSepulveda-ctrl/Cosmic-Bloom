#!/usr/bin/env python3
"""Refresh a compact public Gaia DR4 sample for the static Cosmic Bloom site."""

from datetime import datetime, timezone
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ENDPOINT = "https://gea.esac.esa.int/tap-server/tap/sync"
OUTPUT = Path("public/data/gaia-dr4-sample.json")
QUERY = "\n".join([
    "SELECT TOP 1800",
    "  source_id, ra, dec, pmra, pmdec, phot_g_mean_mag, bp_rp",
    "FROM gaiadr4.gaia_source",
    "WHERE",
    "  random_index < 100000",
    "  AND ra IS NOT NULL",
    "  AND dec IS NOT NULL",
    "  AND phot_g_mean_mag IS NOT NULL",
    "  AND phot_g_mean_mag < 14",
    "ORDER BY random_index",
])


def number_or_none(value):
    if value is None or value == "":
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return number if number == number and abs(number) != float("inf") else None


def main():
    body = urlencode({
        "REQUEST": "doQuery",
        "LANG": "ADQL",
        "FORMAT": "json",
        "QUERY": QUERY,
    }).encode("utf-8")
    request = Request(
        ENDPOINT,
        data=body,
        headers={
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
            "User-Agent": "Ancient-Rhythm-Cosmic-Bloom-Gaia-Snapshot/1.0",
        },
        method="POST",
    )

    with urlopen(request, timeout=180) as response:
        payload = json.loads(response.read().decode("utf-8"))

    if not isinstance(payload, list):
        raise RuntimeError("Gaia returned an unexpected JSON table response.")

    stars = []
    for row in payload:
        ra = number_or_none(row.get("ra"))
        dec = number_or_none(row.get("dec"))
        if ra is None or dec is None or not (0 <= ra <= 360 and -90 <= dec <= 90):
            continue

        stars.append({
            "sourceId": str(row.get("source_id", "")),
            "ra": ra,
            "dec": dec,
            "pmraMasYr": number_or_none(row.get("pmra")),
            "pmdecMasYr": number_or_none(row.get("pmdec")),
            "gMagnitude": number_or_none(row.get("phot_g_mean_mag")),
            "bpMinusRp": number_or_none(row.get("bp_rp")),
        })

    if len(stars) < 100:
        raise RuntimeError(
            "Gaia returned too few valid sources; refusing to replace the published snapshot."
        )

    snapshot = {
        "release": "Gaia DR4",
        "table": "gaiadr4.gaia_source",
        "referenceEpoch": "J2017.5",
        "source": "European Space Agency Gaia Archive TAP service",
        "sourceUrl": "https://gea.esac.esa.int/archive/",
        "retrievedAt": datetime.now(timezone.utc).isoformat(),
        "sampleDescription": (
            "Up to 1,800 bright sources from random_index < 100,000, "
            "ordered by random_index. Illustrative sample; not a complete "
            "or statistically uniform sky census."
        ),
        "query": QUERY,
        "stars": stars[:1800],
    }

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        json.dumps(snapshot, separators=(",", ":"), ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print("Wrote", len(snapshot["stars"]), "Gaia DR4 sources to", OUTPUT)


if __name__ == "__main__":
    main()
