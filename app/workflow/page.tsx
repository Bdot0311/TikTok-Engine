"use client";

import { useState, useMemo } from "react";
import TopNav from "@/components/layout/TopNav";
import { TaskStatusBadge, PriorityBadge } from "@/components/ui/Badge";
import { useStore } from "@/lib/store";
import { getPacingRisk, cn, truncate } from "@/lib/utils";
import { WorkflowTask } from "@/lib/types";
import {
  ListTodo, Play, SkipForward, RefreshCw, CheckCircle2,
  Clock, AlertTriangle, ExternalLink, Zap, Calendar,
  ChevronRight, Shield,
} from "lucide-react";
import { format, parseISO, isToday, isTomorrow, formatDistanceToNow } from "date-fns";

const PACING_TIPS = [
  "Space comments at least 20–40 minutes apart per account.",
  "Avoid commenting on the same creator's videos back-to-back.",
  "Newer accounts should stay under 10 comments/day for the first 2 weeks.",
  "Mix comment styles — never post the same format twice in a row.",
  "Take 1–2 days off per account per week to mimic organic behaviour.",
  "Engage with replies before posting new comments on the same video.",
  "Vary your posting hours — don't always post at the same time each day.",
];

export default function WorkflowPage() {
  const { accounts, videos, campaigns, workflowTasks, updateWorkflowTask, deleteWorkflowTask, generateDailyTasks, commentLogs } = useStore();
  const [filter, setFilter] = useState<"all" | "today" | "pending">("today");

  const today = format(new Date(), "yyyy-MM-dd");

  const filtered = useMemo(() => {
    return workflowTasks
      .filter((t) => {
        if (filter === "today") return t.scheduledFor.startsWith(today);
        if (filter === "pending") return t.status === "pending";
        return true;
      })
      .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor));
  }, [workflowTasks, filter, today]);

  const todayPending = workflowTasks.filter((t) => t.status === "pending" && t.scheduledFor.startsWith(today)).length;
  const todayDone = workflowTasks.filter((t) => t.status === "completed" && t.scheduledFor.startsWith(today)).length;
  const todayTotal = todayPending + todayDone;
  const progress = todayTotal > 0 ? (todayDone / todayTotal) * 100 : 0;

  function markDone(task: WorkflowTask) {
    updateWorkflowTask(task.id, { status: "completed" });
    const video = videos.find((v) => v.id === task.videoId);
    if (video) window.open(video.url, "_blank");
  }

  function markSkip(id: string) { updateWorkflowTask(id, { status: "skipped" }); }

  function scheduleLabel(iso: string) {
    const d = parseISO(iso);
    if (isToday(d)) return `Today ${format(d, "h:mm a")}`;
    if (isTomorrow(d)) return `Tomorrow ${format(d, "h:mm a")}`;
    return format(d, "MMM d, h:mm a");
  }

  const accountPacing = useMemo(() => {
    return accounts.map((a) => {
      const todayCount = commentLogs.filter((l) => l.accountId === a.id && l.postedAt.startsWith(today)).length;
      const risk = getPacingRisk(todayCount, a.dailyLimit);
      return { account: a, todayCount, risk };
    });
  }, [accounts, commentLogs, today]);

  const tipOfDay = PACING_TIPS[new Date().getDate() % PACING_TIPS.length];

  return (
    <div>
      <TopNav title="Workflow" subtitle="Daily engagement queue and pacing management" />
      <div className="p-6 space-y-5">

        {/* Day summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 card p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm text-slate-500">Today&apos;s Progress</p>
                <p className="text-2xl font-bold text-slate-900 mt-0.5">{todayDone} / {todayTotal} tasks</p>
              </div>
              <button onClick={generateDailyTasks} className="btn-primary">
                <RefreshCw className="w-4 h-4" /> Generate Today&apos;s Queue
              </button>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-teal-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
            <div className="flex items-center justify-between mt-2 text-xs text-slate-400">
              <span>{todayPending} pending</span>
              <span>{Math.round(progress)}% complete</span>
            </div>
          </div>

          <div className="card p-5 bg-teal-50 border-teal-200">
            <div className="flex items-start gap-2">
              <Shield className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-teal-800 mb-1">Pacing Tip</p>
                <p className="text-xs text-teal-700">{tipOfDay}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Task Queue */}
          <div className="lg:col-span-3 space-y-4">
            {/* Filter tabs */}
            <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1 w-fit">
              {(["today", "pending", "all"] as const).map((f) => (
                <button key={f} onClick={() => setFilter(f)}
                  className={cn("px-4 py-1.5 rounded-md text-sm font-medium transition-all capitalize",
                    filter === f ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700")}>
                  {f === "today" ? "Today" : f === "pending" ? "All Pending" : "All Tasks"}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="card flex flex-col items-center justify-center py-14 text-center">
                <ListTodo className="w-10 h-10 text-slate-300 mb-3" />
                <p className="text-slate-500 font-medium">No tasks for this view</p>
                <p className="text-slate-400 text-sm mt-1">Click &ldquo;Generate Today&apos;s Queue&rdquo; to build your daily plan</p>
                {accounts.length === 0 && <p className="text-xs text-amber-600 mt-2">⚠ Add accounts and campaigns first</p>}
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((task) => {
                  const account = accounts.find((a) => a.id === task.accountId);
                  const video = videos.find((v) => v.id === task.videoId);
                  const campaign = campaigns.find((c) => c.id === task.campaignId);
                  const isPast = new Date(task.scheduledFor) < new Date() && task.status === "pending";
                  return (
                    <div key={task.id} className={cn("card p-4 transition-all",
                      task.status === "completed" ? "opacity-60" : "",
                      isPast && task.status === "pending" ? "border-amber-300 bg-amber-50" : "")}>
                      <div className="flex items-start gap-3">
                        <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                          task.status === "completed" ? "bg-emerald-100" : isPast ? "bg-amber-100" : "bg-slate-100")}>
                          {task.status === "completed"
                            ? <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            : isPast
                            ? <AlertTriangle className="w-4 h-4 text-amber-600" />
                            : <Clock className="w-4 h-4 text-slate-500" />}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="text-sm font-semibold text-slate-900">@{account?.username ?? "?"}</span>
                            <ChevronRight className="w-3 h-3 text-slate-400" />
                            <span className="text-sm text-slate-600 truncate max-w-48">{truncate(video?.title || video?.url || "?", 40)}</span>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap text-xs">
                            <PriorityBadge priority={task.priority} />
                            <TaskStatusBadge status={task.status} />
                            {campaign && <span className="text-slate-400">· {campaign.name}</span>}
                            <span className={cn("font-medium", isPast ? "text-amber-600" : "text-slate-400")}>
                              {scheduleLabel(task.scheduledFor)}
                            </span>
                          </div>
                          {task.notes && <p className="text-xs text-slate-400 mt-1">{task.notes}</p>}
                        </div>

                        {task.status === "pending" && (
                          <div className="flex items-center gap-2 shrink-0">
                            {video && (
                              <a href={video.url} target="_blank" rel="noopener noreferrer"
                                className="btn-secondary !px-2 !py-1.5" title="Open video">
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button onClick={() => markDone(task)} className="btn-primary !px-3 !py-1.5 !text-xs">
                              <Play className="w-3 h-3" /> Go
                            </button>
                            <button onClick={() => markSkip(task.id)} className="btn-secondary !px-2 !py-1.5">
                              <SkipForward className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pacing sidebar */}
          <div className="space-y-4">
            <div className="card p-4">
              <h3 className="font-semibold text-slate-900 text-sm mb-3 flex items-center gap-2">
                <Zap className="w-4 h-4 text-teal-600" /> Account Pacing
              </h3>
              {accountPacing.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-2">No accounts yet</p>
              ) : (
                <div className="space-y-3">
                  {accountPacing.map(({ account, todayCount, risk }) => (
                    <div key={account.id}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-700 font-medium truncate max-w-24">@{account.username}</span>
                        <span className={cn("font-semibold", {
                          "text-emerald-600": risk === "safe",
                          "text-amber-600": risk === "moderate",
                          "text-red-600": risk === "high",
                        })}>{todayCount}/{account.dailyLimit}</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className={cn("h-full rounded-full transition-all", {
                          "bg-emerald-500": risk === "safe",
                          "bg-amber-500": risk === "moderate",
                          "bg-red-500": risk === "high",
                        })} style={{ width: `${Math.min((todayCount / account.dailyLimit) * 100, 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Suggested schedule */}
            <div className="card p-4">
              <h3 className="font-semibold text-slate-900 text-sm mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600" /> Recommended Windows
              </h3>
              <div className="space-y-2 text-xs">
                {[
                  { time: "7:00 – 9:00 AM", label: "Morning wave", heat: "high" },
                  { time: "12:00 – 1:00 PM", label: "Lunch peak", heat: "medium" },
                  { time: "5:00 – 7:00 PM", label: "After-work surge", heat: "high" },
                  { time: "9:00 – 11:00 PM", label: "Late evening", heat: "medium" },
                ].map(({ time, label, heat }) => (
                  <div key={time} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-700">{time}</p>
                      <p className="text-slate-400">{label}</p>
                    </div>
                    <span className={cn("badge text-xs", heat === "high" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700")}>
                      {heat === "high" ? "Best" : "Good"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
