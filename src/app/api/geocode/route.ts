import { connection } from "next/server";
import { fail, json } from "@/lib/api";

type Nominatim = {
  name?: string;
  address?: Record<string, string | undefined>;
};

/**
 * Turns GPS coordinates into a place name (e.g. "Marina Mall, Salmiya" or "Salmiya - Block 5")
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

  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.search = new URLSearchParams({
    format: "jsonv2", lat: lat.toFixed(6), lon: lng.toFixed(6), zoom: "18", "accept-language": lang,
  }).toString();

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "MissionPlanner/1.0 (field mission scheduling)" },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) return fail("Place lookup is unavailable right now.", 502);
    const data = (await res.json()) as Nominatim;
    const a = data.address ?? {};
    const primary = data.name?.trim() || a.amenity || a.building || a.neighbourhood || a.quarter || a.suburb || a.road || a.city;
    const locality = a.suburb || a.city_district || a.town || a.city || a.state;
    if (!primary) return fail("No place name found here.", 404);
    const name = locality && !primary.includes(locality) ? `${primary}${lang === "ar" ? "، " : ", "}${locality}` : primary;
    return json({ name, area: a.suburb || a.city_district || a.city || null });
  } catch {
    return fail("Place lookup is unavailable right now.", 502);
  }
}
