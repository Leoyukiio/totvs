import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { LoginForm } from "./LoginForm";
import { TotvsLogo } from "@/components/TotvsLogo";
import { MessagesSquare, Sparkles, BarChart3 } from "lucide-react";

export default async function LoginPage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/dashboard");

  return (
    <div className="flex min-h-screen">
      {/* Painel de marca */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-totvs-navy p-12 text-white lg:flex">
        <div
          className="absolute inset-0 opacity-90"
          style={{
            background:
              "radial-gradient(circle at 20% 20%, rgba(12,99,206,0.40), transparent 45%), radial-gradient(circle at 85% 75%, rgba(34,211,238,0.20), transparent 40%), linear-gradient(160deg, #061A2E 0%, #0A2540 60%, #12345C 100%)",
          }}
        />
        <div className="relative z-10">
          <TotvsLogo variant="light" />
        </div>

        <div className="relative z-10 max-w-md">
          <h1 className="text-4xl font-black leading-tight">
            Atendimento comercial{" "}
            <span className="text-totvs-blue">inteligente</span>.
          </h1>
          <p className="mt-4 text-lg text-slate-300">
            Centralize suas conversas de WhatsApp, acompanhe cada chamado e deixe
            a IA analisar o sentimento dos seus clientes em tempo real.
          </p>

          <div className="mt-10 space-y-4">
            <Feature icon={MessagesSquare} title="Caixa unificada" desc="Todas as conversas em um só lugar" />
            <Feature icon={Sparkles} title="IA de sentimento" desc="Priorize clientes insatisfeitos automaticamente" />
            <Feature icon={BarChart3} title="Métricas de vendas" desc="Acompanhe a performance da equipe" />
          </div>
        </div>

        <p className="relative z-10 text-sm text-slate-400">
          © {new Date().getFullYear()} TOTVS Atende · Plataforma demonstrativa
        </p>
      </div>

      {/* Formulário */}
      <div className="flex w-full items-center justify-center bg-white px-6 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <TotvsLogo />
          </div>
          <h2 className="text-2xl font-bold text-totvs-navy">Acesse sua conta</h2>
          <p className="mt-1 text-sm text-slate-500">
            Entre com seu e-mail corporativo para começar a atender.
          </p>

          <div className="mt-8">
            <LoginForm />
          </div>

          <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
            <p className="font-semibold text-slate-600">Acesso de demonstração</p>
            <p className="mt-1">
              E-mail: <span className="font-mono text-totvs-blue-dark">admin@totvs.com</span>
            </p>
            <p>
              Senha: <span className="font-mono text-totvs-blue-dark">totvs123</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  desc,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur">
        <Icon className="h-5 w-5 text-totvs-blue" />
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-slate-400">{desc}</p>
      </div>
    </div>
  );
}
