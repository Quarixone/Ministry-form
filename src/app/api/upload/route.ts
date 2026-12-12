import { connection } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { fail, json } from "@/lib/api";
import { saveLocalUpload, storageMode } from "@/lib/store";
import { ALLOWED_UPLOAD_TYPES, LIMITS, UPLOAD_PATH, isAllowedType } from "@/lib/types";

/** Tells the browser how to upload: straight to Vercel Blob, or through this route in local development. */
export async function GET() {
  await connection();
  return json({ mode: storageMode() });
}

export async function POST(request: Request) {
  const mode = storageMode();
  if (mode === "unconfigured") return fail("File storage is not configured. Connect a Vercel Blob store to this project.", 503);

  // Local development: the file comes through this route and is written to ./.data
  if (mode === "local") {
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    const pathname = String(form?.get("pathname") ?? "");
    if (!(file instanceof File) || !UPLOAD_PATH.test(pathname)) return fail("Invalid upload.");
    if (file.size > LIMITS.fileBytes) return fail(`${file.name} is larger than 20 MB.`);
    if (!isAllowedType(file.type)) return fail(`${file.name} has an unsupported file type.`);
    await saveLocalUpload(pathname, await file.arrayBuffer());
    return json({ pathname });
  }

  // Vercel: issue a short-lived token so the browser uploads directly to private Blob storage
  // (avoids the 4.5 MB request limit of serverless functions).
  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!UPLOAD_PATH.test(pathname)) throw new Error("Invalid file name.");
        return {
          allowedContentTypes: ALLOWED_UPLOAD_TYPES,
          maximumSizeInBytes: LIMITS.fileBytes,
          addRandomSuffix: false,
          validUntil: Date.now() + 10 * 60 * 1000,
        };
      },
    });
    return json(result);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Upload failed.");
  }
}
