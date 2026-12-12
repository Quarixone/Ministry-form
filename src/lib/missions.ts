"use client";

import { useCallback, useEffect, useState } from "react";

export type MissionStatus = "Pending" | "Approved" | "Rejected";
export type WorkType = "Electrical works" | "Civil works";

export type Mission = {
  id: number;
  day: string; // YYYY-MM-DD
  work: WorkType;
  area: string;
  engineer: string;
  place: string;
  reason: string;
  files: File[];
  status: MissionStatus;
  createdAt: string | null;
  reviewedAt?: string | null;
};
export type NewMission = Omit<Mission, "id">;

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
export const refOf = (r: Pick<Mission, "id" | "day">) => `MSN-${r.day.slice(0, 4)}-${String(r.id).padStart(4, "0")}`;
export const monthName = (ym: string, short = false) =>
  new Date(`${ym}-01T00:00`).toLocaleString("en-GB", short ? { month: "short" } : { month: "long", year: "numeric" });
export const fmtDate = (day: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Date(`${day}T00:00`).toLocaleDateString("en-GB", o);
export const shiftMonth = (ym: string, n: number) => {
  const [y, m] = ym.split("-").map(Number);
  return iso(new Date(y, m - 1 + n, 1)).slice(0, 7);
};
export const fileSize = (b: number) =>
  b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`;
export const isImage = (f: Blob) => (f.type || "").startsWith("image/");

/* ---------- storage: IndexedDB (same db/store as the original planner, so old entries carry over) ---------- */
const DB_NAME = "missions";
const STORE = "visits";
const CHANNEL = "missions-sync";
const LOCAL_EVENT = "missions:changed";

let dbPromise: Promise<IDBDatabase> | null = null;
function openDb() {
  if (!dbPromise)
    dbPromise = new Promise((resolve, reject) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => {
        dbPromise = null;
        reject(r.error);
      };
    });
  return dbPromise;
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const q = fn(t.objectStore(STORE));
    let out: T;
    if (q) q.onsuccess = () => (out = q.result as T);
    t.oncomplete = () => resolve(out);
    t.onabort = t.onerror = () => reject(t.error);
  });
}

function notify() {
  window.dispatchEvent(new Event(LOCAL_EVENT));
  if ("BroadcastChannel" in window) {
    const ch = new BroadcastChannel(CHANNEL);
    ch.postMessage("changed");
    ch.close();
  }
}

const normalize = (r: Partial<Mission>): Mission =>
  ({ status: "Pending", files: [], engineer: "", place: "", createdAt: null, ...r }) as Mission;

export const missionsDb = {
  all: () => tx<Partial<Mission>[]>("readonly", (s) => s.getAll()).then((rows) => rows.map(normalize)),
  add: async (m: NewMission) => {
    const id = await tx<number>("readwrite", (s) => s.add(m));
    notify();
    return id;
  },
  put: async (m: Mission) => {
    await tx("readwrite", (s) => s.put(m));
    notify();
  },
  remove: async (id: number) => {
    await tx("readwrite", (s) => s.delete(id));
    notify();
  },
};

/** Live list of missions. Re-reads when this tab, another tab (BroadcastChannel) or a returning tab changes data. */
export function useMissions() {
  const [missions, setMissions] = useState<Mission[] | null>(null);
  const [error, setError] = useState(false);

  const reload = useCallback(async () => {
    try {
      setMissions(await missionsDb.all());
      setError(false);
    } catch {
      setMissions([]);
      setError(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async read from IndexedDB
    reload();
    const ch = "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL) : null;
    if (ch) ch.onmessage = () => reload();
    const onVisible = () => !document.hidden && reload();
    window.addEventListener(LOCAL_EVENT, reload);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      ch?.close();
      window.removeEventListener(LOCAL_EVENT, reload);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [reload]);

  return { missions, error, reload };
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
