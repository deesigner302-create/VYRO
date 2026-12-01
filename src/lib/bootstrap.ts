import { db } from "@/db";
import { workspaces } from "@/db/schema";
import { seedDemoWorkspace } from "@/db/seed";

let bootstrapPromise: Promise<void> | null = null;

/**
 * Guarantees the demo workspace exists before a request is served.
 * This keeps a freshly provisioned database usable without a manual seed step.
 * Failures are logged rather than thrown so the sign-in screen always renders.
 */
export async function ensureDemoWorkspace() {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      try {
        const existing = await db.select({ id: workspaces.id }).from(workspaces).limit(1);
        if (existing.length === 0) {
          await seedDemoWorkspace({ closePool: false });
        }
      } catch (error) {
        console.error("[vyro] demo workspace bootstrap skipped:", error);
        bootstrapPromise = null;
      }
    })();
  }
  return bootstrapPromise;
}
