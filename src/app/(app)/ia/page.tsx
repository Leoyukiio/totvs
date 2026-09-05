"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, AlertTriangle, Smile, Frown, Meh, ArrowRight, Cpu } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { SentimentBadge, PriorityBadge } from "@/components/badges";
import type { ConversationListItem, Metrics } from "@/types";

export default function IaPage() {
  const [list, setList] = useState<ConversationListItem[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/conversations").then((r) => r.json()),
      fetch("/api/metrics").then((r) => r.json()),
    ])
      .then(([convs, m]) => {
        setList(convs);
        setMetrics(m);
      })
      .finally(() => setLoading(false));
  }, []);

  const negatives = list
    .filter((c) => c.sentiment === "NEGATIVE")
    .sort((a, b) => a.sentimentScore - b.sentimentScore);

  return (
    <div className="h-full overflow-y-auto">
      <header className="flex h-16 items-center border-b border-slate-200 bg-white px-8">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-totvs-blue to-cyan-400 text-white">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-bold text-totvs-navy">Central de IA</h1>
            <p className="text-xs text-slate-400">Análise de sentimento e priorização inteligente</p>
          </div>
        </div>
      </header>

      <div className="p-8">
        {/* Resumo de sentimento */}
        {metrics && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SentimentCard
              label="Clientes satisfeitos"
              value={metrics.sentiment.positive}
              icon={Smile}
              color="#16A34A"
              bg="bg-emerald-50"
            />
            <SentimentCard
              label="Neutros"
              value={metrics.sentiment.neutral}
              icon={Meh}
              color="#64748B"
              bg="bg-slate-100"
            />
            <SentimentCard
              label="Precisam de atenção"
              value={metrics.sentiment.negative}
              icon={Frown}
              color="#DC2626"
              bg="bg-red-50"
            />
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Fila de atenção prioritária */}
          <div className="totvs-card p-6 lg:col-span-2">
            <div className="mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <h2 className="font-bold text-totvs-navy">Clientes que precisam de atenção</h2>
              <span className="ml-auto rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-600">
                {negatives.length}
              </span>
            </div>

            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : negatives.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-center">
                <Smile className="h-10 w-10 text-emerald-400" />
                <p className="mt-3 text-sm text-slate-500">
                  Nenhum cliente com sentimento negativo. Ótimo trabalho! 🎉
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {negatives.map((c) => (
                  <Link
                    key={c.id}
                    href="/inbox"
                    className="group flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-red-200 hover:bg-red-50/40"
                  >
                    <Avatar name={c.contact.name} color={c.contact.avatarColor} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {c.contact.name}
                        </p>
                        <SentimentBadge sentiment={c.sentiment} showLabel={false} />
                      </div>
                      <p className="truncate text-xs text-slate-400">
                        {c.contact.company} · {c.lastMessage?.body}
                      </p>
                    </div>
                    <PriorityBadge priority={c.priority} />
                    <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:text-red-500" />
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Como funciona */}
          <div className="totvs-card overflow-hidden">
            <div className="bg-gradient-to-br from-totvs-navy to-totvs-navy-light p-6 text-white">
              <Cpu className="h-8 w-8 text-totvs-blue" />
              <h2 className="mt-3 font-bold">Como a IA trabalha</h2>
              <p className="mt-1 text-sm text-slate-300">
                Cada mensagem recebida é analisada automaticamente.
              </p>
            </div>
            <div className="space-y-4 p-6">
              <Step
                n={1}
                title="Captura da mensagem"
                desc="Mensagens do WhatsApp chegam à caixa de atendimento."
              />
              <Step
                n={2}
                title="Análise de sentimento"
                desc="A IA classifica o texto como positivo, neutro ou negativo e calcula um índice."
              />
              <Step
                n={3}
                title="Priorização"
                desc="Clientes insatisfeitos sobem na fila e recebem sugestões de resposta."
              />
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                <strong className="text-slate-600">Roadmap:</strong> hoje a análise usa
                regras (mock). A arquitetura já está preparada para conectar um modelo de
                IA real (ex.: Claude) sem alterar a interface.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SentimentCard({
  label,
  value,
  icon: Icon,
  color,
  bg,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color: string;
  bg: string;
}) {
  return (
    <div className="totvs-card flex items-center gap-4 p-5">
      <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${bg}`}>
        <Icon className="h-6 w-6" style={{ color }} />
      </span>
      <div>
        <p className="text-2xl font-black" style={{ color }}>
          {value}
        </p>
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}

function Step({ n, title, desc }: { n: number; title: string; desc: string }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-totvs-blue-light text-xs font-bold text-totvs-blue">
        {n}
      </span>
      <div>
        <p className="text-sm font-semibold text-slate-700">{title}</p>
        <p className="text-xs text-slate-400">{desc}</p>
      </div>
    </div>
  );
}
