"use client";

import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Send,
  Phone,
  MoreVertical,
  MessageSquareDashed,
  Loader2,
  UserPlus,
  ImagePlus,
  Mic,
  Square,
  CheckCircle2,
  RotateCcw,
  Archive,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { StatusBadge } from "@/components/badges";
import { ClosureModal } from "./ClosureModal";
import type { ConversationDetail, Queue } from "@/types";
import { cn, formatPhone } from "@/lib/utils";

const MAX_MEDIA_BYTES = 4 * 1024 * 1024; // ~4MB

export function ChatWindow({
  conversation,
  loading,
  queue,
  onUpdate,
  onClaimed,
  onClosed,
}: {
  conversation: ConversationDetail | null;
  loading: boolean;
  queue: Queue;
  onUpdate: () => void;
  onClaimed: (id: string) => void;
  onClosed: (id: string) => void;
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [recording, setRecording] = useState(false);
  const [showClosure, setShowClosure] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [conversation?.messages.length, conversation?.id]);

  if (!conversation && !loading) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <MessageSquareDashed className="h-14 w-14 text-slate-300" />
        <p className="mt-4 text-lg font-semibold text-slate-500">Selecione uma conversa</p>
        <p className="text-sm text-slate-400">Escolha um atendimento à esquerda para começar.</p>
      </div>
    );
  }

  if (loading || !conversation) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-totvs-blue" />
      </div>
    );
  }

  const isNew = !conversation.assignee;
  const isHistory = conversation.status === "RESOLVED" || conversation.status === "CLOSED";
  const conv = conversation;

  async function postMessage(payload: {
    body?: string;
    direction: "OUTBOUND" | "INBOUND";
    type?: "TEXT" | "IMAGE" | "AUDIO";
    mediaUrl?: string;
  }) {
    await fetch(`/api/conversations/${conv.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    onUpdate();
  }

  async function sendText() {
    if (!text.trim()) return;
    setSending(true);
    await postMessage({ body: text, direction: "OUTBOUND", type: "TEXT" });
    setText("");
    setSending(false);
  }

  async function simulateClient() {
    setSimulating(true);
    await postMessage({ body: simulatedClientMessage(), direction: "INBOUND", type: "TEXT" });
    setSimulating(false);
  }

  async function claim() {
    setClaiming(true);
    await fetch(`/api/conversations/${conv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assigneeId: "me", status: "OPEN" }),
    });
    setClaiming(false);
    onClaimed(conv.id);
  }

  async function reopen() {
    await fetch(`/api/conversations/${conv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "OPEN" }),
    });
    onUpdate();
  }

  function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function handleFile(
    e: React.ChangeEvent<HTMLInputElement>,
    type: "IMAGE" | "AUDIO"
  ) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite reenviar o mesmo arquivo
    if (!file) return;
    if (file.size > MAX_MEDIA_BYTES) {
      alert("Arquivo muito grande (máx. 4MB para esta demonstração).");
      return;
    }
    setSending(true);
    const dataUrl = await fileToDataUrl(file);
    await postMessage({ direction: "OUTBOUND", type, mediaUrl: dataUrl, body: file.name });
    setSending(false);
  }

  async function toggleRecording() {
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => ev.data.size > 0 && chunksRef.current.push(ev.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size === 0) return;
        setSending(true);
        const dataUrl = await fileToDataUrl(
          new File([blob], "audio.webm", { type: blob.type })
        );
        await postMessage({ direction: "OUTBOUND", type: "AUDIO", mediaUrl: dataUrl, body: "Áudio" });
        setSending(false);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      // sem permissão/mic: cai para upload de arquivo de áudio
      audioInputRef.current?.click();
    }
  }

  async function handleCloseConversation(data: { subject: string; note: string }) {
    await fetch(`/api/conversations/${conv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "RESOLVED",
        subject: data.subject,
        resolutionNote: data.note,
      }),
    });
    setShowClosure(false);
    onClosed(conv.id);
  }

  return (
    <div className="flex h-full flex-col">
      {/* Cabeçalho */}
      <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
        <div className="flex items-center gap-3">
          <Avatar name={conv.contact.name} color={conv.contact.avatarColor} />
          <div>
            <p className="font-bold text-totvs-navy">{conv.contact.name}</p>
            <p className="text-xs text-slate-400">
              {conv.contact.company} · {formatPhone(conv.contact.phone)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={conv.status} />
          {!isNew && !isHistory && (
            <button
              onClick={() => setShowClosure(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              Encerrar
            </button>
          )}
          {isHistory && (
            <button onClick={reopen} className="totvs-btn-ghost">
              <RotateCcw className="h-4 w-4" />
              Reabrir
            </button>
          )}
          <button className="totvs-btn-ghost p-2" title="Ligar (em breve)">
            <Phone className="h-4 w-4" />
          </button>
          <button className="totvs-btn-ghost p-2" title="Mais opções">
            <MoreVertical className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Banner de histórico (encerramento) */}
      {isHistory && (
        <div className="border-b border-emerald-100 bg-emerald-50/60 px-6 py-3">
          <div className="flex items-start gap-2">
            <Archive className="mt-0.5 h-4 w-4 text-emerald-600" />
            <div className="text-sm">
              <p className="font-semibold text-emerald-800">
                Atendimento encerrado
                {conv.closedAt &&
                  ` em ${format(new Date(conv.closedAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}`}
              </p>
              {conv.subject && (
                <p className="text-emerald-700">
                  <span className="font-medium">Assunto:</span> {conv.subject}
                </p>
              )}
              {conv.resolutionNote && (
                <p className="text-emerald-700">
                  <span className="font-medium">Descrição:</span> {conv.resolutionNote}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mensagens */}
      <div
        ref={scrollRef}
        className="flex-1 space-y-3 overflow-y-auto px-6 py-6"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(10,37,64,0.04) 1px, transparent 0)",
          backgroundSize: "22px 22px",
        }}
      >
        {conv.messages.map((m) => {
          const outbound = m.direction === "OUTBOUND";
          return (
            <div key={m.id} className={cn("flex", outbound ? "justify-end" : "justify-start")}>
              <div className="max-w-[70%] animate-fade-in">
                <div
                  className={cn(
                    "overflow-hidden text-sm shadow-sm",
                    m.type === "IMAGE" ? "rounded-2xl p-1" : "rounded-2xl px-4 py-2.5",
                    outbound
                      ? "rounded-br-md bg-totvs-blue text-white"
                      : "rounded-bl-md border border-slate-100 bg-white text-slate-700"
                  )}
                >
                  {m.type === "IMAGE" && m.mediaUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.mediaUrl}
                      alt={m.body}
                      className="max-h-64 w-full rounded-xl object-cover"
                    />
                  ) : m.type === "AUDIO" && m.mediaUrl ? (
                    <audio controls src={m.mediaUrl} className="w-56 max-w-full" />
                  ) : (
                    m.body
                  )}
                </div>
                <div
                  className={cn(
                    "mt-1 flex items-center gap-2 px-1 text-[11px] text-slate-400",
                    outbound ? "justify-end" : "justify-start"
                  )}
                >
                  {outbound && m.author && <span>{m.author.name}</span>}
                  <span>{format(new Date(m.createdAt), "dd/MM HH:mm", { locale: ptBR })}</span>
                  {!outbound && m.type === "TEXT" && (
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        m.sentiment === "POSITIVE" && "bg-sentiment-positive",
                        m.sentiment === "NEUTRAL" && "bg-sentiment-neutral",
                        m.sentiment === "NEGATIVE" && "bg-sentiment-negative"
                      )}
                      title={`Sentimento: ${m.sentiment}`}
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Rodapé: aceitar (novo) | composer (ativo) | somente-leitura (histórico) */}
      {isNew ? (
        <div className="border-t border-slate-200 bg-white px-6 py-5">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-dashed border-totvs-blue/40 bg-totvs-blue-light/40 px-5 py-4">
            <div>
              <p className="text-sm font-semibold text-totvs-navy">Chamado novo aguardando atendimento</p>
              <p className="text-xs text-slate-500">Aceite para assumir a conversa e responder.</p>
            </div>
            <button onClick={claim} disabled={claiming} className="totvs-btn-primary">
              {claiming ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
              Aceitar atendimento
            </button>
          </div>
        </div>
      ) : isHistory ? (
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 text-center text-sm text-slate-400">
          Este atendimento está encerrado. Clique em <span className="font-medium text-slate-600">Reabrir</span> para voltar a responder.
        </div>
      ) : (
        <div className="border-t border-slate-200 bg-white px-6 py-4">
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e, "IMAGE")}
          />
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => handleFile(e, "AUDIO")}
          />
          <div className="flex items-end gap-2">
            <button
              onClick={() => photoInputRef.current?.click()}
              disabled={sending}
              className="totvs-btn-ghost p-2.5"
              title="Enviar foto"
            >
              <ImagePlus className="h-5 w-5" />
            </button>
            <button
              onClick={toggleRecording}
              disabled={sending}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-xl p-2.5 transition",
                recording
                  ? "bg-red-100 text-red-600"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
              title={recording ? "Parar gravação" : "Gravar áudio"}
            >
              {recording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-5 w-5" />}
            </button>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendText();
                }
              }}
              rows={1}
              placeholder={recording ? "Gravando áudio..." : "Digite sua mensagem... (Enter para enviar)"}
              disabled={recording}
              className="totvs-input max-h-32 min-h-[44px] flex-1 resize-none py-3"
            />
            <button
              onClick={sendText}
              disabled={sending || !text.trim()}
              className="totvs-btn-primary h-11 px-5"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Enviar
            </button>
          </div>
          <button
            onClick={simulateClient}
            disabled={simulating}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-totvs-blue"
            title="Simula uma mensagem recebida do cliente para testar a análise de sentimento"
          >
            {simulating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
            Simular resposta do cliente (demo)
          </button>
        </div>
      )}

      {showClosure && (
        <ClosureModal
          defaultSubject={conv.subject}
          onCancel={() => setShowClosure(false)}
          onConfirm={handleCloseConversation}
        />
      )}
    </div>
  );
}

// Pool de mensagens simuladas do cliente para demonstrar a análise de sentimento
const SIMULATED = [
  "Muito obrigado, vocês são excelentes! Quero fechar o negócio.",
  "Isso está demorando demais, estou ficando irritado com a falta de resposta.",
  "Ok, entendi. Vou analisar a proposta e retorno.",
  "Perfeito, adorei o atendimento! Recomendo demais.",
  "Que absurdo, o sistema não funciona e ninguém resolve. Péssimo!",
  "Podem me enviar mais detalhes sobre os planos, por favor?",
];
function simulatedClientMessage() {
  return SIMULATED[Math.floor(Math.random() * SIMULATED.length)];
}
