"use client";

import { useState } from "react";
import {
  Sparkles,
  Building2,
  Mail,
  Phone,
  Tag,
  Send,
  Gauge,
  Lightbulb,
} from "lucide-react";
import { SentimentBadge } from "@/components/badges";
import { analyzeSentiment, suggestReplies } from "@/lib/sentiment";
import type { ConversationDetail } from "@/types";
import { cn, formatPhone } from "@/lib/utils";

export function AiPanel({
  conversation,
  onUpdate,
}: {
  conversation: ConversationDetail | null;
  onUpdate: () => void;
}) {
  const [sendingIdx, setSendingIdx] = useState<number | null>(null);

  if (!conversation) {
    return <aside className="hidden w-80 shrink-0 border-l border-slate-200 bg-white xl:block" />;
  }

  const { contact } = conversation;

  // última mensagem do cliente para explicar a análise
  const lastInbound = [...conversation.messages]
    .reverse()
    .find((m) => m.direction === "INBOUND");
  const analysis = lastInbound ? analyzeSentiment(lastInbound.body) : null;
  const suggestions = suggestReplies(conversation.sentiment);

  // score -1..1 -> 0..100 para o medidor
  const gauge = Math.round(((conversation.sentimentScore + 1) / 2) * 100);

  async function useSuggestion(text: string, idx: number) {
    setSendingIdx(idx);
    await fetch(`/api/conversations/${conversation!.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: text, direction: "OUTBOUND" }),
    });
    setSendingIdx(null);
    onUpdate();
  }

  return (
    <aside className="hidden w-80 shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-white xl:flex">
      {/* Contato */}
      <div className="border-b border-slate-100 p-5">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Contato
        </h3>
        <div className="space-y-2.5 text-sm">
          <InfoRow icon={Building2} value={contact.company || "—"} />
          <InfoRow icon={Phone} value={formatPhone(contact.phone)} />
          <InfoRow icon={Mail} value={contact.email || "—"} />
        </div>
        {contact.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {contact.tags.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
              >
                <Tag className="h-3 w-3" />
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Análise de IA */}
      <div className="p-5">
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-totvs-blue to-cyan-400 text-white">
            <Sparkles className="h-4 w-4" />
          </span>
          <h3 className="text-sm font-bold text-totvs-navy">Análise por IA</h3>
          <span className="ml-auto rounded-full bg-cyan-50 px-2 py-0.5 text-[10px] font-semibold text-cyan-700">
            Beta
          </span>
        </div>

        {/* Medidor de sentimento */}
        <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Gauge className="h-4 w-4" /> Sentimento geral
            </span>
            <SentimentBadge sentiment={conversation.sentiment} />
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-red-200 via-slate-200 to-emerald-200">
            <div
              className="relative h-full"
              style={{ width: `${gauge}%` }}
            >
              <span className="absolute right-0 top-1/2 h-4 w-1.5 -translate-y-1/2 rounded-full bg-totvs-navy shadow" />
            </div>
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-slate-400">
            <span>Negativo</span>
            <span>Neutro</span>
            <span>Positivo</span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Índice de satisfação estimado:{" "}
            <span className="font-bold text-totvs-navy">{gauge}/100</span>
          </p>
        </div>

        {/* Sinais detectados */}
        {analysis && analysis.signals.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-medium text-slate-500">
              Termos que influenciaram a análise
            </p>
            <div className="flex flex-wrap gap-1.5">
              {analysis.signals.map((s) => (
                <span
                  key={s}
                  className={cn(
                    "rounded-md px-2 py-0.5 text-xs font-medium",
                    analysis.score >= 0
                      ? "bg-sentiment-positive-bg text-sentiment-positive"
                      : "bg-sentiment-negative-bg text-sentiment-negative"
                  )}
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Sugestões de resposta */}
        <div className="mt-5">
          <div className="mb-2 flex items-center gap-1.5">
            <Lightbulb className="h-4 w-4 text-amber-500" />
            <p className="text-xs font-medium text-slate-500">Sugestões de resposta</p>
          </div>
          <div className="space-y-2">
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => useSuggestion(s, i)}
                disabled={sendingIdx !== null}
                className="group flex w-full items-start gap-2 rounded-xl border border-slate-200 bg-white p-3 text-left text-xs text-slate-600 transition hover:border-totvs-blue hover:bg-totvs-blue-light/40 disabled:opacity-50"
              >
                <span className="flex-1">{s}</span>
                <Send className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:text-totvs-blue" />
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
            Sugestões geradas por regras (mock). A estrutura já está pronta para plugar
            um modelo de IA real no futuro.
          </p>
        </div>
      </div>
    </aside>
  );
}

function InfoRow({
  icon: Icon,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2.5 text-slate-600">
      <Icon className="h-4 w-4 shrink-0 text-slate-400" />
      <span className="truncate">{value}</span>
    </div>
  );
}
