/**
 * Server-only mission storage.
 *  - Production (Vercel): private Vercel Blob store (needs BLOB_READ_WRITE_TOKEN, added when you connect a Blob store).
 *  - Local development without a token: files under ./.data (ignored by git).
 * Never import from a client component.
 */
import { del, get, list, put } from "@vercel/blob";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Mission, MissionFile } from "@/lib/types";

export type StorageMode = "blob" | "local" | "unconfigured";

/** Blob credentials: a read-write token, or (newer Vercel projects) BLOB_STORE_ID with Vercel's automatic OIDC token. */
export function storageMode(): StorageMode {
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) return "blob";
  if (!process.env.VERCEL) return "local";
  return "unconfigured";
}

export class StorageNotConfigured extends Error {
  constructor() {
    super("Storage is not configured. Connect a Vercel Blob store (private) to this project and redeploy.");
  }
}

const MISSIONS = "missions/";

/* ---------- local dev store ---------- */
const DATA_DIR = path.join(process.cwd(), ".data");
function localPath(pathname: string) {
  const full = path.resolve(DATA_DIR, pathname);
  if (!full.startsWith(DATA_DIR + path.sep)) throw new Error("Invalid path");
  return full;
}

/* ---------- helpers ---------- */
async function streamToText(stream: ReadableStream<Uint8Array>) {
  return new Response(stream).text();
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>) {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    }),
  );
  return out;
}

function assertReady() {
  if (storageMode() === "unconfigured") throw new StorageNotConfigured();
}

/* ---------- missions ---------- */
export async function listMissions(): Promise<Mission[]> {
  assertReady();
  if (storageMode() === "local") {
    const dir = path.join(DATA_DIR, "missions");
    const names = await readdir(dir).catch(() => [] as string[]);
    const rows = await Promise.all(
      names.filter((n) => n.endsWith(".json")).map((n) => readFile(path.join(dir, n), "utf8").then((t) => JSON.parse(t) as Mission)),
    );
    return rows;
  }
  const pathnames: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: MISSIONS, limit: 1000, cursor });
    pathnames.push(...page.blobs.map((b) => b.pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  const rows = await mapLimit(pathnames, 12, async (p) => {
    const r = await get(p, { access: "private", useCache: false });
    return r && r.statusCode === 200 ? (JSON.parse(await streamToText(r.stream)) as Mission) : null;
  });
  return rows.filter((r): r is Mission => r !== null);
}

export async function getMission(id: string): Promise<Mission | null> {
  assertReady();
  if (!/^[a-z0-9]{6,40}$/.test(id)) return null;
  const p = `${MISSIONS}${id}.json`;
  if (storageMode() === "local") {
    try {
      return JSON.parse(await readFile(localPath(p), "utf8")) as Mission;
    } catch {
      return null;
    }
  }
  const r = await get(p, { access: "private", useCache: false });
  return r && r.statusCode === 200 ? (JSON.parse(await streamToText(r.stream)) as Mission) : null;
}

export async function saveMission(m: Mission) {
  assertReady();
  const p = `${MISSIONS}${m.id}.json`;
  const body = JSON.stringify(m);
  if (storageMode() === "local") {
    await mkdir(path.dirname(localPath(p)), { recursive: true });
    await writeFile(localPath(p), body);
    return;
  }
  await put(p, body, {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}

export async function deleteMission(m: Mission) {
  assertReady();
  const paths = [`${MISSIONS}${m.id}.json`, ...m.files.map((f) => f.pathname)];
  if (storageMode() === "local") {
    await Promise.all(paths.map((p) => rm(localPath(p), { force: true })));
    return;
  }
  await del(paths);
}

/* ---------- files ---------- */
/** Browser-direct uploads need a read-write token to sign them; with OIDC-only stores files go through the server. */
export const canUploadDirect = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

/** Saves an upload received by the server (local disk in development, private Blob on Vercel). */
export async function saveUpload(pathname: string, file: File) {
  assertReady();
  if (storageMode() === "local") return saveLocalUpload(pathname, await file.arrayBuffer());
  await put(pathname, file, { access: "private", contentType: file.type, addRandomSuffix: false });
}

export async function saveLocalUpload(pathname: string, data: ArrayBuffer) {
  const full = localPath(pathname);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, Buffer.from(data));
}

export async function readStoredFile(file: MissionFile): Promise<{ body: ReadableStream<Uint8Array> | Buffer; type: string } | null> {
  assertReady();
  if (storageMode() === "local") {
    try {
      return { body: await readFile(localPath(file.pathname)), type: file.type || "application/octet-stream" };
    } catch {
      return null;
    }
  }
  const r = await get(file.pathname, { access: "private" });
  if (!r || r.statusCode !== 200) return null;
  return { body: r.stream, type: r.blob.contentType || file.type || "application/octet-stream" };
}
