/** Types and limits shared by the browser and the server. */

export type MissionStatus = "Pending" | "Approved" | "Rejected";
export const WORK_TYPES = ["Electrical works", "Civil works"] as const;
export type WorkType = (typeof WORK_TYPES)[number];

export type MissionFile = {
  pathname: string; // storage key, e.g. uploads/<uuid>/report.pdf
  name: string;
  size: number;
  type: string;
};

export type Mission = {
  id: string;
  ref: string; // human reference, e.g. MSN-2026-K7F3Q2
  day: string; // YYYY-MM-DD
  work: WorkType;
  area: string;
  engineer: string;
  place: string; // place name, e.g. "Marina Mall, Salmiya"
  coords?: string | null; // "lat,lng" from the device GPS, used for the map link
  reason: string;
  files: MissionFile[];
  status: MissionStatus;
  createdAt: string;
  reviewedAt?: string | null;
};

/** What the public form page may see (no reasons, names, locations or files). */
export type MissionSummary = Pick<Mission, "id" | "ref" | "day" | "work" | "area" | "status">;

export type NewMissionInput = Pick<Mission, "day" | "work" | "area" | "engineer" | "place" | "coords" | "reason" | "files">;

export const LIMITS = {
  area: 100,
  engineer: 100,
  place: 200,
  reason: 500,
  files: 10,
  fileBytes: 20 * 1024 * 1024, // 20 MB per file
};

/** Storage key for an uploaded file: uploads/<uuid>/<filename>. */
export const UPLOAD_PATH = /^uploads\/[A-Za-z0-9-]{8,64}\/[^/\\]{1,180}$/;

export const ALLOWED_UPLOAD_TYPES = [
  "image/*",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
];

export function isAllowedType(type: string) {
  return ALLOWED_UPLOAD_TYPES.some((t) => (t.endsWith("/*") ? type.startsWith(t.slice(0, -1)) : type === t));
}
