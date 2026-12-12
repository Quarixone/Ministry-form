import { fail, handleError, isAdmin } from "@/lib/api";
import { getMission, readStoredFile } from "@/lib/store";

/** Streams an attached file to a signed-in admin. Files are private and never served directly. */
export async function GET(request: Request, ctx: RouteContext<"/api/missions/[id]/files/[index]">) {
  try {
    if (!(await isAdmin())) return fail("Please sign in again.", 401);
    const { id, index } = await ctx.params;
    const mission = await getMission(id);
    const file = mission?.files[Number(index)];
    if (!file) return fail("File not found.", 404);
    const stored = await readStoredFile(file);
    if (!stored) return fail("File not found.", 404);

    const download = new URL(request.url).searchParams.has("download");
    const inline = !download && (stored.type.startsWith("image/") || stored.type === "application/pdf");
    const name = encodeURIComponent(file.name);
    return new Response(stored.body as BodyInit, {
      headers: {
        "Content-Type": stored.type,
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${name}`,
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
      },
    });
  } catch (e) {
    return handleError(e);
  }
}
