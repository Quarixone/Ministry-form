/** Server-only helpers for route handlers. */
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import { StorageNotConfigured } from "@/lib/store";
import {
  LIMITS, UPLOAD_PATH, WORK_TYPES, isAllowedType, type MissionFile, type NewMissionInput, type WorkType,
} from "@/lib/types";

export async function isAdmin() {
  return verifySession((await cookies()).get(SESSION_COOKIE)?.value);
}

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export const fail = (message: string, status = 400) => json({ error: message }, status);

/** Turns thrown errors into JSON responses with a useful message. */
export function handleError(e: unknown) {
  if (e instanceof StorageNotConfigured) return fail(e.message, 503);
  if (e instanceof Error && e.message.startsWith("Vercel Blob:")) {
    console.error(e);
    return fail("File storage rejected the request. Check that the Blob store is connected to this project and set to Private.", 502);
  }
  console.error(e);
  return fail("Something went wrong on the server. Please try again.", 500);
}

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function random(n: number, alphabet: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
export const newId = () => Date.now().toString(36) + random(6, "abcdefghijklmnopqrstuvwxyz0123456789");
export const newRef = (day: string) => `MSN-${day.slice(0, 4)}-${random(6, ALPHA)}`;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Validates and cleans a mission submitted by the public form. Returns an error message or the clean input. */
export function parseNewMission(body: unknown): NewMissionInput | string {
  if (!body || typeof body !== "object") return "Invalid request.";
  const b = body as Record<string, unknown>;

  const day = str(b.day, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(new Date(`${day}T00:00`).getTime())) return "Choose a valid visit date.";
  const work = b.work as WorkType;
  if (!WORK_TYPES.includes(work)) return "Choose a work type.";
  const area = str(b.area, LIMITS.area);
  if (!area) return "Enter the area.";
  const reason = str(b.reason, LIMITS.reason);
  if (!reason) return "Enter the reason for the visit.";

  const rawFiles = Array.isArray(b.files) ? b.files : [];
  if (rawFiles.length > LIMITS.files) return `Attach at most ${LIMITS.files} files.`;
  const files: MissionFile[] = [];
  for (const f of rawFiles) {
    const x = (f ?? {}) as Record<string, unknown>;
    const file: MissionFile = {
      pathname: str(x.pathname, 300),
      name: str(x.name, 180) || "file",
      size: Number(x.size) || 0,
      type: str(x.type, 120),
    };
    if (!UPLOAD_PATH.test(file.pathname)) return "One of the files is invalid. Please upload it again.";
    if (file.size > LIMITS.fileBytes) return `${file.name} is larger than 20 MB.`;
    if (!isAllowedType(file.type)) return `${file.name} has an unsupported file type.`;
    files.push(file);
  }

  const coords = str(b.coords, 40);
  if (coords && !/^-?\d{1,2}(\.\d+)?,-?\d{1,3}(\.\d+)?$/.test(coords)) return "Invalid GPS coordinates.";

  return {
    day, work, area, reason, files,
    engineer: str(b.engineer, LIMITS.engineer),
    place: str(b.place, LIMITS.place),
    coords: coords || null,
  };
}
