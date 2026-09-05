import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { SettingsForm } from "@/components/settings/SettingsForm";

export default async function ConfiguracoesPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  return (
    <div className="h-full overflow-y-auto">
      <header className="flex h-16 items-center border-b border-slate-200 bg-white px-8">
        <div>
          <h1 className="text-lg font-bold text-totvs-navy">Configurações</h1>
          <p className="text-xs text-slate-400">Gerencie os dados e a segurança da sua conta</p>
        </div>
      </header>
      <div className="p-8">
        <SettingsForm />
      </div>
    </div>
  );
}
