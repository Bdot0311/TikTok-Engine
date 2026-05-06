"use client";

import { useState, useMemo } from "react";
import TopNav from "@/components/layout/TopNav";
import Modal from "@/components/ui/Modal";
import { useStore } from "@/lib/store";
import { EmailAccount, EmailProvider, EmailStatus } from "@/lib/types";
import { formatDate, cn, generateId } from "@/lib/utils";
import {
  Plus, Upload, Search, Trash2, Edit2, Mail, Link2, Copy,
  Check, Eye, EyeOff, ShieldCheck, AlertTriangle, CheckCircle2,
  MinusCircle, Ban, Sparkles, BookOpen, ChevronDown, ChevronUp,
  RefreshCw, ExternalLink, X,
} from "lucide-react";

// ── Types ───────────────────────────────────────────────────────────────────

type NameStyle = "firstname" | "generic" | "random";

const STATUS_META: Record<EmailStatus, { label: string; color: string; icon: React.ElementType }> = {
  fresh:     { label: "Fresh",     color: "bg-blue-100 text-blue-700",    icon: Sparkles },
  verified:  { label: "Verified",  color: "bg-emerald-100 text-emerald-700", icon: CheckCircle2 },
  linked:    { label: "Linked",    color: "bg-teal-100 text-teal-700",    icon: Link2 },
  suspended: { label: "Suspended", color: "bg-amber-100 text-amber-700",  icon: MinusCircle },
  banned:    { label: "Banned",    color: "bg-red-100 text-red-700",      icon: Ban },
};

const PROVIDER_DOMAINS: Record<EmailProvider, string> = {
  hotmail: "hotmail.com",
  outlook: "outlook.com",
  gmail:   "gmail.com",
  yahoo:   "yahoo.com",
  other:   "mail.com",
};

// ── Helpers ─────────────────────────────────────────────────────────────────

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const FIRST_NAMES = ["emma","sophia","olivia","ava","mia","lily","chloe","ella","grace","zoe","liam","noah","ethan","mason","lucas","aiden","jacob","james","logan","ryan","alex","jordan","taylor","morgan","riley","casey","drew","blake","cameron","quinn"];
const LAST_NAMES  = ["smith","jones","brown","davis","wilson","moore","taylor","anderson","thomas","jackson","white","harris","martin","garcia","lee","walker","hall","allen","young","king"];
const ADJECTIVES  = ["cool","bright","swift","bold","wild","deep","fresh","sharp","calm","keen","quick","pure","true","real","live"];
const NOUNS       = ["vibes","wave","spark","drift","bloom","rise","flow","edge","peak","pulse","glow","haze","rush","leap","stride"];

function generateUsername(style: NameStyle, provider: EmailProvider, birthYear: number): string {
  const domain = PROVIDER_DOMAINS[provider];
  const suffix = () => randInt(10, 9999);
  let local = "";
  if (style === "firstname") {
    const fn = FIRST_NAMES[randInt(0, FIRST_NAMES.length - 1)];
    const ln = LAST_NAMES[randInt(0, LAST_NAMES.length - 1)];
    const sep = Math.random() > 0.5 ? "." : "_";
    local = `${fn}${sep}${ln}${Math.random() > 0.6 ? suffix() : ""}`;
  } else if (style === "generic") {
    const adj = ADJECTIVES[randInt(0, ADJECTIVES.length - 1)];
    const noun = NOUNS[randInt(0, NOUNS.length - 1)];
    local = `${adj}${noun}${suffix()}`;
  } else {
    const chars = "abcdefghijklmnopqrstuvwxyz";
    local = Array.from({ length: randInt(6, 10) }, () => chars[randInt(0, chars.length - 1)]).join("") + suffix();
  }
  return `${local}@${domain}`;
}

function generatePassword(): string {
  const upper  = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower  = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const syms   = "!@#$%&*";
  const pick   = (s: string) => s[randInt(0, s.length - 1)];
  const base   = [pick(upper), pick(lower), pick(lower), pick(digits), pick(digits), pick(syms)];
  for (let i = 0; i < randInt(3, 5); i++) base.push(pick(lower + digits));
  return base.sort(() => Math.random() - 0.5).join("");
}

function parseBulkCSV(csv: string): Array<Omit<EmailAccount, "id" | "createdAt">> {
  return csv.trim().split("\n").filter(Boolean).map((line) => {
    const [email, password, provider, status, notes] = line.split(",").map((s) => s.trim());
    if (!email || !password) return null;
    return {
      email: email.toLowerCase(),
      password,
      provider: (["hotmail","outlook","gmail","yahoo"].includes(provider ?? "") ? provider : "hotmail") as EmailProvider,
      status: (["fresh","verified","linked","suspended","banned"].includes(status ?? "") ? status : "fresh") as EmailStatus,
      notes: notes || "",
      phoneVerified: false,
      twoFactorEnabled: false,
    };
  }).filter(Boolean) as Array<Omit<EmailAccount, "id" | "createdAt">>;
}

