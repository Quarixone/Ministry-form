import { fail, handleError, isAdmin, json } from "@/lib/api";
import { deleteMission, getMission, saveMission } from "@/lib/store";
import type { MissionStatus } from "@/lib/types";

const STATUSES: MissionStatus[] = ["Pending", "Approved", "Rejected"];

export async function PATCH(request: Request, ctx: RouteContext<"/api/missions/[id]">) {
  try {
    if (!(await isAdmin())) return fail("Please sign in again.", 401);
    const { id } = await ctx.params;
    const body = (await request.json().catch(() => null)) as { status?: MissionStatus } | null;
    if (!body?.status || !STATUSES.includes(body.status)) return fail("Invalid status.");
    const mission = await getMission(id);
    if (!mission) return fail("Mission not found.", 404);
    const updated = { ...mission, status: body.status, reviewedAt: body.status === "Pending" ? null : new Date().toISOString() };
    await saveMission(updated);
    return json({ mission: updated });
  } catch (e) {
    return handleError(e);
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/missions/[id]">) {
  try {
    if (!(await isAdmin())) return fail("Please sign in again.", 401);
    const { id } = await ctx.params;
    const mission = await getMission(id);
    if (!mission) return fail("Mission not found.", 404);
    await deleteMission(mission);
    return json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
