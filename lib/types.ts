export type AccountStatus = "active" | "limited" | "flagged";
export type CommentStyle = "question" | "value_add" | "curiosity_hook" | "soft_cta";
export type CampaignStatus = "active" | "paused" | "completed";
export type TaskStatus = "pending" | "completed" | "skipped";
export type TaskType = "comment" | "follow_up";

export interface TikTokAccount {
  id: string;
  username: string;
  displayName: string;
  niche: string;
  affiliateProduct: string;
  audience: string;
  status: AccountStatus;
  createdAt: string;
  dailyLimit: number;
  dailyCommentCount: number;
  totalComments: number;
  followers?: number;
  notes?: string;
}

export interface VideoTarget {
  id: string;
  url: string;
  title: string;
  niche: string;
  product: string;
  creator: string;
  campaignId: string;
  notes: string;
  tags: string[];
  addedAt: string;
  engagementCount: number;
  viewCount?: number;
  likeCount?: number;
}

export interface Campaign {
  id: string;
  name: string;
  product: string;
  niche: string;
  targetAudience: string;
  affiliateLink?: string;
  startDate: string;
  endDate?: string;
  status: CampaignStatus;
  accountIds: string[];
  videoIds: string[];
  totalComments: number;
  totalReplies: number;
  conversions: number;
  budget?: number;
  notes?: string;
}

export interface CommentLog {
  id: string;
  accountId: string;
  videoId: string;
  campaignId: string;
  text: string;
  style: CommentStyle;
  postedAt: string;
  replies: number;
  likes: number;
  status: "sent" | "queued" | "failed";
  isManual: boolean;
}

export interface GeneratedComment {
  id: string;
  text: string;
  style: CommentStyle;
  reasoning: string;
  similarityScore: number;
  isFlagged: boolean;
}

export interface WorkflowTask {
  id: string;
  accountId: string;
  videoId: string;
  campaignId: string;
  scheduledFor: string;
  status: TaskStatus;
  type: TaskType;
  priority: "high" | "medium" | "low";
  notes?: string;
}

export interface DailyPacing {
  accountId: string;
  date: string;
  commentCount: number;
  limit: number;
  riskLevel: "safe" | "moderate" | "high";
}

export interface SimilarityCheck {
  comment1: string;
  comment2: string;
  score: number;
  isFlagged: boolean;
}

export type EmailProvider = "hotmail" | "outlook" | "gmail" | "yahoo" | "other";
export type EmailStatus = "fresh" | "verified" | "linked" | "suspended" | "banned";

export interface EmailAccount {
  id: string;
  email: string;
  password: string;
  recoveryEmail?: string;
  provider: EmailProvider;
  status: EmailStatus;
  linkedTikTokId?: string;
  createdAt: string;
  lastUsed?: string;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;
  birthYear?: number;
  notes?: string;
  proxyUsed?: string;
}
