"use client";

import { Bell, Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { timeAgo } from "@/lib/utils";

interface TopNavProps {
  title: string;
  subtitle?: string;
}

export default function TopNav({ title, subtitle }: TopNavProps) {
  const { commentLogs, accounts } = useStore();
  const recentLog = commentLogs[0];
  const recentAccount = recentLog ? accounts.find((a) => a.id === recentLog.accountId) : null;

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-30">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        {recentLog && (
          <p className="text-xs text-slate-400 hidden md:block">
            Last post: <span className="text-slate-600 font-medium">@{recentAccount?.username}</span>{" "}
            {timeAgo(recentLog.postedAt)}
          </p>
        )}
        <div className="w-px h-5 bg-slate-200" />
        <button className="w-9 h-9 rounded-lg hover:bg-slate-100 flex items-center justify-center transition-colors">
          <Bell className="w-4 h-4 text-slate-500" />
        </button>
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
          <span className="text-white text-xs font-semibold">TE</span>
        </div>
      </div>
    </header>
  );
}
