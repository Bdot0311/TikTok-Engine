"use client";

import { useState } from "react";
import TopNav from "@/components/layout/TopNav";
import Modal from "@/components/ui/Modal";
import { CampaignStatusBadge } from "@/components/ui/Badge";
import { useStore } from "@/lib/store";
import { NICHES, formatDate, cn, truncate } from "@/lib/utils";
import { Campaign, CampaignStatus } from "@/lib/types";
import {
  Plus, Search, Trash2, Edit2, Target, Users, Video,
  MessageSquare, TrendingUp, MoreVertical, Play, Pause, CheckSquare, X,
} from "lucide-react";

const BLANK: Omit<Campaign, "id" | "totalComments" | "totalReplies" | "conversions"> = {
  name: "", product: "", niche: "Beauty & Skincare", targetAudience: "",
  affiliateLink: "", startDate: new Date().toISOString().split("T")[0],
  endDate: "", status: "active", accountIds: [], videoIds: [], budget: 0, notes: "",
};

export default function CampaignsPage() {
  const { campaigns, accounts, videos, addCampaign, updateCampaign, deleteCampaign, commentLogs } = useStore();
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<CampaignStatus | "all">("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [form, setForm] = useState({ ...BLANK });
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const filtered = campaigns.filter((c) => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.name.toLowerCase().includes(q) || c.product.toLowerCase().includes(q) || c.niche.toLowerCase().includes(q);
    const matchStatus = filterStatus === "all" || c.status === filterStatus;
    return matchSearch && matchStatus;
  });

  function openAdd() { setForm({ ...BLANK }); setEditing(null); setOpen(true); }
  function openEdit(c: Campaign) {
    setForm({ name: c.name, product: c.product, niche: c.niche, targetAudience: c.targetAudience,
      affiliateLink: c.affiliateLink || "", startDate: c.startDate, endDate: c.endDate || "",
      status: c.status, accountIds: c.accountIds, videoIds: c.videoIds, budget: c.budget || 0, notes: c.notes || "" });
    setEditing(c); setOpen(true); setOpenMenuId(null);
  }

  function handleSave() {
    if (!form.name.trim()) return;
    if (editing) updateCampaign(editing.id, form);
    else addCampaign(form);
    setOpen(false);
  }

  function toggleAccountId(id: string) {
    setForm((f) => ({ ...f, accountIds: f.accountIds.includes(id) ? f.accountIds.filter((x) => x !== id) : [...f.accountIds, id] }));
  }
  function toggleVideoId(id: string) {
    setForm((f) => ({ ...f, videoIds: f.videoIds.includes(id) ? f.videoIds.filter((x) => x !== id) : [...f.videoIds, id] }));
  }

  function setStatus(id: string, status: CampaignStatus) {
    updateCampaign(id, { status }); setOpenMenuId(null);
  }

  const detailCampaign = campaigns.find((c) => c.id === detailId);
  const detailLogs = detailCampaign ? commentLogs.filter((l) => l.campaignId === detailId) : [];

  const counts = { active: campaigns.filter((c) => c.status === "active").length, paused: campaigns.filter((c) => c.status === "paused").length, completed: campaigns.filter((c) => c.status === "completed").length };

  return (
    <div>
      <TopNav title="Campaigns" subtitle="Manage affiliate campaign performance" />
      <div className="p-6 space-y-5">

        <div className="grid grid-cols-3 gap-4">
          {(["active", "paused", "completed"] as CampaignStatus[]).map((s) => (
            <button key={s} onClick={() => setFilterStatus(filterStatus === s ? "all" : s)}
              className={cn("card p-4 text-left transition-all", filterStatus === s ? "ring-2 ring-teal-500" : "hover:shadow-md")}>
              <p className="text-xs text-slate-500 capitalize">{s}</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{counts[s]}</p>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Search campaigns..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" />
          </div>
          <button onClick={openAdd} className="btn-primary"><Plus className="w-4 h-4" /> New Campaign</button>
        </div>

        {filtered.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-16 text-center">
            <Target className="w-10 h-10 text-slate-300 mb-3" />
            <p className="text-slate-500 font-medium">No campaigns yet</p>
            <p className="text-slate-400 text-sm mt-1">Create a campaign to start tracking affiliate performance</p>
            <button onClick={openAdd} className="btn-primary mt-4"><Plus className="w-4 h-4" /> New Campaign</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map((c) => {
              const logs = commentLogs.filter((l) => l.campaignId === c.id);
              const replies = logs.reduce((s, l) => s + l.replies, 0);
              const assignedAccounts = accounts.filter((a) => c.accountIds.includes(a.id));
              const assignedVideos = videos.filter((v) => c.videoIds.includes(v.id));
              return (
                <div key={c.id} className="card p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{c.niche} · {c.product}</p>
                    </div>
                    <div className="relative flex items-center gap-2">
                      <CampaignStatusBadge status={c.status} />
                      <button onClick={() => setOpenMenuId(openMenuId === c.id ? null : c.id)} className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center">
                        <MoreVertical className="w-4 h-4 text-slate-400" />
                      </button>
                      {openMenuId === c.id && (
                        <div className="absolute right-0 top-8 w-44 bg-white rounded-xl shadow-xl border border-slate-100 z-10 overflow-hidden">
                          <button onClick={() => openEdit(c)} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"><Edit2 className="w-3.5 h-3.5" /> Edit</button>
                          <button onClick={() => { setDetailId(c.id); setOpenMenuId(null); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"><TrendingUp className="w-3.5 h-3.5" /> View Stats</button>
                          {c.status !== "active" && <button onClick={() => setStatus(c.id, "active")} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-emerald-600 hover:bg-slate-50"><Play className="w-3.5 h-3.5" /> Activate</button>}
                          {c.status === "active" && <button onClick={() => setStatus(c.id, "paused")} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-amber-600 hover:bg-slate-50"><Pause className="w-3.5 h-3.5" /> Pause</button>}
                          {c.status !== "completed" && <button onClick={() => setStatus(c.id, "completed")} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50"><CheckSquare className="w-3.5 h-3.5" /> Complete</button>}
                          <div className="border-t border-slate-100" />
                          <button onClick={() => { deleteCampaign(c.id); setOpenMenuId(null); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-3 mb-3">
                    {[
                      { label: "Comments", value: logs.length, icon: MessageSquare },
                      { label: "Replies", value: replies, icon: TrendingUp },
                      { label: "Accounts", value: assignedAccounts.length, icon: Users },
                      { label: "Videos", value: assignedVideos.length, icon: Video },
                    ].map(({ label, value, icon: Icon }) => (
                      <div key={label} className="bg-slate-50 rounded-lg p-2.5 text-center">
                        <p className="text-lg font-bold text-slate-900">{value}</p>
                        <p className="text-xs text-slate-400">{label}</p>
                      </div>
                    ))}
                  </div>

                  {c.targetAudience && <p className="text-xs text-slate-500 mb-2">Target: {c.targetAudience}</p>}
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-100">
                    <span>Started {formatDate(c.startDate)}</span>
                    {c.endDate && <span>Ends {formatDate(c.endDate)}</span>}
                    {c.conversions > 0 && <span className="text-emerald-600 font-medium">{c.conversions} conversions</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit Campaign" : "New Campaign"} size="xl">
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Campaign Name *</label>
              <input className="input" placeholder="e.g. FitTrack Spring Push" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Product</label>
              <input className="input" placeholder="Affiliate product name" value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} />
            </div>
            <div>
              <label className="label">Niche</label>
              <select className="select" value={form.niche} onChange={(e) => setForm({ ...form, niche: e.target.value })}>
                {NICHES.map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Target Audience</label>
              <input className="input" placeholder="e.g. women 25-40 interested in fitness" value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="label">Affiliate Link</label>
              <input className="input" placeholder="https://..." value={form.affiliateLink} onChange={(e) => setForm({ ...form, affiliateLink: e.target.value })} />
            </div>
            <div>
              <label className="label">Start Date</label>
              <input type="date" className="input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div>
              <label className="label">End Date (optional)</label>
              <input type="date" className="input" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as CampaignStatus })}>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="label">Budget ($)</label>
              <input type="number" className="input" min={0} value={form.budget} onChange={(e) => setForm({ ...form, budget: +e.target.value })} />
            </div>
          </div>

          <div>
            <label className="label">Assign Accounts ({form.accountIds.length} selected)</label>
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-36 overflow-y-auto">
              {accounts.length === 0 ? (
                <p className="text-xs text-slate-400 p-3">No accounts yet — add accounts first</p>
              ) : accounts.map((a) => (
                <label key={a.id} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 cursor-pointer">
                  <input type="checkbox" checked={form.accountIds.includes(a.id)} onChange={() => toggleAccountId(a.id)} className="accent-teal-600" />
                  <span className="text-sm text-slate-700">@{a.username}</span>
                  <span className="text-xs text-slate-400">{a.niche}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Assign Videos ({form.videoIds.length} selected)</label>
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-36 overflow-y-auto">
              {videos.length === 0 ? (
                <p className="text-xs text-slate-400 p-3">No videos yet — add content first</p>
              ) : videos.map((v) => (
                <label key={v.id} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 cursor-pointer">
                  <input type="checkbox" checked={form.videoIds.includes(v.id)} onChange={() => toggleVideoId(v.id)} className="accent-teal-600" />
                  <span className="text-sm text-slate-700 truncate">{truncate(v.title || v.url, 50)}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Notes</label>
            <textarea className="textarea" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Strategy notes, goals..." />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} className="btn-primary" disabled={!form.name.trim()}>
              {editing ? "Save Changes" : "Create Campaign"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Detail Stats Modal */}
      <Modal open={!!detailId} onClose={() => setDetailId(null)} title={detailCampaign?.name ?? "Campaign Stats"} size="lg">
        {detailCampaign && (
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: "Comments", value: detailLogs.length },
                { label: "Replies", value: detailLogs.reduce((s, l) => s + l.replies, 0) },
                { label: "Conversions", value: detailCampaign.conversions },
              ].map(({ label, value }) => (
                <div key={label} className="bg-slate-50 rounded-xl p-4 text-center">
                  <p className="text-2xl font-bold text-slate-900">{value}</p>
                  <p className="text-xs text-slate-500 mt-1">{label}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Recent Comments</p>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {detailLogs.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-4">No comments logged for this campaign</p>
                ) : detailLogs.slice(0, 20).map((log) => {
                  const acc = accounts.find((a) => a.id === log.accountId);
                  return (
                    <div key={log.id} className="p-3 bg-slate-50 rounded-lg">
                      <p className="text-xs font-medium text-teal-700 mb-1">@{acc?.username ?? "?"}</p>
                      <p className="text-sm text-slate-600">{log.text}</p>
                      <p className="text-xs text-slate-400 mt-1">{log.replies} replies · {log.likes} likes</p>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <label className="text-sm text-slate-600 flex items-center gap-2">
                Log conversion:
                <input type="number" className="input !w-20" min={0} defaultValue={detailCampaign.conversions}
                  onBlur={(e) => updateCampaign(detailCampaign.id, { conversions: +e.target.value })} />
              </label>
              <button onClick={() => setDetailId(null)} className="btn-primary">Close</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
