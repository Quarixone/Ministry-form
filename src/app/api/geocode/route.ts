import { connection } from "next/server";
import { fail, json } from "@/lib/api";

type Nominatim = {
  name?: string;
  display_name?: string;
  error?: string;
  address?: Record<string, string | undefined>;
};

/** Most specific first: a named place, then the street, then the neighbourhood/village, then the town. */
const PLACE_KEYS = [
  "amenity", "shop", "office", "tourism", "leisure", "building", "house_name", "industrial", "commercial",
  "road", "pedestrian", "footway", "neighbourhood", "quarter", "residential", "suburb", "allotments",
  "hamlet", "isolated_dwelling", "farm", "village", "city_district", "town", "municipality", "city",
  "county", "state_district", "state",
];
/** The wider place the spot belongs to, added after the name ("Street 7, Farwaniya"). */
const LOCALITY_KEYS = ["suburb", "city_district", "village", "hamlet", "town", "city", "municipality", "county", "state_district", "state"];
/** Values that are codes or regions, never a useful place name. */
const SKIP = new Set(["postcode", "country", "country_code"]);

const pick = (a: Record<string, string | undefined>, keys: string[], not?: string) =>
  keys.map((k) => a[k]?.trim()).find((v) => v && v !== not);

async function lookup(lat: number, lng: number, lang: string) {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.search = new URLSearchParams({
    format: "jsonv2", lat: lat.toFixed(6), lon: lng.toFixed(6), zoom: "18", addressdetails: "1", "accept-language": lang,
  }).toString();
  const res = await fetch(url, {
    headers: { "User-Agent": "MissionPlanner/1.0 (field mission scheduling)", Referer: "https://officialmission.vercel.app" },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`lookup HTTP ${res.status}`);
  return (await res.json()) as Nominatim;
}

/**
 * Turns GPS coordinates into a place name (e.g. "Marina Mall, Salmiya" or "Street 7, Farwaniya")
 * using OpenStreetMap. Runs on the server so the engineer's browser never talks to a third party.
 */
export async function GET(request: Request) {
  await connection();
  const q = new URL(request.url).searchParams;
  const lat = Number(q.get("lat"));
  const lng = Number(q.get("lng"));
  const lang = q.get("lang") === "ar" ? "ar" : "en";
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
    return fail("Invalid coordinates.");

  let data: Nominatim;
  try {
    data = await lookup(lat, lng, lang);
  } catch (first) {
    // One retry: the free service is sometimes slow or briefly rate-limited.
    try {
      await new Promise((r) => setTimeout(r, 1200));
      data = await lookup(lat, lng, lang);
    } catch (second) {
      console.warn("[geocode] lookup failed", String(first), String(second));
      return fail("Place lookup is unavailable right now.", 502);
    }
  }

  const a = data.address ?? {};
  let primary = data.name?.trim() || pick(a, PLACE_KEYS);
  if (!primary) {
    // Last resort: the first part of the full address line, skipping house numbers and postcodes.
    primary = data.display_name?.split(",").map((s) => s.trim()).find((s) => s && !/^\d+$/.test(s) && !SKIP.has(s));
  }
  if (!primary) {
    console.warn("[geocode] no name", data.error ?? "", Object.keys(a).join(","));
    return fail("No place name found here.", 404);
  }
  const locality = pick(a, LOCALITY_KEYS, primary);
  const name = locality && !primary.includes(locality) ? `${primary}${lang === "ar" ? "، " : ", "}${locality}` : primary;
  return json({ name, area: a.suburb || a.city_district || a.town || a.city || a.village || null });
}
