import { connection } from "next/server";
import { fail, handleError, isAdmin, json, newId, newRef, parseNewMission } from "@/lib/api";
import { listMissions, saveMission } from "@/lib/store";
import type { Mission, MissionSummary } from "@/lib/types";

const summary = ({ id, ref, day, work, area, status }: Mission): MissionSummary => ({ id, ref, day, work, area, status });

/** Admins get full records; the public form only gets what the calendar needs. */
export async function GET() {
  await connection();
  try {
    const admin = await isAdmin();
    const all = await listMissions();
    return json({ admin, missions: admin ? all : all.map(summary) });
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(request: Request) {
  try {
    const input = parseNewMission(await request.json().catch(() => null));
    if (typeof input === "string") return fail(input);
    const mission: Mission = {
      ...input,
      id: newId(),
      ref: newRef(input.day),
      status: "Pending",
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    };
    await saveMission(mission);
    return json({ mission: summary(mission) }, 201);
  } catch (e) {
    return handleError(e);
  }
}
