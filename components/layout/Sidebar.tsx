"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Video,
  MessageSquare,
  Target,
  BarChart3,
  ListTodo,
  Zap,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/accounts", label: "Accounts", icon: Users },
  { href: "/emails", label: "Email Accounts", icon: Mail },
  { href: "/content", label: "Content", icon: Video },
  { href: "/comments", label: "Comments", icon: MessageSquare },
  { href: "/campaigns", label: "Campaigns", icon: Target },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/workflow", label: "Workflow", icon: ListTodo },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { accounts, campaigns, workflowTasks, emailAccounts } = useStore();

  const activeAccounts = accounts.filter((a) => a.status === "active").length;
  const activeCampaigns = campaigns.filter((c) => c.status === "active").length;
  const pendingTasks = workflowTasks.filter((t) => t.status === "pending" && t.scheduledFor.startsWith(new Date().toISOString().split("T")[0])).length;

  const freshEmails = emailAccounts.filter((e) => e.status === "fresh").length;
  const badges: Record<string, number> = {
    "/accounts": accounts.filter((a) => a.status === "flagged").length,
    "/emails": freshEmails,
    "/workflow": pendingTasks,
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-slate-900 flex flex-col z-40">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-slate-800">
        <div className="w-8 h-8 bg-gradient-to-br from-teal-400 to-teal-600 rounded-lg flex items-center justify-center">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <div>
          <p className="text-white font-semibold text-sm leading-tight">TikTok Engine</p>
          <p className="text-slate-500 text-xs">Growth System</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
          const badge = badges[href];
          return (
            <Link
              key={href}
              href={href}
              className={cn(isActive ? "sidebar-link-active" : "sidebar-link")}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1">{label}</span>
              {badge ? (
                <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                  {badge > 9 ? "9+" : badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      {/* Footer stats */}
      <div className="px-4 py-4 border-t border-slate-800 space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Active Accounts</span>
          <span className="text-teal-400 font-medium">{activeAccounts}</span>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Live Campaigns</span>
          <span className="text-teal-400 font-medium">{activeCampaigns}</span>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Tasks Today</span>
          <span className="text-amber-400 font-medium">{pendingTasks}</span>
        </div>
      </div>
    </aside>
  );
}
