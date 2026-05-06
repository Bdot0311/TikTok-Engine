"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  TikTokAccount,
  VideoTarget,
  Campaign,
  CommentLog,
  GeneratedComment,
  WorkflowTask,
  AccountStatus,
  EmailAccount,
  EmailStatus,
} from "./types";
import { generateId } from "./utils";

interface AppState {
  // Accounts
  accounts: TikTokAccount[];
  addAccount: (data: Omit<TikTokAccount, "id" | "createdAt" | "dailyCommentCount" | "totalComments">) => void;
  bulkAddAccounts: (data: Array<Omit<TikTokAccount, "id" | "createdAt" | "dailyCommentCount" | "totalComments">>) => void;
  updateAccount: (id: string, updates: Partial<TikTokAccount>) => void;
  deleteAccount: (id: string) => void;
  setAccountStatus: (id: string, status: AccountStatus) => void;

  // Videos
  videos: VideoTarget[];
  addVideo: (data: Omit<VideoTarget, "id" | "addedAt" | "engagementCount">) => void;
  updateVideo: (id: string, updates: Partial<VideoTarget>) => void;
  deleteVideo: (id: string) => void;

  // Campaigns
  campaigns: Campaign[];
  addCampaign: (data: Omit<Campaign, "id" | "totalComments" | "totalReplies" | "conversions">) => void;
  updateCampaign: (id: string, updates: Partial<Campaign>) => void;
  deleteCampaign: (id: string) => void;

  // Comment Logs
  commentLogs: CommentLog[];
  addCommentLog: (data: Omit<CommentLog, "id">) => void;
  updateCommentLog: (id: string, updates: Partial<CommentLog>) => void;
  deleteCommentLog: (id: string) => void;

  // Email Accounts
  emailAccounts: EmailAccount[];
  addEmailAccount: (data: Omit<EmailAccount, "id" | "createdAt">) => void;
  bulkAddEmailAccounts: (data: Array<Omit<EmailAccount, "id" | "createdAt">>) => void;
  updateEmailAccount: (id: string, updates: Partial<EmailAccount>) => void;
  deleteEmailAccount: (id: string) => void;
  setEmailStatus: (id: string, status: EmailStatus) => void;
  linkEmailToTikTok: (emailId: string, tikTokId: string) => void;

  // Generated Comments (session state — not persisted)
  generatedComments: GeneratedComment[];
  setGeneratedComments: (comments: GeneratedComment[]) => void;
  clearGeneratedComments: () => void;

  // Workflow Tasks
  workflowTasks: WorkflowTask[];
  addWorkflowTask: (data: Omit<WorkflowTask, "id">) => void;
  updateWorkflowTask: (id: string, updates: Partial<WorkflowTask>) => void;
  deleteWorkflowTask: (id: string) => void;
  generateDailyTasks: () => void;

  // Stats helpers
  getTodayCommentCount: (accountId: string) => number;
  getCampaignStats: (campaignId: string) => { comments: number; replies: number; conversions: number };
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      accounts: [],
      videos: [],
      campaigns: [],
      commentLogs: [],
      generatedComments: [],
      workflowTasks: [],
      emailAccounts: [],

      // ── Accounts ──────────────────────────────────────────────────────
      addAccount: (data) =>
        set((s) => ({
          accounts: [
            ...s.accounts,
            {
              ...data,
              id: generateId(),
              createdAt: new Date().toISOString(),
              dailyCommentCount: 0,
              totalComments: 0,
            },
          ],
        })),

      bulkAddAccounts: (dataList) =>
        set((s) => ({
          accounts: [
            ...s.accounts,
            ...dataList.map((data) => ({
              ...data,
              id: generateId(),
              createdAt: new Date().toISOString(),
              dailyCommentCount: 0,
              totalComments: 0,
            })),
          ],
        })),

