"use client";

import { useEffect, useState } from "react";
import {
  MessagesSquare,
  Inbox,
  Clock,
  CheckCircle2,
  TrendingUp,
  Smile,
  Frown,
  Meh,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Avatar } from "@/components/Avatar";
import type { Metrics } from "@/types";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/metrics")
      .then((r) => r.json())
      .then((d) => setMetrics(d))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="h-full overflow-y-auto">
      <header className="flex h-16 items-center border-b border-slate-200 bg-white px-8">
        <div>
          <h1 className="text-lg font-bold text-totvs-navy">Dashboard</h1>
          <p className="text-xs text-slate-400">Visão geral do atendimento comercial</p>
        </div>
      </header>

      <div className="p-8">
        {loading || !metrics ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/60" />
            ))}
          </div>
        ) : (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                title="Total de conversas"
                value={metrics.totals.total}
                icon={MessagesSquare}
                accent="text-totvs-blue"
                bg="bg-totvs-blue-light"
              />
              <KpiCard
                title="Em aberto"
                value={metrics.totals.open}
                icon={Inbox}
                accent="text-blue-600"
                bg="bg-blue-50"
              />
              <KpiCard
                title="Aguardando"
                value={metrics.totals.pending}
                icon={Clock}
                accent="text-amber-600"
                bg="bg-amber-50"
              />
              <KpiCard
                title="Resolvidas"
                value={metrics.totals.resolved}
                icon={CheckCircle2}
                accent="text-emerald-600"
                bg="bg-emerald-50"
              />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Volume por dia */}
              <div className="totvs-card p-6 lg:col-span-2">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-bold text-totvs-navy">Volume de atendimentos</h2>
                    <p className="text-xs text-slate-400">Últimos 7 dias</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600">
                    <TrendingUp className="h-3.5 w-3.5" /> Tempo real
                  </span>
                </div>
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={metrics.volumeByDay} margin={{ left: -20, right: 8 }}>
                    <defs>
                      <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0C63CE" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#0C63CE" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorNeg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#DC2626" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#DC2626" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef1f5" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #e2e8f0",
                        fontSize: 13,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Conversas"
                      stroke="#0C63CE"
                      strokeWidth={2.5}
                      fill="url(#colorTotal)"
                    />
                    <Area
                      type="monotone"
                      dataKey="negativos"
                      name="Sentimento negativo"
                      stroke="#DC2626"
                      strokeWidth={2}
                      fill="url(#colorNeg)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Sentimento */}
              <div className="totvs-card p-6">
                <h2 className="font-bold text-totvs-navy">Sentimento dos clientes</h2>
                <p className="text-xs text-slate-400">Análise por IA</p>
                <SentimentDonut sentiment={metrics.sentiment} />
              </div>
            </div>

            {/* Ranking de atendentes */}
            <div className="mt-6 totvs-card p-6">
              <h2 className="mb-4 font-bold text-totvs-navy">Atendimentos por colaborador</h2>
              <div className="space-y-3">
                {metrics.agents.map((agent) => {
                  const max = Math.max(...metrics.agents.map((a) => a.count), 1);
                  return (
                    <div key={agent.id} className="flex items-center gap-3">
                      <Avatar name={agent.name} color={agent.avatarColor} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-sm font-medium text-slate-700">{agent.name}</span>
                          <span className="text-sm font-bold text-totvs-navy">{agent.count}</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100">
                          <div
                            className="h-2 rounded-full bg-totvs-blue transition-all"
                            style={{ width: `${(agent.count / max) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function KpiCard({
  title,
  value,
  icon: Icon,
  accent,
  bg,
}: {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  bg: string;
}) {
  return (
    <div className="totvs-card flex items-center gap-4 p-5">
      <span className={cn("flex h-12 w-12 items-center justify-center rounded-xl", bg)}>
        <Icon className={cn("h-6 w-6", accent)} />
      </span>
      <div>
        <p className="text-2xl font-black text-totvs-navy">{value}</p>
        <p className="text-sm text-slate-500">{title}</p>
      </div>
    </div>
  );
}

function SentimentDonut({
  sentiment,
}: {
  sentiment: { positive: number; neutral: number; negative: number };
}) {
  const data = [
    { name: "Positivo", value: sentiment.positive, color: "#16A34A", icon: Smile },
    { name: "Neutro", value: sentiment.neutral, color: "#64748B", icon: Meh },
    { name: "Negativo", value: sentiment.negative, color: "#DC2626", icon: Frown },
  ];
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="mt-2">
      <ResponsiveContainer width="100%" height={180}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={50}
            outerRadius={75}
            paddingAngle={3}
            stroke="none"
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
          <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13 }} />
          <Legend
            iconType="circle"
            wrapperStyle={{ fontSize: 12 }}
            formatter={(v) => <span className="text-slate-600">{v}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="mt-2 grid grid-cols-3 gap-2 text-center">
        {data.map((d) => (
          <div key={d.name}>
            <p className="text-lg font-black" style={{ color: d.color }}>
              {total > 0 ? Math.round((d.value / total) * 100) : 0}%
            </p>
            <p className="text-[11px] text-slate-400">{d.name}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
