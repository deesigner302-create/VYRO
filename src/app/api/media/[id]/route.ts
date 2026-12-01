import { and, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession({ allowDemoFallback: process.env.VYRO_GUEST_DEMO === "1" });
  if (!session) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const rows = await db.select().from(mediaAssets).where(and(eq(mediaAssets.id, id), eq(mediaAssets.workspaceId, session.workspace.id))).limit(1);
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
      "Cache-Control": "private, max-age=3600",
      "Content-Disposition": `inline; filename="${asset.name.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
    },
  });
}
