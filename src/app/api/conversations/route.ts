import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { analyzeSentiment } from "@/lib/sentiment";
import type { Prisma } from "@prisma/client";

// GET /api/conversations?queue=new|active|history&q=texto
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const queue = searchParams.get("queue");
  const q = searchParams.get("q")?.trim();

  const where: Prisma.ConversationWhereInput = {};

  // Filas de atendimento
  if (queue === "new") {
    // chamados novos: sem responsável e ainda em aberto
    where.assigneeId = null;
    where.status = { in: ["OPEN", "PENDING"] };
  } else if (queue === "active") {
    // em atendimento: com responsável e não encerrado
    where.assigneeId = { not: null };
    where.status = { in: ["OPEN", "PENDING"] };
  } else if (queue === "history") {
    // histórico: encerrados/resolvidos
    where.status = { in: ["RESOLVED", "CLOSED"] };
  }

  if (q) {
    where.OR = [
      { contact: { name: { contains: q, mode: "insensitive" } } },
      { contact: { company: { contains: q, mode: "insensitive" } } },
      { subject: { contains: q, mode: "insensitive" } },
    ];
  }

  const conversations = await prisma.conversation.findMany({
    where,
    orderBy: queue === "history" ? { closedAt: "desc" } : { lastMessageAt: "desc" },
    include: {
      contact: true,
      assignee: { select: { id: true, name: true, avatarColor: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      _count: {
        select: { messages: { where: { direction: "INBOUND", readAt: null } } },
      },
    },
  });

  const result = conversations.map((c) => ({
    id: c.id,
    subject: c.subject,
    status: c.status,
    priority: c.priority,
    sentiment: c.sentiment,
    sentimentScore: c.sentimentScore,
    lastMessageAt: c.lastMessageAt,
    closedAt: c.closedAt,
    contact: c.contact,
    assignee: c.assignee,
    lastMessage: c.messages[0]
      ? { body: c.messages[0].body, direction: c.messages[0].direction, type: c.messages[0].type }
      : null,
    unread: c._count.messages,
  }));

  return NextResponse.json(result);
}

// Pool de chamados fictícios para simular novas mensagens recebidas
const INCOMING_POOL = [
  { name: "Lucas Martins", company: "Martins Tecnologia", phone: "+5511900001111", body: "Olá! Gostaria de conhecer as soluções de ERP de vocês.", tags: ["Lead"] },
  { name: "Aline Costa", company: "Costa Comércio", phone: "+5511900002222", body: "Boa tarde, estou com um problema urgente no faturamento!", tags: ["Suporte", "Urgente"] },
  { name: "Rafael Souza", company: "Souza & Filhos", phone: "+5511900003333", body: "Vi uma propaganda de vocês, podem me passar os valores?", tags: ["Lead"] },
  { name: "Mariana Dias", company: "Dias Consultoria", phone: "+5511900004444", body: "Muito obrigada pelo contato anterior, quero fechar!", tags: ["Lead quente"] },
  { name: "Bruno Ferreira", company: "Ferreira Log", phone: "+5511900005555", body: "O sistema está fora do ar, isso é péssimo!", tags: ["Reclamação"] },
];

const CONTACT_COLORS = ["#0A2540", "#334155", "#0F766E", "#9333EA", "#B45309", "#0C63CE"];

// POST /api/conversations — simula a chegada de um novo chamado (sem responsável)
export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const pick = INCOMING_POOL[Math.floor(Math.random() * INCOMING_POOL.length)];
  const suffix = Math.floor(1000 + Math.random() * 9000);

  const contact = await prisma.contact.create({
    data: {
      name: pick.name,
      company: pick.company,
      phone: `${pick.phone}${suffix}`.slice(0, 14),
      tags: pick.tags,
      avatarColor: CONTACT_COLORS[Math.floor(Math.random() * CONTACT_COLORS.length)],
    },
  });

  const analysis = analyzeSentiment(pick.body);

  const conversation = await prisma.conversation.create({
    data: {
      contactId: contact.id,
      assigneeId: null, // chamado novo, aguardando atendente
      status: "OPEN",
      priority: pick.tags.includes("Urgente") ? "URGENT" : "MEDIUM",
      sentiment: analysis.sentiment,
      sentimentScore: analysis.score,
      messages: {
        create: {
          direction: "INBOUND",
          type: "TEXT",
          body: pick.body,
          sentiment: analysis.sentiment,
          sentimentScore: analysis.score,
        },
      },
    },
    include: { contact: true },
  });

  return NextResponse.json(conversation, { status: 201 });
}
