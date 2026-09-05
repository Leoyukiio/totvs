import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/metrics — indicadores para o dashboard
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const [total, open, pending, resolved, positive, neutral, negative, byAgent, conversations] =
    await Promise.all([
      prisma.conversation.count(),
      prisma.conversation.count({ where: { status: "OPEN" } }),
      prisma.conversation.count({ where: { status: "PENDING" } }),
      prisma.conversation.count({ where: { status: "RESOLVED" } }),
      prisma.conversation.count({ where: { sentiment: "POSITIVE" } }),
      prisma.conversation.count({ where: { sentiment: "NEUTRAL" } }),
      prisma.conversation.count({ where: { sentiment: "NEGATIVE" } }),
      prisma.conversation.groupBy({
        by: ["assigneeId"],
        _count: { _all: true },
      }),
      prisma.conversation.findMany({
        select: { createdAt: true, sentiment: true },
      }),
    ]);

  // conversas dos últimos 7 dias (para o gráfico de volume)
  const days: { label: string; total: number; negativos: number }[] = [];
  const now = new Date();
  const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(now);
    day.setDate(now.getDate() - i);
    day.setHours(0, 0, 0, 0);
    const next = new Date(day);
    next.setDate(day.getDate() + 1);

    const dayConvs = conversations.filter(
      (c) => c.createdAt >= day && c.createdAt < next
    );
    days.push({
      label: weekdays[day.getDay()],
      total: dayConvs.length,
      negativos: dayConvs.filter((c) => c.sentiment === "NEGATIVE").length,
    });
  }

  // resolve nomes dos atendentes
  const agentIds = byAgent.map((a) => a.assigneeId).filter(Boolean) as string[];
  const agents = await prisma.user.findMany({
    where: { id: { in: agentIds } },
    select: { id: true, name: true, avatarColor: true },
  });
  const agentStats = byAgent
    .filter((a) => a.assigneeId)
    .map((a) => {
      const agent = agents.find((ag) => ag.id === a.assigneeId);
      return {
        id: a.assigneeId,
        name: agent?.name ?? "—",
        avatarColor: agent?.avatarColor ?? "#1B2A4A",
        count: a._count._all,
      };
    })
    .sort((x, y) => y.count - x.count);

  return NextResponse.json({
    totals: { total, open, pending, resolved },
    sentiment: { positive, neutral, negative },
    volumeByDay: days,
    agents: agentStats,
  });
}
