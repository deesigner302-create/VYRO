import { eq } from "drizzle-orm";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rows = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1);
  const asset = rows[0];

  if (!asset) {
    return new Response("Not found", { status: 404 });
  }

  if (!asset.data) {
    if (asset.url) return Response.redirect(asset.url, 307);
    return new Response("Asset has no stored file", { status: 404 });
  }

  const buffer = Buffer.from(asset.data, "base64");
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": asset.mimeType,
      "Content-Length": String(buffer.byteLength),
      "Cache-Control": "public, max-age=86400",
      "Content-Disposition": `inline; filename="${asset.name.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
    },
  });
}
