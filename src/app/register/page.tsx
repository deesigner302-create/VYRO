import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { RegisterForm } from "./register-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create account · VYRO" };

export default async function RegisterPage() {
  if (process.env.VYRO_PUBLIC_PREVIEW === "1" || process.env.VYRO_ENABLE_SIGNUP !== "1") redirect("/login");
  const session = await getSession();
  if (session) redirect("/overview");
  return <main className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-4 py-12"><RegisterForm requiresCode={Boolean(process.env.VYRO_SIGNUP_ACCESS_CODE)} /></main>;
}
