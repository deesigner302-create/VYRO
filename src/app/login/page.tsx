import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureDemoWorkspace } from "@/lib/bootstrap";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in · VYRO" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const params = await searchParams;
  if (process.env.VYRO_PUBLIC_PREVIEW === "1") await ensureDemoWorkspace();
  if (process.env.VYRO_PUBLIC_PREVIEW === "1") redirect("/overview");
  const session = await getSession({ allowDemoFallback: false });
  if (session) redirect("/overview");

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-[#1b1830] p-10 text-white lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background:
              "radial-gradient(120% 90% at 10% 0%, #7a6ff0 0%, #4a41c4 38%, #241f45 78%, #1b1830 100%)",
          }}
        />
        <div
          className="pointer-events-none absolute -right-24 top-1/3 h-[420px] w-[420px] rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #a99bff 0%, transparent 70%)" }}
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-[17px] font-bold backdrop-blur">V</span>
            <div>
              <p className="text-[18px] font-bold tracking-[-0.03em]">VYRO</p>
              <p className="text-[11px] uppercase tracking-[0.16em] text-white/55">Social workspace</p>
            </div>
          </div>
        </div>

        <div className="relative max-w-md">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11.5px] font-medium text-white/85">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
            Private workspace · sign in
          </p>
          <h1 className="text-[34px] font-semibold leading-[1.12] tracking-[-0.03em] xl:text-[42px]">
            Social media, orchestrated.
          </h1>
          <p className="mt-4 text-[14.5px] leading-relaxed text-white/70">
            Plan, publish and measure everything across Instagram, Facebook, TikTok, YouTube and LinkedIn — from one calm,
            premium workspace.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              { label: "Reach (30d)", value: "247.8K" },
              { label: "Engagement", value: "6.85%" },
              { label: "Followers", value: "42.9K" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
                <p className="text-[10.5px] uppercase tracking-[0.08em] text-white/55">{item.label}</p>
                <p className="mt-1 text-[18px] font-semibold tracking-[-0.02em]">{item.value}</p>
              </div>
            ))}
          </div>
          <ul className="mt-8 space-y-2 text-[12.5px] text-white/65">
            {[
              "Manage campaigns, content drafts and approvals",
              "Content calendar, publishing queue and team workflows",
              "Content library, campaigns and simulated inbox",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#a99bff]" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-[11.5px] text-white/50">
          <span>© {new Date().getFullYear()} VYRO</span>
          <span>·</span>
          <span>Product demo. No live social accounts are connected.</span>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center bg-[#f7f7fa] px-5 py-10 sm:px-8">
        <LoginForm sessionReason={params.reason} allowSignup={process.env.VYRO_ENABLE_SIGNUP === "1"} />
      </div>
    </div>
  );
}
