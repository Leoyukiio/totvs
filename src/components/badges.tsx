import { cn } from "@/lib/utils";
import { Smile, Meh, Frown } from "lucide-react";

type Sentiment = "POSITIVE" | "NEUTRAL" | "NEGATIVE";
type Status = "OPEN" | "PENDING" | "RESOLVED" | "CLOSED";
type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export function SentimentBadge({
  sentiment,
  showLabel = true,
  className,
}: {
  sentiment: Sentiment;
  showLabel?: boolean;
  className?: string;
}) {
  const config = {
    POSITIVE: {
      label: "Positivo",
      icon: Smile,
      cls: "bg-sentiment-positive-bg text-sentiment-positive",
    },
    NEUTRAL: {
      label: "Neutro",
      icon: Meh,
      cls: "bg-sentiment-neutral-bg text-sentiment-neutral",
    },
    NEGATIVE: {
      label: "Negativo",
      icon: Frown,
      cls: "bg-sentiment-negative-bg text-sentiment-negative",
    },
  }[sentiment];

  const Icon = config.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
        config.cls,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {showLabel && config.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  const config = {
    OPEN: { label: "Aberto", cls: "bg-blue-50 text-blue-700 ring-blue-600/20" },
    PENDING: { label: "Aguardando", cls: "bg-amber-50 text-amber-700 ring-amber-600/20" },
    RESOLVED: { label: "Resolvido", cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
    CLOSED: { label: "Encerrado", cls: "bg-slate-100 text-slate-600 ring-slate-500/20" },
  }[status];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        config.cls
      )}
    >
      {config.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const config = {
    LOW: { label: "Baixa", cls: "text-slate-500" },
    MEDIUM: { label: "Média", cls: "text-sky-600" },
    HIGH: { label: "Alta", cls: "text-orange-600" },
    URGENT: { label: "Urgente", cls: "text-red-600" },
  }[priority];

  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-semibold", config.cls)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {config.label}
    </span>
  );
}
