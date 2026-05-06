"use client";

import { useState } from "react";
import TopNav from "@/components/layout/TopNav";
import Modal from "@/components/ui/Modal";
import { AccountStatusBadge } from "@/components/ui/Badge";
import { useStore } from "@/lib/store";
import { NICHES, formatDate, getPacingRisk, parseCSVAccounts, cn } from "@/lib/utils";
import {
  Plus,
  Upload,
  Search,
  Trash2,
  Edit2,
  Users,
  MoreVertical,
  CheckCircle2,
  AlertTriangle,
  MinusCircle,
  MessageSquare,
} from "lucide-react";
import { AccountStatus, TikTokAccount } from "@/lib/types";

const BLANK_FORM = {
  username: "",
  displayName: "",
  niche: "Beauty & Skincare",
  affiliateProduct: "",
  audience: "",
  status: "active" as AccountStatus,
  dailyLimit: 20,
  followers: 0,
  notes: "",
};

export default function AccountsPage() {
  const { accounts, addAccount, bulkAddAccounts, updateAccount, deleteAccount, setAccountStatus, getTodayCommentCount } = useStore();
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<AccountStatus | "all">("all");
  const [addOpen, setAddOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editAccount, setEditAccount] = useState<TikTokAccount | null>(null);
  const [form, setForm] = useState({ ...BLANK_FORM });
  const [bulkCSV, setBulkCSV] = useState("");
  const [bulkError, setBulkError] = useState("");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const filtered = accounts.filter((a) => {
    const matchSearch = a.username.toLowerCase().includes(search.toLowerCase()) ||
      a.niche.toLowerCase().includes(search.toLowerCase()) ||
      a.affiliateProduct.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || a.status === filterStatus;
    return matchSearch && matchStatus;
  });

  function openAdd() {
    setForm({ ...BLANK_FORM });
    setEditAccount(null);
    setAddOpen(true);
  }

  function openEdit(account: TikTokAccount) {
    setForm({
      username: account.username,
      displayName: account.displayName,
      niche: account.niche,
      affiliateProduct: account.affiliateProduct,
      audience: account.audience,
      status: account.status,
      dailyLimit: account.dailyLimit,
      followers: account.followers ?? 0,
      notes: account.notes ?? "",
    });
    setEditAccount(account);
    setAddOpen(true);
    setOpenMenuId(null);
  }

  function handleSave() {
    if (!form.username.trim()) return;
    const data = { ...form, username: form.username.replace(/^@/, "").trim() };
    if (editAccount) {
      updateAccount(editAccount.id, data);
    } else {
      addAccount(data);
    }
    setAddOpen(false);
  }

  function handleBulkAdd() {
    setBulkError("");
    const parsed = parseCSVAccounts(bulkCSV);
    if (parsed.length === 0) {
      setBulkError("No valid accounts found. Use format: username, displayName, niche, product, audience");
      return;
    }
    bulkAddAccounts(parsed.map((p) => ({ ...p, status: "active" as AccountStatus, dailyLimit: 20, followers: 0, notes: "" })));
    setBulkOpen(false);
    setBulkCSV("");
  }

  const statusCounts = {
    active: accounts.filter((a) => a.status === "active").length,
    limited: accounts.filter((a) => a.status === "limited").length,
    flagged: accounts.filter((a) => a.status === "flagged").length,
  };

  return (
    <div>
      <TopNav title="Accounts" subtitle="Manage your TikTok account portfolio" />
      <div className="p-6 space-y-5">

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4">
          {(["active", "limited", "flagged"] as AccountStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(filterStatus === s ? "all" : s)}
              className={cn("card p-4 text-left transition-all", filterStatus === s ? "ring-2 ring-teal-500" : "hover:shadow-md")}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500 capitalize">{s}</p>
                {s === "active" && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                {s === "limited" && <MinusCircle className="w-4 h-4 text-amber-500" />}
                {s === "flagged" && <AlertTriangle className="w-4 h-4 text-red-500" />}
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{statusCounts[s]}</p>
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search accounts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setBulkOpen(true)} className="btn-secondary">
              <Upload className="w-4 h-4" /> Bulk Import
            </button>
            <button onClick={openAdd} className="btn-primary">
              <Plus className="w-4 h-4" /> Add Account
            </button>
          </div>
        </div>

        {/* Account Grid */}
        {filtered.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-16 text-center">
            <Users className="w-10 h-10 text-slate-300 mb-3" />
            <p className="text-slate-500 font-medium">No accounts found</p>
            <p className="text-slate-400 text-sm mt-1">Add your first TikTok account to get started</p>
            <button onClick={openAdd} className="btn-primary mt-4">
              <Plus className="w-4 h-4" /> Add Account
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((account) => {
              const todayCount = getTodayCommentCount(account.id);
              const risk = getPacingRisk(todayCount, account.dailyLimit);
              return (
                <div key={account.id} className="card p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center shrink-0">
                        <span className="text-white font-bold">{account.username[0].toUpperCase()}</span>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 leading-tight">@{account.username}</p>
                        <p className="text-xs text-slate-400">{account.displayName}</p>
                      </div>
                    </div>
                    <div className="relative">
                      <button
                        onClick={() => setOpenMenuId(openMenuId === account.id ? null : account.id)}
                        className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center"
                      >
                        <MoreVertical className="w-4 h-4 text-slate-400" />
                      </button>
                      {openMenuId === account.id && (
                        <div className="absolute right-0 top-8 w-44 bg-white rounded-xl shadow-xl border border-slate-100 z-10 overflow-hidden">
                          <button onClick={() => openEdit(account)} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                            <Edit2 className="w-3.5 h-3.5" /> Edit
                          </button>
                          {account.status !== "active" && (
                            <button onClick={() => { setAccountStatus(account.id, "active"); setOpenMenuId(null); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-emerald-600 hover:bg-slate-50">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Set Active
                            </button>
                          )}
                          {account.status !== "limited" && (
                            <button onClick={() => { setAccountStatus(account.id, "limited"); setOpenMenuId(null); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-amber-600 hover:bg-slate-50">
                              <MinusCircle className="w-3.5 h-3.5" /> Set Limited
                            </button>
                          )}
                          {account.status !== "flagged" && (
                            <button onClick={() => { setAccountStatus(account.id, "flagged"); setOpenMenuId(null); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-slate-50">
                              <AlertTriangle className="w-3.5 h-3.5" /> Set Flagged
                            </button>
                          )}
                          <div className="border-t border-slate-100" />
                          <button onClick={() => { deleteAccount(account.id); setOpenMenuId(null); }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <AccountStatusBadge status={account.status} />

                  <div className="mt-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Niche</span>
                      <span className="font-medium text-slate-700">{account.niche}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Product</span>
                      <span className="font-medium text-slate-700 truncate max-w-32">{account.affiliateProduct || "—"}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Audience</span>
                      <span className="font-medium text-slate-700 truncate max-w-32">{account.audience || "—"}</span>
                    </div>
                  </div>

                  {/* Daily pacing */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <MessageSquare className="w-3 h-3 text-slate-400" />
                        <span className="text-slate-500">Daily pacing</span>
                      </div>
                      <span className={cn("font-medium", {
                        "text-emerald-600": risk === "safe",
                        "text-amber-600": risk === "moderate",
                        "text-red-600": risk === "high",
                      })}>
                        {todayCount}/{account.dailyLimit}
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all", {
                          "bg-emerald-500": risk === "safe",
                          "bg-amber-500": risk === "moderate",
                          "bg-red-500": risk === "high",
                        })}
                        style={{ width: `${Math.min((todayCount / account.dailyLimit) * 100, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                    <span>{account.totalComments} total comments</span>
                    <span>Since {formatDate(account.createdAt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={editAccount ? "Edit Account" : "Add Account"} size="md">
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Username *</label>
              <input className="input" placeholder="@username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
            </div>
            <div>
              <label className="label">Display Name</label>
              <input className="input" placeholder="Display Name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Niche</label>
            <select className="select" value={form.niche} onChange={(e) => setForm({ ...form, niche: e.target.value })}>
              {NICHES.map((n) => <option key={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Affiliate Product</label>
            <input className="input" placeholder="e.g. FitTrack Pro Smartwatch" value={form.affiliateProduct} onChange={(e) => setForm({ ...form, affiliateProduct: e.target.value })} />
          </div>
          <div>
            <label className="label">Target Audience</label>
            <input className="input" placeholder="e.g. women 25-35 interested in fitness" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Status</label>
              <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as AccountStatus })}>
                <option value="active">Active</option>
                <option value="limited">Limited</option>
                <option value="flagged">Flagged</option>
              </select>
            </div>
            <div>
              <label className="label">Daily Comment Limit</label>
              <input type="number" className="input" min={1} max={50} value={form.dailyLimit} onChange={(e) => setForm({ ...form, dailyLimit: +e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="textarea" rows={2} placeholder="Optional notes..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setAddOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} className="btn-primary" disabled={!form.username.trim()}>
              {editAccount ? "Save Changes" : "Add Account"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Bulk Import Modal */}
      <Modal open={bulkOpen} onClose={() => setBulkOpen(false)} title="Bulk Import Accounts" size="lg">
        <div className="p-6 space-y-4">
          <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600 font-mono">
            Format (one account per line):<br />
            username, Display Name, Niche, Affiliate Product, Audience<br />
            <span className="text-slate-400">
              fitqueen99, Fitness Queen, Fitness &amp; Health, FitTrack Watch, women 25-35
            </span>
          </div>
          <div>
            <label className="label">Paste Account Data</label>
            <textarea
              className="textarea font-mono text-xs"
              rows={8}
              placeholder={"fitqueen99, Fitness Queen, Fitness & Health, FitTrack Watch, women 25-35\nbeautybae22, Beauty Bae, Beauty & Skincare, GlowSerum Pro, teens and young adults"}
              value={bulkCSV}
              onChange={(e) => { setBulkCSV(e.target.value); setBulkError(""); }}
            />
          </div>
          {bulkError && <p className="text-sm text-red-500">{bulkError}</p>}
          <div className="flex justify-end gap-3">
            <button onClick={() => setBulkOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleBulkAdd} className="btn-primary" disabled={!bulkCSV.trim()}>
              <Upload className="w-4 h-4" /> Import Accounts
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
