import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: { value: number; label: string };
  color?: "teal" | "blue" | "purple" | "amber" | "rose";
}

const colorMap = {
  teal: { bg: "bg-teal-50", icon: "bg-teal-100 text-teal-600", value: "text-teal-600" },
  blue: { bg: "bg-blue-50", icon: "bg-blue-100 text-blue-600", value: "text-blue-600" },
  purple: { bg: "bg-purple-50", icon: "bg-purple-100 text-purple-600", value: "text-purple-600" },
  amber: { bg: "bg-amber-50", icon: "bg-amber-100 text-amber-600", value: "text-amber-600" },
  rose: { bg: "bg-rose-50", icon: "bg-rose-100 text-rose-600", value: "text-rose-600" },
};

export default function StatCard({ title, value, subtitle, icon: Icon, trend, color = "teal" }: StatCardProps) {
  const c = colorMap[color];
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 font-medium">{title}</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
          {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          {trend && (
            <p className={cn("text-xs mt-1 font-medium", trend.value >= 0 ? "text-emerald-600" : "text-red-500")}>
              {trend.value >= 0 ? "+" : ""}{trend.value}% {trend.label}
            </p>
          )}
        </div>
        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", c.icon)}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}
