import Link from "next/link";
import { ArrowUpRight, BookOpen, Bug, Compass, LifeBuoy, Mail, MessageCircle, Sparkles } from "lucide-react";
import { Badge, Card, CardHeader, DemoBadge, PageHeader } from "@/components/ui";

export const metadata = { title: "Help & support · VYRO" };

const FAQS = [
  {
    question: "Is any content published to a real social platform?",
    answer:
      "Not yet. VYRO stores your content in the workspace. External publishing requires the appropriate social platform API integration and permissions.",
  },
  {
    question: "How do approvals work?",
    answer:
      "Workspaces can require review before publishing. Editors who schedule content send it to In review. Owners and admins approve it in the publishing queue, after which it can be scheduled. This is enforced in the server action layer, not just in the UI.",
  },
  {
    question: "Who can connect integrations or manage the team?",
    answer:
      "Owners and admins can connect accounts, update workspace settings and invite team members. Owners alone can change roles, remove members or delete campaigns. Editors manage content, media, campaigns and inbox replies. Viewers are read-only.",
  },
  {
    question: "Where are uploaded files stored?",
    answer:
      "Uploaded images and video are stored in the workspace database and served through a private media endpoint. Files are limited to 6 MB per upload in this workspace.",
  },
  {
    question: "Can I export reports?",
    answer:
      "Yes. Generate a report from the reports page, then export the stored snapshot as CSV or open the print view to save as PDF from your browser.",
  },
  {
    question: "How do date range filters work?",
    answer:
      "The range selector in the top bar adds a range parameter to the current URL. Dashboards, analytics, audience and reports all recompute from stored data for that exact period. Custom ranges accept any start and end date.",
  },
];

export default function HelpPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={<div className="mb-2"><DemoBadge label="Workspace" /></div>}
        title="Help & support"
        description="Everything you need to move through the VYRO workflow — from first draft to exported report."
        actions={
          <a href="/settings" className="btn-primary btn-sm">
            <Mail className="h-3.5 w-3.5" /> Workspace settings
          </a>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Compass, title: "Guided workflow", body: "Dashboard → studio → calendar → queue → reports.", href: "/overview", cta: "Start at overview" },
          { icon: BookOpen, title: "Content library", body: "Upload and organise media, then reuse it in posts.", href: "/library", cta: "Open library" },
          { icon: MessageCircle, title: "Social inbox", body: "Organize conversations in your workspace.", href: "/inbox", cta: "Open inbox" },
          { icon: Sparkles, title: "Reports", body: "Generate, print or export performance snapshots.", href: "/reports", cta: "Build a report" },
        ].map((item) => (
          <Card key={item.title} className="card-hover p-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--app-border)] bg-[var(--surface-soft)] text-[var(--accent-text)]">
              <item.icon className="h-4 w-4" />
            </span>
            <p className="mt-2 text-[12.5px] font-semibold">{item.title}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">{item.body}</p>
            <Link href={item.href} className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-text)] hover:underline">
              {item.cta} <ArrowUpRight className="h-3 w-3" />
            </Link>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Frequently asked questions" subtitle="Answers about local mode, permissions and data." />
          <div className="divide-y divide-[#f4f4f8] px-4 pb-2 sm:px-5">
            {FAQS.map((faq) => (
              <details key={faq.question} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-[12.5px] font-medium text-[var(--text-primary)]">
                  <span className="text-[#a99bff] transition group-open:rotate-90">▸</span>
                  {faq.question}
                </summary>
                <p className="mt-1.5 pl-5 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">{faq.answer}</p>
              </details>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center gap-2">
              <LifeBuoy className="h-4 w-4 text-[var(--accent-text)]" />
              <h2 className="text-[13px] font-semibold">Support</h2>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--text-muted)]">
              For assistance with account setup and integrations, use the available documentation. Social messaging requires an active connection.
            </p>
            <div className="mt-3 space-y-1.5 text-[11.5px]">
              <p className="flex items-center justify-between"><span className="text-[var(--text-muted)]">Workspace</span><span className="font-medium">Vyro Studio</span></p>
              <p className="flex items-center justify-between"><span className="text-[var(--text-muted)]">Environment</span><Badge tone="violet">Local workspace</Badge></p>
              <p className="flex items-center justify-between"><span className="text-[var(--text-muted)]">Plan</span><span className="font-medium">Studio</span></p>
            </div>
            <a href="/settings" className="btn-secondary btn-sm mt-3 w-full">
              <Mail className="h-3.5 w-3.5" /> Workspace settings
            </a>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2">
              <Bug className="h-4 w-4 text-[#f59e0b]" />
              <h2 className="text-[13px] font-semibold">Keyboard shortcuts</h2>
            </div>
            <ul className="mt-2 space-y-1.5 text-[11.5px]">
              {[
                ["Global search", "Type in the top bar"],
                ["Create content", "Click the sidebar CTA"],
                ["Close dialogs", "Esc or click the backdrop"],
                ["Sidebar collapse", "Chevron in the sidebar header"],
              ].map(([action, shortcut]) => (
                <li key={action} className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">{action}</span>
                  <span className="rounded border border-[var(--app-border)] bg-[var(--surface-soft)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">{shortcut}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
