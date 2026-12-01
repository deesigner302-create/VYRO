"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { members, users } from "@/db/schema";
import { createSession, destroySession, verifyPassword, type ActionResult } from "@/lib/auth";

export async function loginAction(email: string, password: string): Promise<ActionResult> {
  if (process.env.VYRO_PUBLIC_PREVIEW === "1") {
    return { ok: false, error: "Sign-in is disabled for the public preview." };
  }
  const normalized = email.trim().toLowerCase();
  // The sample workspace has publicly documented credentials.
  if (["alex@vyro.studio", "maya@vyro.studio", "jordan@vyro.studio", "priya@vyro.studio"].includes(normalized)) {
    return { ok: false, error: "Sample demo credentials are disabled. Create your own account." };
  }
  if (!normalized || !password) return { ok: false, error: "Enter your email and password." };

  const rows = await db.select().from(users).where(eq(users.email, normalized)).limit(1);
  const user = rows[0];
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, error: "Those credentials don't match a VYRO account." };
  }

  const membership = await db.select().from(members).where(eq(members.userId, user.id)).limit(1);
  if (!membership[0]) return { ok: false, error: "This account isn't part of a workspace yet." };

  await createSession(user.id, membership[0].workspaceId);
  return { ok: true, message: "Signed in" };
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
