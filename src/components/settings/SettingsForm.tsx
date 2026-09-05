"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  User as UserIcon,
  Lock,
  ShieldCheck,
  Headset,
  Mail,
  CalendarDays,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Save,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

const AVATAR_COLORS = ["#0C63CE", "#0A2540", "#7C3AED", "#0891B2", "#EA580C", "#BE185D", "#0F766E"];

interface Profile {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarColor: string;
  createdAt: string;
}

export function SettingsForm() {
  const { update } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d) => setProfile(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !profile) {
    return (
      <div className="grid max-w-3xl grid-cols-1 gap-6">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="h-56 animate-pulse rounded-2xl bg-slate-200/60" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid max-w-3xl grid-cols-1 gap-6">
      <ProfileCard profile={profile} onSaved={setProfile} update={update} />
      <PasswordCard />
      <AccountCard profile={profile} />
    </div>
  );
}

function ProfileCard({
  profile,
  onSaved,
  update,
}: {
  profile: Profile;
  onSaved: (p: Profile) => void;
  update: (data: Record<string, unknown>) => Promise<unknown>;
}) {
  const [name, setName] = useState(profile.name);
  const [color, setColor] = useState(profile.avatarColor);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const dirty = name.trim() !== profile.name || color !== profile.avatarColor;

  async function save() {
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, avatarColor: color }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setMsg({ type: "err", text: d.error || "Erro ao salvar." });
      setSaving(false);
      return;
    }
    const updated = await res.json();
    onSaved(updated);
    // reflete nome/cor na sessão (sidebar) sem relogar
    await update({ name: updated.name, avatarColor: updated.avatarColor });
    setMsg({ type: "ok", text: "Perfil atualizado com sucesso!" });
    setSaving(false);
  }

  return (
    <section className="totvs-card p-6">
      <div className="mb-5 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-totvs-blue-light text-totvs-blue">
          <UserIcon className="h-5 w-5" />
        </span>
        <h2 className="font-bold text-totvs-navy">Meu perfil</h2>
      </div>

      <div className="flex items-center gap-4">
        <Avatar name={name || "?"} color={color} size="lg" />
        <div>
          <p className="text-sm font-semibold text-slate-700">Pré-visualização do avatar</p>
          <p className="text-xs text-slate-400">Escolha uma cor abaixo</p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Nome completo</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="totvs-input" />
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

        {msg && (
          <div
            className={cn(
              "flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm",
              msg.type === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border border-red-200 bg-red-50 text-red-700"
            )}
          >
            {msg.type === "ok" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {msg.text}
          </div>
        )}

        <button onClick={save} disabled={saving || !dirty} className="totvs-btn-primary">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Salvar alterações
        </button>
      </div>
    </section>
  );
}

function PasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (next !== confirm) {
      setMsg({ type: "err", text: "A confirmação não confere com a nova senha." });
      return;
    }
    setSaving(true);
    const res = await fetch("/api/profile/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: current, newPassword: next }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setMsg({ type: "err", text: d.error || "Erro ao trocar a senha." });
      setSaving(false);
      return;
    }
    setMsg({ type: "ok", text: "Senha alterada com sucesso!" });
    setCurrent("");
    setNext("");
    setConfirm("");
    setSaving(false);
  }

  return (
    <section className="totvs-card p-6">
      <div className="mb-5 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
          <Lock className="h-5 w-5" />
        </span>
        <h2 className="font-bold text-totvs-navy">Segurança</h2>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Senha atual</label>
          <input
            type={show ? "text" : "password"}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            required
            className="totvs-input"
            autoComplete="current-password"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Nova senha</label>
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                value={next}
                onChange={(e) => setNext(e.target.value)}
                required
                minLength={6}
                className="totvs-input pr-10"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                tabIndex={-1}
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Confirmar nova senha</label>
            <input
              type={show ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={6}
              className="totvs-input"
              autoComplete="new-password"
            />
          </div>
        </div>

        {msg && (
          <div
            className={cn(
              "flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm",
              msg.type === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border border-red-200 bg-red-50 text-red-700"
            )}
          >
            {msg.type === "ok" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {msg.text}
          </div>
        )}

        <button type="submit" disabled={saving} className="totvs-btn-primary">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
          Alterar senha
        </button>
      </form>
    </section>
  );
}

function AccountCard({ profile }: { profile: Profile }) {
  return (
    <section className="totvs-card p-6">
      <h2 className="mb-4 font-bold text-totvs-navy">Informações da conta</h2>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Info icon={Mail} label="E-mail" value={profile.email} />
        <Info
          icon={profile.role === "ADMIN" ? ShieldCheck : Headset}
          label="Perfil"
          value={profile.role === "ADMIN" ? "Gestor" : "Atendente"}
        />
        <Info
          icon={CalendarDays}
          label="Membro desde"
          value={format(new Date(profile.createdAt), "dd/MM/yyyy", { locale: ptBR })}
        />
      </dl>
      <p className="mt-4 text-xs text-slate-400">
        O e-mail e o perfil de acesso são definidos pelo gestor na área de Equipe.
      </p>
    </section>
  );
}

function Info({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
      <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
        <Icon className="h-3.5 w-3.5" /> {label}
      </dt>
      <dd className="mt-1 truncate text-sm font-semibold text-slate-700">{value}</dd>
    </div>
  );
}
