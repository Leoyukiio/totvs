import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { analyzeSentiment, aggregateSentiment } from "@/lib/sentiment";

// POST /api/conversations/:id/messages
// body: { body: string, direction?: "OUTBOUND" | "INBOUND" }
// OUTBOUND = resposta do atendente | INBOUND = simulação de mensagem do cliente
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const {
    body,
    direction = "OUTBOUND",
    type = "TEXT",
    mediaUrl = null,
  } = await req.json();

  const isMedia = type === "IMAGE" || type === "AUDIO";
  if (!isMedia && (!body || typeof body !== "string" || !body.trim())) {
    return NextResponse.json({ error: "Mensagem vazia" }, { status: 400 });
  }
  if (isMedia && !mediaUrl) {
    return NextResponse.json({ error: "Anexo ausente" }, { status: 400 });
  }

  const conversation = await prisma.conversation.findUnique({
    where: { id: params.id },
  });
  if (!conversation)
    return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });

  // análise de sentimento apenas em texto (mock hoje / IA no futuro)
  const analysis = isMedia
    ? { sentiment: "NEUTRAL" as const, score: 0, signals: [] }
    : analyzeSentiment(body);

  const authorId = direction === "OUTBOUND" ? await currentUserId(session) : null;

  const message = await prisma.message.create({
    data: {
      conversationId: params.id,
      authorId,
      direction,
      type,
      mediaUrl,
      body: isMedia ? (body?.trim() || (type === "IMAGE" ? "Foto" : "Áudio")) : body.trim(),
      sentiment: analysis.sentiment,
      sentimentScore: analysis.score,
      readAt: direction === "OUTBOUND" ? new Date() : null,
    },
    include: {
      author: { select: { id: true, name: true, avatarColor: true } },
    },
  });

  // recalcula o sentimento agregado da conversa a partir das mensagens do cliente
  const allMessages = await prisma.message.findMany({
    where: { conversationId: params.id },
    orderBy: { createdAt: "asc" },
    select: { sentimentScore: true, direction: true },
  });

  const agg = aggregateSentiment(
    allMessages.map((m) => ({ score: m.sentimentScore, direction: m.direction }))
  );

  await prisma.conversation.update({
    where: { id: params.id },
    data: {
      lastMessageAt: message.createdAt,
      sentiment: agg.sentiment,
      sentimentScore: agg.score,
      // resposta do atendente move para "aguardando cliente"
      ...(direction === "OUTBOUND" && conversation.status === "OPEN"
        ? { status: "PENDING" }
        : {}),
      // cliente respondeu -> reabre
      ...(direction === "INBOUND" ? { status: "OPEN" } : {}),
    },
  });

  return NextResponse.json({
    message,
    analysis,
    conversationSentiment: agg,
  });
}
