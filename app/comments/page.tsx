"use client";

import { useState } from "react";
import TopNav from "@/components/layout/TopNav";
import Modal from "@/components/ui/Modal";
import { CommentStyleBadge, AccountStatusBadge } from "@/components/ui/Badge";
import { useStore } from "@/lib/store";
import { COMMENT_STYLES, scoreGeneratedComments, styleLabel, cn, truncate, timeAgo } from "@/lib/utils";
import { GeneratedComment, CommentStyle, CommentLog } from "@/lib/types";
import {
  Sparkles,
  Copy,
  Check,
  Send,
  AlertTriangle,
  MessageSquare,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  Shield,
  Info,
  Loader2,
  Trash2,
  Plus,
} from "lucide-react";
import { generateId } from "@/lib/utils";

const STYLE_DESC: Record<CommentStyle, string> = {
  question: "Drives replies by asking something curious",
  value_add: "Adds insight that makes you look knowledgeable",
  curiosity_hook: "Creates intrigue without giving everything away",
  soft_cta: "Plants seeds of interest without hard selling",
};

export default function CommentsPage() {
  const {
    accounts,
    videos,
    campaigns,
    commentLogs,
    generatedComments,
    setGeneratedComments,
    clearGeneratedComments,
    addCommentLog,
    deleteCommentLog,
  } = useStore();

  const [selectedAccount, setSelectedAccount] = useState("");
  const [selectedVideo, setSelectedVideo] = useState("");
  const [videoTopic, setVideoTopic] = useState("");
  const [affiliateAngle, setAffiliateAngle] = useState("");
  const [selectedStyles, setSelectedStyles] = useState<CommentStyle[]>([...COMMENT_STYLES]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const [logFilter, setLogFilter] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState({ text: "", style: "question" as CommentStyle, replies: 0, likes: 0 });

  const activeAccounts = accounts.filter((a) => a.status === "active");
  const account = accounts.find((a) => a.id === selectedAccount);
  const video = videos.find((v) => v.id === selectedVideo);
  const previousComments = commentLogs.map((l) => l.text);

  function toggleStyle(style: CommentStyle) {
    setSelectedStyles((prev) =>
      prev.includes(style) ? prev.filter((s) => s !== style) : [...prev, style]
    );
  }

  async function handleGenerate() {
    if (!videoTopic.trim()) { setError("Video topic is required"); return; }
    if (selectedStyles.length === 0) { setError("Select at least one comment style"); return; }
    setError("");
    setGenerating(true);
    clearGeneratedComments();
    try {
      const audience = account?.audience || (video ? "" : "general TikTok users");
      const niche = account?.niche || video?.niche || "General";
      const res = await fetch("/api/comments/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoTopic,
          audience,
          affiliateAngle,
          niche,
          styles: selectedStyles,
          count: 1,
        }),
      });
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      const scored = scoreGeneratedComments(data.comments, previousComments);
      setGeneratedComments(scored);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to generate comments");
    } finally {
      setGenerating(false);
    }
  }

  function copyComment(comment: GeneratedComment) {
    navigator.clipboard.writeText(comment.text).catch(() => {});
    setCopiedId(comment.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function sendComment(comment: GeneratedComment) {
    if (!selectedAccount || !selectedVideo) return;
    const vid = videos.find((v) => v.id === selectedVideo);
    const campaignId = vid?.campaignId || "";
    addCommentLog({
      accountId: selectedAccount,
      videoId: selectedVideo,
      campaignId,
      text: comment.text,
      style: comment.style,
      postedAt: new Date().toISOString(),
      replies: 0,
      likes: 0,
      status: "sent",
      isManual: false,
    });
    if (vid) {
      window.open(vid.url, "_blank");
    }
    navigator.clipboard.writeText(comment.text).catch(() => {});
  }

  function addManualLog() {
    if (!selectedAccount || !selectedVideo || !manualForm.text.trim()) return;
    const vid = videos.find((v) => v.id === selectedVideo);
    addCommentLog({
      accountId: selectedAccount,
      videoId: selectedVideo,
      campaignId: vid?.campaignId || "",
      text: manualForm.text,
      style: manualForm.style,
      postedAt: new Date().toISOString(),
      replies: manualForm.replies,
      likes: manualForm.likes,
      status: "sent",
      isManual: true,
    });
    setManualOpen(false);
    setManualForm({ text: "", style: "question", replies: 0, likes: 0 });
  }

  const filteredLogs = commentLogs.filter((l) => {
    if (!logFilter) return true;
    const acc = accounts.find((a) => a.id === l.accountId);
    return acc?.username.toLowerCase().includes(logFilter.toLowerCase()) ||
      l.text.toLowerCase().includes(logFilter.toLowerCase());
  });

  return (
    <div>
      <TopNav title="Comment Engine" subtitle="Generate, check, and deploy engagement comments" />
      <div className="p-6">
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">

          {/* Config Panel */}
          <div className="xl:col-span-2 space-y-4">
            <div className="card p-5 space-y-4">
              <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-600" />
                Comment Generator
              </h2>

              <div>
                <label className="label">Account</label>
                <select className="select" value={selectedAccount} onChange={(e) => setSelectedAccount(e.target.value)}>
                  <option value="">— Select account —</option>
                  {activeAccounts.map((a) => (
                    <option key={a.id} value={a.id}>@{a.username} · {a.niche}</option>
                  ))}
                </select>
                {account && (
                  <p className="text-xs text-slate-400 mt-1">Audience: {account.audience}</p>
                )}
              </div>

              <div>
                <label className="label">Target Video</label>
                <select className="select" value={selectedVideo} onChange={(e) => {
                  setSelectedVideo(e.target.value);
                  const vid = videos.find((v) => v.id === e.target.value);
                  if (vid) {
                    setVideoTopic(vid.title || "");
                    setAffiliateAngle(vid.product || "");
                  }
                }}>
                  <option value="">— Select video —</option>
                  {videos.map((v) => (
                    <option key={v.id} value={v.id}>{truncate(v.title || v.url, 50)}</option>
                  ))}
                </select>
                {video && (
                  <a href={video.url} target="_blank" rel="noopener noreferrer" className="text-xs text-teal-600 hover:underline flex items-center gap-1 mt-1">
                    <ExternalLink className="w-3 h-3" /> Open video
                  </a>
                )}
              </div>

              <div>
                <label className="label">Video Topic *</label>
                <input
                  className="input"
                  placeholder="e.g. morning fitness routine for beginners"
                  value={videoTopic}
                  onChange={(e) => setVideoTopic(e.target.value)}
                />
              </div>

              <div>
                <label className="label">Affiliate Angle</label>
                <input
                  className="input"
                  placeholder="e.g. fitness tracker, protein supplement"
                  value={affiliateAngle}
                  onChange={(e) => setAffiliateAngle(e.target.value)}
                />
              </div>

              <div>
                <label className="label">Comment Styles</label>
                <div className="grid grid-cols-2 gap-2">
                  {COMMENT_STYLES.map((style) => (
                    <button
                      key={style}
                      onClick={() => toggleStyle(style)}
                      className={cn("px-3 py-2 rounded-lg text-xs text-left transition-all border", selectedStyles.includes(style)
                        ? "bg-teal-50 border-teal-500 text-teal-700 font-medium"
                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                      )}
                    >
                      <p className="font-medium">{styleLabel(style)}</p>
                      <p className="text-slate-400 mt-0.5 text-xs">{STYLE_DESC[style]}</p>
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <p className="text-sm text-red-500 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> {error}
                </p>
              )}

              <button onClick={handleGenerate} disabled={generating || !videoTopic.trim()} className="btn-primary w-full justify-center">
                {generating ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
                ) : (
                  <><Sparkles className="w-4 h-4" /> Generate Comments</>
                )}
              </button>
            </div>

            {/* Anti-pattern info */}
            <div className="card p-4 bg-slate-50 border-slate-200">
              <div className="flex items-start gap-2">
                <Shield className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-slate-700">Anti-Pattern Protection</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Each comment is scored for similarity to your previous {previousComments.length} logged comments.
                    Comments scoring ≥65% similarity are flagged.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Generated Comments */}
          <div className="xl:col-span-3 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">
                Generated Comments
                {generatedComments.length > 0 && (
                  <span className="ml-2 text-sm font-normal text-slate-400">({generatedComments.length})</span>
                )}
              </h2>
              <div className="flex items-center gap-2">
                {generatedComments.length > 0 && (
                  <button onClick={() => clearGeneratedComments()} className="btn-secondary !text-xs !py-1.5">
                    <RefreshCw className="w-3 h-3" /> Clear
                  </button>
                )}
                <button onClick={() => setLogOpen(true)} className="btn-secondary !text-xs !py-1.5">
                  <MessageSquare className="w-3 h-3" /> View Log ({commentLogs.length})
                </button>
              </div>
            </div>

            {generatedComments.length === 0 ? (
              <div className="card flex flex-col items-center justify-center py-16 text-center">
                <Sparkles className="w-10 h-10 text-slate-300 mb-3" />
                <p className="text-slate-500 font-medium">No comments generated yet</p>
                <p className="text-slate-400 text-sm mt-1">Set your topic and click Generate to see AI suggestions</p>
              </div>
            ) : (
              <div className="space-y-3">
                {generatedComments.map((comment) => (
                  <div
                    key={comment.id}
                    className={cn("card p-4 transition-all", comment.isFlagged ? "border-amber-300 bg-amber-50" : "")}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <CommentStyleBadge style={comment.style} />
                          {comment.similarityScore > 0 && (
                            <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", comment.isFlagged ? "bg-amber-200 text-amber-800" : "bg-slate-100 text-slate-500")}>
                              {comment.similarityScore}% similar
                            </span>
                          )}
                          {comment.isFlagged && (
                            <span className="flex items-center gap-1 text-xs text-amber-700">
                              <AlertTriangle className="w-3 h-3" /> Too similar
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-800 leading-relaxed">&ldquo;{comment.text}&rdquo;</p>
                        {comment.reasoning && (
                          <p className="text-xs text-slate-400 mt-2 flex items-start gap-1">
                            <Info className="w-3 h-3 mt-0.5 shrink-0" />
                            {comment.reasoning}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
                      <button
                        onClick={() => copyComment(comment)}
                        className="btn-secondary !text-xs !py-1.5 flex-1"
                      >
                        {copiedId === comment.id ? (
                          <><Check className="w-3.5 h-3.5 text-emerald-500" /> Copied!</>
                        ) : (
                          <><Copy className="w-3.5 h-3.5" /> Copy</>
                        )}
                      </button>
                      <button
                        onClick={() => sendComment(comment)}
                        disabled={!selectedAccount || !selectedVideo}
                        className={cn("btn-primary !text-xs !py-1.5 flex-1", (!selectedAccount || !selectedVideo) && "opacity-50")}
                        title={(!selectedAccount || !selectedVideo) ? "Select account and video first" : "Copy comment and open TikTok"}
                      >
                        <Send className="w-3.5 h-3.5" /> Send &amp; Log
                      </button>
                    </div>
                    {(!selectedAccount || !selectedVideo) && (
                      <p className="text-xs text-slate-400 mt-1.5 text-center">Select account &amp; video to enable Send</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Comment Log Modal */}
      <Modal open={logOpen} onClose={() => setLogOpen(false)} title="Comment Log" size="xl">
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-3">
            <input
              className="input flex-1"
              placeholder="Search by account or comment..."
              value={logFilter}
              onChange={(e) => setLogFilter(e.target.value)}
            />
            <button onClick={() => setManualOpen(true)} className="btn-secondary whitespace-nowrap">
              <Plus className="w-4 h-4" /> Manual Entry
            </button>
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {filteredLogs.length === 0 ? (
              <p className="text-center text-slate-400 py-8">No comments logged yet</p>
            ) : (
              filteredLogs.map((log) => {
                const acc = accounts.find((a) => a.id === log.accountId);
                const vid = videos.find((v) => v.id === log.videoId);
                return (
                  <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 border border-slate-100">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-slate-700">@{acc?.username ?? "?"}</span>
                        <CommentStyleBadge style={log.style} />
                        {log.isManual && <span className="badge bg-slate-100 text-slate-500">Manual</span>}
                      </div>
                      <p className="text-sm text-slate-600">{log.text}</p>
                      {vid && <p className="text-xs text-slate-400 mt-0.5 truncate">{truncate(vid.title || vid.url, 60)}</p>}
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                        <span>{timeAgo(log.postedAt)}</span>
                        <span>{log.replies} replies</span>
                        <span>{log.likes} likes</span>
                      </div>
                    </div>
                    <button onClick={() => deleteCommentLog(log.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>

      {/* Manual Entry Modal */}
      <Modal open={manualOpen} onClose={() => setManualOpen(false)} title="Log Comment Manually" size="md">
        <div className="p-6 space-y-4">
          <div>
            <label className="label">Comment Text *</label>
            <textarea className="textarea" rows={3} value={manualForm.text} onChange={(e) => setManualForm({ ...manualForm, text: e.target.value })} placeholder="Paste the comment you posted..." />
          </div>
          <div>
            <label className="label">Style</label>
            <select className="select" value={manualForm.style} onChange={(e) => setManualForm({ ...manualForm, style: e.target.value as CommentStyle })}>
              {COMMENT_STYLES.map((s) => <option key={s} value={s}>{styleLabel(s)}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Replies</label>
              <input type="number" className="input" min={0} value={manualForm.replies} onChange={(e) => setManualForm({ ...manualForm, replies: +e.target.value })} />
            </div>
            <div>
              <label className="label">Likes</label>
              <input type="number" className="input" min={0} value={manualForm.likes} onChange={(e) => setManualForm({ ...manualForm, likes: +e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setManualOpen(false)} className="btn-secondary">Cancel</button>
            <button
              onClick={addManualLog}
              className="btn-primary"
              disabled={!selectedAccount || !selectedVideo || !manualForm.text.trim()}
            >
              Log Comment
            </button>
          </div>
          {(!selectedAccount || !selectedVideo) && (
            <p className="text-xs text-amber-600 text-center">Select an account and video on the main page first</p>
          )}
        </div>
      </Modal>
    </div>
  );
}
