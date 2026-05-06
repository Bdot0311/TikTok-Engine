import { cn } from "@/lib/utils";
import { AccountStatus, CampaignStatus, CommentStyle, TaskStatus } from "@/lib/types";
import { styleLabel, styleColor } from "@/lib/utils";

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  const classes = {
    active: "bg-emerald-100 text-emerald-700",
    limited: "bg-amber-100 text-amber-700",
    flagged: "bg-red-100 text-red-700",
  };
  return (
    <span className={cn("badge", classes[status])}>
      <span className={cn("w-1.5 h-1.5 rounded-full mr-1.5", {
        "bg-emerald-500": status === "active",
        "bg-amber-500": status === "limited",
        "bg-red-500": status === "flagged",
      })} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  const classes = {
    active: "bg-emerald-100 text-emerald-700",
    paused: "bg-amber-100 text-amber-700",
    completed: "bg-slate-100 text-slate-600",
  };
  return (
    <span className={cn("badge", classes[status])}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export function CommentStyleBadge({ style }: { style: CommentStyle }) {
  return (
    <span className={cn("badge", styleColor(style))}>{styleLabel(style)}</span>
  );
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const classes = {
    pending: "bg-blue-100 text-blue-700",
    completed: "bg-emerald-100 text-emerald-700",
    skipped: "bg-slate-100 text-slate-500",
  };
  return (
    <span className={cn("badge", classes[status])}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: "high" | "medium" | "low" }) {
  const classes = {
    high: "bg-red-100 text-red-700",
    medium: "bg-amber-100 text-amber-700",
    low: "bg-slate-100 text-slate-600",
  };
  return (
    <span className={cn("badge", classes[priority])}>
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  );
}
