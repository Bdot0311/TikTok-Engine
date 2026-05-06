import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { CommentStyle, GeneratedComment, SimilarityCheck } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(dateString: string): string {
  const now = Date.now();
  const then = new Date(dateString).getTime();
  const diff = now - then;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function jaccard(a: string, b: string): number {
  const setA = new Set(a.toLowerCase().split(/\s+/));
  const setB = new Set(b.toLowerCase().split(/\s+/));
  const intersection = new Set([...setA].filter((x) => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  if (union.size === 0) return 0;
  return intersection.size / union.size;
}

export function computeSimilarity(a: string, b: string): number {
  return Math.round(jaccard(a, b) * 100);
}

export function checkAntiPatterns(
  newComment: string,
  existingComments: string[]
): { maxSimilarity: number; flagged: boolean; closestMatch: string | null } {
  if (existingComments.length === 0) return { maxSimilarity: 0, flagged: false, closestMatch: null };
  let max = 0;
  let closestMatch: string | null = null;
  for (const c of existingComments) {
    const score = computeSimilarity(newComment, c);
    if (score > max) {
      max = score;
      closestMatch = c;
    }
  }
  return { maxSimilarity: max, flagged: max >= 65, closestMatch };
}

export function scoreGeneratedComments(
  comments: GeneratedComment[],
  previousComments: string[]
): GeneratedComment[] {
  return comments.map((comment) => {
    const { maxSimilarity, flagged } = checkAntiPatterns(comment.text, [
      ...previousComments,
      ...comments.filter((c) => c.id !== comment.id).map((c) => c.text),
    ]);
    return { ...comment, similarityScore: maxSimilarity, isFlagged: flagged };
  });
}

export function extractTikTokVideoId(url: string): string | null {
  const match = url.match(/\/video\/(\d+)/);
  return match ? match[1] : null;
}

export function validateTikTokUrl(url: string): boolean {
  return /tiktok\.com\/@[\w.]+\/video\/\d+/.test(url);
}

export function styleLabel(style: CommentStyle): string {
  const labels: Record<CommentStyle, string> = {
    question: "Question",
    value_add: "Value Add",
    curiosity_hook: "Curiosity Hook",
    soft_cta: "Soft CTA",
  };
  return labels[style];
}

export function styleColor(style: CommentStyle): string {
  const colors: Record<CommentStyle, string> = {
    question: "bg-blue-100 text-blue-700",
    value_add: "bg-emerald-100 text-emerald-700",
    curiosity_hook: "bg-purple-100 text-purple-700",
    soft_cta: "bg-orange-100 text-orange-700",
  };
  return colors[style];
}

export function getPacingRisk(
  dailyCount: number,
  dailyLimit: number
): "safe" | "moderate" | "high" {
  const ratio = dailyCount / dailyLimit;
  if (ratio >= 0.9) return "high";
  if (ratio >= 0.65) return "moderate";
  return "safe";
}

export function generateSchedule(days: number = 7): string[] {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d.toISOString().split("T")[0];
  });
}

export function truncate(str: string, max = 80): string {
  return str.length > max ? str.slice(0, max) + "…" : str;
}

export function parseCSVAccounts(csv: string): Array<{
  username: string;
  displayName: string;
  niche: string;
  affiliateProduct: string;
  audience: string;
}> {
  const lines = csv.trim().split("\n").filter(Boolean);
  return lines
    .map((line) => {
      const [username, displayName, niche, affiliateProduct, audience] = line
        .split(",")
        .map((s) => s.trim());
      if (!username) return null;
      return {
        username: username.replace(/^@/, ""),
        displayName: displayName || username,
        niche: niche || "General",
        affiliateProduct: affiliateProduct || "",
        audience: audience || "",
      };
    })
    .filter(Boolean) as Array<{
    username: string;
    displayName: string;
    niche: string;
    affiliateProduct: string;
    audience: string;
  }>;
}

export const NICHES = [
  "Beauty & Skincare",
  "Fitness & Health",
  "Finance & Investing",
  "Fashion & Style",
  "Food & Recipes",
  "Tech & Gadgets",
  "Home & Decor",
  "Travel",
  "Pets",
  "Gaming",
  "Education",
  "Wellness",
  "Parenting",
  "Business & Entrepreneurship",
  "DIY & Crafts",
  "Other",
];

export const COMMENT_STYLES: CommentStyle[] = [
  "question",
  "value_add",
  "curiosity_hook",
  "soft_cta",
];
