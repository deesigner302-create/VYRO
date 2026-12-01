import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureDemoWorkspace } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

export default async function RootPage() {
  if (process.env.VYRO_PUBLIC_PREVIEW === "1" || process.env.VYRO_GUEST_DEMO === "1") {
    await ensureDemoWorkspace();
    redirect("/overview");
  }
  const session = await getSession({ allowDemoFallback: false });
  redirect(session ? "/overview" : "/login");
}
