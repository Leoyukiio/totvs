"use client";

import { useState } from "react";
import { X, CheckCircle2, Loader2 } from "lucide-react";

export function ClosureModal({
  defaultSubject,
  onCancel,
  onConfirm,
}: {
  defaultSubject?: string | null;
  onCancel: () => void;
  onConfirm: (data: { subject: string; note: string }) => Promise<void>;
}) {
  const [subject, setSubject] = useState(defaultSubject ?? "");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    if (!subject.trim()) {
      setError("Informe o assunto da conversa.");
      return;
    }
    setSaving(true);
    await onConfirm({ subject: subject.trim(), note: note.trim() });
    // o componente será desmontado pelo pai após o sucesso
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-totvs-navy/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md animate-fade-in rounded-2xl bg-white shadow-panel">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <h3 className="font-bold text-totvs-navy">Encerrar atendimento</h3>
          </div>
          <button onClick={onCancel} className="totvs-btn-ghost p-1.5" disabled={saving}>
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Corpo */}
        <div className="space-y-4 px-6 py-5">
          <p className="text-sm text-slate-500">
            Registre um resumo antes de mover o chamado para o histórico.
          </p>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Assunto da conversa <span className="text-totvs-blue">*</span>
            </label>
            <input
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setError(null);
              }}
              placeholder="Ex.: Negociação de proposta de ERP"
              className="totvs-input"
              autoFocus
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Descrição{" "}
              <span className="text-xs font-normal text-slate-400">(opcional)</span>
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              placeholder="Observações, próximos passos, resultado do atendimento..."
              className="totvs-input resize-none"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        {/* Rodapé */}
        <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">
          <button onClick={onCancel} disabled={saving} className="totvs-btn-ghost">
            Cancelar
          </button>
          <button onClick={handleConfirm} disabled={saving} className="totvs-btn-primary">
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Encerrando...
              </>
            ) : (
              "Encerrar e arquivar"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
