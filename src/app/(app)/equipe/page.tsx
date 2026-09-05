import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TeamManager } from "@/components/team/TeamManager";

export default async function EquipePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  // Confere o perfil pelo banco (e-mail da sessão) — área restrita ao gestor
  const me = session.user.email
    ? await prisma.user.findUnique({
        where: { email: session.user.email },
        select: { role: true },
      })
    : null;

  if (me?.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="h-full overflow-y-auto">
      <header className="flex h-16 items-center border-b border-slate-200 bg-white px-8">
        <div>
          <h1 className="text-lg font-bold text-totvs-navy">Equipe</h1>
          <p className="text-xs text-slate-400">Cadastre e gerencie os colaboradores de atendimento</p>
        </div>
      </header>
      <div className="p-8">
        <TeamManager />
      </div>
    </div>
  );
}
