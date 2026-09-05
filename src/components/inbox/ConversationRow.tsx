"use client";

import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ImageIcon, Mic } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { PriorityBadge } from "@/components/badges";
import type { ConversationListItem } from "@/types";
import { cn } from "@/lib/utils";

export function ConversationRow({
  conversation: c,
  active,
  onClick,
}: {
  conversation: ConversationListItem;
  active: boolean;
  onClick: () => void;
}) {
  const isHistory = c.status === "RESOLVED" || c.status === "CLOSED";
  const stamp = isHistory && c.closedAt ? c.closedAt : c.lastMessageAt;

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full gap-3 border-b border-slate-50 px-4 py-3 text-left transition",
        active ? "bg-totvs-blue-light/60" : "hover:bg-slate-50"
      )}
    >
      <div className="relative">
        <Avatar name={c.contact.name} color={c.contact.avatarColor} />
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white",
            c.sentiment === "POSITIVE" && "bg-sentiment-positive",
            c.sentiment === "NEUTRAL" && "bg-sentiment-neutral",
            c.sentiment === "NEGATIVE" && "bg-sentiment-negative"
          )}
          title={`Sentimento: ${c.sentiment}`}
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold text-slate-800">{c.contact.name}</p>
          <span className="shrink-0 text-[11px] text-slate-400">
            {formatDistanceToNow(new Date(stamp), { addSuffix: false, locale: ptBR })}
          </span>
        </div>
        <p className="truncate text-xs text-slate-400">{c.contact.company}</p>
        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
          {c.lastMessage?.direction === "OUTBOUND" && (
            <span className="text-slate-400">Você: </span>
          )}
          {c.lastMessage?.type === "IMAGE" ? (
            <>
              <ImageIcon className="h-3 w-3" /> Foto
            </>
          ) : c.lastMessage?.type === "AUDIO" ? (
            <>
              <Mic className="h-3 w-3" /> Áudio
            </>
          ) : (
            c.lastMessage?.body ?? "—"
          )}
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          {isHistory && c.subject ? (
            <span className="truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
              {c.subject}
            </span>
          ) : (
            <PriorityBadge priority={c.priority} />
          )}
          {c.unread > 0 && (
            <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-totvs-blue px-1.5 text-[11px] font-bold text-white">
              {c.unread}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
