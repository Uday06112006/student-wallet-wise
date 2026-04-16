import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: ReactNode;
  variant?: "default" | "hero" | "success" | "danger";
  className?: string;
}

export function StatCard({ title, value, subtitle, icon, variant = "default", className }: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl p-5 transition-all animate-fade-in",
        variant === "default" && "bg-card border border-border shadow-sm",
        variant === "hero" && "gradient-hero text-primary-foreground",
        variant === "success" && "gradient-success text-success-foreground",
        variant === "danger" && "bg-destructive/10 border border-destructive/20",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className={cn(
            "text-sm font-medium",
            variant === "default" && "text-muted-foreground",
            variant === "hero" && "text-primary-foreground/70",
            variant === "success" && "text-success-foreground/80",
            variant === "danger" && "text-destructive",
          )}>
            {title}
          </p>
          <p className={cn(
            "text-2xl font-display font-bold tracking-tight",
            variant === "danger" && "text-destructive",
          )}>
            {value}
          </p>
          {subtitle && (
            <p className={cn(
              "text-xs",
              variant === "default" && "text-muted-foreground",
              variant === "hero" && "text-primary-foreground/60",
              variant === "success" && "text-success-foreground/70",
              variant === "danger" && "text-destructive/70",
            )}>
              {subtitle}
            </p>
          )}
        </div>
        <div className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
          variant === "default" && "bg-muted",
          variant === "hero" && "bg-primary-foreground/10",
          variant === "success" && "bg-success-foreground/10",
          variant === "danger" && "bg-destructive/10",
        )}>
          {icon}
        </div>
      </div>
    </div>
  );
}
