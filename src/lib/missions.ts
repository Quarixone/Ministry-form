"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { LIMITS, type Mission, type MissionStatus, type MissionSummary, type NewMissionInput } from "@/lib/types";

export type { Mission, MissionFile, MissionStatus, MissionSummary, WorkType } from "@/lib/types";

export const MONTHLY_TARGET = 12;
export const AREAS = ["Kuwait City", "Hawalli", "Salmiya", "Farwaniya", "Jahra", "Ahmadi", "Mubarak Al-Kabeer"];

/** Approximate centres of the listed areas, used to suggest an area from GPS (computed on-device). */
const AREA_CENTRES: [string, number, number][] = [
  ["Kuwait City", 29.3759, 47.9774],
  ["Hawalli", 29.3328, 48.0286],
  ["Salmiya", 29.3339, 48.0761],
  ["Farwaniya", 29.2775, 47.9586],
  ["Jahra", 29.3375, 47.6581],
  ["Ahmadi", 29.0769, 48.0839],
  ["Mubarak Al-Kabeer", 29.1859, 48.0995],
];
export function nearestArea(lat: number, lng: number, maxKm = 15) {
  const rad = (d: number) => (d * Math.PI) / 180;
  let best: [string, number] | null = null;
  for (const [name, la, lo] of AREA_CENTRES) {
    const dLat = rad(la - lat), dLng = rad(lo - lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(la)) * Math.sin(dLng / 2) ** 2;
    const km = 12742 * Math.asin(Math.sqrt(h));
    if (km <= maxKm && (!best || km < best[1])) best = [name, km];
  }
  return best?.[0] ?? null;
}

/* ---------- formatting helpers ---------- */
export const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const monthName = (ym: string, short = false, locale = "en-GB") =>
  new Date(`${ym}-01T00:00`).toLocaleString(locale, short ? { month: "short" } : { month: "long", year: "numeric" });
export const fmtDate = (day: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }, locale = "en-GB") =>
  new Date(`${day}T00:00`).toLocaleDateString(locale, o);
export const shiftMonth = (ym: string, n: number) => {
  const [y, m] = ym.split("-").map(Number);
  return iso(new Date(y, m - 1 + n, 1)).slice(0, 7);
};
export const fileSize = (b: number) =>
  b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`;
export const isImage = (f: { type: string }) => (f.type || "").startsWith("image/");

/* ---------- server API ---------- */
const CHANNEL = "missions-sync";
const LOCAL_EVENT = "missions:changed";
const POLL_MS = 15000;

function notify() {
  window.dispatchEvent(new Event(LOCAL_EVENT));
  if ("BroadcastChannel" in window) {
    const ch = new BroadcastChannel(CHANNEL);
    ch.postMessage("changed");
    ch.close();
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

let uploadMode: Promise<string> | null = null;
const safeName = (n: string) => n.replace(/[^\w.\- ]+/g, "_").replace(/\s+/g, " ").trim().slice(-120) || "file";

/** Uploads one file to private storage and returns its storage reference. */
async function uploadFile(file: File) {
  if (file.size > LIMITS.fileBytes) throw new Error(`${file.name} is larger than 20 MB.`);
  uploadMode ??= call<{ mode: string }>("/api/upload").then((r) => r.mode).catch((e) => { uploadMode = null; throw e; });
  const mode = await uploadMode;
  const pathname = `uploads/${crypto.randomUUID()}/${safeName(file.name)}`;
  const type = file.type || "application/octet-stream";
  if (mode === "blob") {
    await upload(pathname, file, { access: "private", handleUploadUrl: "/api/upload", contentType: type });
  } else {
    // Sent through the server: Vercel limits a request body to about 4.5 MB.
    if (mode === "server" && file.size > 4.4 * 1024 * 1024)
      throw new Error(`${file.name} is over 4 MB. Attach a smaller file or a compressed photo.`);
    const body = new FormData();
    body.set("pathname", pathname);
    body.set("file", file);
    await call("/api/upload", { method: "POST", body });
  }
  return { pathname, name: file.name, size: file.size, type };
}

export const missionsApi = {
  create: async (input: Omit<NewMissionInput, "files">, files: File[]) => {
    const uploaded = await Promise.all(files.map(uploadFile));
    const { mission } = await call<{ mission: MissionSummary }>("/api/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, files: uploaded }),
    });
    notify();
    return mission;
  },
  setStatus: async (id: string, status: MissionStatus) => {
    await call(`/api/missions/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    notify();
  },
  remove: async (id: string) => {
    await call(`/api/missions/${id}`, { method: "DELETE" });
    notify();
  },
};

export const fileUrl = (m: Pick<Mission, "id">, index: number, download = false) =>
  `/api/missions/${m.id}/files/${index}${download ? "?download" : ""}`;

/**
 * Live list of missions from the server. Refreshes after changes in this browser (any tab),
 * when the tab becomes visible again, and every 15 s while visible so other devices' submissions appear.
 * Admins receive full records; everyone else receives summaries.
 */
export function useMissions<T extends MissionSummary = MissionSummary>() {
  const [missions, setMissions] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [admin, setAdmin] = useState<boolean | null>(null);
  const busy = useRef(false);

  const reload = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const data = await call<{ missions: T[]; admin: boolean }>("/api/missions");
      setMissions(data.missions);
      setAdmin(data.admin);
      setError(null);
    } catch (e) {
      setMissions((m) => m ?? []);
      setError(e instanceof Error ? e.message : "Could not load missions");
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    reload();
    const ch = "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL) : null;
    if (ch) ch.onmessage = () => reload();
    const onVisible = () => !document.hidden && reload();
    const timer = window.setInterval(() => !document.hidden && reload(), POLL_MS);
    window.addEventListener(LOCAL_EVENT, reload);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      ch?.close();
      window.clearInterval(timer);
      window.removeEventListener(LOCAL_EVENT, reload);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [reload]);

  return { missions, admin, error, reload };
}

/** Today's date, read only in the browser after mount (keeps the prerendered shell deterministic). */
export function useToday() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(iso(new Date()));
  }, []);
  return today;
}

/** An object URL for a File/Blob that is revoked when the component unmounts. */
export function useObjectUrl(file: Blob | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return file ? url : null;
}