// ── Component ────────────────────────────────────────────────────────────────

const BLANK_FORM = {
  email: "", password: "", recoveryEmail: "", provider: "hotmail" as EmailProvider,
  status: "fresh" as EmailStatus, linkedTikTokId: "", birthYear: 2000,
  phoneVerified: false, twoFactorEnabled: false, notes: "", proxyUsed: "",
};

export default function EmailsPage() {
  const { emailAccounts, accounts, addEmailAccount, bulkAddEmailAccounts, updateEmailAccount, deleteEmailAccount, setEmailStatus, linkEmailToTikTok } = useStore();

  const [search, setSearch]           = useState("");
  const [filterStatus, setFilterStatus] = useState<EmailStatus | "all">("all");
  const [addOpen, setAddOpen]         = useState(false);
  const [bulkOpen, setBulkOpen]       = useState(false);
  const [genOpen, setGenOpen]         = useState(false);
  const [guideOpen, setGuideOpen]     = useState(false);
  const [editEmail, setEditEmail]     = useState<EmailAccount | null>(null);
  const [form, setForm]               = useState({ ...BLANK_FORM });
  const [bulkCSV, setBulkCSV]         = useState("");
  const [bulkError, setBulkError]     = useState("");
  const [shownPwds, setShownPwds]     = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId]       = useState<string | null>(null);

  // Generator state
  const [genCount, setGenCount]       = useState(10);
  const [genProvider, setGenProvider] = useState<EmailProvider>("hotmail");
  const [genStyle, setGenStyle]       = useState<NameStyle>("firstname");
  const [genBirthYear, setGenBirthYear] = useState(1995);
  const [genPreview, setGenPreview]   = useState<Array<{ email: string; password: string }>>([]);

  const filtered = useMemo(() => emailAccounts.filter((e) => {
    const q = search.toLowerCase();
    const matchSearch = !q || e.email.toLowerCase().includes(q) || (e.notes || "").toLowerCase().includes(q);
    const matchStatus = filterStatus === "all" || e.status === filterStatus;
    return matchSearch && matchStatus;
  }), [emailAccounts, search, filterStatus]);

  const counts = useMemo(() => ({
    all:       emailAccounts.length,
    fresh:     emailAccounts.filter((e) => e.status === "fresh").length,
    verified:  emailAccounts.filter((e) => e.status === "verified").length,
    linked:    emailAccounts.filter((e) => e.status === "linked").length,
    suspended: emailAccounts.filter((e) => e.status === "suspended").length,
    banned:    emailAccounts.filter((e) => e.status === "banned").length,
  }), [emailAccounts]);

  // ── Actions ──────────────────────────────────────────────────────────────

  function openAdd() { setForm({ ...BLANK_FORM }); setEditEmail(null); setAddOpen(true); }
  function openEdit(e: EmailAccount) {
    setForm({ email: e.email, password: e.password, recoveryEmail: e.recoveryEmail || "",
      provider: e.provider, status: e.status, linkedTikTokId: e.linkedTikTokId || "",
      birthYear: e.birthYear || 2000, phoneVerified: e.phoneVerified,
      twoFactorEnabled: e.twoFactorEnabled, notes: e.notes || "", proxyUsed: e.proxyUsed || "" });
    setEditEmail(e); setAddOpen(true);
  }

  function handleSave() {
    if (!form.email.trim() || !form.password.trim()) return;
    const data = { ...form, email: form.email.toLowerCase().trim() };
    if (editEmail) {
      updateEmailAccount(editEmail.id, data);
      if (data.linkedTikTokId && data.linkedTikTokId !== editEmail.linkedTikTokId) {
        linkEmailToTikTok(editEmail.id, data.linkedTikTokId);
      }
    } else {
      addEmailAccount(data);
    }
    setAddOpen(false);
  }

  function handleBulkImport() {
    setBulkError("");
    const parsed = parseBulkCSV(bulkCSV);
    if (parsed.length === 0) { setBulkError("No valid rows found. Format: email, password, provider (optional), status (optional)"); return; }
    bulkAddEmailAccounts(parsed);
    setBulkOpen(false); setBulkCSV("");
  }

  function previewGenerate() {
    setGenPreview(Array.from({ length: Math.min(genCount, 5) }, () => ({
      email: generateUsername(genStyle, genProvider, genBirthYear),
      password: generatePassword(),
    })));
  }

  function handleGenerate() {
    const accounts = Array.from({ length: genCount }, () => ({
      email: generateUsername(genStyle, genProvider, genBirthYear),
      password: generatePassword(),
      provider: genProvider,
      status: "fresh" as EmailStatus,
      phoneVerified: false,
      twoFactorEnabled: false,
      birthYear: genBirthYear,
    }));
    bulkAddEmailAccounts(accounts);
    setGenOpen(false); setGenPreview([]);
  }

  function copyAll() {
    const text = filtered.map((e) => `${e.email},${e.password}`).join("\n");
    navigator.clipboard.writeText(text).catch(() => {});
  }

  function copyCredential(id: string, text: string) {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function togglePwd(id: string) {
    setShownPwds((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <div>
      <TopNav title="Email Accounts" subtitle="Manage Hotmail/Outlook accounts for TikTok registration" />
      <div className="p-6 space-y-5">

        {/* Stats strip */}
        <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
          {(["all", "fresh", "verified", "linked", "suspended", "banned"] as const).map((s) => {
            const meta = s === "all" ? null : STATUS_META[s];
            return (
              <button key={s}
                onClick={() => setFilterStatus(s === "all" ? "all" : s)}
                className={cn("card p-3 text-left transition-all", filterStatus === s ? "ring-2 ring-teal-500" : "hover:shadow-md")}>
                <p className="text-xs text-slate-500 capitalize mb-1">{s}</p>
                <p className="text-xl font-bold text-slate-900">{counts[s]}</p>
              </button>
            );
          })}
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Search emails..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={() => { setGuideOpen(!guideOpen); }} className="btn-secondary">
              <BookOpen className="w-4 h-4" /> Setup Guide
            </button>
            <button onClick={copyAll} className="btn-secondary" disabled={filtered.length === 0}>
              <Copy className="w-4 h-4" /> Export CSV
            </button>
            <button onClick={() => setBulkOpen(true)} className="btn-secondary">
              <Upload className="w-4 h-4" /> Bulk Import
            </button>
            <button onClick={() => { setGenOpen(true); setGenPreview([]); }} className="btn-secondary">
              <Sparkles className="w-4 h-4" /> Auto-Generate
            </button>
            <button onClick={openAdd} className="btn-primary">
              <Plus className="w-4 h-4" /> Add Email
            </button>
          </div>
        </div>

        {/* Setup Guide (collapsible) */}
        {guideOpen && (
          <div className="card p-5 border-teal-200 bg-teal-50">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-teal-600" />
                <h3 className="font-semibold text-teal-900">Hotmail Account Setup Guide</h3>
              </div>
              <button onClick={() => setGuideOpen(false)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-sm text-teal-800">
              <div>
                <p className="font-semibold text-teal-900 mb-2">Step-by-Step Creation</p>
                <ol className="space-y-2 list-decimal list-inside text-xs">
                  <li>Open a private/incognito browser window</li>
                  <li>Go to <span className="font-mono bg-teal-100 px-1 rounded">outlook.live.com</span> → Create account</li>
                  <li>Choose <strong>hotmail.com</strong> as the domain</li>
                  <li>Use a name-based username (e.g. emma.smith92)</li>
                  <li>Set birth year between 1990–2000 for credibility</li>
                  <li>Add a recovery email if you have one</li>
                  <li>Complete phone verification if prompted</li>
                  <li>Log in once and leave the tab open for 5 min</li>
                  <li>Return in 24–48 hrs before using for TikTok</li>
                </ol>
              </div>
              <div>
                <p className="font-semibold text-teal-900 mb-2">Best Practices</p>
                <ul className="space-y-1.5 text-xs">
                  <li className="flex items-start gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" /> Use different IP addresses (mobile data / VPN) per account</li>
                  <li className="flex items-start gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" /> Wait 24–48 hours after creating before linking to TikTok</li>
                  <li className="flex items-start gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" /> Add a profile photo and fill out account details</li>
                  <li className="flex items-start gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" /> Enable 2FA for long-term account security</li>
                  <li className="flex items-start gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" /> Use unique passwords for every account</li>
                  <li className="flex items-start gap-1.5"><AlertTriangle className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" /> Don&apos;t create more than 3–5 accounts per IP per day</li>
                  <li className="flex items-start gap-1.5"><AlertTriangle className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" /> Avoid using the same recovery email for all accounts</li>
                </ul>
                <div className="mt-3 p-2 bg-white rounded-lg border border-teal-200">
                  <p className="text-xs font-semibold text-teal-800">Quick Links</p>
                  <div className="flex flex-col gap-1 mt-1">
                    <a href="https://outlook.live.com/owa/?nlp=1&signup=1" target="_blank" rel="noopener noreferrer" className="text-xs text-teal-600 hover:underline flex items-center gap-1">
                      <ExternalLink className="w-3 h-3" /> Create Outlook/Hotmail account
                    </a>
                    <a href="https://account.microsoft.com/security" target="_blank" rel="noopener noreferrer" className="text-xs text-teal-600 hover:underline flex items-center gap-1">
                      <ExternalLink className="w-3 h-3" /> Microsoft security settings
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Email List */}
        {filtered.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-16 text-center">
            <Mail className="w-10 h-10 text-slate-300 mb-3" />
            <p className="text-slate-500 font-medium">No email accounts yet</p>
            <p className="text-slate-400 text-sm mt-1">Auto-generate names, import CSV, or add accounts manually</p>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setGenOpen(true)} className="btn-secondary"><Sparkles className="w-4 h-4" /> Auto-Generate</button>
              <button onClick={openAdd} className="btn-primary"><Plus className="w-4 h-4" /> Add Email</button>
            </div>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500 uppercase tracking-wide bg-slate-50">
                  <th className="text-left px-4 py-3">Email</th>
                  <th className="text-left px-4 py-3">Password</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3">Linked Account</th>
                  <th className="text-left px-4 py-3">Flags</th>
                  <th className="text-left px-4 py-3">Added</th>
                  <th className="text-right px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((e) => {
                  const meta = STATUS_META[e.status];
                  const StatusIcon = meta.icon;
                  const linked = accounts.find((a) => a.id === e.linkedTikTokId);
                  const pwVisible = shownPwds.has(e.id);
                  return (
                    <tr key={e.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center shrink-0">
                            <Mail className="w-3.5 h-3.5 text-white" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-900 text-xs">{e.email}</p>
                            <p className="text-xs text-slate-400 capitalize">{e.provider}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-mono text-slate-700 min-w-24">
                            {pwVisible ? e.password : "••••••••••"}
                          </span>
                          <button onClick={() => togglePwd(e.id)} className="text-slate-400 hover:text-slate-600">
                            {pwVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <button onClick={() => copyCredential(e.id + "_pw", e.password)} className="text-slate-400 hover:text-teal-600">
                            {copiedId === e.id + "_pw" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("badge gap-1", meta.color)}>
                          <StatusIcon className="w-3 h-3" />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {linked ? (
                          <span className="text-xs font-medium text-teal-700">@{linked.username}</span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {e.phoneVerified && <span className="badge bg-emerald-100 text-emerald-700 text-xs gap-1"><ShieldCheck className="w-3 h-3" /> Phone</span>}
                          {e.twoFactorEnabled && <span className="badge bg-blue-100 text-blue-700 text-xs">2FA</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">{formatDate(e.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <button onClick={() => copyCredential(e.id, `${e.email},${e.password}`)} className="btn-secondary !px-2 !py-1" title="Copy email:pass">
                            {copiedId === e.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                          <button onClick={() => openEdit(e)} className="btn-secondary !px-2 !py-1">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => deleteEmailAccount(e.id)} className="btn-secondary !px-2 !py-1 hover:!text-red-600 hover:!border-red-200">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Add / Edit Modal ─────────────────────────────────────────────────── */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={editEmail ? "Edit Email Account" : "Add Email Account"} size="lg">
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Email Address *</label>
              <input className="input" placeholder="username@hotmail.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label">Password *</label>
              <input className="input font-mono" placeholder="Strong password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div>
              <label className="label">Provider</label>
              <select className="select" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value as EmailProvider })}>
                {(["hotmail","outlook","gmail","yahoo","other"] as EmailProvider[]).map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Recovery Email</label>
              <input className="input" placeholder="backup@email.com" value={form.recoveryEmail} onChange={(e) => setForm({ ...form, recoveryEmail: e.target.value })} />
            </div>
            <div>
              <label className="label">Birth Year</label>
              <input type="number" className="input" min={1970} max={2005} value={form.birthYear} onChange={(e) => setForm({ ...form, birthYear: +e.target.value })} />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as EmailStatus })}>
                {(Object.keys(STATUS_META) as EmailStatus[]).map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Link to TikTok Account</label>
              <select className="select" value={form.linkedTikTokId} onChange={(e) => setForm({ ...form, linkedTikTokId: e.target.value })}>
                <option value="">— None —</option>
                {accounts.map((a) => <option key={a.id} value={a.id}>@{a.username}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Proxy Used</label>
              <input className="input" placeholder="e.g. US-Residential-01" value={form.proxyUsed} onChange={(e) => setForm({ ...form, proxyUsed: e.target.value })} />
            </div>
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-700">
              <input type="checkbox" className="accent-teal-600" checked={form.phoneVerified} onChange={(e) => setForm({ ...form, phoneVerified: e.target.checked })} />
              Phone verified
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-700">
              <input type="checkbox" className="accent-teal-600" checked={form.twoFactorEnabled} onChange={(e) => setForm({ ...form, twoFactorEnabled: e.target.checked })} />
              2FA enabled
            </label>
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="textarea" rows={2} placeholder="IP used, device, notes..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setAddOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} className="btn-primary" disabled={!form.email.trim() || !form.password.trim()}>
              {editEmail ? "Save Changes" : "Add Account"}
            </button>
          </div>
        </div>
      </Modal>

      {/* ── Bulk Import Modal ────────────────────────────────────────────────── */}
      <Modal open={bulkOpen} onClose={() => setBulkOpen(false)} title="Bulk Import Email Accounts" size="lg">
        <div className="p-6 space-y-4">
          <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600 font-mono">
            Format (one per line):<br />
            email, password, provider, status<br />
            <span className="text-slate-400">
              emma.smith@hotmail.com, Str0ng!Pass, hotmail, fresh<br />
              john.doe92@outlook.com, P@ss2024!, outlook, verified
            </span>
          </div>
          <div>
            <label className="label">Paste Account Data</label>
            <textarea className="textarea font-mono text-xs" rows={8}
              placeholder={"emma.smith@hotmail.com, Str0ng!Pass, hotmail, fresh\njohn.doe92@outlook.com, P@ss2024!, outlook, verified"}
              value={bulkCSV} onChange={(e) => { setBulkCSV(e.target.value); setBulkError(""); }} />
          </div>
          {bulkError && <p className="text-sm text-red-500">{bulkError}</p>}
          <div className="flex justify-end gap-3">
            <button onClick={() => setBulkOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleBulkImport} className="btn-primary" disabled={!bulkCSV.trim()}>
              <Upload className="w-4 h-4" /> Import
            </button>
          </div>
        </div>
      </Modal>

      {/* ── Auto-Generate Modal ──────────────────────────────────────────────── */}
      <Modal open={genOpen} onClose={() => { setGenOpen(false); setGenPreview([]); }} title="Auto-Generate Email Accounts" size="lg">
        <div className="p-6 space-y-5">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>This generates <strong>placeholder credentials</strong> to track accounts you will manually create at <a href="https://outlook.live.com" target="_blank" rel="noopener noreferrer" className="underline">outlook.live.com</a>. You must create each account yourself — automated sign-up violates Microsoft&apos;s Terms of Service.</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Number to Generate</label>
              <input type="number" className="input" min={1} max={100} value={genCount} onChange={(e) => setGenCount(+e.target.value)} />
            </div>
            <div>
              <label className="label">Provider</label>
              <select className="select" value={genProvider} onChange={(e) => setGenProvider(e.target.value as EmailProvider)}>
                {(["hotmail","outlook"] as EmailProvider[]).map((p) => <option key={p} value={p}>{PROVIDER_DOMAINS[p]}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Username Style</label>
              <select className="select" value={genStyle} onChange={(e) => setGenStyle(e.target.value as NameStyle)}>
                <option value="firstname">Firstname.Lastname (most natural)</option>
                <option value="generic">Adjective+Noun (generic)</option>
                <option value="random">Random characters</option>
              </select>
            </div>
            <div>
              <label className="label">Birth Year (for believability)</label>
              <input type="number" className="input" min={1985} max={2003} value={genBirthYear} onChange={(e) => setGenBirthYear(+e.target.value)} />
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={previewGenerate} className="btn-secondary flex-1 justify-center">
              <Eye className="w-4 h-4" /> Preview (5 samples)
            </button>
          </div>

          {genPreview.length > 0 && (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left px-3 py-2 text-slate-500">Email</th>
                    <th className="text-left px-3 py-2 text-slate-500">Password</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {genPreview.map((p, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2 font-mono text-slate-700">{p.email}</td>
                      <td className="px-3 py-2 font-mono text-slate-700">{p.password}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-slate-400 px-3 py-2 bg-slate-50">…and {Math.max(0, genCount - 5)} more</p>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button onClick={() => { setGenOpen(false); setGenPreview([]); }} className="btn-secondary">Cancel</button>
            <button onClick={handleGenerate} className="btn-primary">
              <Sparkles className="w-4 h-4" /> Generate {genCount} Accounts
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
