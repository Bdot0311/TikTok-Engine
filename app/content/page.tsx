"use client";

import { useState } from "react";
import TopNav from "@/components/layout/TopNav";
import Modal from "@/components/ui/Modal";
import { useStore } from "@/lib/store";
import { NICHES, formatDate, validateTikTokUrl, truncate, cn } from "@/lib/utils";
import { VideoTarget } from "@/lib/types";
import {
  Plus,
  Search,
  Trash2,
  Edit2,
  Video,
  ExternalLink,
  Tag,
  MessageSquare,
  Filter,
  X,
} from "lucide-react";

const BLANK_FORM = {
  url: "",
  title: "",
  niche: "Beauty & Skincare",
  product: "",
  creator: "",
  campaignId: "",
  notes: "",
  tags: "",
  viewCount: 0,
  likeCount: 0,
};

export default function ContentPage() {
  const { videos, campaigns, addVideo, updateVideo, deleteVideo } = useStore();
  const [search, setSearch] = useState("");
  const [filterNiche, setFilterNiche] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editVideo, setEditVideo] = useState<VideoTarget | null>(null);
  const [form, setForm] = useState({ ...BLANK_FORM });
  const [urlError, setUrlError] = useState("");

  const filtered = videos.filter((v) => {
    const q = search.toLowerCase();
    const matchSearch = !q || v.url.includes(q) || v.title.toLowerCase().includes(q) || v.creator.toLowerCase().includes(q) || v.product.toLowerCase().includes(q) || v.tags.some((t) => t.toLowerCase().includes(q));
    const matchNiche = !filterNiche || v.niche === filterNiche;
    return matchSearch && matchNiche;
  });

  const allNiches = [...new Set(videos.map((v) => v.niche))];

  function openAdd() {
    setForm({ ...BLANK_FORM });
    setEditVideo(null);
    setUrlError("");
    setAddOpen(true);
  }

  function openEdit(video: VideoTarget) {
    setForm({
      url: video.url,
      title: video.title,
      niche: video.niche,
      product: video.product,
      creator: video.creator,
      campaignId: video.campaignId,
      notes: video.notes,
      tags: video.tags.join(", "),
      viewCount: video.viewCount ?? 0,
      likeCount: video.likeCount ?? 0,
    });
    setEditVideo(video);
    setUrlError("");
    setAddOpen(true);
  }

  function handleSave() {
    setUrlError("");
    if (!form.url.trim()) { setUrlError("URL is required"); return; }
    if (!validateTikTokUrl(form.url.trim())) {
      setUrlError("Must be a valid TikTok video URL (e.g. https://www.tiktok.com/@creator/video/123)");
      return;
    }
    const data = {
      url: form.url.trim(),
      title: form.title.trim() || form.url,
      niche: form.niche,
      product: form.product.trim(),
      creator: form.creator.trim(),
      campaignId: form.campaignId,
      notes: form.notes.trim(),
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      viewCount: form.viewCount,
      likeCount: form.likeCount,
    };
    if (editVideo) {
      updateVideo(editVideo.id, data);
    } else {
      addVideo(data);
    }
    setAddOpen(false);
  }

  return (
    <div>
      <TopNav title="Content Targeting" subtitle="Track and tag TikTok videos for engagement" />
      <div className="p-6 space-y-5">

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4">
          <div className="card p-4">
            <p className="text-xs text-slate-500">Total Videos</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{videos.length}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-500">Niches Covered</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{allNiches.length}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-500">Total Engagements</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{videos.reduce((s, v) => s + v.engagementCount, 0)}</p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-1 flex-wrap">
            <div className="relative min-w-48 max-w-sm flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by URL, creator, tag..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-9"
              />
            </div>
            <div className="relative">
              <select
                className="select pr-8 min-w-36"
                value={filterNiche}
                onChange={(e) => setFilterNiche(e.target.value)}
              >
                <option value="">All Niches</option>
                {allNiches.map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
            {filterNiche && (
              <button onClick={() => setFilterNiche("")} className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700">
                <X className="w-3 h-3" /> Clear filter
              </button>
            )}
          </div>
          <button onClick={openAdd} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Video
          </button>
        </div>

        {/* Video List */}
        {filtered.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-16 text-center">
            <Video className="w-10 h-10 text-slate-300 mb-3" />
            <p className="text-slate-500 font-medium">No videos targeted yet</p>
            <p className="text-slate-400 text-sm mt-1">Add TikTok video URLs to start targeting content</p>
            <button onClick={openAdd} className="btn-primary mt-4">
              <Plus className="w-4 h-4" /> Add Video
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((video) => {
              const campaign = campaigns.find((c) => c.id === video.campaignId);
              return (
                <div key={video.id} className="card p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-red-500 rounded-lg flex items-center justify-center shrink-0">
                      <Video className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 truncate">{video.title || "Untitled Video"}</p>
                          <a
                            href={video.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-teal-600 hover:underline flex items-center gap-1 mt-0.5"
                          >
                            <ExternalLink className="w-3 h-3" />
                            {truncate(video.url, 60)}
                          </a>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button onClick={() => openEdit(video)} className="btn-secondary !px-2 !py-1.5">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => deleteVideo(video.id)} className="btn-secondary !px-2 !py-1.5 hover:!text-red-600 hover:!border-red-200">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Tag className="w-3 h-3" /> {video.niche}
                        </span>
                        {video.creator && <span>by @{video.creator}</span>}
                        {video.product && <span>→ {video.product}</span>}
                        {campaign && (
                          <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">
                            {campaign.name}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" /> {video.engagementCount} engagements
                        </span>
                      </div>

                      {video.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {video.tags.map((tag) => (
                            <span key={tag} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-xs">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {video.notes && (
                        <p className="mt-2 text-xs text-slate-400 italic">{truncate(video.notes, 120)}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0 text-xs text-slate-400">
                      <p>Added {formatDate(video.addedAt)}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={editVideo ? "Edit Video" : "Add Target Video"} size="lg">
        <div className="p-6 space-y-4">
          <div>
            <label className="label">TikTok Video URL *</label>
            <input
              className={cn("input", urlError && "border-red-400 focus:ring-red-500")}
              placeholder="https://www.tiktok.com/@creator/video/1234567890"
              value={form.url}
              onChange={(e) => { setForm({ ...form, url: e.target.value }); setUrlError(""); }}
            />
            {urlError && <p className="text-xs text-red-500 mt-1">{urlError}</p>}
          </div>
          <div>
            <label className="label">Video Title / Description</label>
            <input className="input" placeholder="Short description to identify this video" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Niche</label>
              <select className="select" value={form.niche} onChange={(e) => setForm({ ...form, niche: e.target.value })}>
                {NICHES.map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Creator Username</label>
              <input className="input" placeholder="@creator" value={form.creator} onChange={(e) => setForm({ ...form, creator: e.target.value.replace(/^@/, "") })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Affiliate Product</label>
              <input className="input" placeholder="Product this video targets" value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} />
            </div>
            <div>
              <label className="label">Campaign</label>
              <select className="select" value={form.campaignId} onChange={(e) => setForm({ ...form, campaignId: e.target.value })}>
                <option value="">— No campaign —</option>
                {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Tags (comma separated)</label>
            <input className="input" placeholder="fitness, morning routine, weight loss" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
          <div>
            <label className="label">Notes (why target this video?)</label>
            <textarea className="textarea" rows={3} placeholder="e.g. High engagement on comments, creator audience matches our demographic..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setAddOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} className="btn-primary">
              {editVideo ? "Save Changes" : "Add Video"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
