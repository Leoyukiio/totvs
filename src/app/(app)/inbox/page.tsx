"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Search, Filter, BellPlus, Loader2, Inbox, MessagesSquare, Archive } from "lucide-react";
import type { ConversationListItem, ConversationDetail, Queue } from "@/types";
import { ConversationRow } from "@/components/inbox/ConversationRow";
import { ChatWindow } from "@/components/inbox/ChatWindow";
import { AiPanel } from "@/components/inbox/AiPanel";
import { cn } from "@/lib/utils";

const QUEUE_TABS: { key: Queue; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "new", label: "Novos", icon: Inbox },
  { key: "active", label: "Ativos", icon: MessagesSquare },
  { key: "history", label: "Histórico", icon: Archive },
];

export default function InboxPage() {
  const [list, setList] = useState<ConversationListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [queue, setQueue] = useState<Queue>("active");
  const [newCount, setNewCount] = useState(0);
  const [query, setQuery] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [creating, setCreating] = useState(false);
  const debounce = useRef<ReturnType<typeof setTimeout>>();

  const loadList = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("queue", queue);
    if (query.trim()) params.set("q", query.trim());
    const res = await fetch(`/api/conversations?${params.toString()}`);
    const data = await res.json();
    setList(data);
    setLoadingList(false);
    return data as ConversationListItem[];
  }, [queue, query]);

  // contador do badge "Novos" (independente da fila aberta)
  const loadNewCount = useCallback(async () => {
    const res = await fetch("/api/conversations?queue=new");
    const data = await res.json();
    setNewCount(Array.isArray(data) ? data.length : 0);
  }, []);

  useEffect(() => {
    setLoadingList(true);
    setSelectedId(null);
    setDetail(null);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => loadList(), 250);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [loadList]);

  useEffect(() => {
    loadNewCount();
  }, [loadNewCount]);

  const loadDetail = useCallback(async (id: string) => {
    setLoadingDetail(true);
    const res = await fetch(`/api/conversations/${id}`);
    const data = await res.json();
    setDetail(data);
    setLoadingDetail(false);
  }, []);

  useEffect(() => {
    if (!selectedId && list.length > 0) setSelectedId(list[0].id);
  }, [list, selectedId]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const handleUpdate = useCallback(async () => {
    await Promise.all([loadList(), loadNewCount()]);
    if (selectedId) await loadDetail(selectedId);
  }, [loadList, loadNewCount, loadDetail, selectedId]);

  // após aceitar um chamado: vai para "Ativos" e abre a conversa
  const handleClaimed = useCallback((id: string) => {
    setQueue("active");
    setSelectedId(id);
    loadNewCount();
  }, [loadNewCount]);

  // após encerrar: vai para "Histórico" e abre a conversa
  const handleClosed = useCallback((id: string) => {
    setQueue("history");
    setSelectedId(id);
  }, []);

  async function simulateNewTicket() {
    setCreating(true);
    await fetch("/api/conversations", { method: "POST" });
    setCreating(false);
    setQueue("new");
    await Promise.all([loadNewCount(), queue === "new" ? loadList() : Promise.resolve()]);
  }

  const emptyLabel =
    queue === "new"
      ? "Nenhum chamado novo na fila"
      : queue === "history"
      ? "Nenhum atendimento no histórico"
      : "Nenhuma conversa em atendimento";

  return (
    <div className="flex h-full">
      {/* Lista de conversas */}
      <div className="flex w-80 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 pb-3 pt-4">
          <div className="mb-3 flex items-center justify-between">
            <h1 className="text-lg font-bold text-totvs-navy">Atendimentos</h1>
            <button
              onClick={simulateNewTicket}
              disabled={creating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-totvs-blue-light px-2.5 py-1.5 text-xs font-semibold text-totvs-blue-dark transition hover:bg-brand-100"
              title="Simula a chegada de um novo chamado (demo)"
            >
              {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BellPlus className="h-3.5 w-3.5" />}
              Novo chamado
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar cliente ou empresa..."
              className="totvs-input py-2 pl-9 text-sm"
            />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
            {QUEUE_TABS.map((tab) => {
              const active = queue === tab.key;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => setQueue(tab.key)}
                  className={cn(
                    "relative flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition",
                    active ? "bg-white text-totvs-blue shadow-sm" : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                  {tab.key === "new" && newCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-totvs-blue px-1 text-[10px] font-bold text-white">
                      {newCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadingList ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <Filter className="h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm text-slate-400">{emptyLabel}</p>
            </div>
          ) : (
            list.map((c) => (
              <ConversationRow
                key={c.id}
                conversation={c}
                active={c.id === selectedId}
                onClick={() => setSelectedId(c.id)}
              />
            ))
          )}
        </div>
      </div>

      {/* Janela de chat */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#f4f5f7]">
        <ChatWindow
          conversation={detail}
          loading={loadingDetail}
          queue={queue}
          onUpdate={handleUpdate}
          onClaimed={handleClaimed}
          onClosed={handleClosed}
        />
      </div>

      {/* Painel de contexto + IA */}
      <AiPanel conversation={detail} onUpdate={handleUpdate} />
    </div>
  );
}
