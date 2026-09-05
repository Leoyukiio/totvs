import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/conversations/:id  — conversa completa com mensagens
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const conversation = await prisma.conversation.findUnique({
    where: { id: params.id },
    include: {
      contact: true,
      assignee: { select: { id: true, name: true, avatarColor: true } },
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { id: true, name: true, avatarColor: true } },
        },
      },
    },
  });

  if (!conversation)
    return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });

  // marca mensagens inbound como lidas ao abrir
  await prisma.message.updateMany({
    where: { conversationId: params.id, direction: "INBOUND", readAt: null },
    data: { readAt: new Date() },
  });

  return NextResponse.json(conversation);
}

// PATCH /api/conversations/:id — atualiza status, prioridade ou responsável
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (body.status) data.status = body.status;
  if (body.priority) data.priority = body.priority;
  if (body.assigneeId !== undefined) {
    // "me" = atribui ao usuário logado (resolvido pelo e-mail da sessão)
    data.assigneeId = body.assigneeId === "me" ? await currentUserId() : body.assigneeId;
  }
  if (body.subject !== undefined) data.subject = body.subject;
  if (body.resolutionNote !== undefined) data.resolutionNote = body.resolutionNote;

  // Encerramento: registra data de fechamento; reabertura limpa o fechamento
  if (body.status === "RESOLVED" || body.status === "CLOSED") {
    data.closedAt = new Date();
  } else if (body.status === "OPEN" || body.status === "PENDING") {
    data.closedAt = null;
  }

  const updated = await prisma.conversation.update({
    where: { id: params.id },
    data,
    include: {
      contact: true,
      assignee: { select: { id: true, name: true, avatarColor: true } },
    },
  });

  return NextResponse.json(updated);
}
