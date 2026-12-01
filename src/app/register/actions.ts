"use server";

import crypto from "node:crypto";
import { db } from "@/db";
import { members, users, workspaces } from "@/db/schema";
import { createSession, hashPassword, type ActionResult } from "@/lib/auth";

export async function registerAction(input: { name: string; email: string; password: string; accessCode: string }): Promise<ActionResult> {
  if (process.env.VYRO_PUBLIC_PREVIEW === "1" || process.env.VYRO_ENABLE_SIGNUP !== "1") {
    return { ok: false, error: "Registration isn't available." };
  }
  if (process.env.VYRO_SIGNUP_ACCESS_CODE && input.accessCode !== process.env.VYRO_SIGNUP_ACCESS_CODE) {
    return { ok: false, error: "The invite code is incorrect." };
  }
  const name = input.name?.trim() ?? "";
  const email = input.email?.trim().toLowerCase() ?? "";
  const password = input.password ?? "";
  if (name.length < 2 || name.length > 80) return { ok: false, error: "Name must be between 2 and 80 characters." };
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email address." };
  if (password.length < 12 || password.length > 128) return { ok: false, error: "Use a password between 12 and 128 characters." };
  if (["alex@vyro.studio", "maya@vyro.studio", "jordan@vyro.studio", "priya@vyro.studio"].includes(email)) {
    return { ok: false, error: "This email is reserved for sample data. Use another email." };
  }
  try {
    const created = await db.transaction(async (tx) => {
      const initials = name.split(/\s+/).slice(0, 2).map(piece => piece[0]?.toUpperCase() ?? "").join("") || "V";
      const [user] = await tx.insert(users).values({
        name, email, passwordHash: hashPassword(password), initials, avatarColor: "#635BDB", jobTitle: "Workspace owner",
      }).returning({ id: users.id });
      const slug = `workspace-${crypto.randomBytes(9).toString("hex")}`;
      const [workspace] = await tx.insert(workspaces).values({
        name: `${name}'s Workspace`, slug, plan: "Free Beta", seats: 1,
      }).returning({ id: workspaces.id });
      await tx.insert(members).values({ userId: user.id, workspaceId: workspace.id, role: "owner", status: "active" });
      return { userId: user.id, workspaceId: workspace.id };
    });
    await createSession(created.userId, created.workspaceId);
    return { ok: true, message: "Account created." };
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      return { ok: false, error: "This email is already registered. Sign in instead." };
    }
    console.error("[vyro] registration error", error);
    return { ok: false, error: "Unable to create account. Please try again." };
  }
}
