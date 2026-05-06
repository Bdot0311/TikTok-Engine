"use client";

import { useMemo } from "react";
import TopNav from "@/components/layout/TopNav";
import StatCard from "@/components/ui/StatCard";
import { useStore } from "@/lib/store";
import { formatDate, styleLabel, cn } from "@/lib/utils";
import { CommentStyle } from "@/lib/types";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import { MessageSquare, TrendingUp, Users, Target, Activity } from "lucide-react";
import { subDays, format, parseISO, startOfDay } from "date-fns";

const STYLE_COLORS: Record<CommentStyle, string> = {
  question: "#3b82f6",
  value_add: "#10b981",
  curiosity_hook: "#8b5cf6",
  soft_cta: "#f97316",
};

const CHART_COLORS = ["#14b8a6", "#3b82f6", "#8b5cf6", "#f97316", "#ec4899", "#f59e0b"];

export default function AnalyticsPage() {
  const { accounts, commentLogs, campaigns, videos } = useStore();

  const last14Days = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const d = subDays(new Date(), 13 - i);
      const key = format(d, "yyyy-MM-dd");
      const dayLogs = commentLogs.filter((l) => l.postedAt.startsWith(key));
      return {
        date: format(d, "MMM d"),
        comments: dayLogs.length,
        replies: dayLogs.reduce((s, l) => s + l.replies, 0),
        likes: dayLogs.reduce((s, l) => s + l.likes, 0),
      };
    });
  }, [commentLogs]);

  const byAccount = useMemo(() => {
    return accounts
      .map((a) => {
        const logs = commentLogs.filter((l) => l.accountId === a.id);
        return { name: "@" + a.username, comments: logs.length, replies: logs.reduce((s, l) => s + l.replies, 0) };
      })
      .sort((a, b) => b.comments - a.comments)
      .slice(0, 8);
  }, [accounts, commentLogs]);

  const byStyle = useMemo(() => {
    const styles: CommentStyle[] = ["question", "value_add", "curiosity_hook", "soft_cta"];
    return styles.map((s) => ({
      name: styleLabel(s),
      value: commentLogs.filter((l) => l.style === s).length,
      color: STYLE_COLORS[s],
    })).filter((s) => s.value > 0);
  }, [commentLogs]);

  const byCampaign = useMemo(() => {
    return campaigns
      .map((c) => ({
        name: c.name.length > 20 ? c.name.slice(0, 18) + "…" : c.name,
        comments: commentLogs.filter((l) => l.campaignId === c.id).length,
        conversions: c.conversions,
      }))
      .sort((a, b) => b.comments - a.comments)
      .slice(0, 6);
  }, [campaigns, commentLogs]);

  const totalComments = commentLogs.length;
  const totalReplies = commentLogs.reduce((s, l) => s + l.replies, 0);
  const totalLikes = commentLogs.reduce((s, l) => s + l.likes, 0);
  const totalConversions = campaigns.reduce((s, c) => s + c.conversions, 0);
  const today = format(new Date(), "yyyy-MM-dd");
  const todayComments = commentLogs.filter((l) => l.postedAt.startsWith(today)).length;
  const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");
  const yesterdayComments = commentLogs.filter((l) => l.postedAt.startsWith(yesterday)).length;
  const growthPct = yesterdayComments > 0 ? Math.round(((todayComments - yesterdayComments) / yesterdayComments) * 100) : 0;
  const engagementRate = totalComments > 0 ? ((totalReplies / totalComments) * 100).toFixed(1) : "0";

  const topVideo = useMemo(() => {
    const map: Record<string, number> = {};
    commentLogs.forEach((l) => { map[l.videoId] = (map[l.videoId] || 0) + 1; });
    const topId = Object.entries(map).sort((a, b) => b[1] - a[1])[0]?.[0];
    return videos.find((v) => v.id === topId);
  }, [commentLogs, videos]);

  return (
    <div>
      <TopNav title="Analytics" subtitle="Performance metrics and growth trends" />
      <div className="p-6 space-y-6">

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Comments" value={totalComments} subtitle={`${todayComments} today`} icon={MessageSquare} color="teal" trend={yesterdayComments > 0 ? { value: growthPct, label: "vs yesterday" } : undefined} />
          <StatCard title="Total Replies" value={totalReplies} subtitle={`${engagementRate}% reply rate`} icon={TrendingUp} color="blue" />
          <StatCard title="Total Likes" value={totalLikes} subtitle="across all comments" icon={Activity} color="purple" />
          <StatCard title="Conversions" value={totalConversions} subtitle={`across ${campaigns.length} campaigns`} icon={Target} color="amber" />
        </div>

        {/* Activity over time */}
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Activity — Last 14 Days</h2>
          {totalComments === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">Start posting comments to see activity trends</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={last14Days} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="comments" stroke="#14b8a6" strokeWidth={2} dot={false} name="Comments" />
                <Line type="monotone" dataKey="replies" stroke="#3b82f6" strokeWidth={2} dot={false} name="Replies" />
                <Line type="monotone" dataKey="likes" stroke="#8b5cf6" strokeWidth={2} dot={false} name="Likes" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* By Account */}
          <div className="card p-5">
            <h2 className="font-semibold text-slate-900 mb-4">Comments by Account</h2>
            {byAccount.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={byAccount} margin={{ top: 5, right: 10, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} angle={-30} textAnchor="end" interval={0} />
                  <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Bar dataKey="comments" fill="#14b8a6" radius={[4, 4, 0, 0]} name="Comments" />
                  <Bar dataKey="replies" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Replies" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* By Style (Pie) */}
          <div className="card p-5">
            <h2 className="font-semibold text-slate-900 mb-4">Comments by Style</h2>
            {byStyle.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={byStyle} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {byStyle.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Campaign Performance */}
        {byCampaign.length > 0 && (
          <div className="card p-5">
            <h2 className="font-semibold text-slate-900 mb-4">Campaign Performance</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={byCampaign} margin={{ top: 5, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} angle={-20} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Bar dataKey="comments" fill="#14b8a6" radius={[4, 4, 0, 0]} name="Comments" />
                <Bar dataKey="conversions" fill="#f97316" radius={[4, 4, 0, 0]} name="Conversions" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Account table */}
        <div className="card">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Account Performance Table</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500 uppercase tracking-wide">
                  <th className="text-left px-5 py-3">Account</th>
                  <th className="text-left px-5 py-3">Niche</th>
                  <th className="text-right px-5 py-3">Comments</th>
                  <th className="text-right px-5 py-3">Replies</th>
                  <th className="text-right px-5 py-3">Likes</th>
                  <th className="text-right px-5 py-3">Reply Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {accounts.length === 0 ? (
                  <tr><td colSpan={6} className="text-center text-slate-400 py-8">No accounts yet</td></tr>
                ) : accounts.map((a) => {
                  const logs = commentLogs.filter((l) => l.accountId === a.id);
                  const replies = logs.reduce((s, l) => s + l.replies, 0);
                  const likes = logs.reduce((s, l) => s + l.likes, 0);
                  const rr = logs.length > 0 ? ((replies / logs.length) * 100).toFixed(1) : "—";
                  return (
                    <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3 font-medium text-slate-900">@{a.username}</td>
                      <td className="px-5 py-3 text-slate-500">{a.niche}</td>
                      <td className="px-5 py-3 text-right text-slate-700">{logs.length}</td>
                      <td className="px-5 py-3 text-right text-slate-700">{replies}</td>
                      <td className="px-5 py-3 text-right text-slate-700">{likes}</td>
                      <td className={cn("px-5 py-3 text-right font-medium", rr !== "—" && +rr > 20 ? "text-emerald-600" : "text-slate-500")}>{rr}{rr !== "—" ? "%" : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top video */}
        {topVideo && (
          <div className="card p-5 flex items-start gap-4">
            <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-red-500 rounded-lg flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Top Performing Video</p>
              <p className="font-semibold text-slate-900">{topVideo.title || topVideo.url}</p>
              <p className="text-sm text-slate-500 mt-0.5">
                {commentLogs.filter((l) => l.videoId === topVideo.id).length} comments · {topVideo.niche} · by @{topVideo.creator || "unknown"}
              </p>
              <a href={topVideo.url} target="_blank" rel="noopener noreferrer" className="text-xs text-teal-600 hover:underline mt-1 inline-block">Open on TikTok →</a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
