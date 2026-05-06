"use client";

import { useStore } from "@/lib/store";
import TopNav from "@/components/layout/TopNav";
import StatCard from "@/components/ui/StatCard";
import { AccountStatusBadge, CommentStyleBadge, CampaignStatusBadge } from "@/components/ui/Badge";
import {
  Users,
  Video,
  MessageSquare,
  Target,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { formatDateTime, timeAgo, truncate } from "@/lib/utils";

export default function DashboardPage() {
  const { accounts, videos, campaigns, commentLogs, workflowTasks } = useStore();

  const activeAccounts = accounts.filter((a) => a.status === "active").length;
  const flaggedAccounts = accounts.filter((a) => a.status === "flagged").length;
  const activeCampaigns = campaigns.filter((c) => c.status === "active").length;
  const todayStr = new Date().toISOString().split("T")[0];
  const todayComments = commentLogs.filter((l) => l.postedAt.startsWith(todayStr)).length;
  const pendingTasks = workflowTasks.filter((t) => t.status === "pending" && t.scheduledFor.startsWith(todayStr)).length;
  const totalEngagement = commentLogs.reduce((s, l) => s + l.replies + l.likes, 0);
  const recentLogs = commentLogs.slice(0, 6);

  return (
    <div>
      <TopNav title="Dashboard" subtitle={`Today is ${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}`} />
      <div className="p-6 space-y-6">

        {/* Welcome banner (empty state) */}
        {accounts.length === 0 && (
          <div className="card p-6 bg-gradient-to-r from-slate-900 to-teal-900 text-white border-0">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-teal-500/20 rounded-xl flex items-center justify-center">
                <Zap className="w-6 h-6 text-teal-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-semibold">Welcome to TikTok Affiliate Engine</h2>
                <p className="text-slate-300 text-sm mt-1 mb-4">Your growth system is ready. Start by adding TikTok accounts, then target content and generate comments.</p>
                <div className="flex flex-wrap gap-3">
                  <Link href="/accounts" className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500 text-white text-sm font-medium rounded-lg hover:bg-teal-400 transition-colors">
                    <Users className="w-4 h-4" /> Add Accounts
                  </Link>
                  <Link href="/campaigns" className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 text-white text-sm font-medium rounded-lg hover:bg-white/20 transition-colors">
                    <Target className="w-4 h-4" /> Create Campaign
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Active Accounts" value={activeAccounts} subtitle={`${accounts.length} total`} icon={Users} color="teal" trend={flaggedAccounts > 0 ? { value: -flaggedAccounts, label: "flagged" } : undefined} />
          <StatCard title="Comments Today" value={todayComments} subtitle="across all accounts" icon={MessageSquare} color="blue" />
          <StatCard title="Live Campaigns" value={activeCampaigns} subtitle={`${campaigns.length} total`} icon={Target} color="purple" />
          <StatCard title="Total Engagement" value={totalEngagement} subtitle="replies + likes" icon={TrendingUp} color="amber" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activity */}
          <div className="lg:col-span-2 card">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">Recent Comments</h2>
              <Link href="/comments" className="text-xs text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="divide-y divide-slate-50">
              {recentLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <MessageSquare className="w-8 h-8 text-slate-300 mb-2" />
                  <p className="text-slate-400 text-sm">No comments logged yet</p>
                  <Link href="/comments" className="text-teal-600 text-sm mt-1 hover:underline">Generate your first comment</Link>
                </div>
              ) : (
                recentLogs.map((log) => {
                  const account = accounts.find((a) => a.id === log.accountId);
                  const video = videos.find((v) => v.id === log.videoId);
                  return (
                    <div key={log.id} className="px-5 py-3 hover:bg-slate-50 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-slate-700">@{account?.username ?? "unknown"}</span>
                            <CommentStyleBadge style={log.style} />
                          </div>
                          <p className="text-sm text-slate-600 leading-snug">{truncate(log.text, 100)}</p>
                          {video && <p className="text-xs text-slate-400 mt-0.5">{truncate(video.title || video.url, 60)}</p>}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs text-slate-400">{timeAgo(log.postedAt)}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{log.replies} replies · {log.likes} likes</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-4">
            {/* Account Health */}
            <div className="card">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <h2 className="font-semibold text-slate-900">Account Health</h2>
                <Link href="/accounts" className="text-xs text-teal-600 hover:text-teal-700 font-medium">Manage</Link>
              </div>
              <div className="p-4 space-y-2">
                {accounts.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-4">No accounts yet</p>
                ) : (
                  accounts.slice(0, 5).map((account) => (
                    <div key={account.id} className="flex items-center justify-between py-1">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center">
                          <span className="text-white text-xs font-bold">{account.username[0].toUpperCase()}</span>
                        </div>
                        <span className="text-sm text-slate-700">@{account.username}</span>
                      </div>
                      <AccountStatusBadge status={account.status} />
                    </div>
                  ))
                )}
                {accounts.length > 5 && (
                  <p className="text-xs text-slate-400 text-center pt-1">+{accounts.length - 5} more accounts</p>
                )}
              </div>
            </div>

            {/* Today's Tasks */}
            <div className="card">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <h2 className="font-semibold text-slate-900">Today&apos;s Tasks</h2>
                <Link href="/workflow" className="text-xs text-teal-600 hover:text-teal-700 font-medium">View queue</Link>
              </div>
              <div className="p-4 space-y-2">
                {pendingTasks === 0 ? (
                  <div className="text-center py-4">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-1" />
                    <p className="text-sm text-slate-400">All tasks done!</p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 p-3 bg-amber-50 rounded-lg">
                      <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                      <p className="text-sm text-amber-700 font-medium">{pendingTasks} task{pendingTasks !== 1 ? "s" : ""} pending today</p>
                    </div>
                    {workflowTasks
                      .filter((t) => t.status === "pending" && t.scheduledFor.startsWith(todayStr))
                      .slice(0, 3)
                      .map((task) => {
                        const acc = accounts.find((a) => a.id === task.accountId);
                        const vid = videos.find((v) => v.id === task.videoId);
                        return (
                          <div key={task.id} className="flex items-center gap-2 text-xs text-slate-600">
                            <div className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                            <span>@{acc?.username ?? "?"}</span>
                            <span className="text-slate-400">→</span>
                            <span className="truncate">{truncate(vid?.title || "Video", 30)}</span>
                          </div>
                        );
                      })}
                  </>
                )}
              </div>
            </div>

            {/* Alerts */}
            {flaggedAccounts > 0 && (
              <div className="card border-red-200 bg-red-50 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-red-700">{flaggedAccounts} account{flaggedAccounts !== 1 ? "s" : ""} flagged</p>
                    <p className="text-xs text-red-500 mt-0.5">Review account health and pause activity</p>
                    <Link href="/accounts" className="text-xs text-red-600 font-medium hover:underline mt-1 inline-block">Review now →</Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { href: "/accounts", icon: Users, label: "Add Account", desc: "Onboard new TikTok account", color: "text-teal-600" },
            { href: "/content", icon: Video, label: "Target Video", desc: "Add video URL to target", color: "text-blue-600" },
            { href: "/comments", icon: MessageSquare, label: "Generate Comments", desc: "AI comment suggestions", color: "text-purple-600" },
            { href: "/workflow", icon: Clock, label: "View Workflow", desc: "Today's engagement queue", color: "text-amber-600" },
          ].map((action) => (
            <Link key={action.href} href={action.href} className="card p-4 hover:shadow-md transition-shadow group">
              <action.icon className={`w-5 h-5 mb-2 ${action.color}`} />
              <p className="text-sm font-medium text-slate-900 group-hover:text-teal-600 transition-colors">{action.label}</p>
              <p className="text-xs text-slate-400 mt-0.5">{action.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