      updateAccount: (id, updates) =>
        set((s) => ({
          accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...updates } : a)),
        })),

      deleteAccount: (id) =>
        set((s) => ({ accounts: s.accounts.filter((a) => a.id !== id) })),

      setAccountStatus: (id, status) =>
        set((s) => ({
          accounts: s.accounts.map((a) => (a.id === id ? { ...a, status } : a)),
        })),

      // ── Videos ────────────────────────────────────────────────────────
      addVideo: (data) =>
        set((s) => ({
          videos: [
            ...s.videos,
            {
              ...data,
              id: generateId(),
              addedAt: new Date().toISOString(),
              engagementCount: 0,
            },
          ],
        })),

      updateVideo: (id, updates) =>
        set((s) => ({
          videos: s.videos.map((v) => (v.id === id ? { ...v, ...updates } : v)),
        })),

      deleteVideo: (id) =>
        set((s) => ({ videos: s.videos.filter((v) => v.id !== id) })),

      // ── Campaigns ─────────────────────────────────────────────────────
      addCampaign: (data) =>
        set((s) => ({
          campaigns: [
            ...s.campaigns,
            {
              ...data,
              id: generateId(),
              totalComments: 0,
              totalReplies: 0,
              conversions: 0,
            },
          ],
        })),

      updateCampaign: (id, updates) =>
        set((s) => ({
          campaigns: s.campaigns.map((c) => (c.id === id ? { ...c, ...updates } : c)),
        })),

      deleteCampaign: (id) =>
        set((s) => ({ campaigns: s.campaigns.filter((c) => c.id !== id) })),

      // ── Comment Logs ──────────────────────────────────────────────────
      addCommentLog: (data) => {
        const log: CommentLog = { ...data, id: generateId() };
        set((s) => {
          const updatedAccounts = s.accounts.map((a) =>
            a.id === data.accountId
              ? { ...a, dailyCommentCount: a.dailyCommentCount + 1, totalComments: a.totalComments + 1 }
              : a
          );
          const updatedVideos = s.videos.map((v) =>
            v.id === data.videoId ? { ...v, engagementCount: v.engagementCount + 1 } : v
          );
          const updatedCampaigns = s.campaigns.map((c) =>
            c.id === data.campaignId ? { ...c, totalComments: c.totalComments + 1 } : c
          );
          return {
            commentLogs: [log, ...s.commentLogs],
            accounts: updatedAccounts,
            videos: updatedVideos,
            campaigns: updatedCampaigns,
          };
        });
      },

      updateCommentLog: (id, updates) =>
        set((s) => ({
          commentLogs: s.commentLogs.map((l) => (l.id === id ? { ...l, ...updates } : l)),
        })),

      deleteCommentLog: (id) =>
        set((s) => ({ commentLogs: s.commentLogs.filter((l) => l.id !== id) })),

      // ── Generated Comments ────────────────────────────────────────────
      setGeneratedComments: (comments) => set({ generatedComments: comments }),
      clearGeneratedComments: () => set({ generatedComments: [] }),

      // ── Workflow Tasks ────────────────────────────────────────────────
      addWorkflowTask: (data) =>
        set((s) => ({ workflowTasks: [...s.workflowTasks, { ...data, id: generateId() }] })),

      updateWorkflowTask: (id, updates) =>
        set((s) => ({
          workflowTasks: s.workflowTasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
        })),

      deleteWorkflowTask: (id) =>
        set((s) => ({ workflowTasks: s.workflowTasks.filter((t) => t.id !== id) })),

      generateDailyTasks: () => {
        const { accounts, videos, campaigns } = get();
        const today = new Date().toISOString().split("T")[0];
        const activeAccounts = accounts.filter((a) => a.status === "active");
        const activeVideos = videos.filter((v) => v.campaignId);
        const tasks: WorkflowTask[] = [];

        activeAccounts.forEach((account, aIdx) => {
          const assignedVideos = activeVideos.slice(aIdx % activeVideos.length, (aIdx % activeVideos.length) + 3);
          assignedVideos.forEach((video, vIdx) => {
            const campaign = campaigns.find((c) => c.id === video.campaignId);
            if (!campaign || campaign.status !== "active") return;
            const hour = 9 + vIdx * 3;
            tasks.push({
              id: generateId(),
              accountId: account.id,
              videoId: video.id,
              campaignId: video.campaignId,
              scheduledFor: `${today}T${String(hour).padStart(2, "0")}:00:00`,
              status: "pending",
              type: "comment",
              priority: vIdx === 0 ? "high" : "medium",
            });
          });
        });

        set((s) => ({
          workflowTasks: [
            ...s.workflowTasks.filter((t) => !t.scheduledFor.startsWith(today)),
            ...tasks,
          ],
        }));
      },

      // ── Email Accounts ────────────────────────────────────────────────
      addEmailAccount: (data) =>
        set((s) => ({
          emailAccounts: [
            ...s.emailAccounts,
            { ...data, id: generateId(), createdAt: new Date().toISOString() },
          ],
        })),

      bulkAddEmailAccounts: (dataList) =>
        set((s) => ({
          emailAccounts: [
            ...s.emailAccounts,
            ...dataList.map((d) => ({ ...d, id: generateId(), createdAt: new Date().toISOString() })),
          ],
        })),

      updateEmailAccount: (id, updates) =>
        set((s) => ({
          emailAccounts: s.emailAccounts.map((e) => (e.id === id ? { ...e, ...updates } : e)),
        })),

      deleteEmailAccount: (id) =>
        set((s) => ({ emailAccounts: s.emailAccounts.filter((e) => e.id !== id) })),

      setEmailStatus: (id, status) =>
        set((s) => ({
          emailAccounts: s.emailAccounts.map((e) => (e.id === id ? { ...e, status } : e)),
        })),

      linkEmailToTikTok: (emailId, tikTokId) =>
        set((s) => ({
          emailAccounts: s.emailAccounts.map((e) =>
            e.id === emailId ? { ...e, linkedTikTokId: tikTokId, status: "linked" as EmailStatus } : e
          ),
        })),

      // ── Helpers ───────────────────────────────────────────────────────
      getTodayCommentCount: (accountId) => {
        const today = new Date().toISOString().split("T")[0];
        return get().commentLogs.filter(
          (l) => l.accountId === accountId && l.postedAt.startsWith(today)
        ).length;
      },

      getCampaignStats: (campaignId) => {
        const logs = get().commentLogs.filter((l) => l.campaignId === campaignId);
        return {
          comments: logs.length,
          replies: logs.reduce((s, l) => s + l.replies, 0),
          conversions: get().campaigns.find((c) => c.id === campaignId)?.conversions ?? 0,
        };
      },
    }),
    {
      name: "tiktok-engine-store",
      partialize: (state) => ({
        accounts: state.accounts,
        videos: state.videos,
        campaigns: state.campaigns,
        commentLogs: state.commentLogs,
        workflowTasks: state.workflowTasks,
        emailAccounts: state.emailAccounts,
      }),
    }
  )
);
