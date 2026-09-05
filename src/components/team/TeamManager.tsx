"use client";

import { useEffect, useState } from "react";
import {
  UserPlus,
  Mail,
  Lock,
  User as UserIcon,
  Loader2,
  Eye,
  EyeOff,
  Wand2,
  ShieldCheck,
  Headset,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import type { TeamMember, Role } from "@/types";
import { cn } from "@/lib/utils";

const AVATAR_COLORS = ["#0C63CE", "#0A2540", "#7C3AED", "#0891B2", "#EA580C", "#BE185D", "#0F766E"];

function randomPassword() {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export function TeamManager() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("AGENT");
  const [color, setColor] = useState(AVATAR_COLORS[0]);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadMembers() {
    const res = await fetch("/api/users");
    if (res.ok) setMembers(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    loadMembers();
  }, []);

  function resetForm() {
    setName("");
    setEmail("");
    setPassword("");
    setRole("AGENT");
    setColor(AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role, avatarColor: color }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Não foi possível cadastrar o colaborador.");
      setSaving(false);
      return;
    }

    setSuccess(`Colaborador ${name} cadastrado com sucesso!`);
    resetForm();
    setSaving(false);
    loadMembers();
  }

  async function toggleActive(m: TeamMember) {
    setMembers((prev) =>
      prev.map((u) => (u.id === m.id ? { ...u, active: !u.active } : u))
    );
    const res = await fetch(`/api/users/${m.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !m.active }),
    });
    if (!res.ok) loadMembers(); // reverte em caso de erro
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Formulário de cadastro */}
      <div className="totvs-card h-fit p-6 lg:col-span-1">
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-totvs-blue-light text-totvs-blue">
            <UserPlus className="h-5 w-5" />
          </span>
          <h2 className="font-bold text-totvs-navy">Novo colaborador</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {success}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Nome completo</label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Ex.: João da Silva"
                className="totvs-input pl-10"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">E-mail corporativo</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="joao@totvs.com"
                className="totvs-input pl-10"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Senha inicial</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="Mínimo 6 caracteres"
                className="totvs-input pl-10 pr-20"
              />
              <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setPassword(randomPassword());
                    setShowPassword(true);
                  }}
                  className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-totvs-blue"
                  title="Gerar senha"
                >
                  <Wand2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
                  title={showPassword ? "Ocultar" : "Mostrar"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <p className="mt-1 text-xs text-slate-400">O colaborador poderá alterá-la depois.</p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Perfil de acesso</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole("AGENT")}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition",
                  role === "AGENT"
                    ? "border-totvs-blue bg-totvs-blue-light/60 text-totvs-blue-dark"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                )}
              >
                <Headset className="h-4 w-4" /> Atendente
              </button>
              <button
                type="button"
                onClick={() => setRole("ADMIN")}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition",
                  role === "ADMIN"
                    ? "border-totvs-blue bg-totvs-blue-light/60 text-totvs-blue-dark"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                )}
              >
                <ShieldCheck className="h-4 w-4" /> Gestor
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Cor do avatar</label>
            <div className="flex flex-wrap gap-2">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn(
                    "h-8 w-8 rounded-full transition",
                    color === c ? "ring-2 ring-totvs-blue ring-offset-2" : "hover:scale-110"
                  )}
                  style={{ backgroundColor: c }}
                  aria-label={`Cor ${c}`}
                />
              ))}
            </div>
          </div>

          <button type="submit" disabled={saving} className="totvs-btn-primary w-full py-3">
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Cadastrando...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" /> Cadastrar colaborador
              </>
            )}
          </button>
        </form>
      </div>

      {/* Lista de colaboradores */}
      <div className="totvs-card p-6 lg:col-span-2">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold text-totvs-navy">Colaboradores</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">
            {members.length}
          </span>
        </div>

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {members.map((m) => (
              <div key={m.id} className="flex items-center gap-3 py-3">
                <Avatar name={m.name} color={m.avatarColor} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-800">{m.name}</p>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                        m.role === "ADMIN"
                          ? "bg-totvs-blue-light text-totvs-blue-dark"
                          : "bg-slate-100 text-slate-500"
                      )}
                    >
                      {m.role === "ADMIN" ? (
                        <>
                          <ShieldCheck className="h-3 w-3" /> Gestor
                        </>
                      ) : (
                        <>
                          <Headset className="h-3 w-3" /> Atendente
                        </>
                      )}
                    </span>
                    {!m.active && (
                      <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
                        Inativo
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-slate-400">{m.email}</p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-bold text-totvs-navy">{m._count?.conversations ?? 0}</p>
                  <p className="text-[11px] text-slate-400">atendimentos</p>
                </div>
                <button
                  onClick={() => toggleActive(m)}
                  className={cn(
                    "relative h-6 w-11 shrink-0 rounded-full transition",
                    m.active ? "bg-totvs-blue" : "bg-slate-300"
                  )}
                  title={m.active ? "Desativar acesso" : "Ativar acesso"}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
                      m.active ? "left-[22px]" : "left-0.5"
                    )}
                  />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
